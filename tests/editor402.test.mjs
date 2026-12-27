import test from 'node:test';
import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { buildModeGeneratePayload } from '../src/adapters/novelai-v45-generation-modes.js';
import { estimateGeneration } from '../src/image-tools/contracts.js';
import { insertPresetText } from '../src/ui/preset-append.js';
import { switchPresetModel } from '../src/state/model-state.js';
import { switchPresetEffort } from '../src/state/effort-state.js';
import { NOVELAI_V5_CURATED_MODEL as curated, NOVELAI_V5_FULL_MODEL as full } from '../src/state/model-profiles.js';
import { analyzePresetPromptTokens, NOVELAI_V5_FULL_TOKEN_PROFILE } from '../src/ui/prompt-token-counter.js';
import { NovelAiQwenTokenizer } from '../src/ui/novelai-qwen-tokenizer.js';
import { inflateRawSync } from 'node:zlib';

// Start the real app's internal routes, with an empty profile and no credentials.
// No provider call is needed for the local generation preview.
async function isolatedApp(t) {
  const profile = await mkdtemp(path.join(tmpdir(), 'editor402-'));
  const app = fork(new URL('../server.mjs', import.meta.url), [], {
    execArgv: [], silent: true, windowsHide: true,
    env: { SystemRoot: process.env.SystemRoot || '', PORT: '0', TEMP: profile, TMP: profile,
      CHAESSI_USER_DATA_DIR: profile, CHAESSI_PRIVATE_TEST_PROFILE: profile, CHAESSI_ELECTRON_SERVER: '1' },
  });
  t.after(async () => {
    if (app.exitCode === null && !app.signalCode) {
      const stopped = once(app, 'exit');
      app.kill();
      await stopped;
    }
    await rm(profile, { recursive: true, force: true });
  });
  const [ready] = await once(app, 'message', { signal: AbortSignal.timeout(20_000) });
  assert.equal(ready.channel, 'server-ready');
  const { port, secret } = JSON.parse(await readFile(path.join(profile, 'automation-public-endpoint.json'), 'utf8'));
  const base = 'http://127.0.0.1:' + port;
  async function route(path, body, privateCall) {
    const headers = { 'content-type': 'application/json' };
    if (privateCall) headers.authorization = 'Bearer ' + secret;
    const response = await fetch(base + path, body ? { method: 'POST', headers, body: JSON.stringify(body) } : {});
    const result = await response.json();
    if (!response.ok || !result.ok) throw new Error(path + ' ' + JSON.stringify(result.error));
    return result;
  }
  const as = actor => async (name, args = {}) => (await route('/api/automation', { actor, name, args }, true)).result;
  return { call: as('assistant-a'), other: as('assistant-b'), ui: route };
}

