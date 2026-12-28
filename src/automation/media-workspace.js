import path from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {lstat,open,realpath,readdir,mkdir} from 'node:fs/promises';
import sharp from 'sharp';
import {shaOptions} from '../image-tools/image-assets.js';
import {detectImageMimeFromBytes} from '../ui/image-intake.js';
import {crc32,PAIR_FILES,MAX_PAIR_EXPORT_ITEMS} from '../services/background-pair-export.js';
import {storeError} from '../services/file-store-utils.js';

const digest = value => createHash('sha256').update(value).digest('hex');
const types = {'image/png':'png','image/jpeg':'jpg','image/webp':'webp','application/zip':'zip'};
const maxBytes = 64 * 1024 * 1024;
const invalid = () => storeError(400,'invalid_workspace_file','Choose a supported image or an intact app pair ZIP up to 64 MiB.');
const unavailable = () => storeError(404,'workspace_file_unavailable','Reload the workspace list and choose a current file.');
const pngNames = Object.values(PAIR_FILES).filter(name => name.endsWith('.png'));

// Only the app's stored pair format. Never decompress or extract paths to disk.
function pairEntries(bytes) {
  const end = bytes.length - 22;
  if (end < 0 || bytes.readUInt32LE(end) !== 0x06054b50 || bytes.readUInt32LE(end+4) || bytes.readUInt16LE(end+20)) throw invalid();
  const count = bytes.readUInt16LE(end+10), start = bytes.readUInt32LE(end+16);
  if (!count || count > MAX_PAIR_EXPORT_ITEMS * 6 + 1 || count !== bytes.readUInt16LE(end+8) || start + bytes.readUInt32LE(end+12) !== end) throw invalid();
  const files = new Map(), groups = new Set();
  let local = 0, central = start;
  for (let i=0; i<count; i++) {
    if (local+30>start || central+46>end || bytes.readUInt32LE(local)!==0x04034b50 || bytes.readUInt32LE(central)!==0x02014b50 ||
        bytes.readUInt32LE(central+42)!==local || bytes.readUInt32LE(local+6)!==0x0800 ||
        bytes.readUInt16LE(local+28) || bytes.readUInt32LE(central+30) || bytes.readUInt16LE(central+34) ||
        !bytes.subarray(local+4,local+30).equals(bytes.subarray(central+6,central+32))) throw invalid();
    const size = bytes.readUInt32LE(local+18), n = bytes.readUInt16LE(local+26);
    const offset = local+30+n;
    if (size!==bytes.readUInt32LE(local+22) || offset+size>start || central+46+n>end ||
        !bytes.subarray(local+30,offset).equals(bytes.subarray(central+46,central+46+n))) throw invalid();
    const name = bytes.toString('utf8',local+30,offset), data = bytes.subarray(offset,offset+size);
    const prefix = name.slice(0,name.lastIndexOf('/')+1), base = name.slice(prefix.length);
    if ((prefix && !/^[A-Za-z0-9_-]{1,128}\/$/.test(prefix)) || files.has(name) || crc32(data)!==bytes.readUInt32LE(local+14)) throw invalid();
    if (name!==PAIR_FILES.readme) {
      groups.add(prefix);
      if (base!==PAIR_FILES.info && (!pngNames.includes(base) || detectImageMimeFromBytes(data)!=='image/png')) throw invalid();
    }
    files.set(name,data);
    local=offset+size;
    central+=46+n;
  }
  if (local!==start || central!==end || !groups.size || groups.size>MAX_PAIR_EXPORT_ITEMS || !files.has(PAIR_FILES.readme)) throw invalid();
  for (const prefix of groups) {
    if (![PAIR_FILES.background,PAIR_FILES.result,PAIR_FILES.info].every(name=>files.has(prefix+name))) throw invalid();
    try {
      const info = files.get(prefix+PAIR_FILES.info);
      if (info.length>1024*1024 || JSON.parse(info.toString()).kind!=='chaessi-background-pair') throw invalid();
    } catch { throw invalid(); }
  }
  return new Map([...files].filter(([name])=>name.endsWith('.png')));
}

