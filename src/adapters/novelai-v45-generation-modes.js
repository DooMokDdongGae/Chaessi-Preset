import { createHash } from "node:crypto";
import { buildGeneratePayload } from "./novelai-v45-full.js";
import { NOVELAI_V45_FULL_MODEL } from "../state/defaults.js";
import { isV5Model, NOVELAI_V5_CURATED_MODEL, getV5ApiModel, isV5ApiModel, NOVELAI_V5_FULL_MODEL, NOVELAI_V5_MEDIUM_MODEL } from "../state/model-profiles.js";
import { buildV5GeneratePayload, validateMediumContract } from "./novelai-v5-full.js";

export const GENERATION_MODES = Object.freeze({
  TEXT_TO_IMAGE: "text-to-image",
  IMAGE_TO_IMAGE: "image-to-image",
  INPAINT: "inpaint",
});

export const NOVELAI_V45_FULL_INPAINT_MODEL = `${NOVELAI_V45_FULL_MODEL}-inpainting`;
export const NOVELAI_V5_FULL_INPAINT_MODEL = `${NOVELAI_V5_FULL_MODEL}-inpainting`;

export function buildModeGeneratePayload(preset, modeState = {}) {
  const mode = normalizeGenerationMode(modeState.mode);
  if (isV5Model(preset?.params?.model)) {
    if (mode === GENERATION_MODES.INPAINT) getV5ApiModel(preset, mode);
    const payload = buildV5GeneratePayload(preset, { policy: mode === GENERATION_MODES.INPAINT ? "chaessi-inpaint-strategy" : "official" });
    if (mode === GENERATION_MODES.TEXT_TO_IMAGE) return payload;

    const width = positiveInteger(modeState.width, "source width");
    const height = positiveInteger(modeState.height, "source height");
    payload.parameters.width = width;
    payload.parameters.height = height;
    payload.parameters.image = requiredBase64(modeState.source_image_base64, "source image");
    payload.parameters.extra_noise_seed = mode === GENERATION_MODES.INPAINT ? Math.max(0, payload.parameters.seed - 1) : payload.parameters.seed - 1;

    if (mode === GENERATION_MODES.IMAGE_TO_IMAGE) {
      payload.action = "img2img";
      payload.parameters.strength = unitNumber(modeState.strength, 0.7, "strength");
      payload.parameters.noise = unitNumber(modeState.noise, 0, "noise");
      payload.parameters.color_correct = false;
      return payload;
    }

    payload.model = getV5ApiModel(preset, mode);
    payload.action = "infill";
    payload.parameters.mask = requiredBase64(modeState.mask_image_base64, "mask image");
    payload.parameters.strength = unitNumber(modeState.i2i_strength, 0.7, "image strength");
    payload.parameters.noise = unitNumber(modeState.i2i_noise, 0, "image noise");
    payload.parameters.add_original_image = false;
    payload.parameters.inpaintImg2ImgStrength = unitNumber(modeState.strength, 1, "inpaint strength");
    payload.parameters.deliberate_euler_ancestral_bug = false;
    payload.parameters.controlnet_strength = 1;
    payload.parameters.request_type = "NativeInfillingRequest";
    return payload;
  }
  const payload = buildGeneratePayload(preset);
  if (mode === GENERATION_MODES.TEXT_TO_IMAGE) return payload;

  const width = positiveInteger(modeState.width, "source width");
  const height = positiveInteger(modeState.height, "source height");
  const image = requiredBase64(modeState.source_image_base64, "source image");
  payload.parameters.width = width;
  payload.parameters.height = height;
  payload.parameters.image = image;

  if (mode === GENERATION_MODES.IMAGE_TO_IMAGE) {
    payload.action = "img2img";
    payload.parameters.strength = unitNumber(modeState.strength, 0.7, "strength");
    payload.parameters.noise = unitNumber(modeState.noise, 0.05, "noise");
    return payload;
  }

  payload.model = NOVELAI_V45_FULL_INPAINT_MODEL;
  payload.action = "infill";
  payload.parameters.mask = requiredBase64(modeState.mask_image_base64, "mask image");
  payload.parameters.add_original_image = false;
  payload.parameters.inpaintImg2ImgStrength = unitNumber(modeState.strength, 1, "inpaint strength");
  payload.parameters.noise = 0;
  payload.parameters.deliberate_euler_ancestral_bug = false;
  payload.parameters.controlnet_strength = 1;
  payload.parameters.request_type = "NativeInfillingRequest";
  return payload;
}

