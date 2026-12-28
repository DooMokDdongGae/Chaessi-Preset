import { getModelProfile, isV5Model, NOVELAI_V5_FULL_MODEL } from './model-profiles.js';
import { sanitizePresetSnapshot, sanitizeCharacters } from './editor-state.js';
import { PRESET_SCHEMA } from './preset-schema.js';

export function isPromptRecord(preset) {
  return (preset?.metadata?.prompt_only === true || preset?.metadata?.schema === 'chaessi-prompt/v1') && !Object.hasOwn(preset, 'params');
}

function readParts(preset, model) {
  const parts = preset?.prompt_parts;
  if (typeof parts?.base !== 'string' || typeof parts.undesired !== 'string' || !Array.isArray(parts.characters))
    throw new Error('Invalid prompt record.');
  if (!isV5Model(model)) throw new Error('Unsupported preset model.');
  if (parts.characters.length > getModelProfile(model).maxCharacters)
    throw new Error('Character count exceeds model capacity.');
  for (const card of parts.characters) {
    if (!card || typeof card !== 'object' || Array.isArray(card) ||
        [card.prompt, card.undesired].some(value => value !== undefined && typeof value !== 'string'))
      throw new Error('Invalid character card.');
  }
  return { base: parts.base, undesired: parts.undesired, characters: sanitizeCharacters(parts.characters) };
}

// Saved prompt records never carry inactive models, generation settings or imported source data.
export function promptRecord(preset) {
  const { id, name, created_at, updated_at, thumbnail_path, app, category, subCategory } = preset.metadata || {};
  const schema = preset.metadata?.schema === 'chaessi-prompt/v1' ? PRESET_SCHEMA : preset.metadata?.schema;
  const model = isPromptRecord(preset) ? NOVELAI_V5_FULL_MODEL : preset.params?.model;
  return {
    metadata: { schema, id, name, created_at, updated_at, thumbnail_path, app, prompt_only: true,
      ...(category !== undefined && { category }), ...(subCategory !== undefined && { subCategory }) },
    prompt_parts: readParts(preset, model),
  };
}

export function applySavedPreset(current, saved, includeSettings = false) {
  const only = isPromptRecord(saved);
  if (!only && !isV5Model(saved?.params?.model)) throw new Error('Unsupported preset model.');
  if (includeSettings && only) throw new Error('This preset has no generation settings.');
  const parts = readParts(saved, includeSettings ? saved.params.model : current.params.model);
  if (includeSettings) return sanitizePresetSnapshot(saved);
  const { prompt_only, ...metadata } = only ? promptRecord(saved).metadata : saved.metadata;
  return { ...structuredClone(current), metadata: structuredClone(metadata), prompt_parts: parts };
}
