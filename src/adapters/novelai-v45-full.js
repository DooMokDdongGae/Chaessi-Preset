import {
  APP_NAME,
  APP_VERSION,
  DEFAULT_PARAMS,
  NOVELAI_GENERATE_ENDPOINT,
  NOVELAI_V5_GENERATE_ENDPOINT,
  NOVELAI_V45_FULL_MODEL,
  NOVELAI_V5_FULL_MODEL,
} from "../state/defaults.js";
import {
  createDefaultPreset as createSchemaDefaultPreset,
  normalizeCenters,
  PRESET_SCHEMA,
  READABLE_PRESET_SCHEMAS,
} from "../state/preset-schema.js";
import { NOVELAI_V5_CURATED_MODEL, isV5ApiModel, getPresetEffort } from "../state/model-profiles.js";

const SUPPORTED_TOP_LEVEL_KEYS = new Set(["metadata", "prompt_parts", "params", "sources", "model_states", "effort_states"]);
const SUPPORTED_METADATA_KEYS = new Set(["schema", "id", "name", "created_at", "updated_at", "app", "thumbnail_path"]);
const SUPPORTED_PROMPT_KEYS = new Set(["base", "undesired", "characters"]);
const SUPPORTED_CHARACTER_KEYS = new Set(["id", "name", "enabled", "prompt", "undesired", "centers", "position_mode"]);
const SUPPORTED_SOURCE_KEYS = new Set(["imported_raw_payload", "imported_image_metadata"]);
const SUPPORTED_PARAM_KEYS = new Set([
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
]);

const FORBIDDEN_PAYLOAD_KEYS = [
  "Authorization",
  "Bearer",
  "apiKey",
  "token",
  "access_token",
  "request_type",
  "signed_hash",
  "image",
  "mask",
  "reference_image_multiple",
  "director_reference_images",
];
const FORBIDDEN_PRESET_KEYS = new Set([
  "authorization", "bearer", "apikey", "token", "access_token", "cookie", "set-cookie", "session",
  "signed_hash", "image_cache_secret_key", "image", "mask", "reference_image_multiple", "director_reference_images",
]);

export function createDefaultPreset(overrides = {}) {
  return createSchemaDefaultPreset(overrides);
}

export function buildGeneratePayload(preset) {
  const validation = validatePreset(preset);
  if (!validation.ok) {
    throw new Error(`Invalid preset: ${validation.errors.join("; ")}`);
  }

  const params = {
    ...DEFAULT_PARAMS,
    ...(preset.params ?? {}),
    model: NOVELAI_V45_FULL_MODEL,
  };
  const seed = normalizeSeed(params.seed);
  const extraNoiseSeed = params.extra_noise_seed == null
    ? seed
    : normalizeSeed(params.extra_noise_seed);
  const basePrompt = String(preset.prompt_parts?.base ?? "");
  const undesiredPrompt = String(preset.prompt_parts?.undesired ?? "");
  const characters = Array.isArray(preset.prompt_parts?.characters)
    ? preset.prompt_parts.characters.slice(0, 6).filter((character) => character.enabled !== false)
    : [];

  const positiveCharCaptions = characters
    .filter((character) => character.prompt || character.undesired)
    .map((character) => ({
      char_caption: String(character.prompt ?? ""),
      centers: normalizeCenters(character.centers),
    }));
  const negativeCharCaptions = characters
    .filter((character) => character.prompt || character.undesired)
    .map((character) => ({
      char_caption: String(character.undesired ?? ""),
      centers: normalizeCenters(character.centers),
    }));

  const payload = {
    input: basePrompt,
    model: NOVELAI_V45_FULL_MODEL,
    action: "generate",
    parameters: {
      params_version: 3,
      width: normalizeInteger(params.width, 832),
      height: normalizeInteger(params.height, 1216),
      n_samples: normalizeInteger(params.n_samples, 1),
      seed,
      extra_noise_seed: extraNoiseSeed,
      sampler: String(params.sampler || DEFAULT_PARAMS.sampler),
      steps: normalizeInteger(params.steps, 23),
      scale: normalizeNumber(params.scale, 4),
      cfg_rescale: normalizeNumber(params.cfg_rescale, 0),
      noise_schedule: String(params.noise_schedule || DEFAULT_PARAMS.noise_schedule),
      negative_prompt: undesiredPrompt,
      legacy: false,
      legacy_uc: false,
      legacy_v3_extend: false,
      add_original_image: true,
      prefer_brownian: true,
      ucPreset: normalizeInteger(params.ucPreset, 0),
      qualityToggle: params.qualityToggle !== false,
      use_coords: false,
      sm: Boolean(params.sm),
      sm_dyn: Boolean(params.sm_dyn),
      dynamic_thresholding: Boolean(params.dynamic_thresholding),
      skip_cfg_above_sigma: null,
      controlnet_strength: 1,
      inpaintImg2ImgStrength: 1,
      normalize_reference_strength_multiple: true,
      deliberate_euler_ancestral_bug: false,
      characterPrompts: [],
      v4_prompt: {
        caption: {
          base_caption: basePrompt,
          char_captions: positiveCharCaptions,
        },
        use_coords: false,
        use_order: true,
      },
      v4_negative_prompt: {
        caption: {
          base_caption: undesiredPrompt,
          char_captions: negativeCharCaptions,
        },
        legacy_uc: false,
      },
    },
  };

  const safety = validatePayloadSafety(payload);
  if (!safety.ok) {
    throw new Error(`Unsafe payload: ${safety.errors.join("; ")}`);
  }

  return payload;
}

