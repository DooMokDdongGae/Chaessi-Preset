import { isV5ApiModel, isV5Model, NOVELAI_V5_CURATED_MODEL, NOVELAI_V5_FULL_MODEL } from "../state/model-profiles.js";

const SECRET_KEYS = new Set([
  "token",
  "Authorization",
  "authorization",
  "Bearer",
  "apiKey",
  "access_token",
  "NAI_ACCESS_TOKEN",
  "signed_hash",
  "image_cache_secret_key",
  "cache_secret_key",
  "cookie",
  "set-cookie",
  "session",
]);

const SOURCE_ASSET_KEYS = new Set([
  "image",
  "mask",
  "controlnet_condition",
  "director_reference_images",
  "director_reference_images_cached",
  "reference_image_multiple_cached",
  "reference_image_multiple",
]);

const PARAM_MAP = {
  width: "width",
  height: "height",
  steps: "steps",
  scale: "scale",
  cfg_rescale: "cfg_rescale",
  sampler: "sampler",
  seed: "seed",
  extra_noise_seed: "extra_noise_seed",
  n_samples: "n_samples",
  noise_schedule: "noise_schedule",
  ucPreset: "ucPreset",
  dynamic_thresholding: "dynamic_thresholding",
  qualityPresetId: "qualityPreset",
  ucPresetId: "ucPreset",
  tag_hint_transparent_background: "transparentBackground",
};
const REQUIRED_COMMON_PARAM_KEYS = [
  "model",
  "width",
  "height",
  "steps",
  "scale",
  "cfg_rescale",
  "sampler",
  "seed",
  "n_samples",
  "noise_schedule",
];
const REQUIRED_V5_PARAM_KEYS = ["qualityPreset", "ucPreset", "transparentBackground"];

export function parseRawJsonImport(input, { pngSource } = {}) {
  const warnings = [];
  const source = parseInputJson(input);
  const outer = sanitizeImportedValue(source, warnings);
  const sanitized = expandNestedMetadataJson(outer, warnings);
  const payload = findPayload(sanitized);
  const parameters = payload?.parameters ?? sanitized?.parameters ?? {};

  let basePrompt = firstString(
    sanitized?.Description,
    sanitized?.Prompt,
    payload?.input,
    payload?.prompt,
    sanitized?.input,
    sanitized?.prompt,
    sanitized?.generation?.prompt,
    parameters?.v4_prompt?.caption?.base_caption,
    payload?.v4_prompt?.caption?.base_caption,
    sanitized?.v4_prompt?.caption?.base_caption,
    sanitized?.prompt_parts?.base,
  );
  let undesired = firstString(
    sanitized?.["Undesired Content"],
    parameters?.negative_prompt,
    payload?.negative_prompt,
    sanitized?.negative_prompt,
    sanitized?.uc,
    sanitized?.generation?.undesired_prompt,
    sanitized?.generation?.negative_prompt,
    parameters?.v4_negative_prompt?.caption?.base_caption,
    payload?.v4_negative_prompt?.caption?.base_caption,
    sanitized?.v4_negative_prompt?.caption?.base_caption,
    sanitized?.prompt_parts?.undesired,
  );

  const positivePrompt = parameters?.v4_prompt ?? payload?.v4_prompt ?? sanitized?.v4_prompt;
  const positiveChars = getCharCaptions(positivePrompt);
  const negativeChars = getCharCaptions(parameters?.v4_negative_prompt ?? payload?.v4_negative_prompt ?? sanitized?.v4_negative_prompt);
  const parts = !payload && sanitized?.prompt_parts;
  const characters = Array.isArray(parts?.characters) ? parts.characters
    : mergeCharacters(positiveChars, negativeChars, positivePrompt?.use_coords === true);
  const params = extractParams(payload, parameters, sanitized, outer, pngSource);
  if (params.model === null) warnings.push("Unsupported or conflicting model metadata.");
  if (parts) {
    basePrompt = parts.base ?? basePrompt;
    undesired = parts.undesired ?? undesired;
    for (const key of ["qualityPreset", "transparentBackground", "dataset"]) {
      if (sanitized.params?.[key] !== undefined) params[key] = sanitized.params[key];
    }
  } else {
    basePrompt = stripQualitySuffix(basePrompt, params.qualityPreset);
    basePrompt = stripTransparentSuffix(basePrompt, params.transparentBackground);
    undesired = stripUcPrefix(undesired, params.ucPreset, basePrompt);
  }
  const requiredKeys = [
    ...REQUIRED_COMMON_PARAM_KEYS,
    ...REQUIRED_V5_PARAM_KEYS,
  ];
  const missingParams = requiredKeys.filter((key) => params[key] === undefined);
  if (missingParams.length) {
    warnings.push(`Missing generation parameter candidates: ${missingParams.join(", ")}.`);
  }

  return {
    ok: true,
    source_type: detectSourceType(sanitized, payload),
    detected: {
      has_raw_payload: Boolean(payload),
      has_v4_prompt: Boolean(parameters?.v4_prompt || payload?.v4_prompt || sanitized?.v4_prompt),
      has_v4_negative_prompt: Boolean(parameters?.v4_negative_prompt || payload?.v4_negative_prompt || sanitized?.v4_negative_prompt),
      has_character_prompts: characters.length > 0,
      has_params: Object.keys(params).length > 0,
    },
    parsed: {
      base_prompt: basePrompt,
      undesired,
      characters,
      params,
      raw_payload: payload ?? sanitized,
    },
    warnings,
  };
}