export function validateModeGeneratePayload(payload, modeState = {}) {
  const mode = normalizeGenerationMode(modeState.mode);
  const errors = [];
  const isV5 = isV5ApiModel(payload.model);
  if (payload.parameters?.v4_prompt?.caption?.base_caption !== payload.input) {
    errors.push("v4_prompt base caption does not match input");
  }
  if (payload.parameters?.v4_negative_prompt?.caption?.base_caption !== payload.parameters?.negative_prompt) {
    errors.push("v4_negative_prompt base caption does not match negative prompt");
  }
  if (mode === GENERATION_MODES.TEXT_TO_IMAGE) {
    if (![NOVELAI_V45_FULL_MODEL, NOVELAI_V5_CURATED_MODEL, NOVELAI_V5_FULL_MODEL, NOVELAI_V5_MEDIUM_MODEL].includes(payload.model) || payload.action !== "generate") {
      errors.push("text-to-image model or action is invalid");
    }
    if (payload.parameters?.image !== undefined || payload.parameters?.mask !== undefined) {
      errors.push("text-to-image payload contains source assets");
    }
  } else if (mode === GENERATION_MODES.IMAGE_TO_IMAGE) {
    if (payload.model !== NOVELAI_V45_FULL_MODEL || payload.action !== "img2img") {
      if (![NOVELAI_V5_CURATED_MODEL, NOVELAI_V5_FULL_MODEL, NOVELAI_V5_MEDIUM_MODEL].includes(payload.model) || payload.action !== "img2img") {
        errors.push("image-to-image model or action is invalid");
      }
    }
    if (!payload.parameters?.image || payload.parameters?.mask !== undefined) {
      errors.push("image-to-image payload source assets are invalid");
    }
  } else {
    if (payload.model !== NOVELAI_V45_FULL_INPAINT_MODEL || payload.action !== "infill") {
      if (![NOVELAI_V5_FULL_INPAINT_MODEL, `${NOVELAI_V5_MEDIUM_MODEL}-inpainting`].includes(payload.model) || payload.action !== "infill") {
        errors.push("inpaint model or action is invalid");
      }
    }
    if (!payload.parameters?.image || !payload.parameters?.mask) {
      errors.push("inpaint payload requires source image and mask");
    }
    if (payload.parameters?.request_type !== "NativeInfillingRequest") {
      errors.push("inpaint request_type is invalid");
    }
  }
  if (isV5) {
    if (payload.parameters?.params_version !== 4) errors.push("V5 mode params_version must be 4");
    if (payload.parameters?.stream !== "msgpack" || payload.parameters?.image_format !== (mode === GENERATION_MODES.INPAINT ? "png" : "webp")) {
      errors.push("V5 mode transport parameters are invalid");
    }
    if (payload.parameters?.straight_alpha !== true) errors.push("V5 mode straight_alpha must be true");
    if (payload.parameters?.n_samples !== 1) errors.push("V5 modes support one image per request");
    for (const key of ["director_reference_images", "reference_image_multiple", "controlnet_condition", "sm", "sm_dyn"]) {
      if (payload.parameters?.[key] !== undefined) errors.push(`V5 mode contains unsupported ${key}`);
    }
    if (mode === GENERATION_MODES.IMAGE_TO_IMAGE) {
      if (payload.parameters?.color_correct !== false) errors.push("V5 image-to-image color_correct must be false");
      if (payload.parameters?.extra_noise_seed !== payload.parameters.seed - 1) {
        errors.push("V5 image-to-image extra_noise_seed must equal seed - 1");
      }
    }
    if (mode === GENERATION_MODES.INPAINT) {
      if (payload.parameters?.add_original_image !== false) errors.push("V5 inpaint add_original_image must be false");
      if (payload.parameters?.inpaintImg2ImgStrength === undefined) errors.push("V5 inpaint strength is missing");
      if (payload.parameters?.extra_noise_seed !== Math.max(0, payload.parameters.seed - 1)) {
        errors.push("V5 inpaint extra_noise_seed must equal seed - 1");
      }
    }
  }
  errors.push(...validateMediumContract(payload));
  findSecretLikeValue(payload, "", errors);
  return { ok: errors.length === 0, errors, warnings: [] };
}

