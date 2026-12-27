import http from "node:http";
import { existsSync, readFileSync } from "node:fs";
import { cp, mkdir, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { inflateRawSync } from "node:zlib";
import { fileURLToPath } from "node:url";
import { randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { createWorkQueue, createStoreLock } from "./src/services/work-queue.js";
import {
  buildGeneratePayload,
  createDefaultPreset,
  validatePayloadSafety,
  validatePreset,
} from "./src/adapters/novelai-v45-full.js";
import {
  buildModeGeneratePayload,
  GENERATION_MODES,
  NOVELAI_V5_FULL_INPAINT_MODEL,
  normalizeGenerationMode,
  validateModeGeneratePayload,
} from "./src/adapters/novelai-v45-generation-modes.js";
import {
  applyPreciseReferences,
  normalizePreciseReferences,
  validatePreciseReferencePayload,
} from "./src/adapters/novelai-v45-precise-reference.js";

import {
  APP_NAME,
  NOVELAI_GENERATE_ENDPOINT,
  NOVELAI_V5_GENERATE_ENDPOINT,
} from "./src/state/defaults.js";
import { isV5Model, getModelProfile, isV5ApiModel, NOVELAI_V5_FULL_MODEL } from "./src/state/model-profiles.js";
import { effectiveGenerationPreset } from "./src/state/effort-state.js";
import { receivedImageToPng } from "./src/services/generation-png.js";
import { validateV5Payload, buildV5GeneratePayload } from "./src/adapters/novelai-v5-full.js";
import { createCameraInputStore, prepareCameraInput, requireCameraReview, finishCameraRecord } from './src/services/camera-input-service.js';
import { createTokenProvider } from "./src/security/token-provider.js";
import {
  EnvSecretStore,
  PROVIDER_ENV_KEYS,
} from "./src/security/secret-store.js";
import { createPresetStore } from "./src/services/preset-store.js";
import { createReferenceLibrary } from "./src/services/reference-library.js";
import { handleReferenceLibraryRoute } from "./src/services/reference-library-route.js";
import { createBackgroundLibrary } from "./src/services/background-library.js";
import { handleBackgroundRoute, isBackgroundRoute } from "./src/services/background-library-route.js";
import { createCharacterPresetStore } from "./src/services/character-preset-store.js";
import { createCharacterPresetCategoryStore } from "./src/services/character-preset-category-store.js";
import { createGenerationStore } from "./src/services/generation-store.js";
import { createImageToolService } from "./src/image-tools/service.js";
import {resolutionError} from './src/state/resolutions.js';
import { createSectionPresetStore } from "./src/services/section-preset-store.js";
import {
  assertNoSecretMaterial,
  storeError,
} from "./src/services/file-store-utils.js";
import { createWildcardStore } from "./src/services/wildcard-store.js";
import { resolveGenerationPrompts, createPreparedPromptStore, usedSequentialChoices } from "./src/services/generation-prompt-resolver.js";
import { fetchNovelAiAccountUsage, projectNovelAiAccountUsage } from "./src/services/novelai-account-usage.js";
import { extractFinalNovelAiImage } from "./src/services/novelai-msgpack-stream.js";
import { createNovelAiMultipartBody } from "./src/services/novelai-multipart-request.js";
import { attachV5Precise } from "./src/adapters/novelai-v5-precise.js";
import {
  assertMaskHasPaintedPixels,
  assertMatchingDimensions,
  decodeBase64Png,
  normalizePngToRgb,
  normalizePngToRgba,
} from "./src/services/generation-image-utils.js";
import {
  createInpaintGenerationMask,
  normalizeInpaintGenerationPadding,
} from "./src/services/inpaint-composite-utils.js";
import { parseRawJsonImport } from "./src/importers/raw-json-import.js";
import { applyImportToPreset } from "./src/importers/import-to-preset.js";
import { parseNovelAiPngMetadata } from "./src/importers/nai-metadata.js";
import { isActor } from "./mcp/actor.mjs";
import { parseImageMetadata } from "./src/importers/image-metadata.js";

const HEALTH_APP_NAME = "Chaessi Preset";
const appPackage = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));
const APP_VERSION = appPackage.version;
const PORT = Number(process.env.PORT || 4174);
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DATA_ROOT = path.resolve(process.env.CHAESSI_USER_DATA_DIR || ROOT);
const REQUEST_LIMIT_BYTES = 160 * 1024 * 1024;
const TIMEOUT_MS = 180_000;
const MIGRATABLE_DATA_DIRS = [
  "presets",
  "character-presets",
  "character-preset-categories",
  "generations",
  "base-prompts",
  "undesired-prompts",
  "params-presets",
  "wildcards",
];

const isolatedProfile = Boolean(process.env.CHAESSI_PRIVATE_TEST_PROFILE);
if (!isolatedProfile) {
  loadLocalEnvFallback();
  await migrateProjectDataToUserData();
}
const tokenProvider = createTokenProvider({
  secretStore: new EnvSecretStore(),
});
const presetStore = createPresetStore({ rootDir: DATA_ROOT });
const referenceLibrary = createReferenceLibrary({ rootDir: DATA_ROOT });
const backgroundLibrary = createBackgroundLibrary({ rootDir: DATA_ROOT });
const characterPresetStore = createCharacterPresetStore({ rootDir: DATA_ROOT });
const characterPresetCategoryStore = createCharacterPresetCategoryStore({ rootDir: DATA_ROOT });
const generationStore = createGenerationStore({ rootDir: DATA_ROOT });
const basePromptStore = createSectionPresetStore({ rootDir: DATA_ROOT, section: "base-prompts" });
const undesiredPromptStore = createSectionPresetStore({ rootDir: DATA_ROOT, section: "undesired-prompts" });
const paramsPresetStore = createSectionPresetStore({ rootDir: DATA_ROOT, section: "params-presets" });
const wildcardStore = createWildcardStore({ rootDir: DATA_ROOT });
const queue = createWorkQueue();
const withStore = createStoreLock();
const imageTools = createImageToolService({ rootDir: DATA_ROOT, generationStore, wildcardStore, withStore, getToken: () => tokenProvider.getToken("novelai") });
const promptStores = new Map();
const cameraInputStore = createCameraInputStore(DATA_ROOT);
const automationSecret = (process.env.CHAESSI_ELECTRON_SERVER === "1" || isolatedProfile)
  ? randomBytes(32).toString("hex") : null;
const endpointInstance = randomUUID();
const endpointFile = path.join(DATA_ROOT, "automation-public-endpoint.json");
let engine;

async function publishEndpoint(port) {
  if (!automationSecret) return;
  await mkdir(DATA_ROOT, { recursive: true });
  const temporary = endpointFile + "." + randomUUID() + ".tmp";
  await writeFile(temporary, JSON.stringify({ port, secret: automationSecret, instance: endpointInstance }), { mode: 0o600, flag: "wx" });
  await rename(temporary, endpointFile);
}

function reserveImageTool(actor, preparedId) {
  const run = imageTools.reserve(preparedId, actor);
  const work = (index, signal) => {
    if (!run.local && !queue.ownsTurn(actor, signal)) throw httpError(409, "queue_required", "Wait for the generation queue.");
    return run(signal);
  };
  work.local = run.local;
  return work;
}

async function automation(req, res) {
  const auth = Buffer.from(req.headers.authorization || "");
  const expected = Buffer.from("Bearer " + automationSecret);
  if (!automationSecret || req.method !== "POST" || req.headers.origin !== undefined ||
      req.headers.host !== "127.0.0.1:" + server.address().port ||
      req.headers["content-type"]?.split(";")[0] !== "application/json" ||
      auth.length !== expected.length || !timingSafeEqual(auth, expected)) {
    throw httpError(403, "automation_forbidden", "Invalid local automation request.");
  }
  const { actor, name, args = {} } = await readJsonBody(req);
  if (!isActor(actor) || typeof name !== "string" || !args ||
      typeof args !== "object" || Array.isArray(args)) {
    throw httpError(400, "invalid_automation_request", "Invalid operation or actor.");
  }
  engine ??= import("./src/automation/engine.js").then(({ createEngine }) => createEngine({
    api, queue, reserveImageTool, version: APP_VERSION, rootDir: DATA_ROOT,
    preview: body => handleGenerate(body, null, new AbortController().signal, true),
    generationStore, referenceLibrary, backgroundLibrary, wildcardStore,
    render: async (...params) => (await import("./src/automation/render.js")).render(...params),
  }));
  const execute = await engine;
  const result = await execute(actor, name, args);
  sendJson(res, 200, { ok: true, result });
}