export function buildSidecar({ preset, payload, status, responseInfo = {} }) {
  const parameters = payload.parameters;
  const createdAt = responseInfo.created_at ?? new Date().toISOString();
  return {
    app: {
      name: APP_NAME,
      version: APP_VERSION,
    },
    status,
    created_at: createdAt,
    generation_id: responseInfo.generation_id ?? null,
    preset: {
      schema: preset.metadata?.schema ?? PRESET_SCHEMA,
      id: preset.metadata?.id ?? null,
      name: preset.metadata?.name ?? "",
    },
    generation: {
      model: payload.model,
      logical_model: isV5ApiModel(payload.model) ? preset.params.model : payload.model,
      effort: isV5ApiModel(payload.model) ? getPresetEffort(preset) : null,
      dataset: payload.action === "infill" ? null : preset.params?.dataset || "anime",
      mode_policy: payload.action === "infill" ? "chaessi-inpaint-strategy" : "official",
      action: payload.action,
      prompt: payload.input,
      undesired_prompt: parameters.negative_prompt,
      seed: parameters.seed,
      extra_noise_seed: parameters.extra_noise_seed,
      width: parameters.width,
      height: parameters.height,
      steps: parameters.steps,
      scale: parameters.scale,
      cfg_rescale: parameters.cfg_rescale,
      sampler: parameters.sampler,
      noise_schedule: parameters.noise_schedule,
      n_samples: parameters.n_samples,
      qualityToggle: preset.params?.qualityToggle,
      ucPreset: parameters.ucPresetId === "heavy" ? 0 : preset.params?.ucPreset,
      sm: parameters.sm,
      sm_dyn: parameters.sm_dyn,
      dynamic_thresholding: parameters.dynamic_thresholding,
      qualityPreset: preset.params?.qualityPreset,
      qualityPresetId: parameters.qualityPresetId,
      ucPresetId: parameters.ucPresetId,
      tag_hint_qt: parameters.tag_hint_qt,
      tag_hint_uc_preset: parameters.tag_hint_uc_preset,
      transparentBackground: preset.params?.transparentBackground === true,
      characterPrompts: parameters.characterPrompts,
      use_coords: parameters.use_coords,
    },
    output: {
      image_filename: responseInfo.image_filename ?? null,
      sidecar_filename: responseInfo.sidecar_filename ?? null,
      response_container: responseInfo.response_container ?? "zip",
      response_image_entry: responseInfo.response_image_entry ?? null,
      response_content_type: responseInfo.response_content_type ?? null,
      received_image_format: responseInfo.received_image_format ?? null,
      saved_image_format: "png",
      actual_generation_params: responseInfo.actual_generation_params ?? null,
      metadata_source: responseInfo.metadata_source ?? null,
      content_disposition: responseInfo.content_disposition ?? null,
      stream_event_count: responseInfo.stream_event_count ?? null,
      stream_intermediate_count: responseInfo.stream_intermediate_count ?? null,
    },
    request: {
      endpoint: isV5ApiModel(payload.model) ? NOVELAI_V5_GENERATE_ENDPOINT : NOVELAI_GENERATE_ENDPOINT,
      automatic_retry: false,
      created_at_utc: createdAt,
    },
    error: responseInfo.error ?? null,
    internal_preset: preset,
    raw_payload: payload,
  };
}

