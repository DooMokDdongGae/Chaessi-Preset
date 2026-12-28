import { APP_NAME, APP_VERSION, NOVELAI_V5_GENERATE_ENDPOINT, NOVELAI_V5_FULL_MODEL } from "../state/defaults.js";
import { PRESET_SCHEMA, READABLE_PRESET_SCHEMAS } from "../state/preset-schema.js";
import { isV5Model, isV5ApiModel, getPresetEffort, getModelProfile } from "../state/model-profiles.js";

export { createDefaultPreset } from "../state/preset-schema.js";

const SUPPORTED_TOP_LEVEL_KEYS = new Set(["metadata", "prompt_parts", "params", "sources", "model_states", "effort_states", "raw"]);
const SUPPORTED_METADATA_KEYS = new Set(["schema", "id", "name", "created_at", "updated_at", "app", "thumbnail_path", "prompt_only", "category", "subCategory"]);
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
  "effort", "dataset", "raw",
]);

const FORBIDDEN_PRESET_KEYS = new Set([
  "authorization", "bearer", "apikey", "token", "access_token", "cookie", "set-cookie", "session",
  "signed_hash", "image_cache_secret_key", "image", "mask", "reference_image_multiple", "director_reference_images",
]);

export function buildSidecar({ preset, payload, status, responseInfo = {} }) {
  if (!isV5ApiModel(payload.model)) throw new Error("Unsupported generation model.");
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
      logical_model: preset.params.model,
      effort: getPresetEffort(preset),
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
      ucPreset: parameters.ucPresetId === "heavy" ? 0 : preset.params?.ucPreset,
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
      response_container: responseInfo.response_container ?? "msgpack",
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
      endpoint: NOVELAI_V5_GENERATE_ENDPOINT,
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

  if (preset.raw !== undefined && typeof preset.raw !== "boolean") errors.push("raw must be a boolean");
  warnUnknownKeys(preset, SUPPORTED_TOP_LEVEL_KEYS, "preset", warnings);
  if (!preset.metadata || typeof preset.metadata !== "object" || Array.isArray(preset.metadata)) {
    errors.push("metadata is required");
  } else {
    warnUnknownKeys(preset.metadata, SUPPORTED_METADATA_KEYS, "metadata", warnings);
    if (preset.metadata.schema && !READABLE_PRESET_SCHEMAS.includes(preset.metadata.schema)) {
      warnings.push(`metadata.schema is ${preset.metadata.schema}; expected ${PRESET_SCHEMA}`);
    }
    for (const field of ["category", "subCategory"]) {
      if (preset.metadata[field] != null && typeof preset.metadata[field] !== "string") errors.push("Expected a category string.");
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
    if (preset.params.raw !== undefined && typeof preset.params.raw !== "boolean") errors.push("params.raw must be a boolean");
    warnUnknownKeys(preset.params, SUPPORTED_PARAM_KEYS, "params", warnings);
    if (!isV5Model(preset.params.model)) {
      errors.push(`params.model is unsupported: ${preset.params.model}`);
    }
    if (isV5Model(preset.params.model) && preset.prompt_parts?.characters?.length > getModelProfile(preset.params.model).maxCharacters) {
      errors.push("Too many character slots for the selected model.");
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

function warnUnknownKeys(source, allowed, path, warnings) {
  for (const key of Object.keys(source)) {
    if (!allowed.has(key)) warnings.push(`Unsupported field ignored by adapter: ${path}.${key}`);
  }
}