// Call the same route functions without a second HTTP client. The principal
// and queue capability are process-local arguments, never request headers.
async function api(method, route, body, actor, signal) {
  if (!isActor(actor) || !["GET", "POST", "DELETE"].includes(method) ||
      typeof route !== "string" || /[\\#\x00-\x1f]/.test(route) ||
      !/^\/(api|data\/backgrounds)\//.test(route)) {
    throw httpError(400, "invalid_route", "Invalid internal app request.");
  }
  const url = new URL(route, "http://127.0.0.1");
  if (url.pathname !== route.split("?")[0] || /^\/api\/(automation|settings)(\/|$)/.test(url.pathname)) {
    throw httpError(403, "invalid_route", "This route cannot be called by automation.");
  }
  const req = {
    method, url: route, internal: { body, actor, signal },
    headers: {
      host: "127.0.0.1:" + server.address().port, "x-chaessi-reference-library": "1",
      "content-type": Buffer.isBuffer(body) ? "application/octet-stream" : "application/json",
    },
    async *[Symbol.asyncIterator]() { if (Buffer.isBuffer(body)) yield body; },
  };
  let output;
  const res = {
    setHeader() {}, writeHead() {},
    json(status, result) {
      if (status >= 400 || result?.ok === false) throw httpError(status, result.error?.type, result.error?.message);
      output = result;
    },
    end(bytes) { output = bytes; },
  };
  await routeRequest(req, res, url);
  return output;
}

// Serialize short storage transactions, including the read/check/write
// sequence. Never hold this lock while waiting for a paid operation.
async function routeRequest(req, res, url) {
  const run = () => dispatchAppRoute(req, res, url);
  const shared = /^\/api\/(?:presets|character-presets|character-preset-categories|base-prompts|undesired-prompts|params-presets|generations|wildcards|camera-input|backgrounds|background-pairs|reference-library)(?:\/|$)/;
  if (!shared.test(url.pathname) || url.pathname.startsWith("/api/reference-library/uploads")) return run();
  // A slow or interrupted HTTP upload cannot block other clients' storage.
  if (!req.internal && req.method === "POST") req.bufferedBody = await readRawBody(req);
  return withStore(run);
}

async function checkRevision(input, read) {
  if (!input?.id) return;
  let previous;
  try { previous = await read(input.id); }
  catch (error) {
    if (error.statusCode !== 404) throw error;
    throw httpError(409, "save_conflict", "This item was deleted. Save a new copy.");
  }
  if (!input.updated_at || input.updated_at !== previous.updated_at) {
    throw httpError(409, "save_conflict", "This item was changed. Reload it or save a new copy.");
  }
  // A fast second write in the same millisecond needs a distinct revision.
  if (previous.updated_at === new Date().toISOString()) await new Promise(resolve => setTimeout(resolve, 2));
}

const server = http.createServer(async (req, res) => {
  let automating = false;
  try {
    const url = new URL(req.url || "/", `http://127.0.0.1:${PORT}`);
    if (url.pathname === "/api/automation") {
      automating = true;
      await automation(req, res);
    } else {
      await routeRequest(req, res, url);
    }
  } catch (error) {
    const status = Number(error.statusCode) || 500;
    if (automating) {
      const message = error.code || error.type === "secret_leak_prevented"
        ? "App operation failed." : sanitizeText(error.publicMessage || error.message || "Operation failed.");
      const failure = { type: error.type || "operation_failed", message };
      try { assertNoSecretMaterial(failure, "error"); }
      catch { failure.message = "App operation failed."; }
      sendJson(res, status, { ok: false, error: failure });
    } else sendJson(res, status, { ok: false, error: sanitizeError(error) });
  }
});

async function dispatchAppRoute(req, res, url) {
    const actor = req.internal?.actor || "user";
    if (!promptStores.has(actor)) promptStores.set(actor, createPreparedPromptStore());
    const preparedPrompts = promptStores.get(actor);

    if (isBackgroundRoute(url.pathname)) {
      await handleBackgroundRoute({ req, res, url, library: backgroundLibrary, generationStore, readJsonBody, sendJson });
      return;
    }

    if (url.pathname === '/api/reference-library' || url.pathname.startsWith('/api/reference-library/')) {
      await handleReferenceLibraryRoute({ req, res, url, library: referenceLibrary, readJsonBody, sendJson });
      return;
    }

    if (req.method === "GET" && url.pathname === "/api/health") {
      sendJson(res, 200, {
        ok: true,
        app: HEALTH_APP_NAME,
        version: APP_VERSION,
        channel: "public",
        accountRefreshOnStartup: !isolatedProfile,
        referenceCapabilities: { v5HighPrecise: true, v45Vibe: false },
      });
      return;
    }

    if (req.method === "GET" && url.pathname === "/api/preset/default") {
      // Only a fresh workbench defaults to V5. Legacy normalization stays V4.5.
      sendJson(res, 200, { ok: true, preset: createDefaultPreset({ params: { model: NOVELAI_V5_FULL_MODEL, ...getModelProfile(NOVELAI_V5_FULL_MODEL).defaults } }) });
      return;
    }

    if (req.method === "GET" && url.pathname === "/api/settings/token-status") {
      sendJson(res, 200, await handleTokenStatus());
      return;
    }

    if (req.method === "GET" && url.pathname === "/api/novelai/account-usage") {
      sendJson(res, 200, await handleNovelAiAccountUsage());
      return;
    }
    if (req.method === "GET" && url.pathname === "/api/novelai/cost-account") {
      sendJson(res, 200, { ok: true, opus_available: await imageTools.pricingEligibility() }); return;
    }

    if (req.method === "POST" && url.pathname === "/api/settings/token") {
      const body = await readJsonBody(req);
      await handleSaveToken(body);
      sendJson(res, 200, { ok: true });
      return;
    }

    if (req.method === "DELETE" && url.pathname.startsWith("/api/settings/token/")) {
      const provider = decodeURIComponent(url.pathname.slice("/api/settings/token/".length));
      await handleDeleteToken({ provider });
      sendJson(res, 200, { ok: true });
      return;
    }

    if (req.method === "POST" && url.pathname === "/api/payload/preview") {
      const body = await readJsonBody(req);
      const preset = stripPresetUiState(body?.preset);
      const presetValidation = validatePreset(preset);
      if (!presetValidation.ok) {
        throw httpError(400, "invalid_preset", "Invalid internal preset schema.", presetValidation.errors.join("; "));
      }
      assertT2IResolution(preset);
      const payload = buildModeGeneratePayload(preset);
      const payloadSafety = isV5ApiModel(payload.model) ? validateV5Payload(payload) : validatePayloadSafety(payload);
      if (!payloadSafety.ok) {
        throw httpError(400, "unsafe_payload", "Payload safety validation failed.", payloadSafety.errors.join("; "));
      }
      sendJson(res, 200, {
        ok: true,
        payload,
        warnings: [...presetValidation.warnings, ...payloadSafety.warnings],
      });
      return;
    }

    if (req.method === "POST" && url.pathname === "/api/novelai/vibe/encode") {
      assertLocalReferenceRequest(req);
      throw httpError(400, "vibe_transfer_unavailable", "New Vibe Transfer requests are unavailable in this build. Saved references are kept.");
    }

    if (req.method === "POST" && url.pathname === "/api/novelai/generate") {
      const body = await readJsonBody(req);
      assertLocalReferenceRequest(req);
      if (body?.action === "cancel" && actor === "user") {
        const job = queue.lookup(actor, body.request_id);
        if (!job) throw httpError(404, "job_not_found", "Generation is no longer pending.");
        sendJson(res, 200, { ok: true, job: queue.cancel(actor, job.id) });
        return;
      }
      if (req.internal && !queue.ownsTurn(actor, req.internal.signal)) {
        throw httpError(409, "queue_required", "Wait for the generation queue.");
      }
      const mode = normalizeGenerationMode(body?.mode);
      const prepared = body?.prepared_id ? preparedPrompts.takeSnapshot(body.prepared_id, mode) : null;
      const run = (_, signal) => handleGenerate(body, prepared, signal);
      const result = req.internal
        ? await run(0, req.internal.signal)
        : await queue.runUser(body.request_id || randomUUID(), run);
      sendJson(res, 200, result);
      return;
    }

    if (req.method === "GET" && url.pathname === "/api/image-tools/composition-session") {
      sendJson(res, 200, await imageTools.restoreComposition(url.searchParams.get('id'))); return;
    }
    if (req.method === "POST" && url.pathname.startsWith("/api/image-tools/")) {
      const body = await readJsonBody(req);
      let result;
      if (url.pathname === "/api/image-tools/prepare") {
        try { result = await imageTools.prepare(body, actor); }
        catch (error) { if (!error.statusCode) throw httpError(400, "invalid_image_operation", "Invalid image operation.", error.message); throw error; }
      } else if (url.pathname === "/api/image-tools/run") {
        assertLocalReferenceRequest(req);
        const work = reserveImageTool(actor, body.prepared_id);
        result = req.internal || work.local ? await work(0, req.internal?.signal) : await queue.runUser(body.prepared_id, work);
      } else if (url.pathname === "/api/image-tools/variant") result = await imageTools.selectVariant(body.id, body.index);
      else throw httpError(404, "unknown_image_operation", "Unknown image operation.");
      sendJson(res, 200, result); return;
    }

    if (url.pathname === '/api/camera-input/work' && req.method === 'GET') {
      sendJson(res, 200, {ok: true, items: await cameraInputStore.list()}); return;
    }
    if (url.pathname === '/api/camera-input/work' && req.method === 'POST') {
      sendJson(res, 200, {ok: true, work: await cameraInputStore.save(await readJsonBody(req))}); return;
    }
    if (url.pathname.startsWith('/api/camera-input/work/') && req.method === 'GET') {
      sendJson(res, 200, {ok: true, work: await cameraInputStore.get(decodeURIComponent(url.pathname.slice('/api/camera-input/work/'.length)))}); return;
    }
    if (req.method === "POST" && url.pathname === "/api/novelai/prepare") {
      const body = await readJsonBody(req);
      rejectNewVibeRequest(body);
      const preset = stripPresetUiState(body?.preset);
      const validation = validatePreset(preset);
      if (!validation.ok || validation.warnings.length) throw httpError(400, "invalid_preset", "Invalid preset.", [...validation.errors, ...validation.warnings].join("; "));
      const mode = normalizeGenerationMode(body?.mode);
      assertGeneratablePreset(preset, mode);
      if(mode===GENERATION_MODES.TEXT_TO_IMAGE)assertT2IResolution(preset);
      const wildcardChoices = [];
      const resolved = resolveGenerationPrompts(preset, await wildcardStore.all(), undefined, { mode, sequentialChoices: wildcardChoices });
      const staged = prepareCameraInput(preset, resolved, body.camera_input, mode);
      let preview = null;
      if (staged.context) {
        preview = isV5Model(staged.preset.params.model)
          ? buildV5GeneratePayload(staged.preset, {policy: mode === 'inpaint' ? 'chaessi-inpaint-strategy' : 'official'})
          : buildGeneratePayload(staged.preset);
      }
      if (preview) staged.preset.params.seed = preview.parameters.seed;
      const id = randomUUID();
      preparedPrompts.put(id, staged.preset, mode, staged.context, wildcardChoices);
      sendJson(res, 200, { ok: true, prepared_id: id, preset: staged.preset, camera_input: staged.context,
        caption: preview?.parameters.v4_prompt?.caption, negative_caption: preview?.parameters.v4_negative_prompt?.caption });
      return;
    }

    if (url.pathname === "/api/wildcards") {
      if (req.method === "GET") { sendJson(res, 200, { ok: true, items: await wildcardStore.list() }); return; }
      if (req.method === "POST") {
        const input = await readJsonBody(req);
        await checkRevision(input, id => wildcardStore.get(id));
        sendJson(res, 200, { ok: true, wildcard: await wildcardStore.save(input) }); return;
      }
    }
    if (req.method === 'POST' && /^\/api\/wildcards\/[^/]+\/reset$/.test(url.pathname)) {
      sendJson(res, 200, {ok: true, wildcard: await wildcardStore.resetSequence(decodeURIComponent(url.pathname.split('/')[3]))}); return;
    }
    if (url.pathname.startsWith("/api/wildcards/")) {
      const id = decodeURIComponent(url.pathname.slice("/api/wildcards/".length));
      if (req.method === "GET") { sendJson(res, 200, { ok: true, wildcard: await wildcardStore.get(id) }); return; }
      if (req.method === "DELETE") { sendJson(res, 200, { ok: true, result: await wildcardStore.delete(id) }); return; }
    }

    if (req.method === "POST" && url.pathname === "/api/import/raw-json") {
      const body = await readJsonBody(req);
      const source = body?.json !== undefined ? body.json : body?.text;
      sendJson(res, 200, {
        ok: true,
        import_result: parseRawJsonImport(source),
      });
      return;
    }

    if (req.method === "POST" && url.pathname === "/api/import/png") {
      const fileBuffer = await readMultipartPng(req);
      sendJson(res, 200, {
        ok: true,
        import_result: parseNovelAiPngMetadata(fileBuffer),
      });
      return;
    }

    if (req.method === "POST" && url.pathname === "/api/import/image") {
      const fileBuffer = await readMultipartImage(req);
      sendJson(res, 200, {
        ok: true,
        import_result: await parseImageMetadata(fileBuffer),
      });
      return;
    }

    if (req.method === "POST" && url.pathname === "/api/import/apply") {
      const body = await readJsonBody(req);
      const result = applyImportToPreset(body?.current_preset, body?.import_result, body?.options);
      sendJson(res, 200, result);
      return;
    }

    if (req.method === "GET" && url.pathname === "/api/presets") {
      sendJson(res, 200, { ok: true, items: await presetStore.listPresets() });
      return;
    }

    const revisionRoute = url.pathname.match(/^\/api\/presets\/([^/]+)\/revisions(?:\/([^/]+))?$/);
    if (req.method === "GET" && revisionRoute) {
      const id = decodeURIComponent(revisionRoute[1]);
      sendJson(res, 200, revisionRoute[2] ? { ok: true, preset: await presetStore.getPresetRevision(id, decodeURIComponent(revisionRoute[2])) }
        : { ok: true, items: await presetStore.listPresetRevisions(id) });
      return;
    }
    if (req.method === "GET" && url.pathname.startsWith("/api/presets/")) {
      const id = decodeURIComponent(url.pathname.slice("/api/presets/".length));
      sendJson(res, 200, { ok: true, preset: await presetStore.getPreset(id) });
      return;
    }

    if (req.method === "DELETE" && url.pathname.startsWith("/api/presets/")) {
      const id = decodeURIComponent(url.pathname.slice("/api/presets/".length));
      sendJson(res, 200, { ok: true, result: await presetStore.deletePreset(id) });
      return;
    }

    if (req.method === "POST" && url.pathname === "/api/presets") {
      const { preset: inputPreset, thumbnail } = await readPresetSaveRequest(req);
      await checkRevision(inputPreset?.metadata, async id => (await presetStore.getPreset(id)).metadata);
      const preset = await presetStore.savePreset(inputPreset, { thumbnail });
      sendJson(res, 200, { ok: true, preset });
      return;
    }

    if (req.method === "GET" && url.pathname === "/api/character-preset-categories") {
      sendJson(res, 200, { ok: true, ...await characterPresetCategoryStore.listCategories() });
      return;
    }

    if (req.method === "POST" && url.pathname === "/api/character-preset-categories") {
      const body = await readJsonBody(req);
      sendJson(res, 201, { ok: true, ...await characterPresetCategoryStore.addCategory(body?.name) });
      return;
    }

    if (req.method === "POST" && url.pathname === "/api/character-preset-categories/subcategories") {
      const body = await readJsonBody(req);
      sendJson(res, 201, {
        ok: true,
        ...await characterPresetCategoryStore.addSubcategory(body?.category, body?.name),
      });
      return;
    }

    if (req.method === "GET" && url.pathname === "/api/character-presets") {
      sendJson(res, 200, { ok: true, items: await characterPresetStore.listCharacterPresets() });
      return;
    }

    if (req.method === "DELETE" && url.pathname.startsWith("/api/character-presets/")) {
      const id = decodeURIComponent(url.pathname.slice("/api/character-presets/".length));
      sendJson(res, 200, { ok: true, result: await characterPresetStore.deleteCharacterPreset(id) });
      return;
    }

    if (req.method === "GET" && url.pathname.startsWith("/api/character-presets/")) {
      const id = decodeURIComponent(url.pathname.slice("/api/character-presets/".length));
      sendJson(res, 200, { ok: true, preset: await characterPresetStore.getCharacterPreset(id) });
      return;
    }

    if (req.method === "POST" && url.pathname === "/api/character-presets") {
      const { preset: inputPreset, thumbnail } = await readCharacterPresetSaveRequest(req);
      await checkRevision(inputPreset, id => characterPresetStore.getCharacterPreset(id));
      const preset = await characterPresetStore.saveCharacterPreset(inputPreset, { thumbnail });
      sendJson(res, 200, { ok: true, preset });
      return;
    }

    const sectionRoute = matchSectionPresetRoute(req.method, url.pathname);
    if (sectionRoute) {
      const result = await handleSectionPresetRoute(sectionRoute, req);
      sendJson(res, 200, result);
      return;
    }

    if (req.method === "GET" && url.pathname === "/api/generations") {
      sendJson(res, 200, { ok: true, items: await generationStore.listGenerations() });
      return;
    }

    if (req.method === "POST" && url.pathname === "/api/generations/delete-batch") {
      const body = await readJsonBody(req);
      sendJson(res, 200, { ok: true, result: await generationStore.deleteGenerations(body?.ids) });
      return;
    }

    if (req.method === "GET" && url.pathname.startsWith("/api/generations/")) {
      const id = decodeURIComponent(url.pathname.slice("/api/generations/".length));
      sendJson(res, 200, { ok: true, generation: await generationStore.getGeneration(id) });
      return;
    }

    if (req.method === "DELETE" && url.pathname.startsWith("/api/generations/")) {
      const id = decodeURIComponent(url.pathname.slice("/api/generations/".length));
      sendJson(res, 200, { ok: true, result: await generationStore.deleteGeneration(id) });
      return;
    }

    if (req.method === "GET" || req.method === "HEAD") {
      if (await serveStaticFile(req, res, url.pathname)) return;
    }

    sendJson(res, 404, {
      ok: false,
      error: {
        type: "not_found",
        message: "Not found",
      },
    });
}

const SECTION_ROUTE_STORES = {
  "/api/base-prompts": basePromptStore,
  "/api/undesired-prompts": undesiredPromptStore,
  "/api/params-presets": paramsPresetStore,
};

const tokenStorageRequests = new Map();
const runtimeSafeStorageTokenEnv = new Map();

process.on?.("message", (message) => {
  if (!message || message.channel !== "token-storage" || !message.requestId) return;
  const pending = tokenStorageRequests.get(message.requestId);
  if (!pending) return;
  tokenStorageRequests.delete(message.requestId);
  clearTimeout(pending.timeout);
  if (message.ok) {
    pending.resolve(message);
    return;
  }
  const error = httpError(500, message.error?.type || "token_storage_failed", message.error?.message || "Token storage request failed.");
  pending.reject(error);
});

const electronChild = process.env.CHAESSI_ELECTRON_SERVER === "1" && process.connected;
function handleBindError(error) {
  if (electronChild && PORT !== 0 && error.code === "EADDRINUSE") {
    server.listen(0, "127.0.0.1");
    return;
  }
  throw error;
}
server.once("error", handleBindError);
server.once("listening", async () => {
  server.off("error", handleBindError);
  const port = server.address().port;
  await publishEndpoint(port);
  if (electronChild) {
    process.send({ channel: "server-ready", port, instance: endpointInstance });
    process.once("disconnect", () => process.exit(0));
  }
  console.log(`[${APP_NAME}] API server listening on http://127.0.0.1:${port}`);
});
server.listen(PORT, "127.0.0.1");

async function handleTokenStatus() {
  const provider = "novelai";
  const envStatus = tokenProvider.getTokenStatus(provider);
  const safeStatus = await getSafeTokenStatus(provider);
  const status = buildPublicTokenStatus({ provider, safeStatus, envStatus });
  const providers = tokenProvider.listProviderStatuses().map((item) => (
    item.provider === provider ? status : buildPublicTokenStatus({ provider: item.provider, envStatus: item })
  ));
  return {
    ok: true,
    provider: status.provider,
    configured: status.configured,
    source: status.source,
    token: status,
    providers,
    storage: {
      current: status.source,
      accepts_ui_token: Boolean(safeStatus.available),
    },
  };
}

async function handleNovelAiAccountUsage() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);
  try {
    const usage = await fetchNovelAiAccountUsage({
      token: tokenProvider.getToken("novelai"),
      signal: controller.signal,
    });
    return { ok: true, ...projectNovelAiAccountUsage(usage) };
  } finally {
    clearTimeout(timeout);
  }
}

