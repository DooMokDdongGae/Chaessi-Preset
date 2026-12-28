import { isDeepStrictEqual } from 'node:util';
import { validateCategoryName } from '../services/character-preset-category-store.js';
import { createCharacterPart, PRESET_SCHEMA } from '../state/preset-schema.js';
import { DEFAULT_PARAMS } from '../state/defaults.js';
import { isV5Model, NOVELAI_V5_CURATED_MODEL as curated, getModelProfile } from '../state/model-profiles.js';
import { assertResolution } from '../state/resolutions.js';
import { isPromptRecord } from '../state/preset-content.js';
import { syncActiveModelState } from '../state/model-state.js';
import { categories, categoryName, check, checkStore, digest, listCategories, listPresets, listRevisions,
  load, manifest, metadata, project, safe, settingsKeys, validateFull } from './edit-records.js';

const kinds = {full:'preset', character:'character', base:'base', negative:'uc', settings:'params'};
const allowed = {
  full: ['name','category','subcategory','position_mode','base','undesired'],
  character: ['name','category','subcategory','prompt','undesired','enabled','centers'],
  base: ['name','prompt'], negative: ['name','undesired'], settings: ['name','params'],
};
const only = (obj, keys) => check(Object.keys(obj).every(k => keys.includes(k)), 'invalid_record');
const summary = (operation, kind, id, fields, before, after, extra) => ({
  operation, kind, id, fields, ...extra,
  before_sha256: before == null ? null : digest(before),
  after_sha256: after == null ? null : digest(safe(after)),
});

function read(name, description, requires, fn) {
  return {name, description, requires, scope:'shared', effect:'read',
    run: async (args,ctx) => safe(await fn(safe(args),ctx))};
}

// A plan closes over the exact bytes checked by its review. Rebuild it after
// common approval, including dependent records, before calling the shared API.
function change(name, description, requires, plan, effect = 'write') {
  return {name, description, requires, effect, scope:'shared',
    async review(args,ctx) { return safe((await plan(safe(args),ctx)).review); },
    async execute(args,ctx,review) {
      const current = await plan(safe(args),ctx);
      check(isDeepStrictEqual(review, current.review), 'snapshot_changed');
      return safe(await current.commit());
    }};
}

async function add({category, name},ctx) {
  const {before,source_sha256} = await categories(ctx,true);
  const parent = category ? categoryName(category) : null;
  const label = parent ? validateCategoryName(name) : categoryName(name);
  const same = (a,b) => a.normalize('NFC').toLocaleLowerCase() === b.normalize('NFC').toLocaleLowerCase();
  const group = parent && before.categories.find(c => same(c.name,parent));
  check(!parent || group, 'category_not_found');
  const existing = group ? group.subcategories : before.categories.map(c => c.name);
  check(!existing.some(n => same(n,label)), 'category_exists');
  return {
    review: summary('create', parent ? 'subcategory' : 'category', parent, ['name'], before, label, {name:label,source_sha256}),
    async commit() {
      await ctx.call('category_add', {name:label, ...(parent && {parent})});
      return {category:parent ?? label, subcategory:parent ? label : null, saved:true};
    },
  };
}

