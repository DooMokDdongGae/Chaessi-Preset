import {defaultModeSettings,generationModeRequest} from '../ui/generation-mode-controller.js';
import {planReferences,preciseInput} from '../ui/reference-session.js';
import {getModelProfile,getPresetEffort} from '../state/model-profiles.js';
import {generationMaskPng,previewPng} from './media-preview.js';
import {listMedia,readMedia,saveMedia} from './media-workspace.js';
import {parseImageMetadata} from '../importers/image-metadata.js';
import {countDirectorTokens} from '../image-tools/director-tokens.js';
import {imageInput,imageOutput,pngInput,hasInput,sourcePixels,maskPixels,requireValue} from './image-input.js';
import {referenceAction,backgroundAction} from './image-library.js';
import {status as compositeStatus} from '../composite/service.js';
import {compositionEdit,prepareCompositionBody} from './image-composition.js';
export {imageTools} from './image-tools.js';

export function imageWorkspace() {
  return {
    mode:'text-to-image',imageSettings:{},source:null,sourceLocked:false,mask:null,backgroundId:null,maskId:null,
    cards:[],canvas:null,pixel:null,composition:null,
  };
}

export function imageSettings(ws) {
  const model = ws.preset.params.model;
  return ws.imageSettings[model] ?? defaultModeSettings(model);
}

export function imagePlan(ws) {
  return planReferences(ws.cards,{
    model:ws.preset.params.model,mode:ws.mode,effort:getPresetEffort(ws.preset),capabilities:{v5HighPrecise:true},
  });
}

function requireMode(ws,mode) {
  requireValue(getModelProfile(ws.preset.params.model).modes.includes(mode),'This model does not support the selected mode.');
}

export function imageRequest(ws) {
  requireMode(ws,ws.mode);
  const plan = imagePlan(ws);
  requireValue(plan.canGenerate,'Choose a supported V5 model and mode.');
  const body = generationModeRequest({
    ...imageSettings(ws),mode:ws.mode,source:ws.source,sourceLocked:ws.sourceLocked,maskPainted:ws.mask?.coverage > 0,
  },()=>ws.source.base64,()=>ws.mask.binary);
  if (ws.mode === 'inpaint' && ws.backgroundId) {
    body.mode_state.background_lock = {background_id:ws.backgroundId,mask_id:ws.maskId};
  }
  if (plan.precise.length) body.precise_references = plan.precise.map(c=>preciseInput(c,c.pixels,c.original.mimeType === "image/png" ? c.original.data : c.pixels.originalPng));
  return body;
}

function info(ws) {
  const {mode,source,mask,backgroundId,maskId,sourceLocked,canvas,pixel,composition} = ws;
  const plan = imagePlan(ws);
  return {
    mode,settings:imageSettings(ws),source:source && {
      fileName:source.fileName,mimeType:source.mimeType,width:source.width,height:source.height,history_id:source.history_id,
    },
    coverage:mask?.coverage ?? 0,background_id:backgroundId,mask_id:maskId,locked:sourceLocked,
    canvas:canvas && {width:canvas.width,height:canvas.height},
    pixel:pixel && {geometry:pixel.geometry,paletteSize:pixel.paletteSize,settings:pixel.settings},
    composition:composition && {recipe:composition.recipe,settings:composition.settings,preset:composition.preset},
    cards:ws.cards.map(({original,thumbnail,pixels,...card},index)=>({
      ...card,index,active:plan.precise.some(c=>c.id === card.id),transmitted:pixels && {width:pixels.width,height:pixels.height},
      original:pixels && {width:pixels.originalWidth,height:pixels.originalHeight},
    })),
    held:plan.held,reference_fee:plan.fee,
  };
}

function prepareSource(input) {
  return input.history_id ? {source_id:input.history_id} : {source_png:input.data};
}

