import {generationMaskPng} from './media-preview.js';
import {readMedia} from './media-workspace.js';
import { createHash } from 'node:crypto';
import { detectImageMimeFromBytes } from '../ui/image-intake.js';
import { sanitizeStoreId, storeError } from '../services/file-store-utils.js';
import { inspectToolPng } from '../image-tools/image-assets.js';

export function requireValue(value, message) {
  if (!value) throw storeError(400,'invalid_image_operation',message);
  return value;
}

export function findCard(ws,id) {
  return requireValue(ws.cards.find(c => c.id === id),'Unknown reference card.');
}

export function imageOutput(bytes, range = {}) {
  const mimeType = requireValue(detectImageMimeFromBytes(bytes),'Choose a PNG, WebP or JPEG image.');
  const info = {mimeType,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};
  if (range.offset !== undefined || range.length !== undefined) {
    const offset = range.offset ?? 0;
    requireValue(offset < bytes.length,'Offset outside image.');
    const chunk = bytes.subarray(offset,offset + (range.length ?? bytes.length));
    return {...info,offset,next:offset+chunk.length,data:chunk.toString('base64')};
  }
  return {...info,images:[{mimeType,data:bytes.toString('base64')}]};
}

export function hasInput(args) {
  const choices = [args.data,args.history_id,args.from,args.file_id].filter(x=>x !== undefined);
  requireValue(choices.length <= 1,'Choose a single image input.');
  requireValue((args.asset===undefined && args.index===undefined) || args.history_id,'asset and index require history_id.');
  requireValue(args.entry===undefined || args.file_id,'entry requires file_id.');
  requireValue(!args.reference_id || args.from === 'reference','reference_id requires from=reference.');
  return choices.length > 0;
}

export async function imageInput(args,ctx,fallback='original') {
  const {ws} = ctx;
  hasInput(args);
  let data, fileName, history_id;
  if (args.file_id) {
    const file = await readMedia(ctx,args);
    data = file.bytes.toString('base64');
    fileName = file.name.split('/').at(-1);
  } else if (args.history_id) {
    const key = args.asset ?? 'image';
    const bytes = await ctx.generationStore.readGenerationAsset(sanitizeStoreId(args.history_id),key,args.index ?? 0);
    data = bytes?.toString('base64');
    if (key === 'image') history_id = args.history_id;
    fileName = args.history_id + '.' + key + '.png';
  } else if (args.data !== undefined) {
    data = args.data;
    requireValue(data && Buffer.from(data,'base64').toString('base64') === data,'Invalid base64 image.');
  } else {
    switch (args.from ?? fallback) {
      case 'original':
        data = ws.source?.original;
        fileName = ws.source?.fileName;
        history_id = ws.source?.history_id;
        break;
      case 'source': data = ws.source?.base64; break;
      case 'canvas': data = ws.canvas?.png; break;
      case 'pixel': data = ws.pixel?.png; break;
      case 'mask': data = ws.mask?.png; break;
      case 'binary': data = ws.mask?.binary; break;
      case 'generationMask': data = generationMaskPng(ws).toString('base64'); break;
      case 'manual': data = ws.composition?.manual_mask_png; break;
      case 'composition': data = ws.composition?.source_png; break;
      case 'reference': {
        const original = findCard(ws,args.reference_id).original;
        data = original?.data;
        fileName = original?.name;
        break;
      }
    }
  }
  requireValue(data,'Image unavailable. Select an input, saved result or workspace image.');
  const mimeType = requireValue(detectImageMimeFromBytes(Buffer.from(data.slice(0,24),'base64')),'Use a PNG, WebP or JPEG image.');
  return {data,mimeType,fileName:args.fileName || fileName || 'image.'+mimeType.slice(6),history_id};
}

export async function pngInput(args,ctx) {
  const input = await imageInput(args,ctx);
  const size = await inspectToolPng(Buffer.from(input.data,'base64'));
  return {...input,width:size.width,height:size.height};
}

export async function sourcePixels(input,ctx) {
  const pixels = await ctx.render('image',{op:'source',data:input.data,fileName:input.fileName});
  return {...pixels,original:input.data,history_id:input.history_id};
}

export async function maskPixels(source,ctx,props) {
  requireValue(source,'Choose a source image first.');
  if (props.data) {
    const info = await inspectToolPng(Buffer.from(props.data,'base64'));
    requireValue(info.width === source.width && info.height === source.height,'Mask size must match the source.');
  }
  return ctx.render('image',{op:'mask',width:source.width,height:source.height,...props});
}
