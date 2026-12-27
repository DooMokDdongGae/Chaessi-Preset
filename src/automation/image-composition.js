import {initialComposition,resizeCompositionFrame,validateComposition} from '../image-tools/composition-geometry.js';
import {inspectToolPng} from '../image-tools/image-assets.js';
import {NOVELAI_V5_FULL_MODEL} from '../state/model-profiles.js';
import {sanitizeStoreId} from '../services/file-store-utils.js';
import {hasInput,pngInput,maskPixels,requireValue} from './image-input.js';
const schema = 'chaessi.composition-draft.v1';

async function openDraft(a,ctx) {
  const {ws,api} = ctx;
  const selecting = hasInput(a);
  requireValue([selecting,a.draft,a.restore_id].filter(Boolean).length <= 1,'Choose a single composition source.');
  if (a.restore_id) return (await api('GET','/api/image-tools/composition-session?id='+a.restore_id,undefined,ctx.actor)).session;
  if (a.draft) return structuredClone(a.draft);
  if (!selecting && ws.composition) return structuredClone(ws.composition);
  const source = await pngInput(selecting ? a : {from:'source'},ctx);
  let preset = ws.preset;
  if (source.history_id && !a.use_current_preset) {
    const origin = (await ctx.generationStore.getGeneration(source.history_id)).internal_preset;
    if (origin?.params?.model === NOVELAI_V5_FULL_MODEL) preset = origin;
  }
  const current = !selecting || a.from === 'source';
  const local = ws.imageSettings[preset.params.model];
  const settings = {effort:preset.params.effort ?? 'high',inpaint_strength:1,image_strength:.7,image_noise:0,padding:16,seam:8};
  if (current && local) Object.assign(settings,{
    inpaint_strength:ws.sourceLocked ? 1 : local.inpaintStrength,image_strength:local.i2iStrength,
    image_noise:local.i2iNoise,padding:local.generationPadding,seam:Math.min(8,local.generationPadding),
  });
  return {
    schema,recipe:initialComposition(source.width,source.height),source_png:source.data,manual_mask_png:current ? ws.mask?.png : null,
    parent_id:source.history_id,preset:structuredClone(preset),settings,brush_size:48,mask_visible:true,
  };
}

export async function compositionEdit(a,ctx) {
  const draft = await openDraft(a,ctx);
  requireValue(draft.schema === schema && typeof draft.source_png === 'string','Choose an app composition draft.');
  if (draft.parent_id) sanitizeStoreId(draft.parent_id);
  if (a.use_current_preset) draft.preset = structuredClone(ctx.ws.preset);
  const {preset} = draft;
  requireValue(preset?.params?.model === NOVELAI_V5_FULL_MODEL && Array.isArray(preset.prompt_parts?.characters),'Choose V5 Full for composition.');
  const {width,height} = await inspectToolPng(Buffer.from(draft.source_png,'base64'));
  const size = {width,height};
  let recipe = validateComposition(draft.recipe,size);
  const bindings = a.bindings ?? (a.use_current_preset ? [] : recipe.bindings);
  recipe.bindings = preset.prompt_parts.characters.map((_,i)=>bindings[i] ?? 'source');
  for (const {edge,delta} of a.edges ?? []) {
    const result = resizeCompositionFrame(recipe,edge,delta,preset.prompt_parts.characters);
    recipe = result.recipe;
    preset.prompt_parts.characters = result.characters;
  }
  Object.assign(recipe.transform,a.transform);
  draft.recipe = validateComposition(recipe,size);
  const mask = await maskPixels(size,ctx,{recipe,data:a.clear_mask ? null : draft.manual_mask_png,strokes:a.strokes,channel:'alpha'});
  draft.manual_mask_png = mask.png;
  draft.settings = {...draft.settings,...a.settings};
  if (a.strokes?.at(-1)?.size) draft.brush_size = a.strokes.at(-1).size;
  ctx.checkpoint();
  ctx.ws.composition = draft;
  return {recipe:draft.recipe,preset,settings:draft.settings,coverage:mask.coverage};
}

export function prepareCompositionBody(ws,settings) {
  const draft = requireValue(ws.composition,'Open a composition first.');
  return {
    tool:'composition',source_png:draft.source_png,composition_parent_id:draft.parent_id,
    prompt_source:'current',preset:structuredClone(draft.preset),
    settings:{...draft.settings,...settings,composition:draft.recipe,manual_mask_png:draft.manual_mask_png},
  };
}