function ensurePreserved(kind, raw) {
  if (kind === 'full') {
    if (isPromptRecord(raw)) {
      only(raw, ['metadata','prompt_parts']);
      only(raw.metadata, ['schema','id','name','category','subCategory','created_at','updated_at','thumbnail_path','app','prompt_only']);
    }
    return;
  }
  only(raw, ['id','schema','created_at','updated_at','thumbnail_path', ...allowed[kind],
    ...(kind === 'character' ? ['subCategory'] : []), ...(kind === 'base' ? ['undesired'] : [])]);
  if (kind === 'settings') {
    only(raw.params, settingsKeys);
    check(Object.values(raw.params).every(v => v === null || ['string','boolean','number'].includes(typeof v)), 'invalid_record');
  }
}
async function save(ctx, kind, source, next, fields, details = {}) {
  const before = source?.value;
  const old = before && metadata(kind,before);
  const id = old?.id ?? null;
  if (source) ensurePreserved(kind,source.raw);
  if (kind === 'full') validateFull(next);
  if (!source || kind === 'full') await checkStore(ctx,kind,id);
  const changed = !before || !isDeepStrictEqual(next,before);
  if (changed && source) check(typeof old.updated_at === 'string' && old.updated_at, 'save_conflict');
  const review = summary(source ? 'update' : 'create',kind,id,fields,before,next,{
    source_sha256:source?.sha256 ?? null, changed, name:metadata(kind,next).name, ...details,
  });
  return {review, async commit() {
    if (!changed) return {id,kind,saved:false,unchanged:true};
    let data = structuredClone(next);
    if (kind === 'character') delete data.thumbnail_path;
    if (source && kind === 'full' && !isPromptRecord(source.raw)) {
      // Editing a prompt on an existing snapshot must leave settings, inactive
      // models, import provenance and the thumbnail in their original store.
      data = structuredClone(source.raw);
      data.prompt_parts = next.prompt_parts;
      for (const key of ['name','category','subCategory']) {
        if (key in next.metadata) data.metadata[key] = next.metadata[key];
      }
      if (data.model_states) data = syncActiveModelState(data);
    }
    const input = {kind:kinds[kind],from_workspace:false,data};
    if (source) Object.assign(input,{id,updated_at:old.updated_at});
    const {preset} = await ctx.call(source ? 'library_update' : 'library_create',input);
    return {id:metadata(kind,preset).id,kind,saved:true,saved_sha256:digest(preset)};
  }};
}

function settings(params = {}, current) {
  const model = params.model ?? current?.model ?? DEFAULT_PARAMS.model;
  check(isV5Model(model), 'unsupported_model');
  check(model !== curated || params.effort === undefined);
  const result = {...(current ?? {...DEFAULT_PARAMS, ...getModelProfile(model).defaults, qualityToggle:true, sm:false, sm_dyn:false}), ...params};
  if (model === curated) delete result.effort;
  assertResolution(result.width, result.height);
  return result;
}
function checkLabels(data) {
  for (const field of ['name','category','subcategory']) {
    if (data[field] !== undefined && !(field === 'subcategory' && data[field] === '')) check(data[field].trim());
  }
}
function slot(input, index, mode, number = index) {
  checkLabels(input);
  return createCharacterPart({...input, id:'character_' + index, name:input.name?.trim() || 'Character ' + number,
    position_mode:mode});
}
async function create({kind,name,data},ctx) {
  check(name.trim());
  checkLabels(data);
  only(data, [...allowed[kind].filter(k => k !== 'name'), ...(kind === 'full' ? ['characters'] : [])]);
  const next = {name:name.trim()};
  const fields = ['name', ...Object.keys(data)];
  if (kind === 'full') {
    const metadata = {schema:PRESET_SCHEMA, name:next.name, prompt_only:true};
    if (data.category) metadata.category = data.category.trim();
    if (data.subcategory !== undefined) metadata.subCategory = data.subcategory.trim();
    const prompt_parts = {base:data.base ?? '', undesired:data.undesired ?? '',
      characters:(data.characters ?? []).map((c,index) => slot(c,index+1,data.position_mode))};
    return save(ctx,kind,null,{metadata,prompt_parts},fields);
  }
  if (kind === 'settings') next.params = settings(data.params);
  if (kind === 'character') {
    const {category, subcategory, ...rest} = data;
    Object.assign(next, {enabled:true, centers:[{x:.5,y:.5}], prompt:'', undesired:'', ...rest,
      category:categoryName(category ?? '기타'), subCategory:subcategory?.trim() ?? ''});
  }
  if (kind === 'base' || kind === 'negative') {
    const key = kind === 'base' ? 'prompt' : 'undesired';
    check(typeof data[key] === 'string');
    next[key] = data[key];
  }
  return save(ctx,kind,null,next,fields);
}

