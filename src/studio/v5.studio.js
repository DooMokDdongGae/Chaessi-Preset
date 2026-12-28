import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { createDefaultPreset, validatePreset } from '../adapters/preset.js';
import { buildModeGeneratePayload, validateModeGeneratePayload } from '../adapters/generation-modes.js';
import { applyQualityToPrompt, validateV5Payload } from '../adapters/novelai-v5-full.js';
import { NOVELAI_V5_CURATED_TOKEN_PROFILE } from '../ui/prompt-token-counter.js';
import { countTokens } from '../automation/editor-analysis.js';
import { applySavedPreset } from '../state/preset-content.js';
import { getModelProfile, NOVELAI_V5_FULL_MODEL as full, NOVELAI_V5_CURATED_MODEL as curated } from '../state/model-profiles.js';
import { resolutionError } from '../state/resolutions.js';
import { storeError } from '../services/file-store-utils.js';
import { assertMaskHasPaintedPixels, assertMatchingDimensions } from '../services/generation-image-utils.js';
import { createInpaintGenerationMask } from '../services/inpaint-composite-utils.js';
import { maskCoverage } from '../services/background-library.js';
import { estimateGeneration } from '../image-tools/contracts.js';
import { buildToolPlan } from '../image-tools/plan.js';
import { initialComposition } from '../image-tools/composition-geometry.js';

function check(ok, type = 'invalid_input', message = 'Check the supplied preview settings and source.') {
  if (!ok) throw storeError(400, type, message);
}

// These two public fingerprints use JSON insertion order, unlike the engine's review hash.
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const fingerprint = value => sha(JSON.stringify(value));
const fileInfo = bytes => ({ sha256: sha(bytes), size: bytes.length });

async function listModels(_, ctx) {
  const { models, resolutions } = await ctx.call('editor_options', {});
  const visible = new Set(ctx.toolNames);
  return {
    models: models.map(({ id, label, modes, tokenLimit, maxCharacters, defaults, samplers }) => ({
      id, label, legacy: false, modes, prompt_limit: tokenLimit, max_characters: maxCharacters,
      defaults: Object.fromEntries(Object.entries(defaults).filter(([key]) => id === full || key !== 'effort')),
      samplers, effort: id === full ? ['high', 'medium'] : [],
    })),
    resolutions, external_generation: !ctx.readOnly && ctx.can('generation_submit') === true &&
      (visible.has('generation_submit') || visible.has('execute_generate_image')),
  };
}

async function inspectTags({ text, offset = 0, limit = 50, expected_snapshot }, ctx) {
  const { tags, camera_tags } = await ctx.call('inspect_tags', { text });
  const segments = tags.map(({ start, end, raw }) => ({ start, end, text: raw }));
  const snapshot = fingerprint([null, segments]);
  check(expected_snapshot === undefined || expected_snapshot === snapshot, 'snapshot_changed', 'Text changed. Read the first page again.');
  const end = offset + limit;
  return {
    total: segments.length, offset, limit, snapshot, next_offset: end < segments.length ? end : null,
    items: segments.slice(offset, end), camera: camera_tags.slice(0, 100), camera_total: camera_tags.length,
  };
}

function draft({ raw = false, model = full, ...options } = {}) {
  check(model !== curated || options.effort === undefined, 'invalid_input', 'Omit effort for Curated.');
  const preset = createDefaultPreset({ params: { model, ...getModelProfile(model).defaults, ...options } });
  preset.raw = raw;
  const p = preset.params;
  const error = resolutionError(p.width, p.height);
  check(!error, 'invalid_input', error);
  check(!raw || (p.effort === 'high' && !p.transparentBackground && p.dataset !== 'furry'), 'raw_conflict',
    'Raw text cannot add automatic tags or use Medium.');
  return preset;
}

function checkCharacters({ params, prompt_parts: parts }) {
  const active = parts.characters.filter(c => c.enabled !== false);
  check(params.effort !== 'medium' || (!parts.undesired && !parts.characters.some(c => c.undesired)),
    'medium_explicit_uc', 'Medium uses fixed Heavy UC. Select High for explicit UC.');
  for (const c of active) {
    check(c.prompt || !c.undesired, 'character_missing');
    check(c.centers.length === 1, 'multiple_centers');
  }
  check(new Set(active.filter(c => c.prompt).map(c => c.position_mode)).size <= 1, 'mixed_centers');
}

