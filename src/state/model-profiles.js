export const NOVELAI_V45_FULL_MODEL = "nai-diffusion-4-5-full";
export const NOVELAI_V5_FULL_MODEL = "nai-diffusion-5-full";
export const NOVELAI_V5_CURATED_MODEL = "nai-diffusion-5-curated";
export function isV5Model(model) {
  return model === NOVELAI_V5_FULL_MODEL || model === NOVELAI_V5_CURATED_MODEL;
}
export const NOVELAI_V5_MEDIUM_MODEL = "nai-diffusion-5-full-medium";
export const EFFORT_MEMORY_KEYS = Object.freeze(["steps", "sampler", "noise_schedule", "ucPreset", "cfg_rescale"]);

export function isV5ApiModel(model) {
  return [NOVELAI_V5_CURATED_MODEL, NOVELAI_V5_FULL_MODEL, NOVELAI_V5_MEDIUM_MODEL, `${NOVELAI_V5_FULL_MODEL}-inpainting`, `${NOVELAI_V5_MEDIUM_MODEL}-inpainting`].includes(model);
}

export function getPresetEffort(preset) {
  const effort = preset?.params?.effort ?? "high";
  if (!["high", "medium"].includes(effort)) throw new Error("Choose High or Medium before generating: Effort is unknown.");
  if (preset?.params?.model !== NOVELAI_V5_FULL_MODEL && effort !== "high") throw new Error("Effort is available only for V5 Full.");
  return effort;
}

export function getV5ApiModel(preset, mode = "text-to-image") {
  if (preset.params.model === NOVELAI_V5_CURATED_MODEL) {
    getPresetEffort(preset);
    if (mode === "inpaint") throw new Error("Curated Inpaint requires the disabled V4.5 generation path.");
    return NOVELAI_V5_CURATED_MODEL;
  }
  const model = getPresetEffort(preset) === "medium" ? NOVELAI_V5_MEDIUM_MODEL : NOVELAI_V5_FULL_MODEL;
  return mode === "inpaint" ? `${model}-inpainting` : model;
}

export function getEffectiveParams(preset) {
  const params = { ...preset.params, n_samples: 1 };
  if (getPresetEffort(preset) === "medium") {
    Object.assign(params, { steps: 14, sampler: "k_euler_ancestral", ucPreset: 0 });
    delete params.cfg_rescale;
  }
  return params;
}

const v5Defaults = Object.freeze({
  family: "v5",
  tokenizer: "qwen",
  maxCharacters: 32,
  capabilities: Object.freeze({ preciseReference: false, qualityPreset: true, cfgRescale: true, transparency: true, smea: false }),
  defaults: Object.freeze({ width: 832, height: 1216, steps: 23, scale: 7, cfg_rescale: 0, sampler: "k_euler_ancestral", noise_schedule: "karras", qualityToggle: true, qualityPreset: "standard", transparentBackground: false, ucPreset: 0, effort: "high", dataset: "anime" }),
  samplers: Object.freeze(["k_euler_ancestral", "k_euler", "k_dpmpp_2s_ancestral", "k_dpmpp_2m_sde", "k_dpmpp_2m", "k_dpmpp_sde"]),
});

export const MODEL_PROFILES = Object.freeze({
  [NOVELAI_V45_FULL_MODEL]: Object.freeze({
    id: NOVELAI_V45_FULL_MODEL,
    label: "V4.5 Full",
    family: "v4.5",
    tokenizer: "t5",
    tokenLimit: 512,
    maxCharacters: 6,
    modes: Object.freeze(["text-to-image", "image-to-image", "inpaint"]),
    capabilities: Object.freeze({ preciseReference: true, qualityPreset: false, cfgRescale: true, transparency: false, smea: true }),
    defaults: Object.freeze({ width: 832, height: 1216, steps: 23, scale: 4, cfg_rescale: 0, sampler: "k_euler_ancestral", noise_schedule: "karras", qualityToggle: true, ucPreset: 0 }),
    samplers: Object.freeze(["k_euler_ancestral", "k_euler", "k_dpmpp_2s_ancestral", "k_dpmpp_2m_sde", "k_dpmpp_2m", "k_dpmpp_sde"]),
  }),
  [NOVELAI_V5_FULL_MODEL]: Object.freeze({
    ...v5Defaults, id: NOVELAI_V5_FULL_MODEL, label: "V5 Full", tokenLimit: 1471,
    modes: Object.freeze(["text-to-image", "image-to-image", "inpaint"]),
  }),
  [NOVELAI_V5_CURATED_MODEL]: Object.freeze({
    ...v5Defaults, id: NOVELAI_V5_CURATED_MODEL, label: "V5 Curated", tokenLimit: 703,
    modes: Object.freeze(["text-to-image", "image-to-image"]),
    capabilities: Object.freeze({ ...v5Defaults.capabilities, preciseReference: true }),
  }),
});

export function getModelProfile(model) {
  return MODEL_PROFILES[model] || MODEL_PROFILES[NOVELAI_V45_FULL_MODEL];
}

export function isSupportedModel(model) {
  return Object.hasOwn(MODEL_PROFILES, model);
}
