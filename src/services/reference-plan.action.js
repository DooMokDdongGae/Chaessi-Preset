import { generationCost } from '../automation/editor-analysis.js';
import { imagePlan } from '../automation/image.js';
import { getEffectiveParams, getModelProfile, NOVELAI_V5_FULL_MODEL, NOVELAI_V5_CURATED_MODEL } from '../state/model-profiles.js';
import { resolutionError } from '../state/resolutions.js';
import { MAX_REFERENCES, supportsOutfitPreference } from '../ui/reference-session.js';
import { defaultModeSettings } from '../ui/generation-mode-controller.js';
import { storeError } from './file-store-utils.js';

const models = [NOVELAI_V5_FULL_MODEL, NOVELAI_V5_CURATED_MODEL];
const defaults = getModelProfile(NOVELAI_V5_FULL_MODEL).defaults;
const object = (properties, required = Object.keys(properties)) => ({ type:'object', properties, required, additionalProperties:false });
const str = { type:'string' }, bool = { type:'boolean' }, count = { type:'integer', minimum:0 };
const unit = { type:'number', minimum:0, maximum:1 };
const entry = object({ id:{...str, pattern:'^[a-f0-9-]{36}$'}, version:{ type:'integer', minimum:1 } });
const items = { type:'array', minItems:1, maxItems:MAX_REFERENCES, items:entry };
const model = { ...str, enum:models };
const effort = { ...str, enum:['high','medium'] };
const mode = { ...str, enum:['text-to-image','image-to-image','inpaint'] };
const size = { type:'integer', minimum:64, multipleOf:64 };
const steps = { type:'integer', minimum:1, maximum:50 };
const card = object({
  id:str, index:count, type:str, enabled:bool, active:bool, strength:{type:'number'}, fidelity:unit, preferSameOutfit:bool,
}, ['id','index','type','enabled','active','strength','fidelity']);
const cost = object({
  anlas:count, base_anlas:count, reference_anlas:count, held_references:count,
  basis:str, kind:str, stamina:{anyOf:[bool,{const:'unknown'}]}, model:str, mode, width:size, height:size,
});
const invalid = message => storeError(400,'invalid_reference_plan',message);

// Construct a separate, metadata-only input to the regular price calculator.
// Never read the editor, bitmaps, credentials or current account allowance.
export function planSavedReferences(args, { referenceLibrary }) {
  const { model, effort, mode, width, height } = args;
  const profile = getModelProfile(model);
  if (!profile.modes.includes(mode) || (model === NOVELAI_V5_CURATED_MODEL && effort !== 'high')) {
    throw invalid('Choose a supported V5 mode and effort.');
  }
  const error = resolutionError(width,height);
  if (error) throw invalid(error);
  const preset = { params:{ model, effort, width, height, steps:args.steps ?? profile.defaults.steps } };
  const { steps } = getEffectiveParams(preset);
  if (args.steps !== undefined && steps !== args.steps) throw invalid('This effort requires ' + steps + ' steps.');
  if (mode !== 'image-to-image' && args.strength !== undefined) throw invalid('Strength requires Image to Image.');
  const strength = mode === 'image-to-image' ? args.strength ?? defaultModeSettings(model).i2iStrength : 1;
  const cards = [];
  const seen = new Set();
  for (const {id,version} of args.items) {
    if (seen.has(id)) throw invalid('Select each saved entry once.');
    seen.add(id);
    const saved = referenceLibrary.get(id);
    if (version !== saved.version) throw storeError(409,'reference_changed','Refresh the reference list before planning.');
    if (cards.length + saved.snapshot.cards.length > MAX_REFERENCES) throw invalid('Too many reference cards.');
    for (const [index, card] of saved.snapshot.cards.entries()) {
      const { type, enabled, strength, fidelity = 1 } = card;
      if (!Number.isFinite(fidelity) || fidelity < 0 || fidelity > 1) throw invalid('Invalid reference fidelity.');
      cards.push({ kind:'precise', id, index, type, enabled, strength, fidelity,
        ...(supportsOutfitPreference(type) ? { preferSameOutfit:card.preferSameOutfit ?? (type === 'character&style') } : {}) });
    }
  }
  const virtual = { preset, mode, source:{width,height}, imageSettings:{[model]:{i2iStrength:strength}}, cards };
  const plan = imagePlan(virtual);
  if (!plan.canGenerate) throw invalid('Invalid generation conditions.');
  const price = generationCost(virtual, args.opus_available);
  return {
    items:args.items, conditions:{model,effort,mode,width,height,steps,strength,opus_available:args.opus_available ?? null},
    active:plan.precise.length, held:plan.held, disabled:cards.filter(c => !c.enabled).length,
    cards:cards.map(({kind,...card}, index) => ({...card,active:plan.precise.includes(cards[index])})),
    reference_fee:plan.fee, cost:price, actual_anlas:0,
  };
}

export const actions = [{
  name:'plan_references', version:'1', effect:'read', scope:'shared', models, undo:false, approval:'none',
  description:'Estimate one V5 image with saved single references and sets in the supplied order. Use id and version from reference_list. Does not load, generate, or query the account. Omit opus_available for an unverified estimate.',
  conditions:'Up to 16 cards. Full High text and Curated High text or image apply references. Medium uses 14 steps. Curated has no Inpaint.',
  inputSchema:object({
    items, model:{...model,default:NOVELAI_V5_FULL_MODEL}, effort:{...effort,default:'high'}, mode:{...mode,default:'text-to-image'},
    width:{...size,default:defaults.width}, height:{...size,default:defaults.height},
    steps:{...steps,description:'Defaults to the selected effort’s effective steps.'},
    strength:{...unit,description:'Image to Image strength only. Defaults to 0.7.'}, opus_available:bool,
  },['items']),
  outputSchema:object({
    items, conditions:object({model,effort,mode,width:size,height:size,steps,strength:unit,opus_available:{anyOf:[bool,{type:'null'}]}}),
    cards:{type:'array',items:card}, active:count, held:count, disabled:count, reference_fee:count, cost, actual_anlas:{type:'integer',const:0},
  }),
  execute:planSavedReferences,
}];