async function describe(bytes) {
  if (!bytes.length || bytes.length>maxBytes) throw invalid();
  const mimeType = detectImageMimeFromBytes(bytes);
  if (!mimeType) return {mimeType:'application/zip',parts:pairEntries(bytes)};
  try { await sharp(bytes,shaOptions).metadata(); } catch { throw invalid(); }
  return {mimeType};
}

async function directory({rootDir,actor},create) {
  const root = await realpath(rootDir);
  const dir = path.join(root,'media-'+digest(actor));
  if (create) await mkdir(dir,{mode:0o700}).catch(error=>{if(error.code!=='EEXIST')throw unavailable();});
  const stat = await lstat(dir).catch(error=>{if(error.code!=='ENOENT')throw unavailable();});
  if (!stat && !create) return null;
  if (!stat?.isDirectory() || stat.isSymbolicLink() || await realpath(dir)!==dir) throw unavailable();
  return dir;
}

// A name hint avoids opening every unrelated file on repeated range reads.
const hint = (actor,name) => digest(JSON.stringify([actor,name])).slice(0,20);
function item(actor,name,bytes,{mimeType,parts}) {
  const sha256 = digest(bytes);
  return {name,mimeType,bytes:bytes.length,sha256,file_id:hint(actor,name)+sha256.slice(0,44),
    ...(parts ? {entries:[...parts.keys()]} : {})};
}

// Resolve IDs against direct children. Nothing supplied by the caller becomes a path.
async function* scan(ctx,fileId) {
  const dir = await directory(ctx,false);
  if (!dir) return;
  const names = (await readdir(dir)).filter(n=>/\.(png|jpe?g|webp|zip)$/i.test(n)).sort();
  for (const name of names) {
    if (fileId && !fileId.startsWith(hint(ctx.actor,name))) continue;
    const file = path.join(dir,name);
    let handle;
    try {
      const before = await lstat(file,{bigint:true});
      if (!before.isFile() || before.nlink!==1n || before.size>maxBytes || await realpath(file)!==file) continue;
      handle = await open(file,'r');
      const stat = await handle.stat({bigint:true});
      if (stat.dev!==before.dev || stat.ino!==before.ino || stat.nlink!==1n || stat.size!==before.size) continue;
      const bytes = await handle.readFile();
      const after = await handle.stat({bigint:true});
      if (BigInt(bytes.length)!==stat.size || after.nlink!==1n || after.ctimeNs!==stat.ctimeNs) continue;
      const meta = await describe(bytes);
      if (name.toLowerCase().replace(/\.jpeg$/,'.jpg').endsWith('.'+types[meta.mimeType])) {
        yield {info:item(ctx.actor,name,bytes,meta),bytes,parts:meta.parts};
      }
    } catch (error) {
      if (!['ENOENT','EPERM','EACCES','EBUSY'].includes(error.code) && error.type!=='invalid_workspace_file' && error.code!=='invalid_workspace_file') throw unavailable();
    } finally { await handle?.close(); }
  }
}

export async function listMedia(ctx,{offset=0,limit=50}) {
  let total=0;
  const items=[];
  for await (const {info} of scan(ctx)) {
    if (total++>=offset && items.length<limit) items.push(info);
  }
  return {items,total};
}

export async function readMedia(ctx,{file_id,entry},allowZip=false) {
  for await (const {info,bytes,parts} of scan(ctx,file_id)) {
    if (info.file_id!==file_id) continue;
    if (entry!==undefined) {
      if (!parts?.has(entry)) throw unavailable();
      return {bytes:parts.get(entry),name:entry,mimeType:'image/png'};
    }
    if (parts && !allowZip) throw storeError(400,'entry_required','Choose an entry from the pair ZIP.');
    return {bytes,name:info.name,mimeType:info.mimeType};
  }
  throw unavailable();
}

export async function saveMedia(ctx,bytes) {
  const meta = await describe(bytes);
  const name = randomUUID()+'.'+types[meta.mimeType];
  const dir = await directory(ctx,true);
  try {
    const handle = await open(path.join(dir,name),'wx',0o600);
    try { await handle.writeFile(bytes); } finally { await handle.close(); }
  } catch { throw storeError(500,'workspace_write_failed','Could not save the workspace file.'); }
  return item(ctx.actor,name,bytes,meta);
}