async function update({kind,id,patch},ctx) {
  const fields = Object.keys(patch);
  check(fields.length && fields.every(k => allowed[kind].includes(k)));
  const source = await load(ctx,kind,id);
  const next = structuredClone(source.value);
  const meta = metadata(kind,next);
  checkLabels(patch);
  if (patch.name !== undefined) meta.name = patch.name.trim();
  if (patch.category !== undefined) {
    const category = kind === 'full' ? patch.category.trim() : categoryName(patch.category);
    if (kind === 'character' && category !== meta.category) meta.subCategory = '';
    meta.category = category;
  }
  if (patch.subcategory !== undefined) meta.subCategory = patch.subcategory.trim();
  const content = kind === 'full' ? next.prompt_parts : next;
  for (const key of ['base','prompt','undesired','enabled','centers']) {
    if (key in patch) content[key] = patch[key];
  }
  if (patch.position_mode) for (const c of content.characters) c.position_mode = patch.position_mode;
  if (patch.params) {
    check(Object.keys(patch.params).length);
    next.params = settings(patch.params,next.params);
  }
  return save(ctx,kind,source,next,fields);
}

async function remove({kind,id},ctx) {
  const {value} = await load(ctx,kind,id);
  const files = await manifest(ctx,kind,id);
  return {review:summary('delete',kind,id,['record'],value,null,{name:metadata(kind,value).name,...files}),
    async commit() {
      const response = await ctx.call('library_delete',{kind:kinds[kind],id});
      return response.result ?? response;
    }};
}
async function restore({id,revision_id},ctx) {
  const source = await load(ctx,'full',id);
  const revision = await load(ctx,'full',id,revision_id);
  const next = structuredClone(source.value);
  next.prompt_parts = revision.value.prompt_parts;
  for (const key of ['name','category','subCategory']) {
    if (key in revision.value.metadata || key in next.metadata) next.metadata[key] = revision.value.metadata[key] ?? '';
  }
  return save(ctx,'full',source,next,['revision'],{revision_id,revision_sha256:revision.sha256});
}

function target(parts, id) {
  if (!id) return parts;
  const item = parts.characters.find(c => c.id === id);
  check(item, 'character_not_found');
  return item;
}

async function editSlot({id,action},ctx) {
  const source = await load(ctx,'full',id);
  const next = structuredClone(source.value);
  const parts = next.prompt_parts, slots = parts.characters;
  const {type,character_id,patch,to_index} = action;
  if (type === 'add') {
    let index = slots.length + 1;
    while (slots.some(c => c.id === 'character_' + index)) index++;
    const mode = slots.length && slots.every(c => c.position_mode === 'custom') ? 'custom' : 'auto';
    slots.push(slot(action.slot,index,mode,slots.length+1));
  } else {
    const item = target(parts,character_id);
    const index = slots.indexOf(item);
    check(index >= 0, 'character_not_found');
    if (type === 'move') {
      check(Number.isInteger(to_index) && to_index >= 0 && to_index < slots.length);
      slots.splice(index,1);
      slots.splice(to_index,0,item);
    } else if (type === 'remove') slots.splice(index,1);
    else {
      check(type === 'update' && Object.keys(patch).length);
      only(patch,['name','prompt','undesired','enabled','centers']);
      Object.assign(item,patch);
      if (patch.name !== undefined) {
        check(patch.name.trim());
        item.name = patch.name.trim();
      }
    }
  }
  return save(ctx,'full',source,next,['characters',type,...Object.keys(patch ?? {})],{
    character_id:character_id ?? slots.at(-1).id, character_count:slots.length, destructive:type === 'remove',
    ...(type === 'move' && {to_index}),
  });
}

