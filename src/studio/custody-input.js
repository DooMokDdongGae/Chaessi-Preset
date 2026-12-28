import {createHash} from 'node:crypto';
import {parseNovelAiPngMetadata} from '../importers/nai-metadata.js';
import {listMedia,readMedia} from '../automation/media-workspace.js';
import {defaultCamera,normalizeCamera} from '../camera-input/model.js';
import {NOVELAI_V5_FULL_MODEL as full} from '../state/model-profiles.js';
import {DIRECTOR_TOOLS} from '../image-tools/contracts.js';
import {inspectToolPng} from '../image-tools/image-assets.js';
import {storeError,sanitizeStoreId} from '../services/file-store-utils.js';

export const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
export function check(ok,type='invalid_input') {
  if (!ok) throw storeError(409,type,'Check the reviewed job, draft revision and source images.');
}
const encode=bytes=>bytes.toString('base64');

// A legacy asset is a public file name in the actor's existing media folder.
// Never resolve caller text against a filesystem path.
async function png(ctx,name) {
  check(typeof name==='string' && /^[a-zA-Z0-9_-]{1,96}\.png$/.test(name),'invalid_asset');
  for(let offset=0;;offset+=50) {
    const {items,total}=await listMedia(ctx,{offset,limit:50});
    const match=items.find(item=>item.name===name);
    if(match) return (await readMedia(ctx,match)).bytes;
    check(offset+50<total,'missing_asset');
  }
}

async function readSource(ctx,s) {
  check(s && [s.asset,s.generation_id,s.background_id].filter(Boolean).length===1);
  let bytes,mask,lock,origin;
  if(s.generation_id) {
    const id=sanitizeStoreId(s.generation_id);
    const record=await ctx.generationStore.getGeneration(id);
    origin=record.generation?.logical_model ?? record.generation?.model;
    bytes=await ctx.generationStore.readGenerationAsset(id,'image',0);
  } else if(s.background_id) {
    const id=sanitizeStoreId(s.background_id), mask_id=sanitizeStoreId(s.mask_id);
    const read=async args=>Buffer.from((await ctx.call('background_read',args)).images[0].data,'base64');
    bytes=await read({id});
    mask=await read({id,mask_id});
    lock={background_id:id,mask_id};
  } else bytes=await png(ctx,s.asset);
  const {width,height}=await inspectToolPng(bytes);
  origin??=parseNovelAiPngMetadata(bytes,{localOnly:true})?.parsed?.params?.model;
  return {bytes,mask,lock,width,height,info:{origin_model:origin ?? 'unknown',sha256:sha(bytes)}};
}

export async function generationInput(a,ctx,preset,raw) {
  const {mode,references=[],repeat=1}=a;
  check(a.model===preset.params.model,'model_mismatch');
  if (a.model!==full) check(mode==='text-to-image' && references.length===0,'curated_text_only');
  check(!raw || !a.camera,'raw_conflict');
  if (preset.params.effort==='medium') {
    const p=preset.params;
    check(p.steps===14 && p.sampler==='k_euler_ancestral' && !p.cfg_rescale && p.ucPreset===0,'unsupported_settings');
  }
  check(Number.isSafeInteger(repeat) && repeat>=1 && repeat<=20);
  if (repeat>1) check(!a.camera && (raw || !/__\S+?__|\|\|/.test(JSON.stringify(preset.prompt_parts))),'unsupported_repeat');
  const body={preset,mode};
  if(mode==='text-to-image') {
    check(!a.source && !a.mask && !a.confirm_full_edit && a.strength===undefined && a.image_strength===undefined && a.noise===undefined);
  } else {
    check(['inpaint','image-to-image'].includes(mode) && a.model===full && a.confirm_full_edit===true && !references.length);
    const {bytes,width,height,mask,lock,info}=await readSource(ctx,a.source);
    const state=body.mode_state={mode,width,height,source_image_base64:encode(bytes),source_info:info,strength:a.strength,noise:a.noise};
    if(mode==='inpaint') {
      check(Boolean(mask)!==Boolean(a.mask));
      const selection=mask ?? await png(ctx,a.mask);
      info.selection_sha256=sha(selection);
      Object.assign(state,{generation_padding:a.padding??16,mask_image_base64:encode(selection),i2i_strength:a.image_strength,i2i_noise:a.noise});
      if(lock) state.background_lock=lock;
    } else check(!a.mask && !mask);
  }
  if (references.length) {
    body.precise_references=[];
    for(const {asset,...ref} of references) {
      const image_base64=encode(await png(ctx,asset));
      body.precise_references.push({...ref,image_base64,source_info:{file_name:asset}});
    }
  }
  if(a.camera) {
    const initial=defaultCamera(true);
    body.camera_input=normalizeCamera({...initial,...a.camera,weights:{...initial.weights,...a.camera.weights}});
  }
  return body;
}

export async function operationInput(a,ctx,preset,raw) {
  const {tool}=a,settings=structuredClone(a.settings??{});
  const local=['canvas','pixel-snap'].includes(tool);
  for(const key of ['edited_png','manual_mask_png','source_png']) check(!Object.hasOwn(settings,key));
  if(a.edited) {
    check(local);
    settings.edited_png=encode(await png(ctx,a.edited));
  }
  if(a.mask) {
    check(tool==='composition');
    settings.manual_mask_png=encode(await png(ctx,a.mask));
  }
  const {bytes,mask}=await readSource(ctx,a.source);
  const body={tool,settings,source_png:encode(bytes)};
  if(!local && !DIRECTOR_TOOLS.includes(tool) && tool!=='upscale') {
    check(preset.params.model===full && a.confirm_full_edit===true && (!settings.effort || settings.effort===preset.params.effort),'model_mismatch');
    check(!raw || tool!=='max-enhance','raw_conflict');
    Object.assign(body,{prompt_source:'current',preset,raw});
  }
  return {body,local,maskHash:mask && sha(mask)};
}