async function handleSaveToken(body) {
  const provider = validateTokenProvider(body?.provider);
  const token = String(body?.token || "").trim();
  if (!token) throw httpError(400, "missing_token", "Token is required.");
  await requestElectronTokenStorage({ action: "save", provider, token });
  setRuntimeSafeStorageToken(provider, token);
}

async function handleDeleteToken({ provider }) {
  const safeProvider = validateTokenProvider(provider);
  await requestElectronTokenStorage({ action: "delete", provider: safeProvider });
  clearRuntimeSafeStorageToken(safeProvider);
}

async function getSafeTokenStatus(provider) {
  try {
    const response = await requestElectronTokenStorage({ action: "status", provider });
    return {
      available: true,
      configured: Boolean(response.status?.configured),
      storage: "electron_safe_storage",
    };
  } catch {
    return {
      available: false,
      configured: false,
      storage: "electron_safe_storage",
    };
  }
}

function buildPublicTokenStatus({ provider, safeStatus = {}, envStatus = {} }) {
  if (safeStatus.configured) {
    return {
      provider,
      configured: true,
      source: "safe_storage",
      storage: "electron_safe_storage",
    };
  }
  if (envStatus.configured) {
    return {
      provider,
      configured: true,
      source: "env",
      storage: "env",
    };
  }
  return {
    provider,
    configured: false,
    source: "none",
    storage: safeStatus.available ? "electron_safe_storage" : "none",
  };
}

