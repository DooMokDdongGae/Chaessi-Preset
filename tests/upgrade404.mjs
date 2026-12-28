// Run with Node 24 and a trusted, unmodified public v3.9.1 source checkout:
// node tests/upgrade404.mjs <path-to-v3.9.1>
// For a V5 reference-library check only: node tests/upgrade404.mjs <path-to-v4.0.4> --references-only
// Only old JavaScript modules are read. No server, installed profile or OS credential service is used.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cp, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { registerHooks } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { planReferences } from '../src/ui/reference-session.js';
import { encodeRgbPng, decodePngPixels, pngPixelsToRgba } from '../src/services/generation-image-utils.js';
import { appendPngText } from '../src/services/generation-png.js';
import { buildPairEntries, PAIR_FILES } from '../src/services/background-pair-export.js';
import { createBackgroundLibrary } from '../src/services/background-library.js';
import { exportHistory } from '../electron/history-export.mjs';

const app = path.resolve(import.meta.dirname, '..');
const json = async file => JSON.parse(await readFile(file, 'utf8'));
const load = (base, name) => import(pathToFileURL(path.join(base, name)).href);
const category = '조명 01', subCategory = '夕方';
const filter = { category, subCategory };

async function openStores(base, rootDir) {
  const service = name => load(base, 'src/services/' + name + '.js');
  const { createSectionPresetStore } = await service('section-preset-store');
  return {
    presets: (await service('preset-store')).createPresetStore({ rootDir }),
    characters: (await service('character-preset-store')).createCharacterPresetStore({ rootDir }),
    categories: (await service('character-preset-category-store')).createCharacterPresetCategoryStore({ rootDir }),
    history: (await service('generation-store')).createGenerationStore({ rootDir }),
    camera: (await service('camera-input-service')).createCameraInputStore(rootDir),
    wildcards: (await service('wildcard-store')).createWildcardStore({ rootDir }),
    references: (await service('reference-library')).createReferenceLibrary({ rootDir }),
    section: section => createSectionPresetStore({ rootDir, section }),
  };
}

async function snapshot(root) {
  const files = {};
  for (const name of await readdir(root, { recursive: true, withFileTypes: true })) {
    if (!name.isFile()) continue;
    const file = path.join(name.parentPath, name.name);
    files[path.relative(root, file)] = createHash('sha256').update(await readFile(file)).digest('hex');
  }
  return files;
}

// Supply an in-memory test double only to the two real token-storage modules.
// The placeholder byte sequence is not encryption. This checks format and read/write behavior only.
async function tokenStore(base, rootDir) {
  const file = pathToFileURL(path.join(base, 'electron/token-storage.mjs')).href;
  const mock = `
    export const app = {
      isReady: () => true,
      getPath: key => { if (key !== 'userData') throw Error('Unexpected path'); return ${JSON.stringify(rootDir)}; }
    };
    export const safeStorage = {
      isEncryptionAvailable: () => true,
      encryptStringAsync: async value => { if (value !== 'fixture') throw Error('Unexpected input'); return Buffer.from([42,19,84]); },
      decryptStringAsync: async bytes => { if (!Buffer.from([42,19,84]).equals(bytes)) throw Error('Unexpected bytes'); return { result:'fixture' }; }
    };
  `;
  const hook = registerHooks({
    resolve(specifier, context, next) {
      if (context.parentURL === file && specifier === 'electron') {
        return { url: 'data:text/javascript,' + encodeURIComponent(mock), shortCircuit: true };
      }
      return next(specifier, context);
    },
  });
  try {
    const store = await import(file);
    assert.equal(await store.getTokenStorePath(), path.join(rootDir, 'secure-store', 'tokens.json'));
    return store;
  } finally { hook.deregister(); }
}

