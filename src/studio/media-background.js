import {readdir} from 'node:fs/promises';
import {maskCoverage,MAX_BACKGROUNDS,MAX_MASKS_PER_BACKGROUND} from '../services/background-library.js';
import {normalizePngToRgba,assertMatchingDimensions} from '../services/generation-image-utils.js';
import {check,checkedBytes,digest,imageInfo,input,inspect,maxJson,page,sha} from './media-files.js';

const root=['data','backgrounds'];
const bgId=/^bg_[a-f0-9]{12}$/;
const spotId=/^spot_[a-f0-9]{12}$/;
const view=['background_list','background_read'];
const work=['list_workspace_images','workspace_read'];

function title(name){
  check(typeof name==='string' && name.trim().length>0 && name.trim().length<=80 && !/[\\/:*\u0000-\u001f\u007f]/.test(name.trim()),'invalid_name');
  return name.trim();
}
function summary({id,name,width,height,sha256,masks}){
  check(bgId.test(id) && Array.isArray(masks) && masks.every(m=>spotId.test(m.id)),'invalid_background');
  return {id,name,width,height,sha256,masks:masks.map(({id,name,coverage})=>({id,name,coverage}))};
}
async function list(ctx){
  const dir=await inspect(ctx.rootDir,root,{folder:true,optional:true});
  if(!dir)return [];
  for(const entry of await readdir(dir.file,{withFileTypes:true})){
    check(!entry.isSymbolicLink(),'unsafe_media_path');
    if(entry.isDirectory())await inspect(ctx.rootDir,[...root,entry.name,'meta.json'],{optional:true,max:maxJson});
  }
  const {items}=await ctx.call('background_list',{});
  return items.map(summary);
}
async function current({id},ctx){
  check(bgId.test(id),'invalid_background');
  const meta=await checkedBytes(ctx.rootDir,[...root,id,'meta.json'],maxJson);
  const {item}=await ctx.call('background_list',{id});
  const result=summary(item);
  const bytes=await checkedBytes(ctx.rootDir,[...root,id,'background.png']);
  check(item.id===id && result.sha256===sha(bytes),'media_changed');
  return {...result,revision_sha256:sha(meta)};
}
async function selected(a,ctx){
  const bg=await current(a,ctx);
  if(a.mask_id!==undefined){
    check(spotId.test(a.mask_id)&&bg.masks.some(m=>m.id===a.mask_id),'mask_not_found');
    await inspect(ctx.rootDir,[...root,a.id,'masks',a.mask_id+'.png']);
  }
  const request={id:a.id,...(a.mask_id?{mask_id:a.mask_id}:{})};
  const result=await ctx.call('background_read',request);
  const bytes=Buffer.from(result.images[0].data,'base64');
  const info=await imageInfo(bytes);
  check(a.mask_id||info.sha256===bg.sha256,'media_changed');
  return {bytes,review:{...request,...info,revision_sha256:bg.revision_sha256}};
}
async function removal(a,ctx){
  const item=await current(a,ctx);
  const parts=[...root,item.id];
  const folder=await inspect(ctx.rootDir,parts,{folder:true});
  const masks=await inspect(ctx.rootDir,[...parts,'masks'],{folder:true,optional:true});
  const expected=item.masks.map(m=>m.id+'.png').sort();
  const exact=(names,allowed)=>names.length===allowed.length && names.sort().every((v,i)=>v===allowed[i]);
  check(exact(await readdir(folder.file),masks?['background.png','masks','meta.json']:['background.png','meta.json'])
    && exact(masks?await readdir(masks.file):[],expected),'unowned_background_asset');
  const hashes=[];
  for(const name of expected)hashes.push(digest(await checkedBytes(ctx.rootDir,[...parts,'masks',name])));
  return {item,hashes,irreversible:true};
}
function same(review,fresh){
  check(JSON.stringify(review)===JSON.stringify(fresh),'media_changed');
}
async function prepareSave(a,ctx){
  const name=title(a.name);
  const {bytes,info}=await input(ctx,a.asset);
  const normalized_sha256=sha(normalizePngToRgba(bytes));
  const all=await list(ctx);
  const existing=all.find(b=>b.sha256===normalized_sha256)?.id??null;
  check(existing||all.length<MAX_BACKGROUNDS,'background_library_full');
  const revision=existing?(await current({id:existing},ctx)).revision_sha256:null;
  return {bytes,review:{name,input:info,normalized_sha256,existing,existing_revision:revision}};
}
async function prepareMask(a,ctx){
  const name=title(a.name);
  const bg=await current(a,ctx);
  check(bg.masks.length<MAX_MASKS_PER_BACKGROUND,'background_mask_limit');
  await inspect(ctx.rootDir,[...root,a.id,'masks'],{folder:true,optional:true});
  const {bytes,info}=await input(ctx,a.asset);
  assertMatchingDimensions(bg,info,bg.width,bg.height);
  const coverage=maskCoverage(bytes);
  check(coverage>0,'empty_mask');
  return {bytes,review:{current:bg,name,input:info,coverage}};
}