// The saved-card contract uses the moving end of a UTF-16 selection and
// literal insertion (including edge whitespace). UI comma joining is separate.
function offsetOf(text, selection) {
  if (!selection) return null;
  check(text === selection.value, 'snapshot_changed');
  const {start,end,direction} = selection;
  if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end < start || end > text.length ||
    (start !== end && !['forward','backward'].includes(direction))) return null;
  const pos = direction === 'backward' ? start : end;
  return text.codePointAt(pos-1) > 0xffff ? null : pos;
}
function insert(text, value, at) {
  const tokens = input => input.split(/[,\r\n]/u).map(t => t.trim()).filter(Boolean);
  const current = tokens(text), extra = tokens(value);
  if (!value || (extra.length && current.some((_,i) => i + extra.length <= current.length &&
      extra.every((tag,j) => tag === current[i+j])))) return text;
  if (at === null) return text ? text + '\n' + value : value;
  return text.slice(0,at) + value + text.slice(at);
}
async function editText({id,character_id,field,mode,value,selection},ctx) {
  check(!selection || mode === 'insert');
  const source = await load(ctx,'full',id);
  const next = structuredClone(source.value);
  const obj = target(next.prompt_parts,character_id);
  const key = field === 'negative' ? 'undesired' : character_id ? 'prompt' : 'base';
  const previous = obj[key], offset = offsetOf(previous,selection);
  obj[key] = mode === 'insert' ? insert(previous,value,offset) : value;
  check(!obj[key].includes('\0'));
  return save(ctx,'full',source,next,[key],{character_id:character_id ?? null,mode,offset,
    fallback:mode === 'insert' && offset === null, previous_length:previous.length, next_length:obj[key].length});
}

async function apply({id,source_id,character_id,mode,active,caret},ctx) {
  const source = await load(ctx,'full',id);
  const character = await load(ctx,'character',source_id);
  const next = structuredClone(source.value);
  const obj = target(next.prompt_parts,character_id);
  const positive = character_id ? 'prompt' : 'base';
  check(!caret || (mode === 'insert' && active), 'snapshot_changed');
  check(!active || caret);
  const offset = caret ? offsetOf(obj[active === 'prompt' ? positive : 'undesired'],caret) : null;
  const fields = [positive,'undesired'];
  for (const key of ['prompt','undesired']) {
    const dest = key === 'prompt' ? positive : key;
    const text = character.value[key];
    obj[dest] = mode === 'insert' ? insert(obj[dest],text,active === key ? offset : null) : text;
    check(!obj[dest].includes('\0'));
  }
  if (mode === 'replace') {
    fields.push('name');
    (character_id ? obj : next.metadata).name = character.value.name;
    if (character_id) {
      fields.push('enabled','centers');
      obj.enabled = character.value.enabled;
      obj.centers = character.value.centers;
    }
  }
  return save(ctx,'full',source,next,fields,{source_id,character_id:character_id ?? null,
    source_character_sha256:digest(character.value),source_file_sha256:character.sha256,mode,offset});
}

const edit = ['library_get','library_update'];
const addDependencies = ['category_list','category_add'];
export const operations = [
  read('list_categories','Count saved characters in built-in, custom and discovered categories and subcategories.',
    ['category_list','library_list'],listCategories),
  change('add_category','Add a character category.',addDependencies,add),
  change('add_subcategory','Add a subcategory under an existing character category.',addDependencies,add),
  read('list_presets','Search saved names. Match any filter, combining its category and subcategory. Page using expected_snapshot.',
    ['library_list','library_get'],listPresets),
  read('get_preset','Read one preset. Full returns prompt cards only. Settings returns generation parameters.',
    ['library_get'],async ({kind = 'character',id},ctx) => project(kind,(await load(ctx,kind,id)).value)),
  change('create_preset','Save full prompt cards, character, base, negative or settings without changing the draft.',
    ['library_create'],create),
  change('update_preset','Patch only the supplied fields. Full position_mode affects all slots. Parameters belong to settings.',edit,update),
  change('delete_preset','Delete one record with its owned thumbnails and revisions. Unexpected files block deletion.',
    ['library_get','library_delete'],remove,'delete'),
  read('list_preset_revisions','Page through past versions of a full preset.', ['library_revisions'],listRevisions),
  read('get_preset_revision','Read the prompt cards of a saved revision.', ['library_get'],
    async ({id,revision_id},ctx) => project('full',(await load(ctx,'full',id,revision_id)).value)),
  change('restore_preset_revision','Restore saved cards and name while retaining the current thumbnail and settings.',edit,restore),
  change('edit_character_slot','Add, patch, move or remove a saved slot by ID. Destination indices start at zero.',edit,editSlot),
  change('edit_prompt_text','Replace or literally insert saved positive or negative text. Use UTF-16 offsets or append on a new line.',edit,editText),
  change('apply_character_preset','Insert both texts or replace a saved slot including name, enabled and coordinates. Omit character_id for Base.',edit,apply),
];
