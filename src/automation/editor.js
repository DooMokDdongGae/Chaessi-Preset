import { randomUUID } from 'node:crypto';
import { createDefaultPreset, createCharacterPart } from '../state/preset-schema.js';
import { getModelProfile, getEffectiveParams, isV5Model, MODEL_PROFILES, NOVELAI_V5_FULL_MODEL } from '../state/model-profiles.js';
import { switchPresetModel, syncActiveModelState } from '../state/model-state.js';
import { switchPresetEffort } from '../state/effort-state.js';
import { RESOLUTION_PRESETS, classifyResolution } from '../state/resolutions.js';
import { renumberCharacters, sanitizeCharacters, sanitizePresetSnapshot, withHistoryParams } from '../state/editor-state.js';
import { insertPresetText } from '../ui/preset-append.js';
import { createPromptWorkflow } from '../ui/prompt-workflow.js';
import { transferCatalogue, planTransfer } from '../ui/transfer-plan.js';
import { findPositionOverlaps } from '../ui/character-position-pad.js';
import { defaultCamera, normalizeCamera, compileCamera, CAMERA_SCHEMA, SHOTS, HEIGHTS, AXES } from '../camera-input/model.js';
import { assertNoSecretMaterial, sanitizeStoreId } from '../services/file-store-utils.js';
import { imageWorkspace, imageRequest, imagePlan } from './image.js';
import { countTokens, generationCost } from './editor-analysis.js';
export { editorTools } from './editor-tools.js';

const full = NOVELAI_V5_FULL_MODEL;
const textMode = 'text-to-image';
const workflows = new WeakMap();
const endpoints = new Map([
  ['preset', 'presets'], ['character', 'character-presets'], ['base', 'base-prompts'],
  ['uc', 'undesired-prompts'], ['params', 'params-presets'],
]);

export function createWorkspace() {
  const preset = createDefaultPreset({ params: { model: full, ...getModelProfile(full).defaults } });
  const ws = { ...imageWorkspace(), preset, modeByModel: {}, camera: defaultCamera(), carets: {} };
  const history = { undo: [], redo: [], prompts: createPromptWorkflow() };
  workflows.set(ws, history);
  history.prompts.markSaved(preset);
  return ws;
}

// Keep immutable strings (including PNG data) shared across draft checkpoints.
// The image workbench also uses structured-cloneable typed arrays for local pixels.
function copy(value) {
  if (!value || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map(copy);
  if (Object.getPrototypeOf(value) !== Object.prototype) return structuredClone(value);
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, copy(item)]));
}

export function checkpoint(ws) {
  const history = workflows.get(ws);
  history.undo.push(copy(ws));
  if (history.undo.length > 16) history.undo.shift();
  history.redo.length = 0;
}

function replace(ws, next) {
  for (const key of Object.keys(ws)) if (!Object.hasOwn(next, key)) delete ws[key];
  Object.assign(ws, next);
}

function step(ws, direction) {
  const history = workflows.get(ws);
  const previous = history[direction].pop();
  if (!previous) throw new Error('No draft change to ' + direction + '.');
  history[direction === 'undo' ? 'redo' : 'undo'].push(copy(ws));
  replace(ws, previous);
}

export function markSaved(ws, preset) {
  ws.preset = copy(preset);
  workflows.get(ws).prompts.markSaved(ws.preset);
}

export function snapshot(ws) {
  return copy({ preset: ws.preset, ...imageRequest(ws),
    ...(ws.camera.enabled ? { camera_input: normalizeCamera(ws.camera) } : {}) });
}

function slot(parts, index) {
  if (index === undefined) return parts;
  if (!Number.isInteger(index) || !parts.characters[index]) throw new Error('Character slot does not exist.');
  return parts.characters[index];
}

export function presetData(ws, kind, index) {
  const { preset } = ws;
  if (kind === 'preset') return syncActiveModelState(copy(preset));
  if (kind === 'params') return { params: copy(preset.params) };
  const parts = preset.prompt_parts;
  if (kind === 'uc') return { undesired: parts.undesired };
  if (kind !== 'character' && kind !== 'base') throw new Error('Unknown preset kind.');
  if (index != null && kind === 'character') {
    const { prompt, undesired } = slot(parts, index);
    return { prompt, undesired };
  }
  return { prompt: parts.base, undesired: parts.undesired };
}

