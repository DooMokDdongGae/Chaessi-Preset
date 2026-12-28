import {createHash} from 'node:crypto';
export {previewPng as historyPreview} from './media-preview.js';
import {storeError} from '../services/file-store-utils.js';
import {sortPresets} from '../state/preset-sorting.js';
import {isV5Model} from '../state/model-profiles.js';

const bad = message => storeError(400,'invalid_input',message);
const changed = () => storeError(409,'snapshot_conflict','The library changed. Read the list again before continuing.');
const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');

// Stable across pages and sort orders. Version covers changes to the selected
// variant, prompt, or any other sidecar field even when the ID stays the same.
function listHash(items) {
  const versions = items.map(item => [item.id,item.version ?? item.updated_at ?? item.created_at]);
  versions.sort(([a],[b]) => a < b ? -1 : a > b ? 1 : 0);
  return hash(versions);
}

export function libraryPage(items,a) {
  const q = a.query?.toLowerCase();
  if (a.categories && a.kind !== 'character') throw bad('Categories require character presets.');
  const seen = new Set();
  const found = items.filter(item => {
    if (q && !JSON.stringify(item).toLowerCase().includes(q)) return false;
    if (a.categories && !a.categories.some(({category,subCategory}) =>
      item.category === category && (subCategory === undefined || item.subCategory === subCategory))) return false;
    if (!Object.entries(a.filter ?? {}).every(([k,v]) => Object.hasOwn(item,k) && item[k] === v)) return false;
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
  const ordered = a.sort ? sortPresets(found,a.sort,a.language ?? 'ko') : found;
  const snapshot = hash([a.kind,q,a.filter,a.categories,a.sort,a.language,ordered]);
  if (a.expected_snapshot !== undefined && a.expected_snapshot !== snapshot) throw changed();
  const start = a.offset ?? 0, page = ordered.slice(start,start+(a.limit ?? 50));
  return {total:ordered.length,snapshot,list_hash:listHash(ordered),items:page,
    next_offset:start+page.length < ordered.length ? start+page.length : null};
}

export async function checkExport(a,ctx) {
  if (!!a.all === !!a.ids) throw bad('Specify ids or all=true.');
  if (!a.all) {
    if (a.expected_count !== undefined || a.expected_list_hash !== undefined) throw bad('List checks require all=true.');
    return {args:a,selected:a.ids};
  }
  const items = await ctx.generationStore.listGenerations();
  const digest = listHash(items);
  if ((a.expected_count !== undefined && a.expected_count !== items.length) ||
      (a.expected_list_hash !== undefined && a.expected_list_hash !== digest)) throw changed();
  return {args:{...a,expected_count:items.length,expected_list_hash:digest},selected:items.map(v=>v.id)};
}

export async function reviewHistoryExport(args,ctx) {
  return (await checkExport(args,ctx)).args;
}

export async function historyRecord(a,ctx) {
  const record = await ctx.generationStore.getGeneration(a.id);
  const inventory = await ctx.generationStore.describeGenerationAssets(a.id,record);
  if (a.include_prompts !== false) return {ok:true,generation:record,...inventory};
  // Allowlist scalar settings. Prompt text can also appear in nested payload,
  // camera, wildcard, image operation, metadata and legacy fields.
  const keys = ['model','logical_model','effort','mode','action','width','height','seed','steps','scale',
    'sampler','noise_schedule','cfg_rescale','strength','noise','generation_padding','add_original_image'];
  const settings = Object.fromEntries(keys.filter(k => ['string','boolean','number'].includes(typeof record.generation?.[k]))
    .map(k => [k,record.generation[k]]));
  return {ok:true,generation:{generation_id:record.generation_id,created_at:record.created_at,
    status:record.status,generation:settings},...inventory};
}

const fields = {
  character:['category','subCategory','prompt','undesired'],
  params:['params'], base:['prompt','undesired'], uc:['undesired'],
  wildcard:['entries','text','key','selection_mode'],
};
export async function patchRecord(a,ctx,route) {
  if (!fields[a.kind] || a.from_workspace || a.data || a.revision_id || a.commands || a.prompt_only || a.index !== undefined)
    throw bad('Choose one update method.');
  if (!Object.keys(a.patch).length || Object.keys(a.patch).some(key => key !== 'name' && !fields[a.kind].includes(key)))
    throw bad('Unsupported patch field.');
  const result = await ctx.api('GET',route+'/'+a.id);
  const previous = result.preset ?? result.wildcard;
  if (previous.updated_at !== a.updated_at) throw storeError(409,'save_conflict','Reload the changed item.');
  const data = {...previous,...a.patch};
  if (a.kind === 'params') {
    if (a.patch.params !== undefined && (!a.patch.params || typeof a.patch.params !== 'object' || Array.isArray(a.patch.params)))
      throw bad('Provide a settings object.');
    data.params = {...previous.params,...a.patch.params};
    if (!isV5Model(previous.params?.model) || !isV5Model(data.params.model)) throw bad('Unsupported model.');
  }
  if (a.kind === 'wildcard' && a.patch.text !== undefined) {
    if (a.patch.entries !== undefined) throw bad('Choose entries or text.');
    delete data.entries;
  }
  return {...a,data,from_workspace:false};
}