async function localEdit(name,a,ctx) {
  const {ws} = ctx;
  const previous = name === 'image_canvas' && !hasInput(a) && ws.canvas;
  const input = previous ? previous.input : await pngInput(a,ctx);
  const op = name === 'image_canvas' ? 'canvas' : name === 'pixel_detect' ? 'detect' : 'pixel';
  const result = await ctx.render('image',{op,data:previous ? previous.png : input.data,settings:a.settings,actions:a.actions});
  if (op === 'detect') return result;
  requireValue(result.png,'Image encoding failed.');
  ctx.checkpoint();
  ws[op] = {...result,input};
  return info(ws)[op];
}

async function localSave(a,ctx) {
  const {ws,actor,api} = ctx;
  const pixel = a.tool === 'pixel-snap';
  const edit = requireValue(pixel ? ws.pixel : ws.canvas,'Create a local preview first.');
  const prompt_source = pixel ? 'original' : (a.prompt_source ?? 'original');
  const settings = pixel ? {...edit.settings,edited_png:edit.png}
    : {edited_png:edit.png,edit_summary:{output_size:{width:edit.width,height:edit.height}}};
  const body = {tool:a.tool,prompt_source,...prepareSource(edit.input),settings};
  if (prompt_source === 'current') body.preset = structuredClone(ws.preset);
  const {prepared_id} = await api('POST','/api/image-tools/prepare',body,actor);
  const run = ctx.reserveImageTool(actor,prepared_id);
  requireValue(run.local,'Expected a local image operation.');
  return run(0,new AbortController().signal);
}

async function exportWorkspace(a,ctx) {
  const other = [a.pair_ids,a.pair_zip,a.background_id,a.saved_reference].filter(v=>v!==undefined);
  requireValue(other.length+Number(hasInput(a))===1,'Choose exactly one workspace export input.');
  requireValue(!a.mask_id || a.background_id,'mask_id requires background_id.');
  if (a.pair_ids || a.pair_zip!==undefined) {
    requireValue(!a.preview,'Choose an image for a preview.');
    const encoded = a.pair_zip ?? (await backgroundAction('background_pairs',{ids:a.pair_ids},ctx)).data;
    const bytes = Buffer.from(encoded,'base64');
    requireValue(bytes.toString('base64')===encoded && bytes.subarray(0,4).toString('hex')==='504b0304','Choose an app pair ZIP.');
    return saveMedia(ctx,bytes);
  }
  let input;
  if (a.background_id) input = (await backgroundAction('background_read',{id:a.background_id,mask_id:a.mask_id},ctx)).images[0];
  else if (a.saved_reference) input = (await referenceAction('reference_asset',a.saved_reference,ctx)).images?.[0];
  else input = await imageInput(a,ctx);
  const bytes = Buffer.from(requireValue(input?.data,'Select an image asset.'),'base64');
  return saveMedia(ctx,a.preview ? await previewPng(bytes) : bytes);
}

async function review(a,ctx,localOnly=false) {
  const {ws,actor,api} = ctx;
  let body;
  if (a.tool === 'composition') {
    requireValue(!hasInput(a) && a.prompt_source !== 'original','Use composition_edit to select the composition input and prompt.');
    body = prepareCompositionBody(ws,a.settings);
  } else {
    const input = await pngInput(a,ctx);
    body = {tool:a.tool,settings:a.settings ?? {},prompt_source:a.prompt_source ?? 'original',...prepareSource(input)};
    if (body.prompt_source === 'current') body.preset = structuredClone(ws.preset);
  }
  if (localOnly) body.local_only = true;
  const result = await api('POST','/api/image-tools/prepare',body,actor);
  const preview = result.plan.preview;
  if (preview) {
    result.images = Object.values(preview).map(({png})=>({mimeType:'image/png',data:png}));
    for (const entry of Object.values(preview)) delete entry.png;
  }
  return result;
}