function describe(ws) {
  const history = workflows.get(ws);
  const { params, prompt_parts } = ws.preset;
  return {
    preset: copy(ws.preset), mode: ws.mode, camera: copy(ws.camera),
    has_previous: history.prompts.hasPrevious(),
    dirty: Boolean(history.prompts.isDirty(ws.preset)),
    can_undo: !!history.undo.length, can_redo: !!history.redo.length,
    resolution: classifyResolution(params.width, params.height),
    overlaps: findPositionOverlaps(prompt_parts.characters),
    ...(params.effort !== 'unknown' ? { effective_params: getEffectiveParams(ws.preset) } : {}),
  };
}

function patchPreset(ws, args) {
  const { params = {} } = args;
  if (params.model && params.model !== ws.preset.params.model) {
    if (!isV5Model(params.model)) throw new Error('Choose a supported V5 model.');
    ws.preset = switchPresetModel(ws.preset, params.model);
  }
  if (params.effort && params.effort !== ws.preset.params.effort) {
    ws.preset = switchPresetEffort(ws.preset, params.effort);
  }
  const { metadata, prompt_parts: parts } = ws.preset;
  Object.assign(ws.preset.params, params);
  if (args.name !== undefined) metadata.name = args.name.trim() || 'Untitled Preset';
  for (const field of ['base', 'undesired']) if (args[field] !== undefined) parts[field] = args[field];
  if (args.characters) {
    const limit = getModelProfile(ws.preset.params.model).maxCharacters;
    if (args.characters.length > limit) throw new Error('Character count exceeds model capacity.');
    parts.characters = sanitizeCharacters(args.characters);
  }
  if (args.position_mode) for (const c of parts.characters) c.position_mode = args.position_mode;
}

function editCharacter(preset, args, remove) {
  const parts = preset.prompt_parts;
  const list = parts.characters;
  const index = args.index ?? list.length;
  if (!remove && args.index === undefined) {
    if (index >= getModelProfile(preset.params.model).maxCharacters) throw new Error('Character slots are full.');
    const custom = list.length && list.every(c => c.position_mode === 'custom');
    list.push(createCharacterPart({ name: 'Character ' + (index + 1), position_mode: custom ? 'custom' : 'auto' }));
  }
  const current = slot(parts, index);
  if (remove) list.splice(index, 1);
  else {
    Object.assign(current, args.character);
    if (args.to !== undefined && args.to !== index) {
      slot(parts, args.to);
      list.splice(args.to, 0, list.splice(index, 1)[0]);
    }
  }
  parts.characters = sanitizeCharacters(remove || args.to !== undefined ? renumberCharacters(list) : list);
}

function transfer(preset, items) {
  const parts = preset.prompt_parts;
  const catalogue = transferCatalogue(preset, getModelProfile(preset.params.model).maxCharacters, new Map());
  catalogue.revision = randomUUID();
  const request = items.map(({ number, source, field, mode, text }) => ({
    slot: number <= parts.characters.length ? catalogue.targets.find(t => t.number === number)?.slot : 'new:' + (number - parts.characters.length),
    source: source ?? { image: 1, number, field }, field, mode, text,
  }));
  const plan = planTransfer({ requestId: randomUUID(), revision: catalogue.revision, items: request }, catalogue, parts);
  const custom = parts.characters.length && parts.characters.every(c => c.position_mode === 'custom');
  for (const { number, requested } of plan.createdSlots) {
    parts.characters.push(createCharacterPart({ name: 'Character ' + number, enabled: requested, position_mode: custom ? 'custom' : 'auto' }));
  }
  for (const { number, property, after } of plan.groups) (number ? parts.characters[number - 1] : parts)[property] = after;
}

async function editPrompt(ws, args, api) {
  const target = slot(ws.preset.prompt_parts, args.index);
  const field = args.field === 'undesired' ? 'undesired' : args.index === undefined ? 'base' : 'prompt';
  const before = target[field];
  if ((args.wildcard_id === undefined) === (args.text === undefined)) throw new Error('Supply either text or wildcard_id.');
  const start = args.start ?? 0;
  const end = args.end ?? args.start ?? before.length;
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || start > end || end > before.length) {
    throw new Error('Invalid prompt range.');
  }
  const text = args.text ?? '__' + (await api('GET', '/api/wildcards/' + sanitizeStoreId(args.wildcard_id))).wildcard.key + '__';
  target[field] = before.slice(0, start) + text + before.slice(end);
  ws.carets[(args.index ?? 'base') + ':' + field] = { text: target[field], offset: start + text.length };
}