async function settings(base, values, write) {
  const storage = {
    getItem: key => values[key] ?? null,
    setItem: (key, value) => { values[key] = value; },
  };
  class Element extends EventTarget { append() {} }
  const document = Object.assign(new EventTarget(), { documentElement: {}, createElement: () => new Element() });
  const globals = { document, Option: Element, localStorage: storage };
  const previous = Object.getOwnPropertyDescriptors(globalThis);
  for (const [key, value] of Object.entries(globals)) Object.defineProperty(globalThis, key, { configurable: true, value });
  try {
    const prefs = (await load(base, 'src/ui/character-preset-preferences.js')).createCharacterPresetPreferences(storage);
    const language = await load(base, 'src/ui/i18n.js');
    const sort = (await load(base, 'src/ui/preset-sorting.js')).createSortControl('mainPresetSort', new Element(), () => {});
    if (write) {
      assert.equal(prefs.set(3, filter), true);
      language.setLanguage('ja');
      sort.value = 'updated-desc';
      sort.dispatchEvent(new Event('change'));
    }
    assert.deepEqual(prefs.get(3), filter);
    assert.equal(language.getLanguage(), 'ja');
    assert.equal(sort.value, 'updated-desc');
  } finally {
    for (const key of Object.keys(globals)) {
      if (previous[key]) Object.defineProperty(globalThis, key, previous[key]);
      else delete globalThis[key];
    }
  }
}

function seedReferences(library) {
  const original = encodeRgbPng(Buffer.alloc(128 * 64 * 3, 141), 128, 64);
  const second = appendPngText(encodeRgbPng(Buffer.alloc(64 * 128 * 3, 42), 64, 128), 'Comment', 'synthetic reference');
  const preview = encodeRgbPng(Buffer.alloc(16 * 32 * 3, 71), 16, 32);
  const precise = { kind: 'precise', type: 'character&style', strength: 1.25, fidelity: 0.55,
    enabled: true, preferSameOutfit: false, original: { slot: 0, mimeType: 'image/png', name: '합성.png' } };
  const style = { kind: 'precise', type: 'style', strength: 0.75, fidelity: 0.8, enabled: false,
    original: { slot: 1, mimeType: 'image/png', name: '夕方.png' },
    thumbnail: { slot: 2, mimeType: 'image/png', name: 'preview.png' } };
  const references = [];
  try {
    for (const [scope, cards, assets] of [
      ['single', [precise], [original]],
      ['set', [style, precise], [original, second, preview]],
    ]) {
      const upload = library.begin();
      assets.forEach((bytes, slot) => library.addPart(upload, slot, bytes));
      const entry = library.save({ upload, name: scope, scope, snapshot: { cards } });
      if (scope === 'set') library.rename(entry.id, entry.version, '참조 · 夕方');
      references.push({ record: library.get(entry.id), assets });
    }
    return references;
  } finally { library.close(); }
}

function verifyReferences(library, references) {
  try {
    const listed = library.list();
    assert.equal(listed.length, 2);
    for (const { record, assets } of references) {
      const { snapshot, ...summary } = record;
      assert.deepEqual({ ...listed.find(row => row.id === record.id) }, summary);
      const restored = library.get(record.id);
      assert.deepEqual(restored, record);
      assets.forEach((bytes, slot) => {
        assert.deepEqual(Buffer.from(library.asset(record.id, record.version, slot)), bytes);
      });
      const { cards } = restored.snapshot;
      assert.deepEqual(cards.map(c => c.type), record.scope === 'set' ? ['style', 'character&style'] : ['character&style']);
      if (record.scope === 'set') {
        assert.equal(record.version, 2);
        assert.equal(cards[0].enabled, false);
        assert.equal(cards[0].thumbnail.slot, 2);
        assert.throws(() => library.asset(record.id, 1, 0), error => error.statusCode === 409);
      }
      const context = { model: 'nai-diffusion-5-full', mode: 'text-to-image', effort: 'high', capabilities: { v5HighPrecise: true } };
      const active = planReferences(cards, context);
      assert.deepEqual(active.precise.map(c => [c.original.name, c.strength, c.fidelity, c.preferSameOutfit]),
        [['합성.png', 1.25, 0.55, false]]);
      assert.equal(active.fee, 5);
      assert.equal(planReferences(cards, { ...context, effort: 'medium' }).fee, 0);
    }
  } finally { library.close(); }
}