function validateTokenProvider(provider) {
  if (provider !== "novelai") {
    throw httpError(400, "unsupported_provider", "Unsupported token provider.");
  }
  return provider;
}

function setRuntimeSafeStorageToken(provider, token) {
  const envKey = PROVIDER_ENV_KEYS[provider];
  if (!runtimeSafeStorageTokenEnv.has(provider)) {
    runtimeSafeStorageTokenEnv.set(provider, {
      hadValue: Object.prototype.hasOwnProperty.call(process.env, envKey),
      value: process.env[envKey],
    });
  }
  process.env[envKey] = token;
}

function clearRuntimeSafeStorageToken(provider) {
  const envKey = PROVIDER_ENV_KEYS[provider];
  const previous = runtimeSafeStorageTokenEnv.get(provider);
  if (!previous) return;
  if (previous.hadValue) {
    process.env[envKey] = previous.value;
  } else {
    delete process.env[envKey];
  }
  runtimeSafeStorageTokenEnv.delete(provider);
}

function requestElectronTokenStorage(payload) {
  if (typeof process.send !== "function") {
    throw httpError(501, "token_storage_unavailable", "Secure token storage is only available in the Electron app.");
  }
  const requestId = randomUUID();
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      tokenStorageRequests.delete(requestId);
      reject(httpError(504, "token_storage_timeout", "Token storage request timed out."));
    }, 5000);
    tokenStorageRequests.set(requestId, { resolve, reject, timeout });
    process.send({
      channel: "token-storage",
      requestId,
      ...payload,
    });
  });
}