// The offline settings contract predates Curated auto-dialogue. Report the supplied
// scale and literal caption here, leaving the current editor and submission limits intact.
function previewPayload(preset) {
  if (preset.params.model !== curated) return buildModeGeneratePayload(preset);
  const { scale, qualityPreset, transparentBackground, dataset } = preset.params;
  const payload = buildModeGeneratePayload({ ...preset, params: {
    ...preset.params, scale: getModelProfile(curated).defaults.scale,
  } });
  payload.parameters.scale = scale;
  if (!preset.raw) {
    const quality = NOVELAI_V5_CURATED_TOKEN_PROFILE.qualitySuffixes[qualityPreset];
    const suffix = [transparentBackground && 'transparent background', quality].filter(Boolean).join(', ');
    let caption = applyQualityToPrompt(preset.prompt_parts.base, suffix);
    if (dataset === 'furry' && !caption.startsWith('fur dataset') && !caption.startsWith('background dataset'))
      caption = 'fur dataset, ' + caption;
    payload.input = payload.parameters.v4_prompt.caption.base_caption = caption;
  }
  return payload;
}

// Compile a detached preset, never the actor's live editor or a billable preview reservation.
async function compile(preset) {
  check(validatePreset(preset).ok, 'invalid_preset');
  checkCharacters(preset);
  const automatic = preset.params.seed == null;
  if (automatic) preset.params.seed = 1;
  const payload = previewPayload(preset);
  check(validateV5Payload(payload).ok, 'invalid_preset');
  const p = payload.parameters;
  // Count the actual captions once. A template's wildcards and choices stay literal.
  const counts = await countTokens({
    raw: true, params: { model: preset.params.model, effort: 'high' },
    prompt_parts: {
      base: payload.input, undesired: p.negative_prompt,
      characters: p.characterPrompts.map(({ prompt, uc }) => ({ prompt, undesired: uc })),
    },
  });
  check(Math.max(counts.positiveContext.max, counts.negativeContext.max) <= counts.limit,
    'token_limit', 'Prompt exceeds the selected V5 token limit.');
  const summary = { model: payload.model, width: p.width, height: p.height, steps: p.steps,
    sampler: p.sampler, seed: automatic ? null : p.seed };
  return { payload, summary };
}

async function previewSettings({ params, base = '', undesired = '' }) {
  const preset = draft(params);
  Object.assign(preset.prompt_parts, { base, undesired });
  const { payload, summary } = await compile(preset);
  const p = payload.parameters;
  return { ...summary, scale: p.scale, cfg_rescale: p.cfg_rescale ?? null, noise_schedule: p.noise_schedule,
    uc_preset: p.ucPresetId, quality: p.qualityPresetId, input: payload.input,
    negative_prompt: p.negative_prompt, custom_uc_used: preset.params.effort !== 'medium' };
}

async function previewGeneration({ id, params }, ctx) {
  const current = draft(params);
  const { preset: saved } = await ctx.call('library_get', { kind: 'preset', id });
  check(saved?.metadata?.id === id, 'invalid_preset');
  const cards = saved.prompt_parts?.characters;
  check(Array.isArray(cards) && cards.length <= getModelProfile(current.params.model).maxCharacters, 'invalid_preset');
  const ids = new Set();
  for (const card of cards) {
    check(typeof card?.id === 'string' && card.id && !ids.has(card.id) &&
      typeof card.enabled === 'boolean' && ['auto', 'custom'].includes(card.position_mode ?? 'auto') &&
      [card.name, card.prompt, card.undesired].every(value => typeof value === 'string'), 'invalid_preset');
    ids.add(card.id);
    check(Array.isArray(card?.centers) && card.centers.length && card.centers.every(pt =>
      [pt?.x, pt?.y].every(v => Number.isFinite(v) && v >= 0 && v <= 1)), 'coordinates');
  }
  const preset = applySavedPreset(current, saved);
  const { payload, summary } = await compile(preset);
  // Preserve the original card field order for clients comparing template_sha256.
  const characters = preset.prompt_parts.characters.map(({ id, name, enabled, prompt, undesired, position_mode, centers }) =>
    ({ id, name, enabled, prompt, undesired, position_mode, centers }));
  return {
    ...summary, settings_source: params === undefined ? 'default' : 'explicit',
    template_sha256: fingerprint({ ...preset.prompt_parts, characters }),
    characters: payload.parameters.characterPrompts.map(({ center }, index) => ({ index, centers: [center] })),
    v5_base_cost: estimateGeneration(payload), includes_reference_fee: false,
    sequence_consumed: false, external_generation: false, charged: 0,
  };
}

const pngName = /^(?!(?:con|prn|aux|nul|com\d|lpt\d)\.)[A-Za-z0-9_-]{1,96}\.png$/i;