async function seed(base, rootDir) {
  const stores = await openStores(base, rootDir);
  const { createDefaultPreset } = await load(base, 'src/state/preset-schema.js');
  const { encodeRgbPng, encodeRgbaPng } = await load(base, 'src/services/generation-image-utils.js');
  const { buildModeGeneratePayload } = await import('../src/adapters/generation-modes.js');
  const { resolveGenerationPrompts, usedSequentialChoices } = await load(base, 'src/services/generation-prompt-resolver.js');
  const width = 128, height = 64, pixels = width * height;
  const source = encodeRgbPng(Buffer.alloc(pixels * 3, 141), width, height);
  const mask = encodeRgbaPng(Buffer.alloc(pixels * 4).fill(255, 0, pixels * 2), width, height);
  const generationMask = encodeRgbPng(Buffer.alloc(pixels * 3).fill(255, 0, pixels * 1.5), width, height);
  const image = appendPngText(encodeRgbPng(Buffer.alloc(pixels * 3, 32), width, height), 'Comment',
    JSON.stringify({ prompt: '  __sky__\n1.2::雲::', seed: 251 }));
  const thumbnail = { bytes: image, contentType: 'image/png' };
  const person = { name: '夕空 · 노을', prompt: '  ink,\nred  ', undesired: '  blur', enabled: false,
    position_mode: 'custom', centers: [{ x: 0.21, y: 0.77 }] };
  const presets = [];
  for (const params of [
    { model: 'nai-diffusion-5-full', effort: 'high', dataset: 'furry' },
    { model: 'nai-diffusion-5-full', effort: 'medium' },
    { model: 'nai-diffusion-5-full', effort: 'high' },
  ]) {
    const preset = createDefaultPreset({ metadata: { name: params.effort || 'archive' },
      params: { ...params, width, height, seed: 251 },
      prompt_parts: { base: '__sky__', undesired: '  noise ', characters: [person, { name: 'Second', prompt: 'ink' }] } });
    const saved = await stores.presets.savePreset(preset, { thumbnail });
    assert.equal(saved.metadata.app.version, '3.9.1');
    presets.push(saved);
  }
  const revision = presets[2];
  presets[2] = await stores.presets.savePreset({ ...revision, metadata: { ...revision.metadata, name: 'Revised' } });
  await stores.categories.addCategory(category);
  await stores.categories.addSubcategory(category, subCategory);
  const categories = await stores.categories.listCategories();
  const character = await stores.characters.saveCharacterPreset({ ...person, ...filter }, { thumbnail });
  const sections = {};
  for (const [section, fields] of Object.entries({
    'base-prompts': { prompt: '  lake,\nclouds ' },
    'undesired-prompts': { undesired: '  blur, grain ' },
    'params-presets': { params: presets[1].params },
  })) {
    sections[section] = await stores.section(section).save({ name: 'Sample ' + section, ...fields });
  }
  await stores.wildcards.save({ key: 'sky', selection_mode: 'sequential', entries: ['sun', 'moon'] });
  await stores.wildcards.save({ key: 'light', selection_mode: 'random', entries: ['soft', 'rim'] });
  const choices = [];
  const preset = resolveGenerationPrompts(presets[2], await stores.wildcards.all(), () => 0,
    { mode: 'inpaint', sequentialChoices: choices });
  const { defaultCamera } = await load(base, 'src/camera-input/model.js');
  const { prepareCameraInput, finishCameraRecord } = await load(base, 'src/services/camera-input-service.js');
  const camera = await stores.camera.save({ name: 'Pan 01', camera: { ...defaultCamera(true), yaw: 42 }, preset: presets[2] });
  const shot = prepareCameraInput(presets[2], preset, camera.camera, 'inpaint');
  const payload = buildModeGeneratePayload(shot.preset, { mode: 'inpaint', width, height,
    source_image_base64: source.toString('base64'), mask_image_base64: generationMask.toString('base64') });
  const lease = await stores.wildcards.beginSequence(usedSequentialChoices(choices, payload));
  const trace = await stores.wildcards.stageSequence(lease, image);
  const saved = await stores.history.saveGeneration({ preset: shot.preset, payload, imageBytes: image, mode: 'inpaint',
    sourceAssets: { sourceBytes: source, maskBytes: mask, generationMaskBytes: generationMask,
      referenceAssets: [{ file_name: 'reference.png', bytes: source, type: 'character' }] },
    responseInfo: { generation_id: trace.id, created_at: trace.created_at }, wildcardSelection: trace,
    cameraInput: finishCameraRecord(shot.context, payload) });
  await stores.wildcards.finishSequence(lease);
  const wildcards = await stores.wildcards.all();
  const history = await stores.history.getGeneration(saved.id);
  // Reuse the installed sharp package without modifying the old source tree.
  const hook = registerHooks({
    resolve(specifier, context, next) {
      if (specifier === 'sharp') return next(specifier, { ...context, parentURL: import.meta.url });
      return next(specifier, context);
    },
  });
  let operation;
  try {
    const { saveImageOperation } = await load(base, 'src/image-tools/store.js');
    const result = await saveImageOperation(rootDir, {
      plan: {
        tool: 'composition', source, sourceHash: createHash('sha256').update(source).digest('hex'),
        input_size: { width, height }, parentId: saved.id, origin: preset, settings: {}, cost: 0,
        assets: { image: source, mask: generationMask }, logicalMask: mask, manualMask: mask,
        applyMask: generationMask, compositionPreset: presets[1],
      },
      variants: [{ label: 'One', bytes: image }, { label: 'Two', bytes: source }],
    });
    operation = { record: await stores.history.getGeneration(result.id),
      image: await readFile(path.join(rootDir, result.image_path)) };
  } finally { hook.deregister(); }
  const references = seedReferences(stores.references);
  const values = {};
  await settings(base, values, true);
  await writeFile(path.join(rootDir, 'synthetic-browser-settings.json'), JSON.stringify(values));
  const token = await tokenStore(base, rootDir);
  const status = await token.saveProviderToken('novelai', 'fixture');
  assert.equal(status.configured, true);
  assert.equal(status.storage, 'electron_safe_storage');
  assert.equal((await readFile(await token.getTokenStorePath(), 'utf8')).includes('fixture'), false);
  return { presets, revision, character, categories, sections, wildcards, history, references, camera, operation,
    image, mask, generationMask, source, status };
}