test('Isolated app editor and interactive routes use the same drafts, payloads and shared libraries', async t => {
  const { call, other, ui } = await isolatedApp(t);
  const defaults = (await ui('/api/preset/default')).preset;
  const initial = await call('workspace_get');
  assert.deepEqual(initial.preset.params, defaults.params);
  assert.equal(initial.preset.params.model, full);
  assert.equal(initial.can_undo, false);
  assert.equal((await call('editor_options')).models.filter(m => m.generation_enabled).length, 2);
  const text = '  한글\n1.25::violet::, "quote", 🌷\r\n' + 'fine rain, '.repeat(3000);
  const first = await call('workspace_edit', {
    name: 'synthetic', base: text, undesired: ' 부정\n', params: { seed: 1234, qualityPreset: 'none', ucPreset: 4 },
    characters: [
      { name: 'A', prompt: 'A', undesired: 'negative A', centers: [{ x: 0.1, y: 0.9 }], position_mode: 'custom' },
      { name: 'B', prompt: 'B', enabled: false },
    ],
  });
  assert.equal(first.preset.prompt_parts.base, text);
  assert.equal((await other('workspace_get')).preset.prompt_parts.base, '');
  assert.equal((await ui('/api/preset/default')).preset.prompt_parts.base, '');
  const tokens = await call('prompt_tokens');
  const asset = await readFile(new URL('../assets/tokenizers/qwen35-tokenizer.deflate', import.meta.url));
  const uiTokens = analyzePresetPromptTokens(first.preset,
    new NovelAiQwenTokenizer(JSON.parse(inflateRawSync(asset))), NOVELAI_V5_FULL_TOKEN_PROFILE);
  assert.deepEqual(tokens, uiTokens);
  assert.ok(tokens.positiveContext.max > 1471);
  const preview = await call('generation_preview');
  const expected = buildModeGeneratePayload(first.preset);
  assert.deepEqual(preview.payload, expected);
  assert.equal(preview.payload.input, text);
  assert.equal(preview.cost.anlas, estimateGeneration(expected).anlas);
  assert.deepEqual(await call('generation_cost', { opus_available: null }), preview.cost);
  assert.equal((await call('generation_cost', { opus_available: true })).anlas, 0);
  assert.equal(preview.payload.parameters.use_coords, true);
  assert.equal(preview.payload.parameters.characterPrompts.length, 1);
  const cur = await call('workspace_edit', { params: { model: curated } });
  assert.deepEqual(cur.preset, switchPresetModel(first.preset, curated));
  assert.equal((await call('prompt_tokens')).limit, 703);
  assert.equal((await call('generation_preview')).payload.model, curated);
  await assert.rejects(call('workspace_edit', { params: { effort: 'medium' } }));
  assert.deepEqual((await call('workspace_get')).preset, cur.preset);
  const high = (await call('workspace_edit', { params: { model: full } })).preset;
  const medium = await call('workspace_edit', { params: { effort: 'medium' } });
  assert.deepEqual(medium.preset, switchPresetEffort(high, 'medium'));
  assert.equal((await call('generation_preview')).payload.parameters.steps, 14);
  assert.equal(medium.effective_params.ucPreset, 0);
  await call('workspace_edit', { params: { effort: 'high' } });

  await call('character_edit', { character: { name: 'C', prompt: 'third' }, to: 0 });
  await call('character_edit', { index: 0, character: { enabled: false, centers: [{ x: 0.3, y: 0.5 }] }, to: 1 });
  const removed = await call('character_remove', { index: 1 });
  assert.deepEqual(removed.preset.prompt_parts.characters.map(c => c.name), ['A', 'B']);
  const undo = await call('workspace_undo');
  assert.equal(undo.preset.prompt_parts.characters[1].enabled, false);
  assert.equal(undo.preset.prompt_parts.characters[1].centers[0].x, 0.3);
  await assert.rejects(call('character_remove', { index: 99 }));
  assert.deepEqual((await call('workspace_redo')).preset, removed.preset);
  await assert.rejects(other('workspace_undo'));
  await call('workspace_edit', { base: 'alpha, beta', undesired: 'keep' });
  const saved = (await call('library_create', { kind: 'preset', name: 'saved' })).preset;
  const savedId = saved.metadata.id;
  assert.equal((await other('preset_apply', { kind: 'preset', id: savedId })).preset.prompt_parts.base, 'alpha, beta');
  await call('workspace_edit', { base: 'updated' });
  await call('library_update', { kind: 'preset', id: savedId, updated_at: saved.metadata.updated_at });
  const revisions = (await call('library_revisions', { id: savedId })).items;
  assert.equal(revisions.length, 1);
  const restored = await call('preset_apply', { kind: 'preset', id: savedId, revision_id: revisions[0].revision_id });
  assert.equal(restored.preset.prompt_parts.base, 'alpha, beta');
  assert.equal((await call('workspace_restore')).preset.prompt_parts.base, 'updated');
  const character = (await call('library_create', { kind: 'character', index: 0, name: 'pair' })).preset;
  assert.equal(character.prompt, 'A');
  assert.equal(character.undesired, 'negative A');
  assert.equal(Object.hasOwn(character, 'centers'), false);
  await call('workspace_edit', { base: 'alpha, beta', undesired: 'keep' });
  const merged = await call('preset_apply', { kind: 'character', id: character.id, action: 'append', prompt_offset: 5 });
  assert.equal(merged.preset.prompt_parts.base, insertPresetText('alpha, beta', 'A', 5).text);
  assert.equal(merged.preset.prompt_parts.undesired, 'keep\nnegative A');
  const duplicate = await call('preset_apply', { kind: 'character', id: character.id, action: 'append' });
  assert.equal(duplicate.preset.prompt_parts.base, merged.preset.prompt_parts.base);
  // The app compares comma-delimited tag sequences, not separate fallback lines.
  assert.equal(duplicate.preset.prompt_parts.undesired,
    insertPresetText(merged.preset.prompt_parts.undesired, character.undesired, null).text);
  await call('workspace_undo');
  await call('workspace_edit', { base: 'A', undesired: 'negative A' });
  await call('preset_apply', { kind: 'character', id: character.id, action: 'append' });
  assert.deepEqual((await call('workspace_undo')).preset, merged.preset);
  const pair = (await call('preset_apply', { kind: 'character', id: character.id, index: 1 })).preset.prompt_parts.characters[1];
  assert.deepEqual({ name: pair.name, enabled: pair.enabled, prompt: pair.prompt }, { name: character.name, enabled: false, prompt: 'A' });
  const oldBase = (await call('library_create', { kind: 'base', name: 'old', data: { prompt: 'old' } })).preset;
  const applied = await call('preset_apply', { kind: 'base', id: oldBase.id });
  assert.equal(applied.preset.prompt_parts.undesired, 'keep\nnegative A');
  for (const kind of ['base', 'uc', 'params']) {
    const stored = (await call('library_create', { kind, name: 'section' })).preset;
    const draft = (await other('preset_apply', { kind, id: stored.id })).preset;
    if (kind === 'params') assert.equal(draft.params.seed, 1234);
    else assert.equal(draft.prompt_parts.undesired, 'keep\nnegative A');
  }
  const wildcard = (await call('library_create', { kind: 'wildcard', data: { key: 'palette', entries: ['blue', 'red'] } })).wildcard;
  await call('prompt_edit', { field: 'positive', wildcard_id: wildcard.id });
  await call('prompt_edit', { field: 'positive', start: 0, text: 'from side, ' });
  const camera = await call('camera_edit', { camera: { enabled: true, yaw: 180, weights: { direction: 1.25 }, excludeBaseTags: true } });
  assert.equal(camera.preview.excluded.length, 1);
  assert.match(camera.preview.block, /1.25::from behind::/);
  const shot = (await call('camera_save', { name: 'sample' })).work;
  assert.equal((await other('camera_get', { list: true })).items[0].id, shot.id);
  await other('camera_load', { id: shot.id });
  for (const read of [call, other]) {
    const generated = await read('generation_preview');
    assert.match(generated.payload.input, /blue/);
    assert.doesNotMatch(generated.payload.input, /from side/);
    assert.equal((await read('workspace_get')).preset.prompt_parts.base, 'from side, __palette__');
  }
  assert.equal((await ui('/api/wildcards/' + wildcard.id)).wildcard.sequence.next_index, 0);
  assert.equal((await ui('/api/generations')).items.length, 0);
  const parsed = (await call('import_parse', { raw_json: { model: curated, input: 'import text' } })).import_result;
  const imported = await call('import_apply', { import_result: parsed, options: { applyBasePrompt: true } });
  assert.equal(imported.preset.params.model, full);
  assert.equal(imported.preset.prompt_parts.base, 'import text');
  const transfer = await call('prompt_transfer', { items: [
    { number: 0, field: 'positive', mode: 'append', text: 'sky' },
    { number: 4, field: 'positive', mode: 'replace', text: 'new' },
  ] });
  assert.equal(transfer.preset.prompt_parts.base, 'import text, sky');
  assert.equal(transfer.preset.prompt_parts.characters[2].enabled, false);
  assert.equal(transfer.preset.prompt_parts.characters[3].prompt, 'new');
  await assert.rejects(call('workspace_edit', { base: 'pst-' + 'synthetic' }));
  assert.deepEqual((await call('workspace_get')).preset, transfer.preset);
  await call('workspace_reset');
  assert.deepEqual((await call('workspace_undo')).preset, transfer.preset);
  await assert.rejects(call('preset_apply', { kind: 'base', id: '../settings/token' }));
});

