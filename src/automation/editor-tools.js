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
const promptField = choice('positive', 'undesired');
const price = { opus_available: { type: ['boolean', 'null'], description: 'Optional value from account usage. If absent, eligible estimates are conditional.' } };
const raw = { anyOf: [string, { type: 'object', additionalProperties: true }] };
export const expectedRevision = { type: 'string', minLength: 1, description: 'Revision returned by workspace_get. Stale edits fail without changing the draft.' };
const slotId = { type: 'string', minLength: 1, description: 'Unique saved character ID instead of index.' };
const section = choice('preset', 'character', 'base', 'uc', 'params');
export const editorTools = {
  editor_options: ['List model profiles, active generation modes, resolution presets and camera controls.', 'read', {}, []],
  workspace_get: ['Read this operator’s revision, current preset, prompts, camera, generation mode and undo state. Images are retrieved separately.', 'read', {}, []],
  workspace_edit: ['Patch the current draft. Model and Effort switch first. Supplied characters replace the list. Prompts are literal.', 'write', {
    name: string, base: string, undesired: string, params, characters: array(object({ id: string, ...character.properties })), position_mode,
  }, []],
  workspace_reset: ['Clear the temporary workbench including images and camera. Undoable. Saved data is retained.', 'delete', {}, []],
  workspace_previous: ['Swap the current preset with the preceding workbench. This is separate from step-by-step undo.', 'write', {}, []],
  workspace_restore: ['Restore the last saved or loaded full preset for this operator.', 'write', {}, []],
  workspace_undo: ['Undo the preceding draft operation, including image state.', 'write', {}, []],
  workspace_redo: ['Reapply the undone draft operation.', 'write', {}, []],
  character_edit: ['Patch or move a character by index. Omit index to add a slot. Use to for its final zero-based position.', 'write', { index, slot_id: slotId, to: index, character }, []],
  character_remove: ['Remove a character from the temporary draft. No saved file is changed.', 'delete', { index }, ['index']],
  prompt_edit: ['Replace a UTF-16 range with literal text or a stored wildcard by ID. With no range, replace the field. For insertion set start alone. Mode append concatenates the literal input.', 'write',
    { index, slot_id: slotId, mode: choice('replace', 'append'), field: promptField, text: string, wildcard_id: string, start: int, end: int }, ['field']],
  preset_apply: ['Load prompts and cards, retaining current settings. Set include_settings to explicitly restore a full snapshot or revision. Append uses remembered or supplied UTF-16 carets. Use null for newline fallback.', 'write',
    { kind: section, id: string, revision_id: string, include_settings: bool, slot_id: slotId, index, action: choice('replace', 'append'), prompt_offset: seed, undesired_offset: seed }, ['kind', 'id']],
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
  inspect_tags: ['Inspect literal prompt segments, whitespace, duplicates and camera terms. UTF-16 offsets are end-exclusive.', 'read', { text: string }, ['text'],
    { outputSchema: object({ text: string, offset_unit: string, tags: array({ type: 'object' }), duplicates: array({ type: 'object' }), camera_tags: array({ type: 'object' }) },
      ['text', 'offset_unit', 'tags', 'duplicates', 'camera_tags']) }],
  prompt_tokens: ['Count the current editor text with the app model tokenizer and context ranges. No clipping.', 'read', {}, []],
  generation_preview: ['Preview the first request without external calls or counter advancement. Pass the single-use preview_id to generation_submit. max_anlas covers all turns without assuming free allowance. Random text, sequential choices and automatic seeds may vary after turn one.', 'read', { ...price, raw:{type:'boolean'}, count:{type:'integer',minimum:1} }, []],
  generation_cost: ['Estimate Anlas for one image including effective reference fees. No network request.', 'read', price, []],
};

// Build batch schemas before adding the outer revision guard. Nested commands
// use the same inputs as their standalone operations, never a nested transaction.
function commandsFor(ops) {
  const oneOf = ops.map(op => {
    const [, , properties, required] = editorTools[op];
    return object({ op: choice(op), args: object(properties, required) }, ['op', 'args']);
  });
  return { type: 'array', minItems: 1, maxItems: 128, items: { oneOf } };
}
const mutations = ['workspace_edit', 'character_edit', 'character_remove', 'prompt_edit'];
export const storedCommands = commandsFor([...mutations, 'preset_apply']);
editorTools.workspace_batch = [
  'Apply 1–128 ordered draft commands atomically with a single Undo. Read revision with workspace_get first.',
  'write', { commands: commandsFor([...mutations, 'camera_edit']) }, ['commands', 'expected_revision'],
];
for (const definition of Object.values(editorTools)) {
  if (['write', 'delete'].includes(definition[1])) definition[2] = { ...definition[2], expected_revision: expectedRevision };
}
