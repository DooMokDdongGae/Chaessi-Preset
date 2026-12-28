import { readdir } from 'node:fs/promises';
import { normalizeWildcard } from '../services/wildcard-store.js';
import { wildcardDefinitionHash } from '../services/wildcard-sequence-state.js';
import { resolveGenerationPrompts } from '../services/generation-prompt-resolver.js';
import { createDefaultPreset } from '../state/preset-schema.js';
import { check, displayName, folder, hash, identifier, page, record } from './reader-files.js';

// Calling the live store's ready() can settle an unfinished History write.
// A preview instead reads the persisted cursor and never acquires a lease.
async function cursors(ctx) {
  const state = (await record(await folder(ctx,'wildcard-sequence'),'state.json',true,Infinity))?.data;
  if (!state) return {};
  check(state.schema === 'chaessi-wildcard-sequence/v1' && state.cursors &&
    typeof state.cursors === 'object' && !Array.isArray(state.cursors),'invalid_record');
  check(!state.pending,'wildcard_sequence_busy');
  return state.cursors;
}

function sequence(item, cursor) {
  let next_index = 0;
  if (cursor !== undefined) {
    check(cursor && Array.isArray(cursor.entries) && cursor.entries.every(s=>typeof s==='string') &&
      Number.isSafeInteger(cursor.next_index) && cursor.next_index >= 0 && cursor.next_index < cursor.entries.length &&
      Number.isSafeInteger(cursor.revision) && cursor.revision >= 0,'invalid_record');
    // Surviving choices keep their place even after an external reorder.
    const indices = new Map(item.entries.map((text,index)=>[text,index]));
    const order = cursor.entries.slice(cursor.next_index).concat(cursor.entries.slice(0,cursor.next_index));
    const next = order.find(text=>indices.has(text));
    next_index = indices.get(next) ?? 0;
  }
  return {next_index,revision:cursor?.revision ?? 0,definition_hash:wildcardDefinitionHash(item)};
}

async function catalog(ctx) {
  const positions = await cursors(ctx);
  const dir = await folder(ctx,'wildcards');
  if (!dir) return [];
  const keys = new Set(), rows = [];
  for (const entry of await readdir(dir,{withFileTypes:true})) {
    check(!entry.isSymbolicLink(),'invalid_path');
    if (!entry.isDirectory()) continue;
    const id = identifier(entry.name);
    const location = await folder(ctx,'wildcards',id);
    const {data,sha256} = await record(location,'wildcard.json');
    check(data.schema === 'chaessi-wildcard/v1' && data.id === id && Array.isArray(data.entries),'invalid_record');
    const normalized = normalizeWildcard({...data,selection_mode:data.selection_mode ?? 'random'});
    check(data.key === normalized.key && !keys.has(data.key) && data.entries.length === normalized.entries.length &&
      data.entries.every((s,i)=>s===normalized.entries[i]),'invalid_record');
    keys.add(data.key);
    const item = {id,source_sha256:sha256,...normalized};
    item.sequence = sequence(item,Object.hasOwn(positions,id) ? positions[id] : undefined);
    rows.push({item,data,location});
  }
  return rows.sort((a,b)=>a.item.key.localeCompare(b.item.key));
}

function lookup(rows,id) {
  identifier(id);
  const found = rows.find(row=>row.item.id===id);
  check(found,'not_found');
  return found;
}

function summary({item}) {
  const {id,key,name,selection_mode,entries,sequence} = item;
  const fields = {id,key,name,selection_mode,count:entries.length};
  if (selection_mode==='sequential') fields.sequence = sequence;
  return fields;
}

async function list(args,ctx) {
  const query = (args.query ?? '').toLowerCase();
  return page((await catalog(ctx)).map(summary).filter(row=>
    row.key.toLowerCase().includes(query) || row.name.toLowerCase().includes(query)),args);
}
async function get(args,ctx) {
  const row = lookup(await catalog(ctx),args.id), header = summary(row);
  return {...header,...page(row.item.entries,args,header)};
}
async function preview({text},ctx) {
  const choices = [];
  const source = createDefaultPreset({prompt_parts:{base:text}});
  const resolved = resolveGenerationPrompts(source,(await catalog(ctx)).map(row=>row.item),undefined,
    {sequentialChoices:choices});
  return {text:resolved.prompt_parts.base,sequential:choices.map(({id,key,index})=>({id,key,index})),consumed:false};
}