async function image(ctx, name) {
  check(pngName.test(name) && name.endsWith('.png'), 'invalid_media_type');
  // Names are matched against the actor's own library. No caller path reaches the filesystem.
  let offset = 0;
  for (;;) {
    const { items, total } = await ctx.call('list_workspace_images', { offset, limit: 100 });
    const item = items.find(file => file.name === name);
    if (item) {
      check(item.mimeType === 'image/png' && item.bytes <= 30 * 1024 * 1024, 'invalid_media_type');
      const file = await ctx.call('workspace_read', { file_id: item.file_id });
      const bytes = Buffer.from(file.data, 'base64');
      const digest = fileInfo(bytes);
      check(file.fileName === name && digest.sha256 === item.sha256 && digest.size === item.bytes, 'snapshot_changed');
      const decoder = sharp(bytes, { limitInputPixels: 4194304, failOn: 'error' });
      const { width, height, format, pages } = await decoder.metadata();
      check(format === 'png' && width <= 16384 && height <= 16384 && !(pages > 1), 'invalid_media_type');
      await decoder.raw().toBuffer();
      return { bytes, info: { ...digest, width, height, mime: item.mimeType } };
    }
    offset += items.length;
    check(items.length > 0 && offset < total, 'workspace_file_unavailable');
  }
}

function sample({ effort = 'high', steps = 23 }) {
  return createDefaultPreset({ params: { model: full, effort, steps, seed: 1, qualityPreset: 'none' },
    prompt_parts: { base: 'sample' } });
}

const offline = { prompt_source: 'sample', execution_enabled: false, charged: 0 };

async function previewMode(args, ctx) {
  const { asset, mask, padding = 16, strength = 0.7, noise = 0, inpaint_strength = 1 } = args;
  const { bytes, info } = await image(ctx, asset);
  const mode = { mode: 'image-to-image', width: info.width, height: info.height,
    source_image_base64: bytes.toString('base64'), strength, noise };
  let review = null;
  if (mask !== undefined) {
    const logical = await image(ctx, mask);
    assertMatchingDimensions(info, logical.info, info.width, info.height);
    assertMaskHasPaintedPixels(logical.bytes);
    const generated = createInpaintGenerationMask(logical.bytes, padding);
    Object.assign(mode, { mode: 'inpaint', mask_image_base64: generated.toString('base64'),
      strength: inpaint_strength, i2i_strength: strength, i2i_noise: noise });
    review = { source: info, logical_mask: logical.info, coverage: maskCoverage(logical.bytes), padding,
      generation_mask: fileInfo(generated), generation_coverage: maskCoverage(generated) };
  }
  const payload = buildModeGeneratePayload(sample(args), mode);
  check(validateModeGeneratePayload(payload, mode).ok);
  return { action: payload.action, model: payload.model, input: info, mask: review,
    estimate: estimateGeneration(payload, { legacyInpaint: !!review }), ...offline };
}

async function previewTool(args, ctx) {
  const { bytes, info } = await image(ctx, args.asset);
  const { kind, manual_mask, frame, transform, ...settings } = args.operation;
  if (kind === 'composition') {
    settings.composition = initialComposition(info.width, info.height);
    if (frame) settings.composition.frame = frame;
    if (transform) settings.composition.transform = transform;
    settings.manual_mask_png = (await image(ctx, manual_mask)).bytes.toString('base64');
  }
  if (kind === 'outpaint') settings.extension = { left: 0, right: 0, top: 0, bottom: 0, ...settings.extension };
  const plan = await buildToolPlan({ tool: kind, source: bytes, origin: sample(args), settings });
  const request = plan.payload?.parameters;
  return { operation: kind, input: info, output: plan.output_size, geometry: plan.geometry ?? null,
    estimate: plan.cost, request_size: request ? { width: request.width, height: request.height } : plan.output_size,
    assets: Object.fromEntries(Object.entries(plan.assets).map(([key, data]) => [key, fileInfo(data)])), ...offline };
}

function read(name, description, requires, run) {
  return { name, description, effect: 'read', requires, run };
}

const files = ['list_workspace_images', 'workspace_read'];
export const operations = [
  read('list_models', 'List V5 model limits, settings, resolutions and session generation permission.', ['editor_options'], listModels),
  read('preview_settings', 'Compile supplied settings and text locally, without changing the editor or reserving a generation.', ['generation_preview'], previewSettings),
  read('inspect_tags', 'Page literal prompt segments with their text snapshot and camera matches.', ['inspect_tags'], inspectTags),
  read('preview_image_mode', 'Check a workspace PNG and optional mask, alignment and V5 cost offline.', [...files, 'generation_cost'], previewMode),
  read('preview_image_tool', 'Plan an image tool on a workspace PNG using sample text, without account access or execution.', [...files, 'image_plan'], previewTool),
  read('preview_generation', 'Preview a saved prompt with supplied settings or Full defaults, preserving sequences and the live editor.', ['library_get', 'generation_preview'], previewGeneration),
];
