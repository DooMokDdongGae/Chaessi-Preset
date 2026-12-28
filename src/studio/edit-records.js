import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { lstat, readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { assertNoSecretMaterial, storeError } from '../services/file-store-utils.js';
import { normalizeCharacterPreset } from '../services/character-preset-store.js';
import { validateCategoryName } from '../services/character-preset-category-store.js';
import { normalizeCharacterPresetCategoryName as normalize } from '../state/character-preset-categories.js';
import { isPromptRecord, promptRecord } from '../state/preset-content.js';
import { isV5Model } from '../state/model-profiles.js';
import { READABLE_PRESET_SCHEMAS } from '../state/preset-schema.js';
import { sortPresets } from '../state/preset-sorting.js';

// Fixed store layout, never a path from a tool argument. Library summaries omit
// text and skipped entries, and several list APIs create folders on first read.
const layout = {
  character: ['character-presets', 'character-preset.json'],
  full: ['presets', 'preset.json'],
  settings: ['params-presets', 'params-preset.json'],
  negative: ['undesired-prompts', 'undesired-prompt.json'],
  base: ['base-prompts', 'base-prompt.json'],
};
export const settingsKeys = ['raw', 'model', 'width', 'height', 'steps', 'scale', 'cfg_rescale', 'sampler',
  'seed', 'extra_noise_seed', 'noise_schedule', 'ucPreset', 'effort', 'qualityPreset', 'transparentBackground',
  'dataset', 'n_samples', 'sm', 'sm_dyn', 'dynamic_thresholding', 'qualityToggle'];
export const metadata = (kind, value) => kind === 'full' ? value.metadata : value;
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
export const digest = value => hash(JSON.stringify(value));
export function check(ok, type = 'invalid_input') {
  if (!ok) throw storeError(type === 'snapshot_changed' ? 409 : 400, type, 'Check the preset, version and supplied fields.');
}
export function safeId(id) {
  check(typeof id === 'string' && /^[a-zA-Z0-9_-]{1,180}$/.test(id) &&
    !/^(con|aux|prn|nul|com\d|lpt\d)$/i.test(id), 'invalid_id');
  return id;
}
export function categoryName(input) {
  const name = normalize(validateCategoryName(input));
  check(typeof name === 'string', 'invalid_category_name');
  return name;
}
export function safe(value) {
  assertNoSecretMaterial(value, 'preset catalog');
  return value;
}
async function optional(fn, fallback) {
  try { return await fn(); } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return fallback;
  }
}
async function folder(ctx, ...segments) {
  let dir = ctx.rootDir;
  for (const part of ['data', ...segments]) {
    dir = path.join(dir, part);
    const info = await lstat(dir);
    check(info.isDirectory() && !info.isSymbolicLink(), 'invalid_path');
  }
  return dir;
}
async function regular(file) {
  const info = await lstat(file);
  check(info.isFile() && !info.isSymbolicLink() && info.nlink === 1, 'invalid_path');
  return info;
}
async function json(dir, name) {
  const file = path.join(dir, name);
  check((await regular(file)).size <= 8 * 1024 * 1024, 'size_limit');
  const bytes = await readFile(file);
  let raw;
  try { raw = JSON.parse(bytes.toString('utf8')); } catch { check(false, 'invalid_record'); }
  check(raw && typeof raw === 'object' && !Array.isArray(raw), 'invalid_record');
  return { raw, sha256: hash(bytes) };
}
export async function checkStore(ctx, kind, id) {
  // Even a new record must not be written through a linked parent directory.
  await optional(() => folder(ctx, layout[kind][0], ...(id ? [safeId(id), 'revisions'] : [])), null);
}
function card(c) {
  check(c && typeof c.name === 'string' && typeof c.prompt === 'string' && typeof c.undesired === 'string' &&
    typeof c.enabled === 'boolean' && ['auto', 'custom'].includes(c.position_mode ?? 'auto') &&
    Array.isArray(c.centers) && c.centers.length && c.centers.length <= 32 &&
    c.centers.every(point => [point?.x, point?.y].every(n => Number.isFinite(n) && n >= 0 && n <= 1) &&
      Object.keys(point).length === 2), 'invalid_record');
  return { id: safeId(c.id), name: c.name, enabled: c.enabled, prompt: c.prompt, undesired: c.undesired,
    ...(c.position_mode && { position_mode: c.position_mode }), centers: c.centers };
}
export function validateFull(record) {
  const { metadata: m, prompt_parts: p } = record;
  check(typeof m?.name === 'string' && (READABLE_PRESET_SCHEMAS.includes(m.schema) ||
    (m.schema === 'chaessi-prompt/v1' && isPromptRecord(record))), 'invalid_record');
  check(isPromptRecord(record) || isV5Model(record.params?.model), 'unsupported_model');
  for (const key of ['category','subCategory','created_at','updated_at','thumbnail_path']) {
    check(m[key] == null || typeof m[key] === 'string','invalid_record');
  }
  check(typeof p?.base === 'string' && typeof p.undesired === 'string' && Array.isArray(p.characters) &&
    Object.keys(p).every(key => ['base','undesired','characters'].includes(key)), 'invalid_record');
  check(p.characters.length <= 32, 'character_limit');
  const ids = new Set();
  for (const c of p.characters) {
    card(c);
    check(Object.keys(c).every(key => ['id','name','enabled','prompt','undesired','position_mode','centers','activeTab'].includes(key)), 'invalid_record');
    check(!ids.has(c.id), 'ambiguous_character');
    ids.add(c.id);
  }
}
export async function load(ctx, kind, id, revision) {
  const [section, file] = layout[kind];
  const dir = await folder(ctx, section, safeId(id), ...(revision ? ['revisions'] : []));
  const { raw, sha256 } = await json(dir, revision ? safeId(revision) + '.json' : file);
  check(metadata(kind, raw)?.id === id, 'invalid_record');
  let value = raw;
  if (kind === 'full') {
    validateFull(raw);
    value = promptRecord(raw);
  } else if (kind === 'character') {
    value = { enabled: true, centers: [{x: .5, y: .5}], ...normalizeCharacterPreset(raw),
      created_at: raw.created_at ?? null, updated_at: raw.updated_at ?? null };
  } else if (kind === 'settings' && raw.params?.model !== undefined) {
    check(isV5Model(raw.params.model), 'unsupported_model');
  }
  return { value, raw, sha256 };
}