export async function imageAction(name,a,ctx) {
  const {ws,checkpoint,api,actor,queue} = ctx;
  if (name.startsWith('background_')) return backgroundAction(name,a,ctx);
  if (name.startsWith('reference_')) return referenceAction(name,a,ctx);
  switch (name) {
    case 'image_status': return {...info(ws),composite:compositeStatus(ctx)};
    case 'image_source': {
      requireValue(!ws.sourceLocked,'Unlock the current background first.');
      if (a.mode) requireMode(ws,a.mode);
      requireValue(!a.clear || !hasInput(a),'Clear and load are separate actions.');
      const source = a.clear ? null : await sourcePixels(await imageInput(a,ctx),ctx);
      checkpoint();
      Object.assign(ws,{source,mode:a.mode ?? ws.mode,mask:null,backgroundId:null,maskId:null});
      return info(ws);
    }
    case 'image_settings': {
      const {mode=ws.mode,...settings} = a;
      requireMode(ws,mode);
      checkpoint();
      ws.mode = mode;
      ws.imageSettings[ws.preset.params.model] = {...imageSettings(ws),...settings};
      return info(ws);
    }
    case 'image_mask': {
      const replace = hasInput(a);
      requireValue((!replace || !a.clear) && (replace || a.clear || a.strokes),'Choose a mask, clear or paint.');
      const data = replace ? (await imageInput(a,ctx)).data : a.clear ? undefined : ws.mask?.png;
      const binary = ['mask','generationMask'].includes(a.asset) || ['binary','generationMask'].includes(a.from)
        || /(?:^|\/)(04_mask|05_generation-mask)\.png$/.test(a.entry ?? '');
      const mask = await maskPixels(ws.source,ctx,{
        data,strokes:a.strokes,channel:replace ? a.channel ?? (binary ? 'rgb' : 'alpha') : 'alpha',
      });
      checkpoint();
      Object.assign(ws,{mask,maskId:null});
      return {coverage:mask.coverage};
    }
    case 'prepare_inpaint_mask': return imageOutput(generationMaskPng(ws,a.data,a.padding));
    case 'list_workspace_images': return listMedia(ctx,a);
    case 'workspace_export': return exportWorkspace(a,ctx);
    case 'workspace_read': {
      const {bytes,mimeType,name:fileName} = await readMedia(ctx,a,true);
      const offset = a.offset ?? 0;
      requireValue(offset<bytes.length,'Offset outside file.');
      const chunk = bytes.subarray(offset,offset+(a.length ?? bytes.length));
      return {fileName,mimeType,offset,next:offset+chunk.length,bytes:bytes.length,data:chunk.toString('base64')};
    }
    case 'image_metadata':
    case 'image_read': {
      const bytes = Buffer.from((await imageInput(a,ctx)).data,'base64');
      if (name === 'image_read') return imageOutput(a.preview ? await previewPng(bytes) : bytes,a);
      const result = await parseImageMetadata(bytes);
      if (a.include_prompts===false) {
        const detected = Object.fromEntries(Object.entries(result.detected ?? {}).filter(([,v])=>typeof v==='boolean'));
        return {import_result:{ok:result.ok,source_type:result.source_type,detected}};
      }
      return {import_result:result};
    }
    case 'director_tokens': return {tokens:await countDirectorTokens(a.prompt),limit:75};
    case 'image_canvas':
    case 'pixel_snap':
    case 'pixel_detect': return localEdit(name,a,ctx);
    case 'image_local_save': return localSave(a,ctx);
    case 'image_plan': return review(a,ctx,true);
    case 'image_prepare': return review(a,ctx);
    case 'image_run': {
      requireValue(a.request_id.trim(),'Supply a unique request_id.');
      return ctx.billing.runImage(actor,a);
    }
    case 'image_variant': return api('POST','/api/image-tools/variant',a,actor);
    case 'composition_edit': return compositionEdit(a,ctx);
    case 'composition_export': return {draft:requireValue(ws.composition,'Open a composition first.')};
  }
  throw new Error('Unknown image action.');
}