function rejectNewVibeRequest(body) {
  if ((body?.vibe_count !== undefined && body.vibe_count !== 0) ||
      (body?.vibe_references !== undefined && (!Array.isArray(body.vibe_references) || body.vibe_references.length))) {
    throw httpError(400, "vibe_transfer_unavailable", "New Vibe Transfer requests are unavailable in this build. Saved references are kept.");
  }
}

function assertGeneratablePreset(preset, mode) {
  if (!isV5Model(preset?.params?.model)) throw httpError(400, "legacy_model_read_only", "V4.5 presets and History are preserved. Switch to V5 Full before generating.");
  if (!getModelProfile(preset.params.model).modes.includes(mode)) throw httpError(400, "mode_unavailable", "Curated Inpaint would require V4.5 generation.");
  if (preset.params.n_samples !== undefined && preset.params.n_samples !== 1) throw httpError(400, "one_image_only", "Generate one image at a time.");
  if (preset.params.effort === "unknown") throw httpError(400, "unknown_effort", "Choose High or Medium before generating: Effort is unknown.");
}

function assertT2IResolution(preset) {
  const error=resolutionError(preset?.params?.width,preset?.params?.height);
  if(error)throw httpError(400,'invalid_resolution',error);
}

function assertLocalReferenceRequest(req) {
  const port = server.address().port;
  const host = req.headers.host;
  if (![`127.0.0.1:${port}`, `localhost:${port}`].includes(host)
      || (req.headers.origin && req.headers.origin !== `http://${host}`)
      || req.headers["content-type"]?.split(";")[0] !== "application/json") {
    throw httpError(403, "reference_local_only", "Use reference images in this app.");
  }
}

async function handleGenerate(body, prepared, signal, previewOnly = false) {
  signal.throwIfAborted();
  rejectNewVibeRequest(body);
  const mode = normalizeGenerationMode(body?.mode);
  const preset = prepared ? prepared.preset : stripPresetUiState(body?.preset);
  const presetValidation = validatePreset(preset);
  if (!presetValidation.ok) {
    throw httpError(400, "invalid_preset", "Invalid internal preset schema.", presetValidation.errors.join("; "));
  }
  if (presetValidation.warnings.length) {
    throw httpError(400, "unsupported_preset_fields", "Preset contains unsupported fields.", presetValidation.warnings.join("; "));
  }

  assertGeneratablePreset(preset, mode);
  if(mode===GENERATION_MODES.TEXT_TO_IMAGE)assertT2IResolution(preset);
  const modeState = mode === GENERATION_MODES.TEXT_TO_IMAGE
    ? { mode }
    : { ...(body?.mode_state || {}), mode };
  const wildcardChoices = prepared?.wildcardChoices || [];
  const staged = prepared ? {preset, context: prepared.cameraInput}
    : prepareCameraInput(preset, resolveGenerationPrompts(preset, await wildcardStore.all(), undefined, { mode, sequentialChoices: wildcardChoices }), body.camera_input, mode);
  if (!previewOnly) requireCameraReview(staged.context, body.camera_ack);
  const resolvedPreset = staged.preset;
  let payload = buildModeGeneratePayload(resolvedPreset, modeState);
  const payloadSafety = mode === GENERATION_MODES.TEXT_TO_IMAGE
    ? isV5ApiModel(payload.model) ? validateV5Payload(payload) : validatePayloadSafety(payload)
    : validateModeGeneratePayload(payload, modeState);
  if (!payloadSafety.ok) {
    throw httpError(400, "unsafe_payload", "Payload safety validation failed.", payloadSafety.errors.join("; "));
  }

  let source = null;
  let mask = null;
  let generationMask = null;
  let referenceAssets = [];
  const isV5Request = isV5ApiModel(payload.model);
  const multipartAssets = {};
  const generationPadding = mode === GENERATION_MODES.INPAINT
    ? normalizeInpaintGenerationPadding(modeState.generation_padding ?? 16)
    : undefined;
  if (mode !== GENERATION_MODES.TEXT_TO_IMAGE) {
    source = decodeBase64Png(modeState.source_image_base64, "source image");
    source.bytes = isV5Request
      ? normalizePngToRgba(source.bytes, "source image")
      : normalizePngToRgb(source.bytes, "source image");
    if (isV5Request) {
      payload.parameters.image = "image";
      multipartAssets.image = source.bytes;
    } else {
      payload.parameters.image = source.bytes.toString("base64");
    }
    if (mode === GENERATION_MODES.INPAINT) {
      mask = decodeBase64Png(modeState.mask_image_base64, "selection mask image");
      assertMaskHasPaintedPixels(mask.bytes);
      mask.bytes = normalizePngToRgb(mask.bytes, "selection mask image");
      generationMask = createInpaintGenerationMask(mask.bytes, generationPadding);
      if (isV5Request) {
        payload.parameters.mask = "mask";
        multipartAssets.mask = generationMask;
      } else {
        payload.parameters.mask = generationMask.toString("base64");
      }
    }
    assertMatchingDimensions(source, mask, payload.parameters.width, payload.parameters.height);
  }

  const v5References = isV5Request ? await attachV5Precise(payload, body?.precise_references) : null;
  if (v5References?.images.length) multipartAssets.directorReferences = v5References.images;
  const preparedReferences = isV5Request ? [] : preparePreciseReferences(body?.precise_references);
  referenceAssets = preparedReferences.map((reference) => ({
    bytes: reference.image_bytes,
    ...reference.source_info,
    type: reference.type,
    strength: reference.strength,
    fidelity: reference.fidelity,
  }));
  payload = applyPreciseReferences(payload, preparedReferences.map(({ image_bytes, ...reference }) => reference));
  const preciseReferenceValidation = isV5Request ? { ok: true } : validatePreciseReferencePayload(payload, preparedReferences);
  if (!preciseReferenceValidation.ok) {
    throw httpError(400, "invalid_precise_reference_payload", "Precise Reference validation failed.", preciseReferenceValidation.errors.join("; "));
  }
  if (previewOnly) return { payload, preset: resolvedPreset, camera_input: staged.context };
  const sequenceLease = await wildcardStore.beginSequence(usedSequentialChoices(wildcardChoices, payload, staged.context?.excluded, resolvedPreset));
  try {
  const token = tokenProvider.getToken("novelai");
  const naiResponse = await postNovelAiPayload({ token, payload, multipartAssets, signal });
  if (naiResponse.status !== 200) {
    throw httpError(
      naiResponse.status,
      "novelai_request_failed",
      "Request failed",
      v5References?.images.length || body?.vibe_references?.length ? `NovelAI HTTP ${naiResponse.status}` : naiResponse.body.toString("utf8").slice(0, 2000),
    );
  }

  const isV5 = isV5Request;
  const extracted = isV5
    ? extractFinalNovelAiImage(naiResponse.body)
    : extractFirstImageFromZip(naiResponse.body);
  if (mode === GENERATION_MODES.INPAINT && extracted.format !== "png") throw httpError(502, "unexpected_inpaint_format", "Inpaint requires the existing PNG response.");
  const converted = await receivedImageToPng(extracted.imageBytes, payload);
  const finalImageBytes = converted.imageBytes;
  const outputMetadata = parseNovelAiPngMetadata(finalImageBytes);
  const generationPreset = effectiveGenerationPreset(resolvedPreset, payload);
  const createdAt = new Date();
  return await withStore(async () => {
  const wildcardSelection = await wildcardStore.stageSequence(sequenceLease, finalImageBytes);
  const strength = mode === GENERATION_MODES.INPAINT
    ? payload.parameters.inpaintImg2ImgStrength
    : payload.parameters.strength;
  const noise = mode === GENERATION_MODES.IMAGE_TO_IMAGE ? payload.parameters.noise : 0;
  const backgroundLock = mode === GENERATION_MODES.INPAINT
    ? await backgroundLibrary.describe(modeState.background_lock?.background_id, modeState.background_lock?.mask_id)
    : null;
  const saved = await generationStore.saveGeneration({
    backgroundLock,
    wildcardSelection,
    cameraInput: finishCameraRecord(staged.context, payload),
    preset: generationPreset,
    payload,
    imageBytes: finalImageBytes,
    mode,
    modeSettings: {
      strength,
      noise,
      image_strength: mode === GENERATION_MODES.INPAINT ? payload.parameters.strength : undefined,
      image_noise: mode === GENERATION_MODES.INPAINT ? payload.parameters.noise : undefined,
      source_info: sanitizeSourceInfo(modeState.source_info, source),
      add_original_image: mode === GENERATION_MODES.INPAINT ? payload.parameters.add_original_image : undefined,
      generation_padding: generationPadding,
    },
    sourceAssets: {
      preciseUsage: v5References?.summary,
      sourceBytes: source?.bytes,
      maskBytes: mask?.bytes,
      generationMaskBytes: generationMask,
      referenceAssets,
    },
    responseInfo: {
      created_at: wildcardSelection?.created_at || createdAt.toISOString(),
      ...(wildcardSelection ? {generation_id: wildcardSelection.id} : {}),
      received_image_format: converted.format,
      actual_generation_params: converted.requestMetadataOnly ? null : outputMetadata.parsed?.params || null,
      metadata_source: converted.requestMetadataOnly ? "chaessi-request" : outputMetadata.metadata_source || null,
      response_container: isV5 ? "msgpack" : "zip",
      response_image_entry: isV5 ? "final.image" : extracted.entryName,
      response_content_type: naiResponse.headers.get("content-type") || "",
      content_disposition: naiResponse.headers.get("content-disposition") || "",
      stream_event_count: isV5 ? extracted.events.length : undefined,
      stream_intermediate_count: isV5 ? extracted.intermediateCount : undefined,
    },
  });
  try { await wildcardStore.finishSequence(sequenceLease); }
  catch { throw httpError(500, 'wildcard_sequence_save', 'The image is saved in History. Check History before generating again; the Wildcard position needs recovery.'); }

  return {
    ok: true,
    generation: {
      id: saved.id,
      image_path: saved.image_path,
      sidecar_path: saved.sidecar_path,
      payload_path: saved.payload_path,
    },
    summary: {
      mode,
      model: payload.model,
      logical_model: resolvedPreset.params.model,
      effort: generationPreset.params.effort,
      width: payload.parameters.width,
      height: payload.parameters.height,
      steps: payload.parameters.steps,
      scale: payload.parameters.scale,
      cfg_rescale: payload.parameters.cfg_rescale,
      sampler: payload.parameters.sampler,
      noise_schedule: payload.parameters.noise_schedule,
      qualityToggle: payload.parameters.qualityToggle,
      qualityPreset: resolvedPreset.params?.qualityPreset,
      ucPreset: generationPreset.params?.ucPreset,
      transparentBackground: Boolean(resolvedPreset.params?.transparentBackground),
      character_count: Array.isArray(payload.parameters.characterPrompts)
        ? payload.parameters.characterPrompts.length
        : 0,
      use_coords: payload.parameters.use_coords,
      seed: payload.parameters.seed,
      strength,
      noise,
      image_strength: mode === GENERATION_MODES.INPAINT ? payload.parameters.strength : undefined,
      image_noise: mode === GENERATION_MODES.INPAINT ? payload.parameters.noise : undefined,
      add_original_image: mode === GENERATION_MODES.INPAINT ? payload.parameters.add_original_image : undefined,
      generation_padding: generationPadding,
      precise_reference_count: v5References?.summary.length ?? referenceAssets.length,
      ...(backgroundLock ? { background_lock: backgroundLock } : {}),
    },
  };
  });
  } catch (error) {
    try { await wildcardStore.abortSequence(sequenceLease); }
    catch (recoveryError) { throw recoveryError; }
    throw error;
  }
}