const fields = (obj, keys, nullable = true) => Object.fromEntries(keys.filter(k =>
  (nullable && obj?.[k] === null) || ['string','number','boolean'].includes(typeof obj?.[k])).map(k => [k, obj[k]]));
export function project(kind, value, brief = false) {
  const m = metadata(kind, value);
  const item = { kind, ...fields(m, ['id','name','created_at','updated_at'], !brief) };
  if (brief) item.name ||= 'Untitled';
  if (kind === 'character') {
    if (!brief) Object.assign(item, card(value));
    Object.assign(item, { category: value.category, subcategory: value.subCategory });
    if (brief) Object.assign(item, fields(value, ['prompt','undesired']));
  } else if (kind === 'full') {
    const { base, undesired, characters } = value.prompt_parts;
    item.prompt_parts = { base, undesired, characters: characters.map(c => brief
      ? fields(c, ['id','name','enabled','prompt','undesired']) : card(c)) };
    Object.assign(item, fields(m, ['category','subCategory'], false));
  } else if (kind === 'settings') {
    item.params = fields(value.params, brief ? ['model','width','height','steps','scale','seed','sampler','noise_schedule'] : settingsKeys, !brief);
  } else if (!brief) Object.assign(item, fields(value, ['prompt','undesired']));
  else if (kind === 'base') item.prompt = value.prompt ?? value.base_prompt ?? '';
  else item.undesired = value.undesired ?? value.prompt ?? '';
  if (brief) check(typeof item.name === 'string','invalid_record');
  return safe(item);
}
async function scan(ctx, kind) {
  const entries = await optional(async () => readdir(await folder(ctx, layout[kind][0]), {withFileTypes:true}), []);
  const items = [];
  let skipped_count = 0;
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    try {
      const { value } = await load(ctx, kind, entry.name);
      items.push(project(kind, value, true));
    } catch { skipped_count++; }
  }
  return { items, skipped_count };
}
function page(items, {offset = 0, limit = 50, expected_snapshot}, info, id) {
  const snapshot = digest(id ? [id, items] : { items, info });
  check(!expected_snapshot || snapshot === expected_snapshot, 'snapshot_changed');
  const slice = items.slice(offset, offset + limit);
  return { ...info, total: items.length, offset, limit, snapshot,
    next_offset: offset + limit < items.length ? offset + limit : null,
    items: id ? slice : slice.map((row, i) => ({ordinal: offset + i + 1, ...row})) };
}
export async function listPresets(args, ctx) {
  const {kind = 'character', locale = 'ko', sort = 'name-asc', query = '', filters = []} = args;
  const {items, skipped_count} = await scan(ctx, kind);
  for (const filter of filters) {
    for (const key of ['category','subcategory']) check(filter[key] === undefined || filter[key].trim());
  }
  const search = query.toLocaleLowerCase(locale);
  const matching = items.filter(item => item.name.toLocaleLowerCase(locale).includes(search) &&
    (!filters.length || filters.some(f => (!f.category || item.category === normalize(f.category.trim())) &&
      (!f.subcategory || (item.subcategory ?? item.subCategory) === f.subcategory.trim()))));
  return page(sortPresets(matching, sort, locale), args, {skipped_count, sort, locale});
}
export async function listRevisions(args, ctx) {
  const {id} = args;
  await load(ctx, 'full', id);
  const dir = await optional(() => folder(ctx, 'presets', id, 'revisions'), null);
  const items = [];
  for (const file of dir ? await readdir(dir) : []) {
    if (!file.endsWith('.json')) continue;
    const revision_id = file.slice(0, -5);
    const {value} = await load(ctx, 'full', id, revision_id);
    items.push({...fields(value.metadata, ['id','name','updated_at']), revision_id});
  }
  items.sort((a,b) => String(b.updated_at).localeCompare(String(a.updated_at)));
  return page(items, args, {}, id);
}