function parseInputJson(input) {
  if (input && typeof input === "object" && !Array.isArray(input)) return input;
  if (typeof input === "string") {
    try {
      return JSON.parse(input);
    } catch {
      throw importerError(400, "invalid_import_json", "Import text must be valid JSON.");
    }
  }
  throw importerError(400, "invalid_import_json", "Import requires a JSON object or JSON text.");
}

function expandNestedMetadataJson(source, warnings) {
  if (!source || typeof source !== "object" || Array.isArray(source)) return source;
  const nested = parseOptionalJsonObject(source.Comment) ?? parseOptionalJsonObject(source.comment);
  if (!nested) return source;
  warnings.push("Parsed nested JSON metadata from Comment field.");
  const { Comment, comment, ...metadata } = source;
  return {
    ...metadata,
    ...sanitizeImportedValue(nested, warnings),
  };
}

function parseOptionalJsonObject(value) {
  if (typeof value !== "string" || !/[{[]/.test(value)) return null;
  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function findPayload(source) {
  if (!source || typeof source !== "object") return null;
  if (isNovelAiPayload(source)) return source;
  if (isNovelAiPayload(source.raw_payload)) return source.raw_payload;
  if (isNovelAiPayload(source.request?.raw_payload)) return source.request.raw_payload;
  return null;
}

function isNovelAiPayload(value) {
  return Boolean(
    value
      && typeof value === "object"
      && typeof value.input === "string"
      && value.model
      && value.action
      && value.parameters
      && typeof value.parameters === "object",
  );
}

function detectSourceType(source, payload) {
  if (payload && source?.raw_payload === payload) return "sidecar_json";
  if (payload) return "novelai_payload_json";
  return "raw_json";
}

function extractParams(payload, parameters, source, outer, pngSource) {
  const params = {};
  const candidates = {
    ...(source && typeof source === "object" ? source : {}),
    ...(source?.params ?? {}),
    ...parameters,
    ...(payload ?? {}),
    ...(source?.generation ?? {}),
  };

  // Inspect both sides of Comment expansion. A nested model cannot override an incompatible outer one.
  const sources = source === outer ? [source] : [source, outer];
  const evidence = [payload?.model, parameters?.model, ...sources.flatMap(item => [
    item?.model, item?.params?.model, item?.generation?.model, item?.generation?.logical_model,
    item?.internal_preset?.params?.model, item?.parameters?.model,
  ])].filter(value => value !== undefined);
  const hash = String(candidates.model_hash || pngSource || source?.Source || "").toUpperCase();
  const labels = sources.flatMap(item => [item?.model_name, item?.Source]).concat(pngSource).filter(value => value !== undefined);
  const models = evidence.map(detectModel);
  // A generic family label accompanies both variants. Explicit labels and known hashes are stronger.
  for (const label of labels) {
    if (typeof label !== "string" || !/^(?:NovelAI )?Diffusion V5(?: [0-9a-f]{8})?$/i.test(label.trim())) models.push(detectModel(label));
  }
  if (/\b(?:70AB5786|93F4BD30|0ADF9AB7|657484A5)\b/.test(hash)) models.push(NOVELAI_V5_FULL_MODEL);
  if (!models.length && labels.length) models.push(NOVELAI_V5_FULL_MODEL);
  if (!models.length && candidates.model_hash !== undefined) models.push(null);
  if (models.length) params.model = models.every(model => model === models[0]) ? models[0] : null;
  if (params.model === NOVELAI_V5_CURATED_MODEL) params.effort = candidates.effort ?? "high";
  if (params.model === NOVELAI_V5_FULL_MODEL) {
    const exactModel = String(evidence[0] ?? "");
    params.effort = /nai-diffusion-5-full-medium(?:-inpainting)?$/.test(exactModel) ? "medium"
      : ["high", "medium"].includes(candidates.effort) ? candidates.effort
      : /70AB5786|93F4BD30/.test(hash) ? "medium"
      : /0ADF9AB7|657484A5/.test(hash) || /^nai-diffusion-5-full(?:-inpainting)?$/.test(exactModel) ? "high" : "unknown";
  }

  for (const [sourceKey, targetKey] of Object.entries(PARAM_MAP)) {
    if (candidates[sourceKey] !== undefined) params[targetKey] = candidates[sourceKey];
  }
  params.transparentBackground = candidates.tag_hint_transparent_background === true;
  if (isV5Model(params.model)) params.dataset = String(firstString(source?.Description, payload?.input, candidates.prompt)).startsWith("fur dataset") ? "furry" : "anime";

  if (source?.generation?.batch_size !== undefined) {
    params.n_samples = source.generation.batch_size;
  }
  if (source?.generation?.guidance !== undefined) {
    params.scale = source.generation.guidance;
  }
  if (source?.generation?.guidance_rescale !== undefined) {
    params.cfg_rescale = source.generation.guidance_rescale;
  }
  if (typeof params.qualityPreset === "number") {
    params.qualityPreset = new Map([[0, "none"], [1, "standard"], [3, "light"]]).get(params.qualityPreset) || "standard";
  }
  if (typeof params.qualityPreset !== "string" && candidates.tag_hint_qt !== undefined) {
    params.qualityPreset = new Map([[0, "none"], [1, "standard"], [3, "light"]]).get(Number(candidates.tag_hint_qt)) || "none";
  }
  if (typeof params.ucPreset === "string") {
    params.ucPreset = new Map([["heavy", 0], ["light", 1], ["furryFocus", 2], ["humanFocus", 3], ["none", 4]]).get(params.ucPreset) ?? 4;
  } else if (params.ucPreset === undefined && candidates.tag_hint_uc_preset !== undefined) {
    params.ucPreset = new Map([[2, 0], [3, 1], [5, 2], [4, 3], [0, 4]]).get(Number(candidates.tag_hint_uc_preset)) ?? 4;
  }

  return params;
}

function detectModel(value) {
  if (value === NOVELAI_V5_CURATED_MODEL) return value;
  if (isV5ApiModel(value)) return NOVELAI_V5_FULL_MODEL;
  if (typeof value !== "string") return null;
  const match = /^(?:NovelAI )?Diffusion V5(?: (Full|Curated))?(?: [0-9a-f]{8})?$/i.exec(value.trim());
  if (!match) return null;
  return match[1]?.toLowerCase() === "curated" ? NOVELAI_V5_CURATED_MODEL : NOVELAI_V5_FULL_MODEL;
}

function getCharCaptions(v4Prompt) {
  const captions = v4Prompt?.caption?.char_captions;
  return Array.isArray(captions) ? captions : [];
}

function mergeCharacters(positiveChars, negativeChars, useCoords = false) {
  const max = Math.max(positiveChars.length, negativeChars.length);
  const characters = [];
  for (let index = 0; index < max; index += 1) {
    const positive = positiveChars[index] ?? {};
    const negative = negativeChars[index] ?? {};
    characters.push({
      id: `imported_character_${index + 1}`,
      name: `Imported Character ${index + 1}`,
      enabled: true,
      prompt: String(positive.char_caption ?? ""),
      undesired: String(negative.char_caption ?? ""),
      centers: Array.isArray(positive.centers)
        ? positive.centers
        : Array.isArray(negative.centers)
          ? negative.centers
          : [{ x: 0.5, y: 0.5 }],
      position_mode: useCoords ? "custom" : "auto",
    });
  }
  return characters;
}

function stripQualitySuffix(prompt, qualityPreset) {
  const suffix = qualityPreset === "standard"
    ? "very aesthetic, masterpiece, no text"
    : qualityPreset === "light" ? "very aesthetic, amazing quality, no text" : "";
  if (!suffix) return prompt;
  return detachPositiveSuffix(prompt, suffix);
}

function stripTransparentSuffix(prompt, transparentBackground) {
  if (transparentBackground !== true) return prompt;
  return detachPositiveSuffix(prompt, "transparent background");
}

function detachPositiveSuffix(prompt, suffix) {
  const pipe = prompt.indexOf("|");
  const first = pipe < 0 ? prompt : prompt.slice(0, pipe);
  const match = first.match(/(?:^|\s|[,.:[\]{}、。])text:(?!:)/i);
  const boundary = match?.index ?? first.length;
  let tags = first.slice(0, boundary);
  const marker = `, ${suffix}`;
  if (tags === suffix) tags = "";
  else if (tags.endsWith(marker)) tags = tags.slice(0, -marker.length);
  else if (first.startsWith(`${suffix}text:`)) return first.slice(suffix.length) + (pipe < 0 ? "" : prompt.slice(pipe));
  return tags + first.slice(boundary) + (pipe < 0 ? "" : prompt.slice(pipe));
}

function stripUcPrefix(prompt, ucPreset, basePrompt) {
  const prefixes = [
    "lowres, artistic error, film grain, scan artifacts, worst quality, bad quality, jpeg artifacts, very displeasing, chromatic aberration, dithering, halftone, screentone, multiple views, logo, too many watermarks, negative space, blank page",
    "lowres, bad hands, bad anatomy, artistic error, sepia, white haze, worst quality, very displeasing, jpeg artifacts, 0::ai-generated::",
    "{worst quality}, distracting watermark, unfinished, bad quality, {widescreen}, upscale, {sequence}, {{grandfathered content}}, blurred foreground, chromatic aberration, sketch, everyone, [sketch background], simple, [flat colors], ych (character), outline, multiple scenes, [[horror (theme)]], comic",
    "lowres, artistic error, film grain, scan artifacts, worst quality, bad quality, jpeg artifacts, very displeasing, chromatic aberration, dithering, halftone, screentone, multiple views, logo, too many watermarks, negative space, blank page, @_@, mismatched pupils, glowing eyes, bad anatomy",
  ];
  const prefix = prefixes[Number(ucPreset)];
  if (!prefix) return prompt;
  const complete = `${String(basePrompt).toLowerCase().includes("nsfw") ? "" : "nsfw, "}${prefix}`;
  if (prompt === complete) return "";
  return prompt.startsWith(`${complete}, `) ? prompt.slice(complete.length + 2) : prompt;
}

function firstString(...values) {
  for (const value of values) {
    if (typeof value === "string") return value;
  }
  return "";
}

export function sanitizeImportedValue(value, warnings, path = "") {
  if (Array.isArray(value)) {
    return value.map((item, index) => sanitizeImportedValue(item, warnings, `${path}[${index}]`));
  }
  if (!value || typeof value !== "object") {
    if (typeof value === "string" && isTokenLike(value)) {
      warnings.push("Removed secret-like string from imported data.");
      return "[redacted]";
    }
    return value;
  }

  const output = {};
  for (const [key, child] of Object.entries(value)) {
    const childPath = path ? `${path}.${key}` : key;
    const normalizedKey = key.toLowerCase();
    if (SECRET_KEYS.has(key) || SECRET_KEYS.has(normalizedKey)) {
      warnings.push("Removed secret-like field from imported data.");
      continue;
    }
    if (SOURCE_ASSET_KEYS.has(key)) {
      warnings.push("Removed embedded source asset from imported data.");
      continue;
    }
    output[key] = sanitizeImportedValue(child, warnings, childPath);
  }
  return output;
}

function isTokenLike(value) {
  return /^pst-[A-Za-z0-9_-]+$/.test(value.trim())
    || /Bearer\s+[A-Za-z0-9._-]+/.test(value);
}

function importerError(statusCode, type, publicMessage, details = "") {
  const error = new Error(publicMessage);
  error.statusCode = statusCode;
  error.type = type;
  error.publicMessage = publicMessage;
  error.details = details;
  return error;
}
