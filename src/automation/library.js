import {actorFolder} from '../../mcp/actor.mjs';
import {sampleWildcard} from '../ui/wildcard-controller.js';
import path from 'node:path';
import {mkdir, readFile, realpath} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
import {exportHistory} from '../../electron/history-export.mjs';
import {historyRoles, validSelection} from '../services/history-assets.js';
import {libraryPage, checkExport, historyRecord, historyPreview, patchRecord} from './library-history.js';
export {reviewHistoryExport} from './library-history.js';
import {SORT_MODES} from '../state/preset-sorting.js';
import {storeError, sanitizeStoreId} from '../services/file-store-utils.js';
import {presetData, markSaved, checkDraftRevision, editStoredPreset} from './editor.js';
import {expectedRevision, storedCommands} from './editor-tools.js';
import {isPromptRecord, promptRecord} from '../state/preset-content.js';
import {createDefaultPreset} from '../state/preset-schema.js';
import {syncActiveModelState} from '../state/model-state.js';
import {resolveGenerationPrompts} from '../services/generation-prompt-resolver.js';

const routes = {
  preset:'presets', character:'character-presets', base:'base-prompts', uc:'undesired-prompts',
  params:'params-presets', wildcard:'wildcards', history:'generations',
};
const str = {type:'string'}, bool = {type:'boolean'};
const one = values => ({type:'string', enum:values});
const id = {type:'string',pattern:'^[a-zA-Z0-9_-]+$'};
const ids = {type:'array',minItems:1,items:id};
const kinds = Object.keys(routes);
const kind = one(kinds);
const saved = one(kinds.filter(k => k !== 'history'));
const prompt_only = {...bool,description:'For preset, store or return only prompts and character cards, without settings.'};
const writable = {
  prompt_only, expected_revision:expectedRevision,
  kind:saved, name:str, index:{type:'integer',minimum:0,description:'Character index, zero based.'},
  data:{type:'object',description:'Complete record or prompt/undesired, params, character category/subCategory. Wildcard requires key and entries or text. Defaults to sequential on creation.'},
  from_workspace:{...bool,description:'Use current editor as base. Defaults true when data omitted.'},
  thumbnail:{type:'object',properties:{data:str,mimeType:one(['image/png','image/webp','image/jpeg'])},required:['data','mimeType'],additionalProperties:false},
};
const role = {asset:one(historyRoles),index:{type:'integer',minimum:0,description:'Zero-based reference or variant number. Other roles use 0.'}};
const categoryFilter = {type:'array',minItems:1,items:{type:'object',properties:{category:str,subCategory:str},
  required:['category'],additionalProperties:false},description:'Match any character category and optional subcategory pair.'};
export const libraryTools = {
  library_list:['Search shared records by name, id or summary, filter by exact fields and page with offset/limit. Pass snapshot as expected_snapshot on later pages. For all-history export use total and list_hash from unfiltered history.','read',
    {kind,query:str,filter:{type:'object'},categories:categoryFilter,language:one(['ko','en','ja']),expected_snapshot:str,sort:one(SORT_MODES),offset:{type:'integer',minimum:0},limit:{type:'integer',minimum:1}},['kind']],
  library_get:['Read a saved record, or a full preset revision. History returns available asset counts and indices. Set include_prompts=false to omit prompt-bearing data.','read',{kind,id,prompt_only,revision_id:id,include_prompts:bool},['kind','id']],
  library_revisions:['List full preset save history.','read',{id},['id']],
  library_thumbnail:['Return the saved thumbnail at original quality.','read',{kind:one(['preset','character']),id},['kind','id']],
  library_create:['Save a new shared preset or wildcard. Ignores embedded ids. Omit data to use the current editor.','write',writable,['kind']],
  library_update:['Replace or patch a shared record. For presets use revision_id to restore, or commands to edit cards and prompts directly. Supply updated_at from the last read to guard against overwrites.','write',{...writable,id,updated_at:str,patch:{type:'object'},revision_id:id,commands:storedCommands},['kind','id','updated_at']],
  library_delete:['Delete one shared record by kind and id, including associated files.','delete',{kind,id},['kind','id']],
  category_list:['List character categories and subcategories.','read',{}],
  category_add:['Create a category, or a subcategory when parent is supplied.','write',{name:str,parent:str},['name']],
  wildcard_preview:['Preview arbitrary text and sequential_choices, or sample one saved id without advancing. export_text applies to id only.','read',{id,text:str,export_text:bool},[]],
  wildcard_reset:['Reset sequential selection for a saved wildcard.','write',{id},['id']],
  history_images:['Return selected original PNGs in order. For large transfers use one id at a time or history_chunk.','read',{ids,...role,preview:{...bool,description:'Metadata-free white background PNG, up to 512 px, no enlargement.'}},['ids']],
  history_chunk:['Read a byte range of one original PNG as base64, with total size and SHA256. Offset is in bytes.','read',
    {id,...role,offset:{type:'integer',minimum:0},length:{type:'integer',minimum:1}},['id','offset','length']],
  history_export:['Save selected (ids) or all (all=true) PNGs without overwrite. For all, verify expected_count and expected_list_hash from library_list.','write',
    {ids,all:bool,...role,expected_count:{type:'integer',minimum:0},expected_list_hash:{type:'string',pattern:'^[0-9a-f]{64}$'}}],
  history_delete:['Delete selected history records and their files.','delete',{ids},['ids']],
};
const bad = message => storeError(400,'invalid_input',message);
const digest = data => createHash('sha256').update(data).digest('hex');