const known = new Set(['schema','id','name','key','selection_mode','entries','created_at','updated_at']);
async function plan(operation,args,ctx) {
  const rows = await catalog(ctx);
  const row = operation==='create' ? null : lookup(rows,args.id);
  const item = row?.item;
  const review = {operation,kind:'wildcard',id:item?.id ?? null,before_sha256:item ? hash(item) : null,
    source_sha256:item?.source_sha256 ?? null};
  if (operation==='delete') {
    const files = await readdir(row.location);
    check(files.length===1 && files[0]==='wildcard.json','unexpected_file');
    return {review:{...review,fields:['record'],after_sha256:null,key:item.key,count:item.entries.length,
      files:1,revisions:0,thumbnails:0,contents_sha256:hash([['wildcard.json',item.source_sha256]])}};
  }
  if (operation==='reset') {
    check(item.selection_mode==='sequential');
    const next = {next_index:0,revision:item.sequence.revision+1};
    return {review:{...review,fields:Object.keys(next),after_sha256:hash(next),
      key:item.key,current_index:item.sequence.next_index,next_index:0}};
  }
  const fields = Object.keys(args).filter(k=>k!=='id');
  check(fields.length>0);
  if (item) {
    check(Object.keys(row.data).every(k=>known.has(k)),'invalid_record');
    check(typeof row.data.updated_at==='string' && !!row.data.updated_at,'invalid_record');
  }
  if (args.name !== undefined) displayName(args.name);
  if (args.entries) check(args.entries.every(entry=>entry.length>0 && entry.length<=65536),'invalid_wildcard_entries');
  const next = normalizeWildcard({selection_mode:'sequential',...item,...args});
  check(!rows.some(r=>r.item.id!==item?.id && r.item.key===next.key),'wildcard_key_exists');
  return {next,updated_at:row?.data.updated_at,review:{...review,fields,after_sha256:hash(next),
    key:next.key,selection_mode:next.selection_mode,previous_count:item?.entries.length ?? 0,count:next.entries.length}};
}

function mutation(name,operation,action,description) {
  return {name,description,effect:operation==='delete'?'delete':'write',
    requires:[operation==='create'?'library_list':'library_get',action],
    review:async (args,ctx)=>(await plan(operation,args,ctx)).review,
    async execute(args,ctx,review) {
      const fresh = await plan(operation,args,ctx);
      check(hash(fresh.review)===hash(review),'snapshot_changed');
      if (operation==='delete') {
        const {result} = await ctx.call(action,{kind:'wildcard',id:args.id});
        return result;
      }
      if (operation==='reset') {
        const {wildcard} = await ctx.call(action,{id:args.id});
        return {id:args.id,next_index:wildcard.sequence.next_index,revision:wildcard.sequence.revision};
      }
      const save = {kind:'wildcard',data:fresh.next};
      if (operation==='update') Object.assign(save,{id:args.id,updated_at:fresh.updated_at});
      const {wildcard} = await ctx.call(action,save);
      return {id:wildcard.id,saved:true,count:wildcard.entries.length,definition_sha256:wildcardDefinitionHash(wildcard)};
    }};
}

export const wildcardOperations = [
  {name:'list_wildcards',description:'Search wildcard keys and names with stable pages and sequential positions.',effect:'read',requires:['library_list'],run:list},
  {name:'get_wildcard',description:'Read an ordered page of wildcard entries without moving the cursor.',effect:'read',requires:['library_get'],run:get},
  {name:'preview_wildcards',description:'Resolve random blocks and wildcard references locally without advancing sequential choices.',effect:'read',requires:['wildcard_preview'],run:preview},
  mutation('create_wildcard','create','library_create','Create a normalized wildcard. Defaults to sequential selection.'),
  mutation('update_wildcard','update','library_update','Edit the name, entries or selection mode without changing the reference key.'),
  mutation('reset_wildcard_sequence','reset','wildcard_reset','Reset a sequential wildcard to its first choice.'),
  mutation('delete_wildcard','delete','library_delete','Remove a single wildcard definition. Keep prompt references and past records.'),
];
