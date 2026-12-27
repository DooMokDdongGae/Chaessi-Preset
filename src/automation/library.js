import {actorFolder} from '../../mcp/actor.mjs';
import {sampleWildcard} from '../ui/wildcard-controller.js';
import path from 'node:path';
import {mkdir, readFile, realpath} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
import {exportHistory} from '../../electron/history-export.mjs';
import {sortPresets, SORT_MODES} from '../state/preset-sorting.js';
import {storeError, sanitizeStoreId} from '../services/file-store-utils.js';
import {presetData, markSaved} from './editor.js';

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
const writable = {
  kind:saved, name:str, index:{type:'integer',minimum:0,description:'Character index, zero based.'},
  data:{type:'object',description:'Complete record or prompt/undesired, params, character category/subCategory. Wildcard requires key and entries or text. Defaults to sequential on creation.'},
  from_workspace:{...bool,description:'Use current editor as base. Defaults true when data omitted.'},
  thumbnail:{type:'object',properties:{data:str,mimeType:one(['image/png','image/webp','image/jpeg'])},required:['data','mimeType'],additionalProperties:false},
};
export const libraryTools = {
  library_list:['Search shared records by name, id or summary, filter by exact fields and page with offset/limit. Use history ids for original images.','read',
    {kind,query:str,filter:{type:'object'},sort:one(SORT_MODES),offset:{type:'integer',minimum:0},limit:{type:'integer',minimum:1}},['kind']],
  library_get:['Read a saved record, or a full preset revision. History includes actual prompts, settings, payload and metadata.','read',{kind,id,revision_id:id},['kind','id']],
  library_revisions:['List full preset save history.','read',{id},['id']],
  library_thumbnail:['Return the saved thumbnail at original quality.','read',{kind:one(['preset','character']),id},['kind','id']],
  library_create:['Save a new shared preset or wildcard. Ignores embedded ids. Omit data to use the current editor.','write',writable,['kind']],
  library_update:['Replace a shared record. Supply updated_at from the last read to guard against overwrites.','write',{...writable,id,updated_at:str},['kind','id','updated_at']],
  library_delete:['Delete one shared record by kind and id, including associated files.','delete',{kind,id},['kind','id']],
  category_list:['List character categories and subcategories.','read',{}],
  category_add:['Create a category, or a subcategory when parent is supplied.','write',{name:str,parent:str},['name']],
  wildcard_preview:['Sample an entry without advancing the sequence. Set export_text for the UTF-8 text used by the app export.','read',{id,export_text:bool},['id']],
  wildcard_reset:['Reset sequential selection for a saved wildcard.','write',{id},['id']],
  history_images:['Return selected original PNGs in order. For large transfers use one id at a time or history_chunk.','read',{ids,asset:one(['image','source','mask','generationMask'])},['ids']],
  history_chunk:['Read a byte range of one original PNG as base64, with total size and SHA256. Offset is in bytes.','read',
    {id,asset:one(['image','source','mask','generationMask']),offset:{type:'integer',minimum:0},length:{type:'integer',minimum:1}},['id','offset','length']],
  history_export:['Save selected (ids) or all (all=true) PNGs without overwrite to the app export folder.','write',{ids,all:bool}],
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

async function saveRecord(a,ctx,route,update) {
  const {kind} = a;
  const useWorkspace = a.from_workspace ?? !a.data;
  if (kind === 'wildcard' && !a.data) throw bad('Provide wildcard data.');
  const record = {...(useWorkspace && kind !== 'wildcard' ? presetData(ctx.ws,kind,a.index) : {}),...a.data};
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
  if (kind === 'preset' && useWorkspace) markSaved(ctx.ws,result.preset);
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
      const q = a.query?.toLowerCase();
      const found = items.filter(item => (!q || JSON.stringify(item).toLowerCase().includes(q)) &&
        Object.entries(a.filter || {}).every(([field,value]) => Object.hasOwn(item,field) && item[field] === value));
      const ordered = a.sort ? sortPresets(found,a.sort) : found;
      const start = a.offset ?? 0;
      const page = ordered.slice(start,start+(a.limit ?? 50));
      return {total:found.length,items:page,next_offset:start+page.length < found.length ? start+page.length : null};
    }
    case 'library_get':
      if (a.revision_id && a.kind !== 'preset') throw bad('Only full presets have revisions.');
      return api('GET',route+'/'+key+(a.revision_id ? '/revisions/'+sanitizeStoreId(a.revision_id) : ''));
    case 'library_revisions': return api('GET','/api/presets/'+key+'/revisions');
    case 'library_thumbnail': return readThumbnail(ctx,a.kind,key,route);
    case 'library_create':
    case 'library_update': return saveRecord(a,ctx,route,name === 'library_update');
    case 'library_delete': return api('DELETE',route+'/'+key);
    case 'category_list': return api('GET','/api/character-preset-categories');
    case 'category_add': return api('POST','/api/character-preset-categories'+(a.parent ? '/subcategories':''),{category:a.parent,name:a.name});
    case 'wildcard_preview': {
      const {wildcard:w} = await api('GET','/api/wildcards/'+key);
      const sample = sampleWildcard(w.entries,w.selection_mode,w.sequence?.next_index ?? 0);
      return {sample,...(a.export_text ? {text:w.entries.join('\n')} : {})};
    }
    case 'wildcard_reset': return api('POST','/api/wildcards/'+key+'/reset',{});
    case 'history_delete': return api('POST','/api/generations/delete-batch',{ids:a.ids});
    case 'history_export': {
      if (!!a.all === !!a.ids) throw bad('Specify ids or all=true.');
      const selected = a.ids || (await ctx.generationStore.listGenerations()).map(item => item.id);
      const folder = actorFolder(actor);
      const parent = path.join(path.dirname(ctx.rootDir),path.basename(ctx.rootDir)+' Exports');
      const target = path.join(parent,folder);
      if (!selected.length) return {saved:0,failed:0};
      await mkdir(parent,{recursive:true});
      if (path.relative(parent,await realpath(parent))) throw bad('Unsafe export root.');
      await mkdir(target,{recursive:true});
      if (path.relative(target,await realpath(target))) throw bad('Unsafe destination.');
      return {...await exportHistory(ctx.rootDir,target,selected),folder:path.basename(parent)+'/'+folder};
    }
    case 'history_chunk':
    case 'history_images': {
      const records = [], images = [];
      for (const recordId of a.ids || [key]) {
        const assets = await ctx.generationStore.readGenerationAssets(recordId);
        const bytes = assets[a.asset ?? 'image'];
        if (!Buffer.isBuffer(bytes)) throw storeError(404,'missing_asset','Requested image unavailable.');
        const meta = {id:recordId,bytes:bytes.length,sha256:digest(bytes)};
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