async function thumbnail(input) {
  if (!input) return;
  const bytes = Buffer.from(input.data,'base64');
  const info = await sharp(bytes).metadata();
  if ('image/'+info.format !== input.mimeType) throw bad('Thumbnail format mismatch.');
  return {bytes,contentType:input.mimeType};
}

async function updateSavedPreset(a, ctx, route) {
  if (a.from_workspace || a.data || [a.patch, a.commands, a.revision_id].filter(Boolean).length !== 1)
    throw bad('Choose one of patch, commands or revision_id without workspace data.');
  const path = route + '/' + sanitizeStoreId(a.id);
  const {preset} = await ctx.api('GET', path);
  if (preset.metadata.updated_at !== a.updated_at) throw storeError(409, 'save_conflict', 'Reload the changed preset.');
  if (a.revision_id) return (await ctx.api('GET', path + '/revisions/' + sanitizeStoreId(a.revision_id))).preset;
  if (a.commands) return editStoredPreset(preset, a.commands, ctx.api);
  const patch = a.patch;
  if (Object.keys(patch).some(key => !['name', 'prompt_parts', 'params'].includes(key)))
    throw bad('Preset patch accepts name, prompt_parts and params.');
  if (patch.params && isPromptRecord(preset)) throw bad('This preset has no settings.');
  for (const field of ['params', 'prompt_parts']) {
    if (!Object.hasOwn(patch, field)) continue;
    if (!patch[field] || typeof patch[field] !== 'object' || Array.isArray(patch[field])) throw bad('Expected an object.');
    Object.assign(preset[field], patch[field]);
  }
  if (patch.name !== undefined) preset.metadata.name = patch.name;
  return isPromptRecord(preset) ? preset : syncActiveModelState(preset);
}

async function saveRecord(a,ctx,route,update) {
  const {kind} = a;
  const direct = kind === 'preset' && update && (a.patch || a.revision_id || a.commands);
  if (kind !== 'preset' && (a.prompt_only !== undefined || a.commands || a.revision_id))
    throw bad('Only presets support these options.');
  const useWorkspace = !direct && (a.from_workspace ?? !a.data);
  if (a.expected_revision !== undefined) checkDraftRevision(ctx.ws, a.expected_revision);
  if (kind === 'wildcard' && !a.data) throw bad('Provide wildcard data.');
  let record = direct ? await updateSavedPreset(a, ctx, route)
    : {...(useWorkspace && kind !== 'wildcard' ? presetData(ctx.ws,kind,a.index) : {}),...structuredClone(a.data)};
  if (kind === 'preset') {
    let only = a.prompt_only;
    if (only === undefined && update && useWorkspace)
      only = isPromptRecord((await ctx.api('GET', route + '/' + sanitizeStoreId(a.id))).preset);
    if (only) {
      if (!record.params) record.metadata = {...record.metadata, prompt_only:true};
      record = promptRecord(record);
    }
  }
  const target = kind === 'preset' ? (record.metadata ??= {}) : record;
  if (a.name !== undefined) target.name = a.name;
  if (kind !== 'character' || target.thumbnail_path !== null) delete target.thumbnail_path;
  if (update) {
    target.id = sanitizeStoreId(a.id);
    target.updated_at = a.updated_at;
  } else {
    if (kind === "preset") target.id = null;
    else delete target.id;
    if (kind !== "preset") { delete target.updated_at; delete target.created_at; }
    if (kind === 'wildcard') record.selection_mode ??= 'sequential';
  }
  if (a.thumbnail && !['preset','character'].includes(kind)) throw bad('Only full and character presets support thumbnails.');
  const result = await ctx.api('POST',route,kind === 'wildcard' ? record : {preset:record,thumbnail:await thumbnail(a.thumbnail)});
  if (kind === 'preset' && useWorkspace) {
    markSaved(ctx.ws,result.preset);
    return {...result, revision:checkDraftRevision(ctx.ws)};
  }
  return result;
}

async function readThumbnail(ctx,kind,id,route) {
  const {preset} = await ctx.api('GET',route+'/'+id);
  const stored = (kind === 'preset' ? preset.metadata : preset).thumbnail_path;
  const filename = path.basename(stored || '');
  const match = /^thumbnail\.(png|jpg|jpeg|webp)$/i.exec(filename);
  if (!match) throw storeError(404,'no_thumbnail','Thumbnail unavailable.');
  const file = path.join(ctx.rootDir,'data',routes[kind],id,filename);
  if (path.relative(file,await realpath(file))) throw bad('Unsafe thumbnail path.');
  const bytes = await readFile(file);
  return {id,images:[{mimeType:'image/'+match[1].replace(/^jpg$/i,'jpeg'),data:bytes.toString('base64')}]};
}

