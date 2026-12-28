import { createHash } from 'node:crypto';
import { lstatSync, realpathSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { listMedia, readMedia } from '../automation/media-workspace.js';
import { approvalScope } from '../services/ai-approval.js';
import { assertNoSecretMaterial, storeError } from '../services/file-store-utils.js';
import { createReferenceLibrary, MAX_LIBRARY_CARDS, MAX_LIBRARY_PART_BYTES } from '../services/reference-library.js';
import { NOVELAI_V5_FULL_MODEL } from '../state/model-profiles.js';
import { MAX_REFERENCES, planReferences, supportsOutfitPreference } from '../ui/reference-session.js';

const hash = data => createHash('sha256').update(data).digest('hex');
const invalid = (type = 'invalid_media') => storeError(400, type, 'Check the saved reference and image selection.');
const changed = () => storeError(409, 'reference_changed', 'Review the current reference and workspace files again.');
const safe = value => {
  assertNoSecretMaterial(value, 'saved reference');
  return value;
};

// Check the SQLite sidecars as well as the main file before opening the shared store.
function checkLocation({rootDir}) {
  if (!path.isAbsolute(rootDir)) throw invalid('unsafe_media_root');
  const data = path.join(rootDir, 'data');
  const dir = path.join(data, 'reference-library');
  const db = path.join(dir, 'library.sqlite');
  function check(file, folder) {
    const stat = lstatSync(file, {throwIfNoEntry:false});
    if (!stat) return;
    if (stat.isSymbolicLink() || (folder ? !stat.isDirectory() : !stat.isFile() || stat.nlink !== 1)
        || path.relative(file, realpathSync.native(file))) throw invalid('unsafe_media_path');
  }
  for (const folder of [rootDir, data, dir]) check(folder, true);
  for (const suffix of ['', '-wal', '-shm', '-journal']) check(db + suffix, false);
}

function inspect(ctx, read) {
  checkLocation(ctx);
  const library = createReferenceLibrary({rootDir:ctx.rootDir, readOnly:true});
  try { return read(library); } finally { library.close(); }
}

function current(library, {id, version}) {
  const saved = library.get(id);
  if (version !== undefined && version !== saved.version) throw changed();
  return saved;
}

function summary({id, name, scope, version, count, updated}) {
  return safe({id, name, scope, version, count, updated});
}

function details(item) {
  const cards = item.snapshot.cards.map(card => {
    const {kind, type, enabled, strength, fidelity, preferSameOutfit} = card;
    return {kind, type, enabled, strength, fidelity, preferSameOutfit,
      has_original:Boolean(card.original), has_thumbnail:Boolean(card.thumbnail)};
  });
  return safe({...summary(item), cards});
}

function title(input) {
  const name = input.trim();
  if (!name || name.length > 80 || /[\\/:*\u0000-\u001f\u007f]/.test(name)) throw invalid();
  return safe(name);
}

async function list({offset = 0, limit = 50}, ctx) {
  const items = inspect(ctx, library => library.list().map(summary));
  return {items:items.slice(offset, offset + limit), total:items.length, offset, snapshot:hash(JSON.stringify(items))};
}

async function get(args, ctx) {
  return inspect(ctx, library => details(current(library, args)));
}

async function plan(args, ctx) {
  if (args.model !== NOVELAI_V5_FULL_MODEL) throw invalid('unsupported_model');
  const {cards} = inspect(ctx, library => current(library, args).snapshot);
  const result = planReferences(cards, {...args, capabilities:{v5HighPrecise:true}});
  const active = result.precise.length;
  return {active, held:result.held, precise_available:result.preciseAvailable,
    within_reference_limit:active <= MAX_REFERENCES, extra_anlas_estimate:result.fee, generation_enabled:false};
}

async function imageInfo(bytes, mime, pixels) {
  if (!bytes.length || bytes.length > MAX_LIBRARY_PART_BYTES) throw invalid('media_size');
  try {
    const source = sharp(bytes, {limitInputPixels:pixels, failOn:'error'});
    const {width, height, format, pages = 1} = await source.metadata();
    if (!['png','jpeg','webp'].includes(format) || mime !== 'image/' + format || pages !== 1
        || !width || !height || width > 16384 || height > 16384) throw invalid();
    await source.raw().toBuffer();
    return {sha256:hash(bytes), size:bytes.length, width, height, mime};
  } catch { throw invalid('invalid_media_type'); }
}

function options({asset, type, enabled = true, strength, fidelity = 1, preferSameOutfit = type === 'character&style'}) {
  if (!/^[A-Za-z0-9_-]{1,96}\.(png|webp|jpg|jpeg)$/.test(asset)
      || /^(con|prn|aux|nul|com\d|lpt\d)\./i.test(asset)
      || (preferSameOutfit && !supportsOutfitPreference(type))) throw invalid();
  return safe({asset, type, enabled, strength, fidelity, preferSameOutfit});
}

// Resolve file names only through the actor's approved media directory. Repeated
// cards share the same immutable buffer during execution but each counts in full.
async function prepare(args, ctx, replace, retain) {
  const {scope, cards} = args;
  if (!cards.length || cards.length > MAX_LIBRARY_CARDS || (scope === 'single' && cards.length !== 1)) throw invalid();
  const name = title(args.name);
  const selected = cards.map(options);
  checkLocation(ctx);
  const previous = replace ? await get(args, ctx) : null;
  if (previous && previous.scope !== scope) throw invalid();
  const {items} = await listMedia(ctx, {limit:Infinity});
  const files = new Map(items.map(item => [item.name, item]));
  const cache = new Map();
  const inputs = [], parts = [];
  let total = 0;
  for (const card of selected) {
    const file = files.get(card.asset);
    if (!file) throw invalid('workspace_file_unavailable');
    total += file.bytes;
    if (file.bytes > MAX_LIBRARY_PART_BYTES || total > 4 * MAX_LIBRARY_PART_BYTES) throw invalid('media_size');
    if (!cache.has(card.asset)) {
      const {bytes, mimeType} = await readMedia(ctx, file);
      const info = await imageInfo(bytes, mimeType, 4194304);
      if (info.sha256 !== file.sha256) throw changed();
      cache.set(card.asset, {info, bytes:retain ? bytes : undefined});
    }
    const {info, bytes} = cache.get(card.asset);
    inputs.push({...card, ...info});
    if (retain) parts.push(bytes);
  }
  return {review:{previous, name, scope, inputs}, parts};
}

function saveOperation(replace) {
  return {
    name:replace ? 'replace_reference' : 'save_reference',
    description:replace ? '보관함의 동일한 범위와 버전의 정밀 참조를 교체합니다.' : '작업 폴더 이미지로 개별 정밀 참조 또는 구성을 보관함에 저장합니다.',
    effect:'write', requires:['list_workspace_images', 'workspace_read',
      ...(replace ? ['reference_list', 'reference_replace'] : ['reference_save'])],
    async review(args, ctx) {
      return (await prepare(args, ctx, replace, false)).review;
    },
    async execute(args, ctx, approved) {
      const {review, parts} = await prepare(args, ctx, replace, true);
      if (ctx.digest(review) !== ctx.digest(approved)) throw changed();
      const {name, scope, inputs} = review;
      const cards = inputs.map(({asset, type, enabled, strength, fidelity, preferSameOutfit, mime}, slot) => ({
        kind:'precise', fileName:asset, type, enabled, strength, fidelity, preferSameOutfit,
        original:{name:asset, slot, mimeType:mime},
      }));
      // Staging follows asynchronous image reads. Recheck the live approval at the store boundary.
      await approvalScope.getStore()?.verify?.();
      checkLocation(ctx);
      const library = ctx.referenceLibrary;
      const upload = library.begin();
      try {
        parts.forEach((bytes, slot) => library.addPart(upload, slot, bytes));
        return summary(library.save({upload, name, scope, snapshot:{cards},
          ...(replace ? {id:args.id, version:args.version} : {})}));
      } finally { library.abort(upload); }
    },
  };
}

async function exportInput({id, version, index, role = 'original'}, ctx) {
  const {item, bytes, mimeType} = inspect(ctx, library => {
    const saved = current(library, {id, version});
    const image = saved.snapshot.cards[index]?.[role];
    if (!image) throw invalid('reference_asset_missing');
    return {item:summary(saved), bytes:Buffer.from(library.asset(id, version, image.slot)), mimeType:image.mimeType};
  });
  const info = await imageInfo(bytes, mimeType, 16777216);
  return {review:{...item, index, role, ...info}, bytes};
}

export const operations = [
  {name:'list_references', description:'보관함의 개별 정밀 참조와 구성 목록을 조회합니다.',
    effect:'read', requires:['reference_list'], run:list},
  {name:'get_reference', description:'저장한 카드 순서, 종류, 활성 상태, 강도와 의상 설정을 조회합니다.',
    effect:'read', requires:['reference_list'], run:get},
  {name:'plan_references', description:'V5 Full의 모드와 Effort별 적용 수, 보류 수와 추가 비용을 오프라인으로 계산합니다.',
    effect:'read', requires:['reference_list', 'plan_references'], run:plan},
  {
    name:'rename_reference', description:'버전을 확인하고 보관함의 참조 이름을 변경합니다.',
    effect:'write', requires:['reference_list', 'reference_rename'],
    async review(args, ctx) {
      return {previous:inspect(ctx, library => summary(current(library, args))), name:title(args.name)};
    },
    async execute({id, version}, ctx, approved) {
      checkLocation(ctx);
      return summary((await ctx.call('reference_rename', {id, version, name:approved.name})).item);
    },
  },
  {
    name:'delete_references', description:'버전을 확인한 뒤 선택한 참조와 카드 이미지를 한 번에 삭제합니다.',
    effect:'delete', requires:['reference_list', 'reference_delete'],
    async review({items}, ctx) {
      if (!items.length || items.length > 50 || new Set(items.map(item => item.id)).size !== items.length) throw invalid();
      return {items:inspect(ctx, library => items.map(item => summary(current(library, item)))), irreversible:true};
    },
    async execute({items}, ctx) {
      checkLocation(ctx);
      return {deleted:(await ctx.call('reference_delete', {items})).removed};
    },
  },
  {
    name:'export_reference', description:'카드 원본 또는 미리보기를 작업자 폴더의 새 파일로 내보냅니다.',
    effect:'write', requires:['reference_list', 'reference_asset', 'workspace_export'],
    async review(args, ctx) {
      return (await exportInput(args, ctx)).review;
    },
    async execute(args, ctx, approved) {
      const {review, bytes} = await exportInput(args, ctx);
      if (ctx.digest(review) !== ctx.digest(approved)) throw changed();
      const saved = await ctx.call('workspace_export', {data:bytes.toString('base64')});
      if (saved.sha256 !== review.sha256) throw changed();
      return {asset:saved.name, sha256:saved.sha256, size:saved.bytes};
    },
  },
  saveOperation(false),
  saveOperation(true),
];
