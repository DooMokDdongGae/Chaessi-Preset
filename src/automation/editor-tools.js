import { NOVELAI_V5_FULL_MODEL, NOVELAI_V5_CURATED_MODEL, getModelProfile } from '../state/model-profiles.js';
import { AXES, HEIGHTS, SHOTS } from '../camera-input/model.js';

const string = { type: 'string' };
const bool = { type: 'boolean' };
const num = { type: 'number' };
const int = { type: 'integer' };
const seed = { type: ['integer', 'null'] };
const index = { type: 'integer', minimum: 0, description: 'Zero-based character slot. Omit for Base on prompt operations.' };
const object = (properties, required = []) => ({ type: 'object', properties, required, additionalProperties: false });
const array = items => ({ type: 'array', items });
const choice = (...values) => ({ type: 'string', enum: values });
const unit = { type: 'number', minimum: 0, maximum: 1 };
const position_mode = choice('auto', 'custom');
const character = object({
  name: string, enabled: bool, prompt: string, undesired: string, position_mode,
  centers: array(object({ x: unit, y: unit }, ['x', 'y'])),
});
const params = object({
  model: choice(NOVELAI_V5_FULL_MODEL, NOVELAI_V5_CURATED_MODEL),
  effort: choice('high', 'medium'), dataset: choice('anime', 'furry'),
  width: int, height: int, steps: int, scale: num, cfg_rescale: num,
  sampler: choice(...getModelProfile(NOVELAI_V5_FULL_MODEL).samplers),
  seed, extra_noise_seed: seed, n_samples: { type: 'integer', enum: [1] },
  noise_schedule: string, qualityToggle: bool, qualityPreset: choice('standard', 'light', 'none'),
  ucPreset: { type: 'integer', minimum: 0, maximum: 4 }, transparentBackground: bool,
  sm: bool, sm_dyn: bool, dynamic_thresholding: bool,
});
const axes = value => object(Object.fromEntries(AXES.map(axis => [axis, value])));
const camera = object({
  enabled: bool, excludeBaseTags: bool, yaw: num, elevation: num, roll: num, tilt: num, pan: num,
  shot: choice(...SHOTS), height: choice(...HEIGHTS), weights: axes(num),
  overrides: axes({ type: ['string', 'null'], description: 'Use null to restore automatic wording.' }),
});
const transferField = choice('positive', 'undesired');
const transfer = object({
  source: object({ image: int, number: int, field: transferField }, ['image', 'number', 'field']),
  number: { type: 'integer', minimum: 0, description: '0 for Base, 1 for the first character; subsequent numbers can create new slots.' },
  field: transferField, mode: choice('replace', 'append'), text: string,
}, ['number', 'field', 'mode', 'text']);
const price = { opus_available: { type: ['boolean', 'null'], description: 'Optional value from account usage. If absent, eligible estimates are conditional.' } };
const raw = { anyOf: [string, { type: 'object', additionalProperties: true }] };
const section = choice('preset', 'character', 'base', 'uc', 'params');
export const editorTools = {
  editor_options: ['List model profiles, active generation modes, resolution presets and camera controls.', 'read', {}, []],
  workspace_get: ['Read this operator’s current preset, prompts, camera, generation mode and undo state. Images are retrieved separately.', 'read', {}, []],
  workspace_edit: ['Patch the current draft. Model and Effort switch first. Supplied characters replace the list. Prompts are literal.', 'write', {
    name: string, base: string, undesired: string, params, characters: array(object({ id: string, ...character.properties })), position_mode,
  }, []],
  workspace_reset: ['Clear the temporary workbench including images and camera. Undoable. Saved data is retained.', 'delete', {}, []],
  workspace_previous: ['Swap the current preset with the preceding workbench. This is separate from step-by-step undo.', 'write', {}, []],
  workspace_restore: ['Restore the last saved or loaded full preset for this operator.', 'write', {}, []],
  workspace_undo: ['Undo the preceding draft operation, including image state.', 'write', {}, []],
  workspace_redo: ['Reapply the undone draft operation.', 'write', {}, []],
  character_edit: ['Patch or move a character by index. Omit index to add a slot. Use to for its final zero-based position.', 'write', { index, to: index, character }, []],
  character_remove: ['Remove a character from the temporary draft. No saved file is changed.', 'delete', { index }, ['index']],
  prompt_edit: ['Replace a UTF-16 range with literal text or a stored wildcard by ID. With no range, replace the field. For insertion set start alone.', 'write',
    { index, field: transferField, text: string, wildcard_id: string, start: int, end: int }, ['field']],
  prompt_transfer: ['Apply Metadata Reader field transfers atomically with its append, replace and new-slot rules. Destination 0 is Base, 1 is first character.', 'write',
    { items: array(transfer) }, ['items']],
  preset_apply: ['Load a saved preset into this draft, optionally a full preset revision. Append uses remembered or supplied UTF-16 carets. Use null for newline fallback.', 'write',
    { kind: section, id: string, revision_id: string, index, action: choice('replace', 'append'), prompt_offset: seed, undesired_offset: seed }, ['kind', 'id']],
  history_apply: ['Reuse a History seed, params, full draft, new camera or recorded camera. Use the image tools for source pixels.', 'write',
    { id: string, part: choice('seed', 'params', 'preset', 'camera_new', 'camera_resume') }, ['id', 'part']],
  import_parse: ['Inspect raw NovelAI JSON with the app importer without changing the draft.', 'read', { raw_json: raw }, ['raw_json']],
  import_apply: ['Apply raw JSON or the import_result from the app JSON/image reader. Omit options for all fields. camera_new starts a fresh camera from the imported draft.', 'write',
    { raw_json: raw, import_result: { type: 'object', additionalProperties: true }, camera_new: bool,
      options: object({ applyBasePrompt: bool, applyUndesired: bool, applyCharacters: bool, applyParams: bool }) }, []],
  camera_get: ['Inspect current camera, generated copy and conflicts, list saved work, or fetch one work by id.', 'read',
    { id: string, list: bool }, []],
  camera_edit: ['Patch camera, optionally reset first. Set enabled to apply it on generation. Does not overwrite prompt text.', 'write',
    { reset: bool, camera }, []],
  camera_save: ['Save current camera, prompts and settings as new named work in the shared app library.', 'write', { name: string }, ['name']],
  camera_load: ['Resume saved camera work in Text to Image mode.', 'write', { id: string }, ['id']],
  prompt_tokens: ['Count the current editor text with the app model tokenizer and context ranges. No clipping.', 'read', {}, []],
  generation_preview: ['Dry-run the current generation. Resolve random text, wildcards and camera, build payload, count tokens and estimate cost. No request, reservation or counter advancement.', 'read', price, []],
  generation_cost: ['Estimate Anlas for one image including effective reference fees. No network request.', 'read', price, []],
};