function preparePreciseReferences(value) {
  const references = normalizePreciseReferences(value || []).filter((reference) => reference.enabled);
  let totalBytes = 0;
  return references.map((reference, index) => {
    const image = decodeBase64Png(reference.image_base64, `Precise Reference ${index + 1}`);
    const sizeKey = `${image.width}x${image.height}`;
    if (!new Set(["1024x1536", "1536x1024", "1472x1472"]).has(sizeKey)) {
      throw httpError(400, "invalid_precise_reference_size", `Precise Reference ${index + 1} must use an official V4.5 reference size.`);
    }
    totalBytes += image.bytes.length;
    if (totalBytes > 96 * 1024 * 1024) {
      throw httpError(413, "precise_reference_too_large", "Precise Reference images are too large in total.");
    }
    return {
      ...reference,
      image_bytes: image.bytes,
      source_info: {
        ...reference.source_info,
        file_name: path.basename(reference.source_info.file_name || "reference-image"),
        transmitted_width: image.width,
        transmitted_height: image.height,
      },
    };
  });
}
function sanitizeSourceInfo(value, source) {
  const fileName = path.basename(String(value?.file_name || "source-image")).replace(/[\u0000-\u001f]/g, "").slice(0, 180);
  return {
    file_name: fileName,
    original_width: Number(value?.original_width) || source?.width || null,
    original_height: Number(value?.original_height) || source?.height || null,
    transmitted_width: source?.width || null,
    transmitted_height: source?.height || null,
  };
}
function stripPresetUiState(preset) {
  if (!preset || typeof preset !== "object" || Array.isArray(preset)) return preset;
  const characters = Array.isArray(preset.prompt_parts?.characters)
    ? preset.prompt_parts.characters.map(({ activeTab, ...character }) => character)
    : preset.prompt_parts?.characters;
  return {
    ...preset,
    prompt_parts: {
      ...(preset.prompt_parts || {}),
      characters,
    },
  };
}

async function postNovelAiPayload({ token, payload, multipartAssets = {}, signal }) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const isMultipart = isV5ApiModel(payload.model);
    const headers = {
      "Authorization": `Bearer ${token}`,
      "Accept": "*/*",
      "Accept-Language": "en-US,en;q=0.9",
      "Origin": "https://novelai.net",
      "Referer": "https://novelai.net/",
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
    };
    let requestBody;
    if (isMultipart) {
      requestBody = createNovelAiMultipartBody(payload, multipartAssets);
    } else {
      headers["Content-Type"] = "application/json";
      requestBody = JSON.stringify(payload);
    }
    const endpoint = isMultipart ? NOVELAI_V5_GENERATE_ENDPOINT : NOVELAI_GENERATE_ENDPOINT;
    signal.throwIfAborted();
    const response = await fetch(endpoint, {
      method: "POST",
      headers,
      body: requestBody,
      redirect: "error",
      signal: AbortSignal.any([signal, controller.signal]),
    });
    return {
      status: response.status,
      headers: response.headers,
      body: Buffer.from(await response.arrayBuffer()),
    };
  } catch (error) {
    if (signal.aborted) throw signal.reason;
    if (error.statusCode) throw error;
    throw httpError(502, "generation_result_unknown", "The response was interrupted. Check History and balance before retrying. No automatic retry was made.");
  } finally {
    clearTimeout(timeout);
  }
}

function extractFirstImageFromZip(responseBytes) {
  const entries = readZipCentralDirectory(responseBytes);
  const imageEntries = entries.filter((entry) => /\.(png|webp|jpe?g)$/i.test(entry.name) && !entry.isDirectory);
  if (!imageEntries.length) {
    throw httpError(502, "novelai_zip_extract_failed", "No image found in NovelAI ZIP response.", entries.map((entry) => entry.name).join(", ") || "(none)");
  }
  const entry = imageEntries[0];
  return {
    entryName: entry.name,
    imageBytes: readZipEntry(responseBytes, entry),
  };
}

