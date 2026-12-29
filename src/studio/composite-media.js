import sharp from 'sharp';
import {isDeepStrictEqual} from 'node:util';
import {lstat,realpath} from 'node:fs/promises';
import path from 'node:path';
import {listMedia,readMedia,saveMedia} from '../automation/media-workspace.js';
import {previewPng} from '../automation/media-preview.js';
import {hash,legacyResult} from '../composite/pixels.js';
import {maskCoverage} from '../services/background-library.js';
import {storeError} from '../services/file-store-utils.js';
import {assertMaskHasPaintedPixels,assertMatchingDimensions} from '../services/generation-image-utils.js';
import {createInpaintGenerationMask} from '../services/inpaint-composite-utils.js';
import {editCanvas} from '../image-tools/image-assets.js';
import {inspectPixelPng,snapPixels,scaleNearest,pixelGeometry} from '../image-tools/pixel-snap-core.js';
import {SOURCE_PIXEL_LIMIT} from '../image-tools/composition-geometry.js';
import {buildToolPlan} from '../image-tools/plan.js';
import {saveImageOperation} from '../image-tools/store.js';

export function check(ok,type='invalid_media') {
  if(!ok) throw storeError(type==='snapshot_changed'||type==='review_changed'?409:400,type,type);
}

const pngName=/^(?!(?:con|prn|aux|nul|(?:com|lpt)[0-9])\.)[a-z0-9_-]{1,96}\.png$/i;
const digest=bytes=>({sha256:hash(bytes),size:bytes.length});
export const encode=({data,width,height},channels=4)=>sharp(data,{raw:{width,height,channels}}).png().toBuffer();

function describe(bytes) {
  const {width,height}=inspectPixelPng(bytes);
  check(width*height<=SOURCE_PIXEL_LIMIT,'media_size');
  return {...digest(bytes),width,height,mime:'image/png'};
}

// Resolve the approved name to a content-bound ID. File arguments never
// become paths. The common workspace store rechecks ownership on read.
export async function inputs(ctx,...names) {
  check(names.every(n=>typeof n==='string'&&pngName.test(n)&&n.endsWith('.png')),'invalid_media_type');
  const {items}=await listMedia(ctx,{limit:Number.MAX_SAFE_INTEGER});
  const byName=new Map(items.map(item=>[item.name,item]));
  return Promise.all(names.map(async name=>{
    const item=byName.get(name);
    check(item?.mimeType==='image/png','not_found');
    check(item.bytes<=30*1024*1024,'media_size');
    const {bytes}=await readMedia(ctx,item);
    const info=describe(bytes);
    // Validate all compressed pixels before passing data to mask decoders.
    const data=await sharp(bytes,{limitInputPixels:SOURCE_PIXEL_LIMIT,failOn:'error'})
      .toColourspace('srgb').ensureAlpha().raw().toBuffer();
    return {bytes,info,data,width:info.width,height:info.height};
  }));
}

export async function writePng(ctx,bytes) {
  const file=await saveMedia(ctx,bytes);
  return {asset:file.name,size:file.bytes,sha256:file.sha256};
}

// Bind the final bytes to the exact summary. Even a file replacement between
// the engine's last recheck and the local read cannot change what is stored.
export function reviewed(name,description,requires,prepare,save,scope='actor') {
  return {name,description,requires,scope,effect:'write',
    review:async(args,ctx)=>(await prepare(args,ctx)).summary,
    async execute(args,ctx,review) {
      const ready=await prepare(args,ctx);
      check(isDeepStrictEqual(ready.summary,review),'review_changed');
      return save?save(ctx,ready):writePng(ctx,ready.bytes);
    },
  };
}

export function pixelOutput(image,options,limit=16_777_216) {
  const {output}=pixelGeometry(image.width,image.height,options);
  check(output.width*output.height<=limit,'media_size');
  const snapped=snapPixels(image,options);
  return encode(scaleNearest(snapped,snapped.settings.scale));
}

