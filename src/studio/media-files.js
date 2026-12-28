import path from 'node:path';
import {createHash} from 'node:crypto';
import {lstat,open,realpath} from 'node:fs/promises';
import sharp from 'sharp';
import {storeError} from '../services/file-store-utils.js';
import {detectImageMimeFromBytes} from '../ui/image-intake.js';

export const sha = bytes=>createHash('sha256').update(bytes).digest('hex');
export const digest = bytes=>({sha256:sha(bytes),size:bytes.length});
export const maxImage = 30*1024*1024;
export const maxJson = 1024*1024;
export const pixels = 4194304;
export function check(valid,type='invalid_media'){
  if(!valid)throw storeError(400,type,'Invalid or changed media. Check the selection and review it again.');
}
export function page(items,{offset=0,limit=50}){
  return {items:items.slice(offset,offset+limit),total:items.length,offset,snapshot:sha(JSON.stringify(items))};
}

// Only app-owned metadata and the actor's JSON need a direct file read.
// Validate each component, including a missing final component's parent.
export async function inspect(root,parts,{folder=false,optional=false,max=maxImage}={}){
  check(path.isAbsolute(root),'unsafe_media_root');
  let file=path.resolve(root);
  for(let i=-1;i<parts.length;i++){
    if(i>=0){
      check(/^[a-z0-9_-]+(?:\.[a-z0-9_-]+)*$/i.test(parts[i]),'unsafe_media_path');
      file=path.join(file,parts[i]);
    }
    const stat=await lstat(file,{bigint:true}).catch(error=>{
      if(optional && error.code==='ENOENT')return null;
      check(false,'media_unavailable');
    });
    if(!stat)return null;
    const dir=i<parts.length-1||folder;
    check(!stat.isSymbolicLink() && (dir?stat.isDirectory():stat.isFile() && stat.nlink===1n)
      && path.relative(file,await realpath(file))==='','unsafe_media_path');
    if(!dir)check(stat.size>0n && stat.size<=max,'media_size');
    if(i===parts.length-1)return {file,stat};
  }
}
export async function checkedBytes(root,parts,max){
  const {file,stat}=await inspect(root,parts,{max});
  const handle=await open(file,'r');
  try{
    async function unchanged(){
      const now=await handle.stat({bigint:true});
      check(now.isFile() && now.nlink===1n && ['ino','dev','size','ctimeNs'].every(k=>stat[k]===now[k]),'media_changed');
    }
    await unchanged();
    const bytes=Buffer.alloc(Number(stat.size));
    for(let pos=0;pos<bytes.length;){
      const {bytesRead}=await handle.read(bytes,pos,bytes.length-pos,pos);
      check(bytesRead,'media_changed');
      pos+=bytesRead;
    }
    await unchanged();
    return bytes;
  }finally{await handle.close();}
}

const base = /^(?!(?:con|prn|aux|nul|(?:com|lpt)[0-9])$)[A-Za-z0-9_-]{1,96}$/i;
const validImage = s=>/^[A-Za-z0-9_-]{1,96}\.(png|webp|jpg|jpeg)$/.test(s)&&base.test(s.split('.')[0]);
export async function jsonAsset(ctx,name){
  check(typeof name==='string' && name.endsWith('.json') && base.test(name.slice(0,-5)),'invalid_asset');
  return checkedBytes(ctx.rootDir,['media-'+sha(ctx.actor),name],maxJson);
}

export async function workspace(args,ctx){
  const entries=[];
  let offset=0;
  for(;;){
    const {items,total}=await ctx.call('list_workspace_images',{offset,limit:100});
    for(const f of items){
      if(validImage(f.name)||f.mimeType==='application/zip')entries.push({asset:f.name,size:f.bytes});
    }
    offset+=items.length;
    if(!items.length||offset>=total)break;
  }
  return page(entries,args);
}

export async function imageInfo(bytes,extension='png'){
  check(bytes.length>0&&bytes.length<=maxImage,'media_size');
  const mime=detectImageMimeFromBytes(bytes);
  check(mime==='image/'+(extension==='jpg'?'jpeg':extension),'invalid_media_type');
  const source=sharp(bytes,{limitInputPixels:pixels,failOn:'error'});
  const {width,height,pages}=await source.metadata();
  check(width>0 && height>0 && width<=16384 && height<=16384 && width*height<=pixels && !(pages>1));
  await source.raw().toBuffer();
  return {...digest(bytes),width,height,mime};
}

// Resolve legacy names via the same validated inventory as the UI, never as paths.
export async function input(ctx,name,pngOnly=true){
  check(typeof name==='string' && validImage(name) && (!pngOnly||name.endsWith('.png')),'invalid_asset');
  let offset=0;
  for(;;){
    const {items,total}=await ctx.call('list_workspace_images',{offset,limit:100});
    const item=items.find(f=>f.name===name);
    if(item){
      check(item.bytes<=maxImage,'media_size');
      const file=await ctx.call('workspace_read',{file_id:item.file_id});
      const bytes=Buffer.from(file.data,'base64');
      check(file.fileName===name && sha(bytes)===item.sha256,'media_changed');
      return {bytes,info:await imageInfo(bytes,name.split('.')[1])};
    }
    offset+=items.length;
    check(items.length && offset<total,'media_unavailable');
  }
}