function readZipCentralDirectory(buffer) {
  const eocdOffset = findEndOfCentralDirectory(buffer);
  const totalEntries = buffer.readUInt16LE(eocdOffset + 10);
  const centralDirectoryOffset = buffer.readUInt32LE(eocdOffset + 16);
  const entries = [];
  let offset = centralDirectoryOffset;

  for (let index = 0; index < totalEntries; index += 1) {
    if (buffer.readUInt32LE(offset) !== 0x02014b50) break;

    const method = buffer.readUInt16LE(offset + 10);
    const compressedSize = buffer.readUInt32LE(offset + 20);
    const uncompressedSize = buffer.readUInt32LE(offset + 24);
    const filenameLength = buffer.readUInt16LE(offset + 28);
    const extraLength = buffer.readUInt16LE(offset + 30);
    const commentLength = buffer.readUInt16LE(offset + 32);
    const localHeaderOffset = buffer.readUInt32LE(offset + 42);
    const name = buffer.subarray(offset + 46, offset + 46 + filenameLength).toString("utf8");

    entries.push({
      name,
      method,
      compressedSize,
      uncompressedSize,
      localHeaderOffset,
      isDirectory: name.endsWith("/"),
    });

    offset += 46 + filenameLength + extraLength + commentLength;
  }

  return entries;
}

function findEndOfCentralDirectory(buffer) {
  const minOffset = Math.max(0, buffer.length - 0xffff - 22);
  for (let offset = buffer.length - 22; offset >= minOffset; offset -= 1) {
    if (buffer.readUInt32LE(offset) === 0x06054b50) return offset;
  }
  throw httpError(502, "novelai_zip_extract_failed", "ZIP central directory not found in NovelAI response.");
}

function readZipEntry(buffer, entry) {
  const offset = entry.localHeaderOffset;
  if (buffer.readUInt32LE(offset) !== 0x04034b50) {
    throw httpError(502, "novelai_zip_extract_failed", `Invalid local header for ZIP entry: ${entry.name}`);
  }

  const filenameLength = buffer.readUInt16LE(offset + 26);
  const extraLength = buffer.readUInt16LE(offset + 28);
  const dataStart = offset + 30 + filenameLength + extraLength;
  const dataEnd = dataStart + entry.compressedSize;
  const compressed = buffer.subarray(dataStart, dataEnd);

  if (entry.method === 0) return compressed;
  if (entry.method === 8) return inflateRawSync(compressed);
  throw httpError(502, "novelai_zip_extract_failed", `Unsupported ZIP compression method ${entry.method} for entry ${entry.name}`);
}

function matchSectionPresetRoute(method, pathname) {
  for (const [basePath, store] of Object.entries(SECTION_ROUTE_STORES)) {
    if (pathname === basePath && (method === "GET" || method === "POST")) {
      return { store, action: method === "GET" ? "list" : "save" };
    }
    if (pathname.startsWith(`${basePath}/`) && (method === "GET" || method === "DELETE")) {
      return {
        store,
        action: method === "GET" ? "get" : "delete",
        id: decodeURIComponent(pathname.slice(basePath.length + 1)),
      };
    }
  }
  return null;
}

async function handleSectionPresetRoute(route, req) {
  if (route.action === "list") return { ok: true, items: await route.store.list() };
  if (route.action === "get") return { ok: true, preset: await route.store.get(route.id) };
  if (route.action === "delete") return { ok: true, result: await route.store.delete(route.id) };
  const body = await readJsonBody(req);
  await checkRevision(body?.preset ?? body, id => route.store.get(id));
  return { ok: true, preset: await route.store.save(body?.preset ?? body) };
}

