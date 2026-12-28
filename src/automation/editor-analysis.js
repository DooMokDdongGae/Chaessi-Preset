import { readFile } from 'node:fs/promises';
import { inflateRawSync } from 'node:zlib';
import { estimateGeneration } from '../image-tools/contracts.js';
import { getEffectiveParams, getV5ApiModel, isV5Model } from '../state/model-profiles.js';
import { NovelAiQwenTokenizer } from '../ui/novelai-qwen-tokenizer.js';
import {
  analyzePresetPromptTokens,
  NOVELAI_V5_FULL_TOKEN_PROFILE, NOVELAI_V5_CURATED_TOKEN_PROFILE,
} from '../ui/prompt-token-counter.js';
import { imagePlan, imageSettings } from './image.js';

const profiles = [NOVELAI_V5_FULL_TOKEN_PROFILE, NOVELAI_V5_CURATED_TOKEN_PROFILE];
let tokenizer;

async function load() {
  const bytes = await readFile(new URL('../../assets/tokenizers/qwen35-tokenizer.deflate', import.meta.url));
  return new NovelAiQwenTokenizer(JSON.parse(inflateRawSync(bytes).toString('utf8')));
}

export async function countTokens(preset) {
  const profile = profiles.find(item => item.model === preset.params.model);
  if (!profile) throw new Error('No tokenizer for this model.');
  tokenizer ??= load().catch(error => { tokenizer = undefined; throw error; });
  return analyzePresetPromptTokens(preset, await tokenizer, profile);
}

export function generationCost(ws, opusAvailable = null) {
  const { mode, preset } = ws;
  if (!isV5Model(preset.params.model)) throw new Error('Generation is unavailable for this model.');
  const params = getEffectiveParams(preset);
  const model = getV5ApiModel(preset, mode);
  const dimensions = mode === 'text-to-image' ? params : ws.source;
  if (!dimensions) throw new Error('Select a source image before estimating cost.');
  const { width, height } = dimensions;
  const strength = mode === 'image-to-image' ? imageSettings(ws).i2iStrength : 1;
  const { fee, held } = imagePlan(ws);
  const price = estimateGeneration({ model, parameters: { width, height, steps: params.steps, strength } },
    { opusAvailable, legacyInpaint: mode === 'inpaint' });
  return { ...price, base_anlas: price.anlas, reference_anlas: fee, held_references: held,
    anlas: price.anlas + fee, model, mode, width, height };
}