async function loadPreset(ws, args, api) {
  const { kind, index, revision_id: revision } = args;
  if (!endpoints.has(kind)) throw new Error('Unknown preset kind.');
  if (revision !== undefined && kind !== 'preset') throw new Error('Only full presets have revisions.');
  const path = '/api/' + endpoints.get(kind) + '/' + sanitizeStoreId(args.id);
  const { preset } = await api('GET', path + (revision === undefined ? '' : '/revisions/' + sanitizeStoreId(revision)));
  if (kind === 'preset' || kind === 'params') {
    if (args.action === 'append' || index !== undefined) throw new Error('This preset applies to the whole workbench.');
    if (kind === 'preset') ws.preset = sanitizePresetSnapshot(preset);
    else ws.preset.params = { ...ws.preset.params, ...preset.params };
    ws.carets = {};
    return;
  }
  const target = slot(ws.preset.prompt_parts, index);
  if (kind === 'character' && index !== undefined && args.action !== 'append') target.name = preset.name;
  for (const key of ['prompt', 'undesired']) {
    if (kind === 'uc' && key !== 'undesired') continue;
    if (kind === 'base' && key === 'undesired' && preset.undesired == null) continue;
    const field = key === 'prompt' && index === undefined ? 'base' : key;
    const id = (index ?? 'base') + ':' + field;
    if (args.action === 'append') {
      const remembered = ws.carets[id];
      const explicit = args[key + '_offset'];
      const offset = explicit !== undefined ? explicit : remembered?.text === target[field] ? remembered.offset : null;
      const result = insertPresetText(target[field], preset[key], offset);
      target[field] = result.text;
      ws.carets[id] = result;
    } else {
      delete ws.carets[id];
      target[field] = preset[key] ?? '';
    }
  }
}

function reuseHistory(ws, record, part) {
  const seed = record.generation?.seed;
  if (part === 'seed') {
    if (seed == null) throw new Error('This generation has no seed.');
    ws.preset.params.seed = seed;
  } else if (part === 'params') {
    const next = withHistoryParams(ws.preset, record);
    if (!next) throw new Error('This generation has no reusable params.');
    ws.preset = next;
  } else {
    const saved = record.camera_input;
    const camera = part === 'camera_resume' || part === 'camera_new';
    if (part === 'camera_resume' && saved?.schema !== CAMERA_SCHEMA) throw new Error('Camera data cannot be resumed.');
    const preset = camera ? saved?.original_preset ?? record.internal_preset : record.internal_preset;
    if (!preset?.prompt_parts || !preset.params) throw new Error('No reusable preset snapshot.');
    ws.preset = sanitizePresetSnapshot(preset);
    if (seed != null) ws.preset.params.seed = seed;
    if (camera) {
      ws.camera = part === 'camera_resume' ? normalizeCamera(saved.state) : defaultCamera(true);
      ws.mode = textMode;
    }
  }
}

function changeCamera(ws, args) {
  const old = args.reset ? defaultCamera(true) : ws.camera;
  const patch = args.camera || {};
  const overrides = { ...old.overrides, ...patch.overrides };
  for (const axis of AXES) if (overrides[axis] === null) delete overrides[axis];
  ws.camera = normalizeCamera({ ...old, ...patch, weights: { ...old.weights, ...patch.weights }, overrides });
  return compileCamera(ws.preset, ws.camera);
}

const cameraPath = '/api/camera-input/work';
const allFields = { applyBasePrompt: true, applyUndesired: true, applyCharacters: true, applyParams: true };

