import path from 'node:path';
import {createHash} from 'node:crypto';
import {lstat, open, readdir, realpath} from 'node:fs/promises';
import sharp from 'sharp';
import {historyFolder, historyAttachments} from '../services/history-assets.js';
import {assertNoSecretMaterial, storeError} from '../services/file-store-utils.js';
import {validateComposition} from '../image-tools/composition-geometry.js';

export const sha = bytes => createHash('sha256').update(bytes).digest('hex');
export const hash = data => sha(JSON.stringify(data));
export function requireHistory(ok,type='history_changed') {
  if (!ok) throw storeError(type==='history_not_found' ? 404 : 409,type,type);
}
const text = value => typeof value==='string' ? value : '';
const number = value => Number.isFinite(value) ? value : null;
const MiB = 1024*1024;
export const validId = /^(?!(?:con|prn|aux|nul|(?:com|lpt)[0-9])$)[A-Za-z0-9_-]{1,96}$/i;

// Enumeration also accounts for unreadable records. Calling listGenerations
// here would create a directory on first review and omit damaged sidecars.
async function statLocal(file,directory=false) {
  const stat = await lstat(file,{bigint:true}).catch(error=>{
    if (error.code !== 'ENOENT') requireHistory(false,'unsafe_media_path');
  });
  if (!stat) return null;
  requireHistory((directory ? stat.isDirectory() : stat.isFile() && stat.nlink===1n) &&
    !path.relative(file,await realpath(file)), 'unsafe_media_path');
  return stat;
}

export async function indexHistory({rootDir}) {
  const index = new Map();
  requireHistory(path.isAbsolute(rootDir),'unsafe_media_root');
  const root = path.join(rootDir,'data','generations');
  for (const folder of [rootDir,path.dirname(root),root]) if (!await statLocal(folder,true)) return index;
  for (const date of await readdir(root)) {
    if (!/^\d{4}-\d\d-\d\d$/.test(date)) continue;
    const folder = path.join(root,date);
    requireHistory(await statLocal(folder,true),'unsafe_media_path');
    for (const file of await readdir(folder)) {
      const id = file.slice(0,-5);
      if (!file.endsWith('.json') || !validId.test(id)) continue;
      requireHistory(!index.has(id),'ambiguous_history');
      index.set(id,path.join(folder,file));
    }
  }
  return index;
}

async function readLocal(file,max,optional=false) {
  const stat = await statLocal(file);
  if (!stat && optional) return null;
  requireHistory(stat,'history_asset_missing');
  requireHistory(stat.size>0 && stat.size<=max,'media_size');
  const handle = await open(file,'r');
  try {
    const matches = current => ['dev','ino','size','nlink','ctimeNs'].every(key=>stat[key]===current[key]);
    requireHistory(matches(await handle.stat({bigint:true})));
    const bytes = await handle.readFile();
    requireHistory(bytes.length===Number(stat.size) && matches(await handle.stat({bigint:true})));
    return bytes;
  } finally { await handle.close(); }
}

function roleName(suffix) {
  const key = suffix.slice(1,-4);
  if (key.startsWith('reference-')) return 'reference'+(Number(key.slice(10))-1);
  if (key.startsWith('variant-')) return 'variant'+Number(key.slice(8));
  return key;
}

export async function record(ctx,id,index) {
  const sidecar = (index ?? await indexHistory(ctx)).get(id);
  requireHistory(sidecar,'history_not_found');
  const raw = await readLocal(sidecar,8*MiB);
  let row;
  try { row=JSON.parse(raw); } catch { requireHistory(false,'history_mismatch'); }
  requireHistory(row?.generation_id===id,'history_mismatch');
  for (const arr of [row.reference_assets,row.image_operation?.variants])
    requireHistory(arr==null || Array.isArray(arr) && arr.length<=64,'invalid_media');
  const folder = await historyFolder(ctx.rootDir,path.dirname(sidecar),row)
    .catch(()=>requireHistory(false,'unowned_history_asset'));
  const files = new Map([['result',path.join(folder,id+'.png')],['record',sidecar],
    ['payload',path.join(folder,id+'.payload.json')]]);
  const owned = (stored,suffix) => {
    const file = path.join(folder,id+suffix);
    requireHistory(stored===path.relative(ctx.rootDir,file).split(path.sep).join('/'),'unowned_history_asset');
    return file;
  };
  if (row.output?.sidecar_filename!=null) owned(row.output.sidecar_filename,'.json');
  if (row.output?.image_filename!=null) owned(row.output.image_filename,'.png');
  for (const [stored,suffix] of historyAttachments(row)) files.set(roleName(suffix),owned(stored,suffix));
  const g = row.generation ?? {};
  const summary = {id,created_at:text(row.created_at),model:text(g.model),mode:text(g.mode),
    width:number(g.width),height:number(g.height),seed:number(g.seed),
    preset:{id:text(row.preset?.id),name:text(row.preset?.name)},record_revision:sha(raw),
    image_available:Boolean(await statLocal(files.get('result')))};
  assertNoSecretMaterial(summary,'history');
  return {row,summary,files};
}