async function localEdit({asset,edit},ctx) {
  const [image]=await inputs(ctx,asset);
  const {kind,...options}=edit;
  let bytes;
  if(kind==='canvas') {
    check(options.crop||options.resize,'invalid_input');
    for(const size of [options.crop,options.resize]) {
      if(size) check(size.width*size.height<=SOURCE_PIXEL_LIMIT,'media_size');
    }
    bytes=await editCanvas(image.bytes,options);
  } else {
    check(kind==='pixel-snap','invalid_input');
    bytes=await pixelOutput(image,options,SOURCE_PIXEL_LIMIT);
  }
  return {source:image.bytes,bytes,summary:{
    input:image.info,operation:structuredClone(edit),edited_pixels:describe(bytes),cost:0,
  }};
}

async function historyEdit(ctx,{source,summary,bytes}) {
  const {kind,...options}=summary.operation;
  const settings=kind==='canvas'?{edit_summary:options}:options;
  const plan=await buildToolPlan({tool:kind,source,settings:{...settings,edited_png:bytes.toString('base64')}});
  check(plan.cost.kind==='local'&&plan.cost.anlas===0&&!plan.endpoint,'invalid_input');
  // Verify existing parents without creating folders during review.
  let dir=ctx.rootDir;
  for(const part of ['','data','generations',new Date().toISOString().slice(0,10)]) {
    dir=path.resolve(dir,part);
    const stat=await lstat(dir).catch(e=>{if(e.code!=='ENOENT')throw e;});
    if(!stat) break;
    check(stat.isDirectory()&&!stat.isSymbolicLink()&&path.relative(dir,await realpath(dir))==='','unsafe_media_path');
  }
  const {id}=await saveImageOperation(ctx.rootDir,{plan,variants:[{bytes}],costActual:0});
  const result=digest(await ctx.generationStore.readGenerationAsset(id,'image'));
  return {id,source_sha256:summary.input.sha256,result,cost:0};
}

async function inpaint({asset,mask,padding=16},ctx) {
  const [source,logical]=await inputs(ctx,asset,mask);
  assertMatchingDimensions(source,logical,source.width,source.height);
  assertMaskHasPaintedPixels(logical.bytes);
  const bytes=createInpaintGenerationMask(logical.bytes,padding);
  return {bytes,summary:{source:source.info,logical_mask:logical.info,padding,
    coverage:maskCoverage(logical.bytes),generation_mask:digest(bytes),generation_coverage:maskCoverage(bytes)}};
}

async function composite({asset,overlay,mask},ctx) {
  const [background,foreground,selection]=await inputs(ctx,asset,overlay,mask);
  const bytes=await legacyResult({asset:background,overlay:foreground,originalMask:selection});
  return {bytes,summary:{source:background.info,overlay:foreground.info,mask:selection.info,result:digest(bytes)}};
}

async function display(bytes) {
  inspectPixelPng(bytes);
  const preview=await previewPng(bytes);
  return {original:false,sha256:hash(bytes),preview_sha256:hash(preview),preview_png:preview.toString('base64')};
}

const workspace=['list_workspace_images','workspace_read'];
export const mediaOperations=[
  reviewed('edit_workspace_image','Crop then resize, or snap pixels into a separate workspace PNG.',
    [...workspace,'workspace_export','image_canvas','pixel_snap'],localEdit),
  reviewed('save_history_edit','Keep the source and store the local edit in a new History record.',
    [...workspace,'image_local_save','image_canvas','pixel_snap'],localEdit,historyEdit,'shared'),
  reviewed('prepare_inpaint_mask','Validate a painted selection and save its padded, block-aligned generation mask.',
    [...workspace,'prepare_inpaint_mask','workspace_export'],inpaint),
  reviewed('composite_inpaint','Apply foreground alpha and logical mask, then save one separate local RGB PNG at no Anlas cost.',
    [...workspace,'review_composite_inpaint','execute_composite_inpaint','workspace_export'],composite),
  {name:'view_workspace',description:'Display an opaque metadata-free preview of a workspace PNG, up to 512 px.',
    effect:'read',scope:'actor',requires:workspace,
    run:async({asset},ctx)=>display((await inputs(ctx,asset))[0].bytes)},
  {name:'view_result',description:'Display an opaque metadata-free History preview, up to 512 px.',
    effect:'read',scope:'shared',requires:['history_images'],
    async run({id},ctx) {
      check(/^(?!(?:con|prn|aux|nul|(?:com|lpt)[0-9])$)[a-z0-9_-]{1,96}$/i.test(id),'invalid_input');
      return display(await ctx.generationStore.readGenerationAsset(id,'image'));
    }},
];