export function validatePreset(preset) {
  const errors = [];
  const warnings = [];

  if (!preset || typeof preset !== "object" || Array.isArray(preset)) {
    return { ok: false, errors: ["preset must be an object"], warnings };
  }

  warnUnknownKeys(preset, SUPPORTED_TOP_LEVEL_KEYS, "preset", warnings);
  if (!preset.metadata || typeof preset.metadata !== "object" || Array.isArray(preset.metadata)) {
    errors.push("metadata is required");
  } else {
    warnUnknownKeys(preset.metadata, SUPPORTED_METADATA_KEYS, "metadata", warnings);
    if (preset.metadata.schema && !READABLE_PRESET_SCHEMAS.includes(preset.metadata.schema)) {
      warnings.push(`metadata.schema is ${preset.metadata.schema}; expected ${PRESET_SCHEMA}`);
    }
    if (preset.metadata.name !== undefined && typeof preset.metadata.name !== "string") {
      errors.push("metadata.name must be a string");
    }
  }

  if (!preset.prompt_parts || typeof preset.prompt_parts !== "object") {
    errors.push("prompt_parts is required");
  } else {
    warnUnknownKeys(preset.prompt_parts, SUPPORTED_PROMPT_KEYS, "prompt_parts", warnings);
    if (typeof preset.prompt_parts.base !== "string") errors.push("prompt_parts.base must be a string");
    if (typeof preset.prompt_parts.undesired !== "string") errors.push("prompt_parts.undesired must be a string");
    if (!Array.isArray(preset.prompt_parts.characters)) {
      errors.push("prompt_parts.characters must be an array");
    } else {
      preset.prompt_parts.characters.forEach((character, index) => {
        if (!character || typeof character !== "object" || Array.isArray(character)) {
          errors.push(`prompt_parts.characters[${index}] must be an object`);
          return;
        }
        warnUnknownKeys(character, SUPPORTED_CHARACTER_KEYS, `prompt_parts.characters[${index}]`, warnings);
      });
    }
  }

  if (!preset.params || typeof preset.params !== "object") {
    errors.push("params is required");
  } else {
    warnUnknownKeys(preset.params, SUPPORTED_PARAM_KEYS, "params", warnings);
    if (preset.params.model && ![NOVELAI_V45_FULL_MODEL, NOVELAI_V5_FULL_MODEL, NOVELAI_V5_CURATED_MODEL].includes(preset.params.model)) {
      errors.push(`params.model is unsupported: ${preset.params.model}`);
    }
    if (preset.params.effort !== undefined && !["high", "medium", "unknown"].includes(preset.params.effort)) errors.push("params.effort must be high, medium or unknown");
    if (preset.params.model !== NOVELAI_V5_FULL_MODEL && preset.params.effort && preset.params.effort !== "high") errors.push("Effort is available only for V5 Full");
    if (preset.params.dataset !== undefined && !["anime", "furry"].includes(preset.params.dataset)) errors.push("params.dataset must be anime or furry");
  }

  if (!preset.sources || typeof preset.sources !== "object") {
    errors.push("sources is required");
  } else {
    warnUnknownKeys(preset.sources, SUPPORTED_SOURCE_KEYS, "sources", warnings);
  }

  findForbiddenPresetEntries(preset, "preset", errors);

  return { ok: errors.length === 0, errors, warnings };
}

function findForbiddenPresetEntries(value, path, errors) {
  if (!value || typeof value !== "object") return;
  if (Array.isArray(value)) {
    value.forEach((item, index) => findForbiddenPresetEntries(item, `${path}[${index}]`, errors));
    return;
  }
  for (const [key, child] of Object.entries(value)) {
    const childPath = `${path}.${key}`;
    if (FORBIDDEN_PRESET_KEYS.has(key.toLowerCase())) errors.push(`forbidden preset field detected: ${childPath}`);
    if (typeof child === "string" && (/^pst-[A-Za-z0-9_-]+$/.test(child.trim()) || /Bearer\s+[A-Za-z0-9._-]+/.test(child))) {
      errors.push(`possible credential detected at: ${childPath}`);
    }
    findForbiddenPresetEntries(child, childPath, errors);
  }
}

export function validatePayloadSafety(payload) {
  const errors = [];
  const warnings = [];

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return { ok: false, errors: ["payload must be an object"], warnings };
  }

  if (payload.model !== NOVELAI_V45_FULL_MODEL) {
    errors.push(`payload.model must be ${NOVELAI_V45_FULL_MODEL}`);
  }
  if (payload.action !== "generate") {
    errors.push("payload.action must be generate");
  }
  if (payload.parameters?.v4_prompt?.caption?.base_caption !== payload.input) {
    errors.push("v4_prompt base_caption must match top-level input");
  }
  if (payload.parameters?.negative_prompt !== payload.parameters?.v4_negative_prompt?.caption?.base_caption) {
    errors.push("v4_negative_prompt base_caption must match negative_prompt");
  }

  findForbiddenPayloadEntries(payload, "", errors);

  return { ok: errors.length === 0, errors, warnings };
}

function findForbiddenPayloadEntries(value, path, errors) {
  if (!value || typeof value !== "object") return;
  if (Array.isArray(value)) {
    value.forEach((item, index) => findForbiddenPayloadEntries(item, `${path}[${index}]`, errors));
    return;
  }

  for (const [key, child] of Object.entries(value)) {
    const childPath = path ? `${path}.${key}` : key;
    if (FORBIDDEN_PAYLOAD_KEYS.includes(key)) {
      errors.push(`forbidden payload field detected: ${childPath}`);
    }
    if (typeof child === "string" && /^pst-[A-Za-z0-9_-]+$/.test(child.trim())) {
      errors.push(`possible NovelAI token value detected at: ${childPath}`);
    }
    findForbiddenPayloadEntries(child, childPath, errors);
  }
}

function warnUnknownKeys(source, allowed, path, warnings) {
  for (const key of Object.keys(source)) {
    if (!allowed.has(key)) warnings.push(`Unsupported field ignored by adapter: ${path}.${key}`);
  }
}

function normalizeInteger(value, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.floor(number);
}

function normalizeNumber(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function normalizeSeed(value) {
  if (value === null || value === undefined || value === "") {
    return Math.floor(Math.random() * 4_294_967_295);
  }
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0) {
    return Math.floor(Math.random() * 4_294_967_295);
  }
  return Math.max(0, Math.min(Math.floor(number), 4_294_967_295));
}
