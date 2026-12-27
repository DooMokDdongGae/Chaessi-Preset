import { readFile } from 'node:fs/promises';
import { inflateRawSync } from 'node:zlib';
import { estimateGeneration } from '../image-tools/contracts.js';
import { getEffectiveParams, getV5ApiModel, isV5Model } from '../state/model-profiles.js';
import { NovelAiQwenTokenizer } from '../ui/novelai-qwen-tokenizer.js';
import { NovelAiT5Tokenizer } from '../ui/novelai-t5-tokenizer.js';
import {
  analyzePresetPromptTokens, NOVELAI_V45_FULL_TOKEN_PROFILE,
  NOVELAI_V5_FULL_TOKEN_PROFILE, NOVELAI_V5_CURATED_TOKEN_PROFILE,
} from '../ui/prompt-token-counter.js';
import { imagePlan, imageSettings } from './image.js';

const profiles = [NOVELAI_V5_FULL_TOKEN_PROFILE, NOVELAI_V5_CURATED_TOKEN_PROFILE, NOVELAI_V45_FULL_TOKEN_PROFILE];
const loaders = new Map();

async function load(v5) {
  if (v5) {
    const bytes = await readFile(new URL('../../assets/tokenizers/qwen35-tokenizer.deflate', import.meta.url));
    return new NovelAiQwenTokenizer(JSON.parse(inflateRawSync(bytes).toString('utf8')));
  }
  const json = await readFile(new URL('../../assets/tokenizers/google-t5-small-vocab.json', import.meta.url), 'utf8');
  return new NovelAiT5Tokenizer(JSON.parse(json));
}

export async function countTokens(preset) {
  const profile = profiles.find(item => item.model === preset.params.model);
  if (!profile) throw new Error('No tokenizer for this model.');
  const v5 = isV5Model(profile.model);
  if (!loaders.has(v5)) loaders.set(v5, load(v5).catch(error => { loaders.delete(v5); throw error; }));
  return analyzePresetPromptTokens(preset, await loaders.get(v5), profile);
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