export const backgrounds=[
  {name:'list_backgrounds',description:'Page saved backgrounds and their named spots with a full inventory snapshot.',
    effect:'read',scope:'shared',requires:['background_list'],run:async(a,ctx)=>page(await list(ctx),a)},
  {name:'get_background',description:'Verify a background PNG and inspect its masks and metadata revision.',
    effect:'read',scope:'shared',requires:view,run:current},
  {name:'save_background',description:'Save a workspace PNG to the shared library without replacing duplicate pixels or changing the active source.',
    effect:'write',scope:'shared',requires:[...work,...view,'background_save'],
    review:async(a,ctx)=>(await prepareSave(a,ctx)).review,
    async execute(a,ctx,review){
      const fresh=await prepareSave(a,ctx);
      same(review,fresh.review);
      // Unlike background_save, this operation must not load a source or checkpoint the editor.
      const {item,duplicate}=await ctx.api('POST','/api/backgrounds',{name:review.name,image_base64:fresh.bytes.toString('base64')},ctx.actor);
      return {item:summary(item),duplicate};
    }},
  {name:'rename_background',description:'Review the current background and rename it.',
    effect:'write',scope:'shared',requires:[...view,'background_rename'],
    review:async(a,ctx)=>({current:await current(a,ctx),name:title(a.name)}),
    async execute(a,ctx,review){
      same(review,{current:await current(a,ctx),name:title(a.name)});
      return summary((await ctx.call('background_rename',{id:a.id,name:review.name})).item);
    }},
  {name:'add_background_mask',description:'Register a matching nonempty PNG as a named spot on the specified background.',
    effect:'write',scope:'shared',requires:[...view,...work,'background_spot_save'],
    review:async(a,ctx)=>(await prepareMask(a,ctx)).review,
    async execute(a,ctx,review){
      const fresh=await prepareMask(a,ctx);
      same(review,fresh.review);
      const {item}=await ctx.api('POST','/api/backgrounds/'+a.id+'/masks',{name:review.name,mask_base64:fresh.bytes.toString('base64')},ctx.actor);
      return summary(item);
    }},
  {name:'remove_background_mask',description:'Permanently remove only the selected spot.',
    effect:'delete',scope:'shared',requires:[...view,'background_delete'],
    async review(a,ctx){
      check(spotId.test(a.mask_id),'mask_not_found');
      return {...(await selected(a,ctx)).review,irreversible:true};
    },
    async execute(a,ctx,review){
      check(spotId.test(a.mask_id),'mask_not_found');
      same(review,{...(await selected(a,ctx)).review,irreversible:true});
      return summary((await ctx.call('background_delete',{id:a.id,mask_id:a.mask_id})).item);
    }},
  {name:'export_background',description:'Export the checked background or spot as a new PNG in the current operator’s workspace.',
    effect:'write',scope:'actor',requires:[...view,'workspace_export'],
    review:async(a,ctx)=>(await selected(a,ctx)).review,
    async execute(a,ctx,review){
      const fresh=await selected(a,ctx);
      same(review,fresh.review);
      const result=await ctx.call('workspace_export',{data:fresh.bytes.toString('base64')});
      check(result.sha256===review.sha256 && result.bytes===review.size,'media_write_mismatch');
      const saved=await checkedBytes(ctx.rootDir,['media-'+sha(ctx.actor),result.name],review.size);
      check(saved.equals(fresh.bytes),'media_write_mismatch');
      return {asset:result.name,size:result.bytes,sha256:result.sha256};
    }},
  {name:'delete_background',description:'Delete one reviewed background and its known spots. Extra files prevent deletion.',
    effect:'delete',scope:'shared',requires:[...view,'background_delete'],review:removal,
    async execute(a,ctx,review){
      same(review,await removal(a,ctx));
      const {id,deleted}=await ctx.call('background_delete',{id:a.id});
      return {id,deleted};
    }},
];
