import { randomUUID } from 'node:crypto';
import { imageInput, imageOutput, requireValue } from '../automation/image-input.js';
import { backgroundAction } from '../automation/image-library.js';
import { saveImageOperation } from '../image-tools/store.js';
import { storeError } from '../services/file-store-utils.js';
import { listMedia, saveMedia } from '../automation/media-workspace.js';
import { hash, png, centered, editMask, renderFrame, checkSize } from './pixels.js';

// The engine owns the workspace lifetime. Do not put binary drafts in the
// generation snapshot or make general prompt undo clone the pixel buffers.
const sessions = new WeakMap();
const roles = ['asset','overlay','originalMask','mask','applied','result'];
function session({ws},expected) {
  if(!sessions.has(ws)) sessions.set(ws,{undo:[],redo:[],revision:0});
  const state=sessions.get(ws);
  if(expected!==undefined && state.revision!==expected)
    throw storeError(409,'composite_conflict','Composite changed. Read the current revision first.');
  return state;
}

function remember(state,next) {
  if(state.frame) state.undo.push(state.frame);
  state.redo.length=0;
  state.frame=next;
  state.revision++;
  // Shared immutable PNGs are counted only once across edits.
  const seen=new Set();
  let bytes=0;
  for(const frame of [next,...state.undo.slice().reverse()]) {
    for(const role of roles) {
      const data=frame[role]?.bytes;
      if(data&&!seen.has(data)) {seen.add(data);bytes+=data.length;}
    }
    if(bytes>192*1024*1024 && frame!==next) {
      state.undo.splice(0,state.undo.indexOf(frame)+1);
      break;
    }
  }
  if(state.undo.length>16) state.undo.shift();
}

function summary(frame) {
  const {width,height,sha256}=frame.result;
  return {width,height,sha256,transform:{...frame.transform},feather:frame.feather,channel:frame.channel,
    coverage:frame.coverage,legacy:frame.legacy,actual_anlas:0,external:false,
    inputs:Object.fromEntries(roles.filter(key=>frame[key]).map(key=>{
      const {width,height,sha256}=frame[key];
      return [key,{width,height,sha256}];
    }))};
}

export function status(ctx) {
  const {frame,revision,undo,redo}=session(ctx);
  return {active:!!frame,revision,can_undo:!!undo.length,can_redo:!!redo.length,...(frame?summary(frame):{})};
}

async function resolveInput(input,ctx) {
  if(typeof input==='string') {
    if(/^[A-Za-z0-9_-]{1,96}\.png$/.test(input)) {
      const {items}=await listMedia(ctx,{limit:Number.MAX_SAFE_INTEGER});
      const item=requireValue(items.find(i=>i.name===input),'PNG unavailable in this workspace.');
      input={file_id:item.file_id};
    } else input={data:input};
  }
  const {background_id,mask_id,from,history_id,asset,index,file_id,entry,reference_id}=input;
  requireValue([background_id,from,input.data,history_id,file_id].filter(x=>x!==undefined).length===1,
    'Choose one PNG input per layer.');
  requireValue((!mask_id||background_id)&&(!entry||file_id)&&(!reference_id||from==='reference')&&
    ((!asset&&index===undefined)||history_id),'Invalid PNG selector.');
  if(from==='result') return requireValue(session(ctx).frame?.result,'No composite result yet.');
  if(background_id) {
    const response=await backgroundAction('background_read',{id:background_id,mask_id},ctx);
    return png(Buffer.from(response.images[0].data,'base64'));
  }
  if(history_id) {
    const bytes=await ctx.generationStore.readGenerationAsset(history_id,asset??'image',index??0);
    return {...await png(bytes),history_id};
  }
  const {data}=await imageInput(input,ctx);
  return png(Buffer.from(data,'base64'));
}

async function start(a,ctx,legacy=false) {
  requireValue(a.asset&&a.overlay,'Select both a background and a foreground.');
  const asset=await resolveInput(a.asset,ctx);
  const overlay=await resolveInput(a.overlay,ctx);
  if(legacy) checkSize(overlay,asset);
  const originalMask=a.mask?await resolveInput(a.mask,ctx):null;
  const frame={asset,overlay,originalMask,transform:centered(asset,overlay),feather:0,
    channel:a.channel??'rgb',legacy};
  frame.mask=await editMask(frame,{mask:originalMask,channel:frame.channel});
  return frame;
}

async function persist(frame,ctx) {
  const {asset,overlay,originalMask,mask,applied,result}=frame;
  const {id,image_path}=await saveImageOperation(ctx.rootDir,{
    plan:{tool:'composite',source:asset.bytes,sourceHash:asset.sha256,parentId:asset.history_id??null,
      input_size:{width:asset.width,height:asset.height},assets:{image:overlay.bytes},
      logicalMask:mask.bytes,applyMask:applied.bytes,manualMask:originalMask?.bytes,
      settings:summary(frame),cost:{kind:'local',anlas:0},endpoint:null},
    variants:[{label:'Composite',bytes:result.bytes}],costActual:0,
  });
  // The standard history PNG has a local operation tag. Variant 0 is the
  // independent, metadata-free PNG with exactly the reviewed byte hash.
  return {...summary(frame),history_id:id,image_path,variant:0};
}