function loadLocalEnvFallback() {
  if (!existsSync(path.join(ROOT, ".env"))) return;
  const content = readFileSync(path.join(ROOT, ".env"), "utf8");
  for (const line of content.split(/\r?\n/)) {
    const stripped = line.trim();
    if (!stripped || stripped.startsWith("#") || !stripped.includes("=")) continue;
    const [rawKey, ...rawValueParts] = stripped.split("=");
    const key = rawKey.trim();
    if (!Object.values(PROVIDER_ENV_KEYS).includes(key) || process.env[key]) continue;
    process.env[key] = rawValueParts.join("=").trim().replace(/^['"]|['"]$/g, "");
  }
}

async function migrateProjectDataToUserData() {
  if (path.resolve(DATA_ROOT) === path.resolve(ROOT)) return;
  const sourceDataDir = path.join(ROOT, "data");
  const targetDataDir = path.join(DATA_ROOT, "data");
  if (!existsSync(sourceDataDir)) return;
  await mkdir(targetDataDir, { recursive: true });
  for (const dirName of MIGRATABLE_DATA_DIRS) {
    const sourceDir = path.join(sourceDataDir, dirName);
    const targetDir = path.join(targetDataDir, dirName);
    if (!existsSync(sourceDir) || existsSync(targetDir)) continue;
    await cp(sourceDir, targetDir, { recursive: true });
  }
}

async function readJsonBody(req) {
  if (req.internal) return req.internal.body ?? {};
  const bodyText = (await readRawBody(req)).toString("utf8");
  try {
    return JSON.parse(bodyText || "{}");
  } catch {
    throw httpError(400, "invalid_json", "Request body must be valid JSON.");
  }
}

function readRawBody(req) {
  if (req.bufferedBody) return req.bufferedBody;
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on("data", (chunk) => {
      total += chunk.length;
      if (total > REQUEST_LIMIT_BYTES) {
        reject(httpError(413, "request_too_large", "Request body is too large."));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

async function readMultipartPng(req) {
  const fileData = await readMultipartImage(req);
  if (fileData.length < 8 || fileData.toString("hex", 0, 8) !== "89504e470d0a1a0a") {
    throw httpError(400, "invalid_png", "Uploaded file must be a PNG.");
  }
  return fileData;
}

async function readMultipartImage(req) {
  if (Buffer.isBuffer(req.internal?.body?.bytes)) return req.internal.body.bytes;
  if (req.internal) throw httpError(400, "missing_image_file", "Image file field is required.");
  const form = await readMultipartForm(req);
  const file = form.files.find((item) => item.filename);
  if (file) return file.data;
  throw httpError(400, "missing_image_file", "Image file field is required.");
}

async function readPresetSaveRequest(req) {
  const contentType = req.headers["content-type"] || "";
  if (/multipart\/form-data/i.test(contentType)) {
    const form = await readMultipartForm(req);
    const presetText = form.fields.preset;
    if (!presetText) throw httpError(400, "missing_preset", "Preset field is required.");
    let preset;
    try {
      preset = JSON.parse(presetText);
    } catch {
      throw httpError(400, "invalid_preset_json", "Preset field must be valid JSON.");
    }
    const thumbnailFile = form.files.find((file) => file.name === "thumbnail");
    return {
      preset,
      thumbnail: thumbnailFile ? {
        bytes: thumbnailFile.data,
        contentType: thumbnailFile.contentType,
      } : null,
    };
  }
  const body = await readJsonBody(req);
  return { preset: body?.preset, thumbnail: req.internal ? body.thumbnail ?? null : null };
}

async function readCharacterPresetSaveRequest(req) {
  const contentType = req.headers["content-type"] || "";
  if (/multipart\/form-data/i.test(contentType)) {
    const form = await readMultipartForm(req);
    const presetText = form.fields.preset;
    if (!presetText) throw httpError(400, "missing_character_preset", "Character preset field is required.");
    let preset;
    try {
      preset = JSON.parse(presetText);
    } catch {
      throw httpError(400, "invalid_character_preset_json", "Character preset field must be valid JSON.");
    }
    const thumbnailFile = form.files.find((file) => file.name === "thumbnail");
    return {
      preset,
      thumbnail: thumbnailFile ? {
        bytes: thumbnailFile.data,
        contentType: thumbnailFile.contentType,
      } : null,
    };
  }
  const body = await readJsonBody(req);
  return { preset: body?.preset, thumbnail: req.internal ? body.thumbnail ?? null : null };
}

async function readMultipartForm(req) {
  const contentType = req.headers["content-type"] || "";
  const boundaryMatch = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(contentType);
  if (!boundaryMatch) {
    throw httpError(400, "invalid_multipart", "Expected multipart/form-data with a boundary.");
  }

  const boundary = Buffer.from(`--${boundaryMatch[1] || boundaryMatch[2]}`);
  const body = await readRawBody(req);
  const parts = splitMultipartBody(body, boundary);
  const fields = {};
  const files = [];
  for (const part of parts) {
    const headerEnd = part.indexOf(Buffer.from("\r\n\r\n"));
    if (headerEnd < 0) continue;
    const headerText = part.subarray(0, headerEnd).toString("latin1");
    const name = parseMultipartHeaderValue(headerText, "name");
    if (!name) continue;
    const data = trimPartEnd(part.subarray(headerEnd + 4));
    const filename = parseMultipartHeaderValue(headerText, "filename");
    if (filename !== null) {
      files.push({
        name,
        filename,
        contentType: parsePartContentType(headerText),
        data,
      });
    } else {
      fields[name] = data.toString("utf8");
    }
  }
  return { fields, files };
}

function parseMultipartHeaderValue(headerText, key) {
  const match = new RegExp(`${key}="([^"]*)"`, "i").exec(headerText);
  return match ? match[1] : null;
}

function parsePartContentType(headerText) {
  const match = /^content-type:\s*([^\r\n]+)/im.exec(headerText);
  return match ? match[1].trim() : "";
}

function splitMultipartBody(body, boundary) {
  const parts = [];
  let start = body.indexOf(boundary);
  while (start >= 0) {
    start += boundary.length;
    if (body[start] === 45 && body[start + 1] === 45) break;
    if (body[start] === 13 && body[start + 1] === 10) start += 2;
    const next = body.indexOf(boundary, start);
    if (next < 0) break;
    parts.push(body.subarray(start, next));
    start = next;
  }
  return parts;
}

function trimPartEnd(buffer) {
  let end = buffer.length;
  while (end > 0 && (buffer[end - 1] === 10 || buffer[end - 1] === 13)) end -= 1;
  return buffer.subarray(0, end);
}

function sendJson(res, statusCode, value) {
  assertNoSecretMaterial(value, "API response");
  if (res.json) return res.json(statusCode, value);
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
  });
  res.end(JSON.stringify(value, null, 2));
}

async function serveStaticFile(req, res, pathname) {
  const routePath = pathname === "/" ? "/index.html" : pathname;
  const decodedPath = decodeURIComponent(routePath);
  const rootFiles = new Set(["/index.html", "/styles.css"]);
  if (rootFiles.has(decodedPath)) {
    const filePath = path.resolve(ROOT, decodedPath.slice(1));
    if (!isPathInside(filePath, ROOT) || !existsSync(filePath)) return false;
    return sendStaticFile(req, res, filePath);
  }

  if (decodedPath.startsWith("/src/") && !isAllowedClientSource(decodedPath)) {
    return false;
  }

  const allowedRoots = [
    { prefix: "/src/", root: path.join(ROOT, "src") },
    { prefix: "/assets/", root: path.join(ROOT, "assets") },
    { prefix: "/manuals/", root: path.join(ROOT, "manuals") },
    { prefix: "/data/presets/", root: path.join(DATA_ROOT, "data", "presets") },
    { prefix: "/data/character-presets/", root: path.join(DATA_ROOT, "data", "character-presets") },
    { prefix: "/data/generations/", root: path.join(DATA_ROOT, "data", "generations") },
    { prefix: "/data/backgrounds/", root: path.join(DATA_ROOT, "data", "backgrounds") },
  ];

  const match = allowedRoots.find((item) => decodedPath.startsWith(item.prefix));
  if (!match) return false;
  if (match.prefix === "/manuals/" && !/^\/manuals\/(app|wildcard)-(ko|en)\.pdf$/.test(decodedPath)) return false;
  if (match.prefix === "/data/presets/" && !isPresetThumbnailPath(decodedPath)) return false;
  if (match.prefix === "/data/character-presets/" && !isPresetThumbnailPath(decodedPath)) return false;
  if (match.prefix === "/data/backgrounds/" && !/^\/data\/backgrounds\/[A-Za-z0-9_-]+\/(background|masks\/[A-Za-z0-9_-]+)\.png$/.test(decodedPath)) return false;

  const relative = decodedPath.slice(match.prefix.length);
  const filePath = path.resolve(match.root, relative);
  if (!isPathInside(filePath, match.root) || !existsSync(filePath)) return false;
  return sendStaticFile(req, res, filePath);
}

function isPresetThumbnailPath(pathname) {
  const baseName = path.basename(pathname).toLowerCase();
  return /^thumbnail\.(webp|png|jpg|jpeg)$/.test(baseName);
}

function isAllowedClientSource(pathname) {
  if (["/src/automation/image-render.js", "/src/automation/editor-render.js",
    "/src/automation/renderer.html", "/src/automation/renderer.js"].includes(pathname)) return true;
  if (['/src/image-tools/contracts.js','/src/image-tools/composition-geometry.js','/src/image-tools/pixel-snap-core.js'].includes(pathname)) return true;
  return pathname === "/src/app.js"
    || pathname === "/src/services/prompt-random-resolver.js"
    || pathname === "/src/services/vibe-import.js"
    || pathname === "/src/services/vibe-cost.js"
    || pathname === "/src/state/v5-reference-buckets.js"
    || pathname === "/src/state/character-preset-categories.js"
    || pathname === "/src/state/model-profiles.js"
    || pathname === "/src/state/resolutions.js"
    || pathname === "/src/state/model-state.js"
    || pathname === "/src/state/editor-state.js"
    || pathname === "/src/state/effort-state.js"
    || pathname === "/src/state/preset-sorting.js"
    || pathname === "/src/state/build-version.js"
    || pathname === "/src/state/defaults.js"
    || pathname === "/src/state/preset-schema.js"
    || pathname === "/src/camera-input/model.js"
    || pathname === "/src/adapters/novelai-v5-full.js"
    || pathname === "/src/adapters/curated-prompt.js"
    || pathname.startsWith("/src/api/")
    || pathname.startsWith("/src/ui/");
}

function sendStaticFile(req, res, filePath) {
  const content = readFileSync(filePath);
  res.writeHead(200, {
    "Content-Type": getContentType(filePath),
    "Cache-Control": "no-store",
  });
  if (req.method !== "HEAD") res.end(content);
  else res.end();
  return true;
}

function isPathInside(filePath, rootPath) {
  const relative = path.relative(rootPath, filePath);
  return Boolean(relative) && !relative.startsWith("..") && !path.isAbsolute(relative);
}

function getContentType(filePath) {
  const extension = path.extname(filePath).toLowerCase();
  return {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".png": "image/png",
    ".webp": "image/webp",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".svg": "image/svg+xml",
    ".pdf": "application/pdf",
  }[extension] || "application/octet-stream";
}

function sanitizeError(error) {
  return {
    type: error.type || "internal_error",
    status: Number(error.statusCode) || 500,
    message: error.publicMessage || "Request failed",
    details: sanitizeText(error.details || error.message || ""),
  };
}

function sanitizeText(value) {
  return String(value || "")
    .replace(/Bearer\s+[A-Za-z0-9._-]+/g, "Bearer [redacted]")
    .replace(/pst-[A-Za-z0-9_-]+/g, "[redacted-token]")
    .replace(/(NAI_ACCESS_TOKEN|OPENAI_API_KEY|GEMINI_API_KEY)\s*=\s*[^\s]+/g, "$1=[redacted]")
    .replace(/(apiKey|access_token|token)\s*[:=]\s*["']?[^"',\s}]+/gi, "$1=[redacted]")
    .slice(0, 2000);
}

function httpError(statusCode, type, publicMessage, details = "") {
  return storeError(statusCode, type, publicMessage, details);
}