export function normalizeGenerationMode(value) {
  const mode = String(value || GENERATION_MODES.TEXT_TO_IMAGE);
  if (!Object.values(GENERATION_MODES).includes(mode)) {
    const error = new Error("Unsupported generation mode.");
    error.statusCode = 400;
    error.type = "unsupported_generation_mode";
    error.publicMessage = error.message;
    throw error;
  }
  return mode;
}

export function redactPayloadAssets(payload, assets = {}) {
  const copy = JSON.parse(JSON.stringify(payload));
  if (Array.isArray(copy.parameters?.reference_image_multiple)) {
    copy.parameters.reference_image_multiple = copy.parameters.reference_image_multiple.map(value => {
      const bytes = Buffer.from(value, "base64");
      return { storage: "encoding_digest", byte_length: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex") };
    });
  }
  if (copy.parameters?.image) {
    copy.parameters.image = assetReference(assets.sourceBytes, assets.sourcePath);
  }
  if (copy.parameters?.mask) {
    copy.parameters.mask = assetReference(assets.maskBytes, assets.maskPath);
  }
  if (Array.isArray(copy.parameters?.director_reference_images)) {
    copy.parameters.director_reference_images = copy.parameters.director_reference_images.map((_, index) => {
      const reference = assets.referenceAssets?.[index] || {};
      return assetReference(reference.bytes, reference.storedAs);
    });
  }
  return copy;
}

function assetReference(bytes, storedAs) {
  const buffer = bytes ? Buffer.from(bytes) : Buffer.alloc(0);
  return {
    storage: "generation_asset",
    stored_as: storedAs || null,
    byte_length: buffer.length,
    sha256: buffer.length ? createHash("sha256").update(buffer).digest("hex") : null,
  };
}

function requiredBase64(value, label) {
  const text = String(value || "").trim();
  const clean = text.includes(",") ? text.slice(text.indexOf(",") + 1) : text;
  if (!clean || !/^[A-Za-z0-9+/=\r\n]+$/.test(clean)) {
    throw modeError(`${label} must be base64 PNG data.`);
  }
  return clean;
}

function positiveInteger(value, label) {
  const number = Number(value);
  if (!Number.isInteger(number) || number <= 0) throw modeError(`${label} must be a positive integer.`);
  return number;
}

function unitNumber(value, fallback, label) {
  const number = value === undefined || value === null || value === "" ? fallback : Number(value);
  if (!Number.isFinite(number) || number < 0 || number > 1) throw modeError(`${label} must be between 0 and 1.`);
  return Number(number.toFixed(2));
}

function findSecretLikeValue(value, path, errors) {
  if (!value || typeof value !== "object") return;
  for (const [key, child] of Object.entries(value)) {
    const childPath = path ? `${path}.${key}` : key;
    if (["Authorization", "Bearer", "apiKey", "token", "access_token", "NAI_ACCESS_TOKEN"].includes(key)) {
      errors.push(`forbidden secret field detected: ${childPath}`);
    }
    if (typeof child === "string" && /^pst-[A-Za-z0-9_-]+$/.test(child.trim())) {
      errors.push(`possible NovelAI token value detected at: ${childPath}`);
    }
    findSecretLikeValue(child, childPath, errors);
  }
}

function modeError(message) {
  const error = new Error(message);
  error.statusCode = 400;
  error.type = "invalid_generation_mode_state";
  error.publicMessage = message;
  return error;
}