export async function categories(ctx, change = false) {
  const read = async () => json(await folder(ctx, 'character-preset-categories'), 'categories.json');
  let source;
  try { source = await optional(read, null); } catch (error) {
    if (error.type !== 'invalid_record') throw error;
    if (change) check(false, 'category_config_corrupt');
  }
  const { schema, categories, warning } = await ctx.call('category_list');
  if (change) {
    check(!warning, 'category_config_corrupt');
    if (source) {
      check(Object.keys(source.raw).every(k => ['schema', 'categories'].includes(k)), 'invalid_record');
      for (const c of source.raw.categories) {
        check(typeof c?.name === 'string' && Array.isArray(c.subcategories) && Object.keys(c).every(k =>
          ['name','order','builtIn','subcategories'].includes(k)), 'invalid_record');
        categoryName(c.name);
        for (const sub of c.subcategories) {
          check(typeof sub === 'string','invalid_record');
          validateCategoryName(sub);
        }
      }
    }
  }
  return { before: {schema, categories, warning}, source_sha256: source?.sha256 ?? null };
}
export async function listCategories({locale = 'ko'}, ctx) {
  const {before} = await categories(ctx);
  const {items, skipped_count} = await scan(ctx, 'character');
  const counts = new Map();
  function group(name) {
    if (!counts.has(name)) counts.set(name, {name, preset_count: 0, sub: new Map()});
    return counts.get(name);
  }
  for (const c of before.categories) {
    const entry = group(c.name);
    for (const label of c.subcategories) entry.sub.set(label, 0);
  }
  for (const c of items) {
    const entry = group(c.category);
    entry.preset_count++;
    if (c.subcategory) entry.sub.set(c.subcategory, (entry.sub.get(c.subcategory) ?? 0) + 1);
  }
  const collator = new Intl.Collator(locale, {sensitivity:'base', numeric:true});
  const compare = (a,b) => collator.compare(a.name,b.name);
  return {items: [...counts.values()].map(({name, preset_count, sub}) => ({ name, preset_count,
    subcategories: [...sub].map(([name,preset_count]) => ({name,preset_count})).sort(compare) })).sort(compare),
    skipped_count, config_warning: Boolean(before.warning) };
}

export async function manifest(ctx, kind, id) {
  const [section, filename] = layout[kind];
  const root = await folder(ctx, section, safeId(id));
  const hashes = [];
  let thumbnails = 0, revisions = 0;
  async function bind(dir, file) {
    const full = path.join(dir, file);
    await regular(full);
    const h = createHash('sha256');
    for await (const chunk of createReadStream(full)) h.update(chunk);
    hashes.push([file, h.digest('hex')]);
  }
  for (const file of (await readdir(root)).sort()) {
    if (file === 'revisions' && kind === 'full') {
      const dir = await folder(ctx, section, id, file);
      for (const rev of (await readdir(dir)).sort()) {
        check(/^revision_[a-f0-9]{12}\.json$/.test(rev), 'unexpected_file');
        await bind(dir, rev);
        revisions++;
      }
      continue;
    }
    if (file !== filename) {
      check(['character','full'].includes(kind) && /^thumbnail\.(webp|png|jpe?g)$/.test(file), 'unexpected_file');
      thumbnails++;
    }
    await bind(root, file);
  }
  check(hashes.some(([file]) => file === filename), 'not_found');
  return {files: hashes.length, thumbnails, revisions, contents_sha256: digest(hashes)};
}