export async function edit(name, args, ctx) {
  const { ws, api } = ctx;
  switch (name) {
    case 'editor_options':
      return {
        models: Object.values(MODEL_PROFILES).map(p => {
          const preciseModes = p.modes.filter(mode => imagePlan({
            mode, cards: [], preset: { params: { model: p.id, effort: 'high' } },
          }).preciseAvailable);
          return { ...p, generation_enabled: isV5Model(p.id),
            capabilities: { ...p.capabilities, preciseReference: !!preciseModes.length },
            precise_modes_high: preciseModes };
        }),
        resolutions: RESOLUTION_PRESETS, camera: { defaults: defaultCamera(), shots: SHOTS, heights: HEIGHTS, axes: AXES },
      };
    case 'workspace_get': return describe(ws);
    case 'workspace_undo': step(ws, 'undo'); return describe(ws);
    case 'workspace_redo': step(ws, 'redo'); return describe(ws);
    case 'prompt_tokens': return countTokens(ws.preset);
    case 'generation_cost': return generationCost(ws, args.opus_available);
    case 'generation_preview': {
      const preview = await ctx.preview(snapshot(ws));
      return { ...preview, tokens: await countTokens(preview.preset), cost: generationCost(ws, args.opus_available) };
    }
    case 'import_parse': return api('POST', '/api/import/raw-json', { json: args.raw_json });
    case 'camera_get':
      if (args.id !== undefined) return api('GET', cameraPath + '/' + sanitizeStoreId(args.id));
      if (args.list) return api('GET', cameraPath);
      return compileCamera(ws.preset, ws.camera);
    case 'camera_save': return api('POST', cameraPath, { name: args.name, camera: ws.camera, preset: ws.preset });
  }

  // Work on a detached draft. A failed import, invalid slot or camera expression
  // must leave both this editor and its undo/redo history intact.
  const next = name === 'workspace_reset' ? createWorkspace() : copy(ws);
  if (!['preset_apply', 'prompt_edit'].includes(name)) next.carets = {};
  let result = {};
  let forceText = false;
  switch (name) {
    case 'workspace_reset': break;
    case 'workspace_previous': {
      const prompts = workflows.get(ws).prompts;
      if (!prompts.hasPrevious()) throw new Error('No previous workbench.');
      next.preset = prompts.swapPrevious(ws.preset);
      break;
    }
    case 'workspace_restore': next.preset = workflows.get(ws).prompts.saved(); break;
    case 'workspace_edit': patchPreset(next, args); break;
    case 'character_edit': case 'character_remove': editCharacter(next.preset, args, name === 'character_remove'); break;
    case 'prompt_edit': await editPrompt(next, args, api); break;
    case 'prompt_transfer': transfer(next.preset, args.items); break;
    case 'preset_apply': await loadPreset(next, args, api); break;
    case 'history_apply': {
      const { generation } = await api('GET', '/api/generations/' + sanitizeStoreId(args.id));
      reuseHistory(next, generation, args.part);
      forceText = args.part === 'camera_resume' || args.part === 'camera_new';
      break;
    }
    case 'import_apply': {
      if ((args.raw_json === undefined) === (args.import_result === undefined)) throw new Error('Supply raw_json or import_result.');
      const parsed = args.import_result ?? (await api('POST', '/api/import/raw-json', { json: args.raw_json })).import_result;
      const applied = await api('POST', '/api/import/apply', {
        import_result: parsed, current_preset: next.preset, options: args.options ?? allFields,
      });
      next.preset = sanitizePresetSnapshot(applied.preset);
      result = { applied: applied.applied, warnings: applied.warnings };
      if (args.camera_new) {
        next.camera = defaultCamera(true);
        forceText = true;
      }
      break;
    }
    case 'camera_edit': result = { preview: changeCamera(next, args) }; break;
    case 'camera_load': {
      const { work } = await api('GET', cameraPath + '/' + sanitizeStoreId(args.id));
      next.camera = normalizeCamera(work.camera);
      next.preset = sanitizePresetSnapshot(work.preset);
      forceText = true;
      break;
    }
    default: throw new Error('Unknown editor operation.');
  }
  if (name === 'preset_apply' && args.action === 'append' &&
      JSON.stringify(next.preset.prompt_parts) === JSON.stringify(ws.preset.prompt_parts)) {
    return describe(ws);
  }
  // The UI's next form sync fills in fields omitted by inpaint History.
  const params = next.preset.params;
  if (name === 'history_apply' && isV5Model(params.model)) {
    params.dataset ??= 'anime';
    params.effort ??= 'high';
  }
  if (params.effort !== 'unknown') getEffectiveParams(next.preset);
  assertNoSecretMaterial({ preset: next.preset, camera: next.camera }, 'draft');
  const from = ws.preset.params.model;
  const to = next.preset.params.model;
  if (name !== 'workspace_reset' && from !== to) {
    next.modeByModel[from] = ws.mode;
    const modes = getModelProfile(to).modes;
    const preferred = next.modeByModel[to];
    next.mode = modes.includes(preferred) ? preferred : modes.includes(next.mode) ? next.mode : textMode;
  }
  if (forceText) next.mode = textMode;
  if (['workspace_restore','preset_apply','history_apply','camera_load','import_apply'].includes(name) ||
      (name === 'workspace_edit' && (from !== to || ws.preset.params.effort !== next.preset.params.effort))) {
    workflows.get(ws).prompts.checkpoint(ws.preset);
  }
  checkpoint(ws);
  replace(ws, next);
  if (name === 'preset_apply' && args.kind === 'preset' && args.revision_id === undefined) markSaved(ws, ws.preset);
  return { ...describe(ws), ...result };
}