export async function libraryAction(name,a,ctx) {
  const {api,actor} = ctx;
  const route = '/api/'+routes[a.kind];
  const key = a.id && sanitizeStoreId(a.id);
  switch (name) {
    case 'library_list': {
      const {items} = await api('GET',route);
      return libraryPage(items,a);
    }
    case 'library_get':
      if (a.include_prompts !== undefined && a.kind !== 'history') throw bad('include_prompts requires history.');
      if (a.kind === 'history' && !a.revision_id && !a.prompt_only) return historyRecord(a,ctx);
      if (a.prompt_only) {
        if (a.kind !== 'preset') throw bad('Only presets support prompt_only.');
        const result = await api('GET',route+'/'+key+(a.revision_id ? '/revisions/'+sanitizeStoreId(a.revision_id) : ''));
        return {...result,preset:promptRecord(result.preset)};
      }
      if (a.revision_id && a.kind !== 'preset') throw bad('Only full presets have revisions.');
      return api('GET',route+'/'+key+(a.revision_id ? '/revisions/'+sanitizeStoreId(a.revision_id) : ''));
    case 'library_revisions': return api('GET','/api/presets/'+key+'/revisions');
    case 'library_thumbnail': return readThumbnail(ctx,a.kind,key,route);
    case 'library_create':
    case 'library_update': {
      const input = a.kind !== 'preset' && a.patch ? await patchRecord(a,ctx,route) : a;
      return saveRecord(input,ctx,route,name === 'library_update');
    }
    case 'library_delete': return api('DELETE',route+'/'+key);
    case 'category_list': return api('GET','/api/character-preset-categories');
    case 'category_add': return api('POST','/api/character-preset-categories'+(a.parent ? '/subcategories':''),{category:a.parent,name:a.name});
    case 'wildcard_preview': {
      if ((a.text === undefined) === (a.id === undefined)) throw bad('Provide either text or id.');
      if (a.text !== undefined) {
        if (a.export_text) throw bad('export_text requires id.');
        const {items} = await api('GET','/api/wildcards');
        const records = [];
        for (const item of items) {
          if (a.text.includes('__' + item.key + '__'))
            records.push((await api('GET', '/api/wildcards/' + sanitizeStoreId(item.id))).wildcard);
        }
        const sequential_choices = [];
        const source = createDefaultPreset({prompt_parts:{base:a.text}});
        const resolved = resolveGenerationPrompts(source, records, undefined, {sequentialChoices:sequential_choices});
        return {text:a.text, resolved:resolved.prompt_parts.base, sequential_choices};
      }
      const {wildcard:w} = await api('GET','/api/wildcards/'+key);
      const sample = sampleWildcard(w.entries,w.selection_mode,w.sequence?.next_index ?? 0);
      return {sample,...(a.export_text ? {text:w.entries.join('\n')} : {})};
    }
    case 'wildcard_reset': return api('POST','/api/wildcards/'+key+'/reset',{});
    case 'history_delete': return api('POST','/api/generations/delete-batch',{ids:a.ids});
    case 'history_export': {
      if (!validSelection(a.asset ?? 'image',a.index ?? 0)) throw bad('Invalid image role or index.');
      const {selected} = await checkExport(a,ctx);
      const folder = actor === 'user' ? 'user' : actorFolder(actor);
      const parent = path.join(path.dirname(ctx.rootDir),path.basename(ctx.rootDir)+' Exports');
      const target = path.join(parent,folder);
      if (!selected.length) return {saved:0,failed:0};
      await mkdir(parent,{recursive:true});
      if (path.relative(parent,await realpath(parent))) throw bad('Unsafe export root.');
      await mkdir(target,{recursive:true});
      if (path.relative(target,await realpath(target))) throw bad('Unsafe destination.');
      return {...await exportHistory(ctx.rootDir,target,selected,a),folder:path.basename(parent)+'/'+folder};
    }
    case 'history_chunk':
    case 'history_images': {
      const records = [], images = [];
      for (const recordId of a.ids || [key]) {
        const asset = a.asset ?? 'image', index = a.index ?? 0;
        const original = await ctx.generationStore.readGenerationAsset(recordId,asset,index);
        const bytes = a.preview ? await historyPreview(original) : original;
        const meta = {id:recordId,asset,index,bytes:bytes.length,sha256:digest(bytes)};
        if (name === 'history_chunk') {
          if (a.offset >= bytes.length) throw bad('Offset exceeds image size.');
          return {...meta,offset:a.offset,data:bytes.subarray(a.offset,a.offset+a.length).toString('base64')};
        }
        records.push(meta);
        images.push({data:bytes.toString('base64'),mimeType:'image/png'});
      }
      return {records,images};
    }
  }
}