const referencesOnly = process.argv[3] === '--references-only';
const expectedVersion = referencesOnly ? '4.0.4' : '3.9.1';
const referenceTest = 'V5 Precise single and ordered set retain options, versions, original PNGs and thumbnails';
test(referencesOnly ? 'Read cloned v4.0.4 V5 references only' : 'Read a cloned v3.9.1 profile without rewriting the original records', async t => {
  assert.ok(process.argv[2], 'Pass a trusted public v' + expectedVersion + ' source checkout');
  const baseline = path.resolve(process.argv[2]);
  const oldPackage = await json(path.join(baseline, 'package.json'));
  const newPackage = await json(path.join(app, 'package.json'));
  assert.equal(oldPackage.version, expectedVersion);
  assert.equal(oldPackage.productName, newPackage.productName);
  // The isolated review build deliberately has a different installation identity.
  if (referencesOnly && newPackage.version.startsWith('0.0.0-next.')) {
    assert.equal(oldPackage.build.appId, 'app.chaessi.preset');
    assert.equal(newPackage.build.appId, 'app.chaessi.preset.next.review');
  } else {
    assert.equal(oldPackage.build.appId, newPackage.build.appId);
  }
  assert.equal(oldPackage.dependencies.sharp, newPackage.dependencies.sharp);
  const temp = await mkdtemp(path.join(tmpdir(), 'upgrade-복제 '));
  t.after(() => rm(temp, { recursive: true, force: true, maxRetries: 3 }));
  const original = path.join(temp, 'baseline');
  const rootDir = path.join(temp, 'copy');
  const openReferences = async (base, rootDir) =>
    (await load(base, 'src/services/reference-library.js')).createReferenceLibrary({ rootDir });
  const old = referencesOnly ? { references: seedReferences(await openReferences(baseline, original)) } : await seed(baseline, original);
  const hashes = await snapshot(original);
  await cp(original, rootDir, { recursive: true });
  assert.deepEqual(await snapshot(rootDir), hashes);
  const read = relative => readFile(path.join(rootDir, relative));
  async function verifyReadHashes(readHashes) {
    await t.test('Only SQLite change counters may differ, with the same behavior in the old reader', async () => {
      const db = path.join('data', 'reference-library', 'library.sqlite');
      const before = await readFile(path.join(original, db));
      const current = await read(db);
      const control = path.join(temp, 'old reader');
      await cp(original, control, { recursive: true });
      const peer = await openReferences(baseline, control);
      try { assert.equal(peer.list().length, 2); }
      finally { peer.close(); }
      assert.deepEqual(readHashes, await snapshot(control));
      // File change counter and version-valid-for number, both big-endian uint32.
      for (const offset of [24, 92]) current.writeUInt32BE(before.readUInt32BE(offset), offset);
      assert.deepEqual(current, before);
      assert.deepEqual({ ...readHashes, [db]: hashes[db] }, hashes);
    });
  }
  if (referencesOnly) {
    await t.test(referenceTest, async () => verifyReferences(await openReferences(app, rootDir), old.references));
    await verifyReadHashes(await snapshot(rootDir));
    assert.deepEqual(await snapshot(original), hashes);
    return;
  }
  const stores = await openStores(app, rootDir);
  await t.test('All saved models, custom positions, revisions and full thumbnails', async () => {
    assert.equal((await stores.presets.listPresets()).length, 3);
    for (const preset of old.presets) {
      const current = await stores.presets.getPreset(preset.metadata.id);
      assert.deepEqual(current, preset);
      assert.deepEqual(await read(current.metadata.thumbnail_path), old.image);
    }
    const id = old.revision.metadata.id;
    const versions = await stores.presets.listPresetRevisions(id);
    assert.equal(versions.length, 1);
    assert.deepEqual(await stores.presets.getPresetRevision(id, versions[0].revision_id), old.revision);
  });
  await t.test('Character fields, custom categories, subcategories and thumbnail', async () => {
    assert.deepEqual(await stores.categories.listCategories(), old.categories);
    const { enabled, centers, ...expected } = old.character;
    assert.equal(enabled, false);
    assert.equal(centers[0].x, 0.21);
    // The current character loader intentionally keeps the destination slot's enable flag and coordinates.
    assert.deepEqual(await stores.characters.getCharacterPreset(expected.id), expected);
    assert.deepEqual(await read(expected.thumbnail_path), old.image);
    assert.equal((await stores.characters.listCharacterPresets())[0].name, expected.name);
  });
  await t.test('Base without UC, UC and generation settings', async () => {
    for (const [section, preset] of Object.entries(old.sections)) {
      assert.deepEqual(await stores.section(section).get(preset.id), preset);
    }
  });
  await t.test('Sequential cursor and random candidates', async () => {
    const wildcards = await stores.wildcards.all();
    assert.deepEqual(wildcards, old.wildcards);
    assert.equal(wildcards.find(x => x.key === 'sky').sequence.next_entry, 'moon');
  });
  const id = old.history.generation_id;
  await t.test('History, inpaint source, masks, camera, reference, payload and original PNG export', async () => {
    const summaries = await stores.history.listGenerations();
    assert.equal(summaries.length, 2);
    assert.ok(summaries.some(item => item.id === id));
    assert.deepEqual(await stores.camera.get(old.camera.id), old.camera);
    assert.equal((await stores.camera.list())[0].name, old.camera.name);
    const record = await stores.history.getGeneration(id);
    assert.deepEqual(record, old.history);
    assert.deepEqual(await read(record.reference_assets[0].image_filename), old.source);
    assert.deepEqual(await stores.history.readGenerationAssets(id), {
      sidecar: record, image: old.image, source: old.source, mask: old.mask, generationMask: old.generationMask,
    });
    const pair = new Map(buildPairEntries(await stores.history.readGenerationAssets(id)).map(e => [e.name, e.bytes]));
    assert.deepEqual(pair.get(PAIR_FILES.background), old.source);
    assert.deepEqual(pair.get(PAIR_FILES.result), old.image);
    assert.deepEqual(pair.get(PAIR_FILES.mask), old.mask);
    assert.deepEqual(pair.get(PAIR_FILES.generationMask), old.generationMask);
    assert.ok(pair.has(PAIR_FILES.area));
    const output = path.join(temp, 'export');
    await mkdir(output);
    for (const suffix of ['', ' (1)']) {
      assert.deepEqual(await exportHistory(rootDir, output, [id]), { saved: 1, failed: 0 });
      assert.deepEqual(await readFile(path.join(output, id + suffix + '.png')), old.image);
    }
  });
  await t.test('Saved composition, variant files, masks and bulk export', async () => {
    const { record, image } = old.operation;
    const current = await stores.history.getGeneration(record.generation_id);
    assert.deepEqual(current, record);
    assert.deepEqual(await read(current.source_assets.manual_mask_image_filename), old.mask);
    assert.deepEqual(await read(current.source_assets.apply_mask_image_filename), old.generationMask);
    const variants = current.image_operation.variants;
    assert.deepEqual(await read(variants[0].image_filename), old.image);
    assert.deepEqual(await read(variants[1].image_filename), old.source);
    const output = path.join(temp, 'bulk');
    await mkdir(output);
    const ids = (await stores.history.listGenerations()).map(item => item.id);
    assert.deepEqual(await exportHistory(rootDir, output, ids), { saved: 2, failed: 0 });
    assert.deepEqual(await readFile(path.join(output, id + '.png')), old.image);
    assert.deepEqual(await readFile(path.join(output, record.generation_id + '.png')), image);
  });
  await t.test(referenceTest, () => verifyReferences(stores.references, old.references));
  await t.test('Language, sort and per-slot filters with simulated browser storage', async () => {
    await settings(app, await json(path.join(rootDir, 'synthetic-browser-settings.json')), false);
  });
  await t.test('Electron token envelope with simulated safeStorage', async () => {
    const token = await tokenStore(app, rootDir);
    assert.deepEqual(await token.getProviderTokenStatus('novelai'), { ...old.status, available: true });
    assert.equal(await token.loadProviderToken('novelai'), 'fixture');
  });
  const readHashes = await snapshot(rootDir);
  await verifyReadHashes(readHashes);
  await t.test('Import an existing inpaint source and mask into the new background library, reopen and verify', async () => {
    const library = createBackgroundLibrary({ rootDir });
    assert.deepEqual(await library.list(), []);
    const { source, mask } = await stores.history.readGenerationAssets(id);
    const { item } = await library.create({ name: '노을', image_base64: source.toString('base64') });
    const updated = await library.addMask(item.id, { name: '上', mask_base64: mask.toString('base64') });
    const current = await createBackgroundLibrary({ rootDir }).get(item.id);
    assert.deepEqual(current, updated);
    assert.equal(current.masks[0].coverage, 0.5);
    // The new library writes RGBA even for RGB input. The source in History must remain byte-exact.
    const rgba = bytes => pngPixelsToRgba(decodePngPixels(bytes, 'background'));
    assert.deepEqual(rgba(await read(current.image_path)), rgba(source));
    assert.deepEqual(await read(current.masks[0].image_path), mask);
  });
  const after = await snapshot(rootDir);
  for (const [file, sha] of Object.entries(readHashes)) assert.equal(after[file], sha, file);
  assert.deepEqual(await snapshot(original), hashes);
  t.diagnostic(Object.keys(hashes).length + ' files checked, including SQLite header comparison against the old reader');
});