async function restore(id,{generationStore:store}) {
  const op=(await store.getGeneration(id)).image_operation;
  requireValue(op?.tool==='composite'&&op.settings?.inputs,'Select a saved composite.');
  const {inputs,transform,channel,feather,legacy}=op.settings;
  const read=async (role,key)=>{
    const item=await png(await store.readGenerationAsset(id,role));
    requireValue(item.sha256===inputs[key]?.sha256,'Composite input has changed.');
    return item;
  };
  const asset=await read('source','asset'),overlay=await read('requestSource','overlay');
  const originalMask=inputs.originalMask?await read('manualMask','originalMask'):null;
  const mask=await read('mask','mask');
  checkSize(mask,asset);
  if(originalMask) checkSize(originalMask,asset);
  requireValue(transform&&[transform.x,transform.y,transform.angle,transform.scale,feather].every(Number.isFinite)
    &&transform.scale>0&&typeof transform.flip==='boolean'&&Number.isInteger(feather)&&feather>=0&&feather<=64
    &&['rgb','alpha'].includes(channel)&&typeof legacy==='boolean','Invalid saved composite.');
  const frame=await renderFrame({asset,overlay,originalMask,mask,transform,channel,feather,legacy});
  requireValue(frame.result.sha256===inputs.result.sha256,'Restored pixels do not match the saved composite.');
  return frame;
}

const preview=frame=>imageOutput(frame.result.bytes).images;

export async function review(a,ctx) {
  const state=session(ctx);
  const frame=await renderFrame(await start(a,ctx,true));
  const review_id=randomUUID(),expires_at=Date.now()+300000;
  const info=({width,height,sha256,bytes})=>({width,height,sha256,size:bytes.length,mime:'image/png'});
  const review={source:info(frame.asset),overlay:info(frame.overlay),mask:info(frame.originalMask),
    result:{sha256:frame.result.sha256,size:frame.result.bytes.length}};
  const review_sha256=hash(JSON.stringify([ctx.actor,review_id,expires_at,review]));
  state.review={review_id,review_sha256,expires_at,frame};
  return {...summary(frame),review_id,expires_at,images:preview(frame),review,review_sha256,
    request_id:review_id,expires:expires_at,executable:true,local_approval_required:true};
}

async function saveLegacy(frame,ctx) {
  const saved=await persist(frame,ctx);
  const file=await saveMedia(ctx,frame.result.bytes);
  const result={asset:file.name,size:file.bytes,sha256:file.sha256};
  return {...saved,result,file_id:file.file_id,committed:true,result_sha256:hash(JSON.stringify(result))};
}

export async function execute({review_id,request_id,review_sha256},ctx) {
  const state=session(ctx),pending=state.review;
  requireValue(pending && pending.expires_at>Date.now(),'Review expired or already used.');
  const valid=review_id!==undefined
    ?review_id===pending.review_id && request_id===undefined && review_sha256===undefined
    :request_id===pending.review_id && review_sha256===pending.review_sha256;
  requireValue(valid,'Select one matching review ID or request ID and review hash.');
  delete state.review;
  return {...await saveLegacy(pending.frame,ctx),request_id:pending.review_id,review_sha256:pending.review_sha256};
}

export async function direct(a,ctx) {
  return saveLegacy(await renderFrame(await start(a,ctx,true)),ctx);
}

export async function save({expected_revision},ctx) {
  const state=session(ctx,expected_revision);
  return persist(requireValue(state.frame,'Open a composite first.'),ctx);
}

export function read({role='result',expected_revision,offset,length},ctx) {
  const {frame}=session(ctx,expected_revision);
  if(role==='status') return status(ctx);
  const image=requireValue(frame?.[role],'This composite layer is unavailable.');
  return {...status(ctx),role,...imageOutput(image.bytes,{offset,length})};
}

export async function edit(a,ctx) {
  const state=session(ctx,a.expected_revision);
  const {action='edit',restore_id,mask,fill,channel,strokes}=a;
  const exclusive=action!=='edit'||restore_id;
  if(exclusive) requireValue(Object.keys(a).every(k=>['action','expected_revision','restore_id'].includes(k))
    &&(!restore_id||action==='edit'),'Use one history or reset command at a time.');
  if(action==='undo'||action==='redo') {
    const stack=state[action];
    requireValue(stack.length,'Nothing to '+action+'.');
    state[action==='undo'?'redo':'undo'].push(state.frame);
    state.frame=stack.pop();
    state.revision++;
  } else if(restore_id) {
    remember(state,await restore(restore_id,ctx));
  } else {
    requireValue(!(mask&&fill!==undefined)&&(!channel||mask),'Choose either a mask with channel or a fill.');
    const opening=a.asset!==undefined||a.overlay!==undefined;
    let frame=opening?await start(a,ctx):{...requireValue(state.frame,'Open a composite first.')};
    frame.legacy=false;
    if(action==='reset'||action==='restore') frame.transform=centered(frame.asset,frame.overlay);
    if(action==='restore') {
      frame.feather=0;
      frame.mask=await editMask({...frame,mask:null},{mask:frame.originalMask,channel:frame.channel});
    }
    if(a.transform) frame.transform={...frame.transform,...a.transform};
    if(a.feather!==undefined) frame.feather=a.feather;
    if(!opening&&mask) frame.mask=await editMask(frame,{mask:await resolveInput(mask,ctx),channel});
    if(strokes||fill!==undefined) frame.mask=await editMask(frame,{strokes,fill});
    remember(state,await renderFrame(frame));
  }
  return {...status(ctx),images:preview(state.frame)};
}