export async function listing({offset=0,limit=50,order='oldest-first',expected_snapshot},ctx) {
  const index = await indexHistory(ctx);
  const rows = [];
  let skipped_count=0;
  for (const id of index.keys()) {
    try { rows.push((await record(ctx,id,index)).summary); }
    catch { skipped_count++; }
  }
  rows.sort((a,b)=>a.created_at.localeCompare(b.created_at)||a.id.localeCompare(b.id));
  if (order==='newest-first') rows.reverse();
  const snapshot = hash(rows);
  requireHistory(expected_snapshot===undefined || expected_snapshot===snapshot);
  const items = rows.slice(offset,offset+limit);
  const next = offset+items.length;
  return {items,total:rows.length,offset,snapshot,next_offset:next<rows.length?next:null,order,skipped_count};
}

function captions(base,undesired,characters=[]) {
  return {base:text(base),undesired:text(undesired),characters:(characters ?? []).slice(0,32).map(c=>({
    prompt:text(c?.prompt ?? c?.char_caption),undesired:text(c?.uc ?? c?.undesired),enabled:c?.enabled!==false,
  }))};
}

export async function details({id,include_prompts=false},ctx) {
  const {row,summary,files} = await record(ctx,id);
  const g=row.generation ?? {}, op=row.image_operation;
  const result={...summary,steps:number(g.steps),scale:number(g.scale),sampler:text(g.sampler),effort:text(g.effort),
    assets:[...files.keys()].filter(key=>key!=='record' && key!=='payload' && !key.startsWith('request-reference-')),
    operation:op?{tool:text(op.tool),variant:number(op.selected_variant),parent_id:text(op.parent_id)}:null};
  if (op?.tool==='composition' && op.settings?.composition) {
    const {frame:{width,height},transform:{x,y,scale,angle},bindings}=validateComposition(op.settings.composition,op.input_size);
    result.composition={frame:{width,height},transform:{x,y,scale,angle},bindings};
  }
  if (include_prompts) {
    const p=row.raw_payload?.parameters ?? {}, saved=row.internal_preset?.prompt_parts ?? {};
    let cards=g.characterPrompts ?? p.characterPrompts;
    if (!cards?.length) cards=p.v4_prompt?.caption?.char_captions?.map((card,i)=>({
      prompt:card.char_caption,uc:p.v4_negative_prompt?.caption?.char_captions?.[i]?.char_caption,
    }));
    result.final=captions(g.prompt ?? row.raw_payload?.input,g.undesired_prompt ?? p.negative_prompt,cards);
    result.saved=captions(saved.base,saved.undesired,saved.characters);
  }
  assertNoSecretMaterial(result,'history');
  return result;
}

async function inspect(bytes) {
  try {
    const image=sharp(bytes,{limitInputPixels:16_777_216,failOn:'error'});
    const {width,height,pages,format}=await image.metadata();
    requireHistory(format==='png' && width<=16384 && height<=16384 && !(pages>1),'invalid_media_type');
    await image.raw().toBuffer();
    return {width,height,mime:'image/png'};
  } catch { requireHistory(false,'invalid_media_type'); }
}

export async function readImage(entry,{role='result',index=0}) {
  const key=['reference','variant'].includes(role) ? role+index : role;
  const file=entry.files.get(key);
  requireHistory(file && !key.startsWith('request-reference-') && file.endsWith('.png'),'history_asset_missing');
  const bytes=await readLocal(file,64*MiB);
  return {bytes,info:{id:entry.summary.id,role:key,sha256:sha(bytes),size:bytes.length,...await inspect(bytes)}};
}

export async function manifest(entry,deleting=false) {
  if (deleting) requireHistory((entry.row.image_operation?.provider_receipt_files ?? []).length===0,'history_receipt_requires_app');
  else assertNoSecretMaterial(entry.row,'history');
  const files=[];
  let total=0;
  for (const [role,file] of entry.files) {
    const bytes=await readLocal(file,30*MiB,deleting && role!=='record');
    if (!bytes) continue;
    total+=bytes.length;
    if (!deleting) {
      requireHistory(total<=60*MiB,'media_size');
      if (file.endsWith('.png')) await inspect(bytes);
    }
    files.push({role,sha256:sha(bytes),size:bytes.length});
  }
  return {id:entry.summary.id,files:files.length,bytes:total,sha256:hash(files)};
}
