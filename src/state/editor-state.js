import { isV5Model, NOVELAI_V45_FULL_MODEL, NOVELAI_V5_FULL_MODEL } from "./model-profiles.js";
import { switchPresetEffort } from "./effort-state.js";

export function renumberCharacters(characters) {
  return characters.map((character, index) => ({
    ...character,
    name: /^Character \d+$/.test(character.name || "") ? `Character ${index + 1}` : character.name,
  }));
}

export function sanitizeCharacters(characters) {
  return (Array.isArray(characters) ? characters : []).map((character, index) => ({
    id: character.id || `character_${index + 1}`,
    name: character.name || `Character ${index + 1}`,
    enabled: character.enabled !== false,
    prompt: String(character.prompt || ""),
    undesired: String(character.undesired || ""),
    centers: Array.isArray(character.centers) && character.centers.length
      ? character.centers.map((center) => ({
        x: clampUnit(center?.x, 0.5),
        y: clampUnit(center?.y, 0.5),
      }))
      : [{ x: 0.5, y: 0.5 }],
    position_mode: character.position_mode === "custom" ? "custom" : "auto",
  }));
}

export function sanitizePresetSnapshot(preset) {
  const now = new Date().toISOString();
  return {
    ...preset,
    metadata: {
      ...(preset?.metadata || {}),
      name: preset?.metadata?.name || "Untitled Preset",
      updated_at: preset?.metadata?.updated_at || now,
    },
    prompt_parts: {
      base: String(preset?.prompt_parts?.base || ""),
      undesired: String(preset?.prompt_parts?.undesired || ""),
      characters: sanitizeCharacters(preset?.prompt_parts?.characters || []),
    },
    params: {
      ...(preset?.params || {}),
      model: preset?.params?.model || NOVELAI_V45_FULL_MODEL,
    },
    sources: {
      imported_raw_payload: preset?.sources?.imported_raw_payload ?? null,
      imported_image_metadata: preset?.sources?.imported_image_metadata ?? null,
    },
    ...(preset?.model_states && typeof preset.model_states === "object" ? { model_states: structuredClone(preset.model_states) } : {}),
  };
}

export function clampUnit(value, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.max(0, Math.min(1, number));
}

export function withHistoryParams(preset, record) {
  const source = record.image_operation ? record.internal_preset?.params || {} : record.generation || {};
  const allowed = [
    "model",
    "width",
    "height",
    "steps",
    "scale",
    "cfg_rescale",
    "sampler",
    "seed",
    "extra_noise_seed",
    "n_samples",
    "noise_schedule",
    "qualityToggle",
    "ucPreset",
    "sm",
    "sm_dyn",
    "dynamic_thresholding",
    "qualityPreset",
    "transparentBackground",
    "effort", "dataset",
  ];
  const params = {};
  for (const key of allowed) {
    if (source[key] !== undefined) params[key] = source[key];
  }
  if (!Object.keys(params).length) return null;
  let next = structuredClone(preset);
  const targetEffort = source.effort || (String(source.model).includes("-medium") ? "medium" : "high");
  if (next.params.model === NOVELAI_V5_FULL_MODEL && String(source.model).startsWith(NOVELAI_V5_FULL_MODEL)) next = switchPresetEffort(next, targetEffort);
  next.params = {
    ...next.params,
    ...params,
  };
  if (source.logical_model) next.params.model = source.logical_model;
  else if (String(source.model).startsWith("nai-diffusion-5-full")) {
    next.params.model = NOVELAI_V5_FULL_MODEL;
    next.params.effort = source.effort || (source.model.includes("-medium") ? "medium" : "high");
  }
  if (!isV5Model(next.params.model)) { delete next.params.effort; delete next.params.dataset; }
  return next;
}
