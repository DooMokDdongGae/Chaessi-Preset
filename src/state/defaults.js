export const APP_NAME = "chaessi-payload-manager";
export { APP_VERSION } from "./build-version.js";

export { NOVELAI_V5_FULL_MODEL } from "./model-profiles.js";
import { getModelProfile, NOVELAI_V5_FULL_MODEL } from "./model-profiles.js";
export const NOVELAI_V5_GENERATE_ENDPOINT = "https://image.novelai.net/ai/generate-image-stream";

export const DEFAULT_PROMPT = "1girl, flower field, sunset, very aesthetic, masterpiece, no text";
export const DEFAULT_UNDESIRED_PROMPT = [
  "lowres",
  "artistic error",
  "worst quality",
  "bad quality",
  "jpeg artifacts",
  "very displeasing",
  "chromatic aberration",
  "multiple views",
  "logo",
  "watermark",
  "text",
].join(", ");

export const DEFAULT_PARAMS = Object.freeze({
  model: NOVELAI_V5_FULL_MODEL,
  ...getModelProfile(NOVELAI_V5_FULL_MODEL).defaults,
  seed: null,
  extra_noise_seed: null,
  n_samples: 1,
  dynamic_thresholding: false,
});