test('Synthetic History, per-model image state and undo remain local to one operator', async () => {
  const { createWorkspace, edit, checkpoint, snapshot } = await import('../src/automation/editor.js');
  const { defaultCamera } = await import('../src/camera-input/model.js');
  const { withHistoryParams } = await import('../src/state/editor-state.js');
  const ws = createWorkspace();
  const record = {
    generation: { seed: 222, model: full + '-inpainting', logical_model: full, effort: 'high', dataset: null },
    internal_preset: structuredClone(ws.preset),
    camera_input: { state: { ...defaultCamera(true), yaw: 45 }, original_preset: structuredClone(ws.preset) },
  };
  record.camera_input.schema = record.camera_input.state.schema;
  record.internal_preset.prompt_parts.base = 'history text';
  record.camera_input.original_preset.prompt_parts.base = 'camera original';
  const api = async (method, path) => {
    assert.equal(method, 'GET');
    assert.equal(path, '/api/generations/synthetic');
    return { generation: structuredClone(record) };
  };
  const call = (name, args = {}) => edit(name, args, { ws, api });
  const history = part => call('history_apply', { id: 'synthetic', part });
  await call('workspace_edit', { base: 'other text' });
  assert.equal((await history('seed')).preset.params.seed, 222);
  assert.equal(ws.preset.prompt_parts.base, 'other text');
  const expected = withHistoryParams(ws.preset, record);
  expected.params.dataset ??= 'anime';
  assert.deepEqual((await history('params')).preset, expected);
  assert.equal((await history('preset')).preset.prompt_parts.base, 'history text');
  assert.equal(ws.preset.params.seed, 222);
  await history('camera_new');
  assert.equal(ws.preset.prompt_parts.base, 'camera original');
  assert.equal(ws.camera.yaw, 0);
  await history('camera_resume');
  assert.equal(ws.camera.yaw, 45);
  checkpoint(ws);
  ws.mode = 'inpaint';
  ws.source = { fileName: 'synthetic.png', base64: 'c291cmNl', width: 1024, height: 768, originalWidth: 1024, originalHeight: 768 };
  ws.mask = { binary: 'bWFzaw==', coverage: 0.5 };
  ws.imageSettings[full] = { i2iStrength: 0.6, i2iNoise: 0, generationPadding: 16, inpaintStrength: 1 };
  const body = snapshot(ws);
  assert.equal(body.mode_state.mask_image_base64, ws.mask.binary);
  assert.equal(body.camera_input.yaw, 45);
  const price = await call('generation_cost', { opus_available: false });
  assert.equal(price.anlas, estimateGeneration(buildModeGeneratePayload(ws.preset,
    { ...body.mode_state, mode: 'inpaint' }), { legacyInpaint: true, opusAvailable: false }).anlas);
  await call('workspace_edit', { params: { model: curated } });
  assert.equal(ws.mode, 'text-to-image');
  await call('workspace_edit', { params: { model: full } });
  assert.equal(ws.mode, 'inpaint');
  await call('workspace_reset');
  assert.equal(ws.source, null);
  await call('workspace_undo');
  assert.equal(ws.mask.binary, body.mode_state.mask_image_base64);
  assert.equal(ws.mode, 'inpaint');
  assert.equal(createWorkspace().source, null);
  ws.preset.prompt_parts.base = 'updated after queue snapshot';
  assert.equal(body.preset.prompt_parts.base, 'camera original');
  assert.equal(record.camera_input.original_preset.prompt_parts.base, 'camera original');
});
