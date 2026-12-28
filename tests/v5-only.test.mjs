import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, writeFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { createDefaultPreset, validatePreset } from "../src/adapters/preset.js";
import { buildModeGeneratePayload, validateModeGeneratePayload } from "../src/adapters/generation-modes.js";
import { MODEL_PROFILES, getModelProfile, getV5ApiModel, NOVELAI_V5_CURATED_MODEL as curated, NOVELAI_V5_FULL_MODEL as full } from "../src/state/model-profiles.js";
import { switchPresetModel } from "../src/state/model-state.js";
import { applySavedPreset } from "../src/state/preset-content.js";
import { parseRawJsonImport } from "../src/importers/raw-json-import.js";
import { parseNovelAiPngMetadata } from "../src/importers/nai-metadata.js";
import { applyImportToPreset } from "../src/importers/import-to-preset.js";
import { appendPngText } from "../src/services/generation-png.js";
import { encodeRgbPng } from "../src/services/generation-image-utils.js";
import { createPresetStore } from "../src/services/preset-store.js";
import { createCameraInputStore } from "../src/services/camera-input-service.js";
import { defaultCamera } from "../src/camera-input/model.js";
import { countTokens } from "../src/automation/editor-analysis.js";

const prompt = "  1.25::red,  blue::\n||sun|moon||, __sky__  ";
const current = () => createDefaultPreset({ params: { seed: 72 }, prompt_parts: { base: "keep me" } });

test("New drafts are Full High. Unsupported IDs cannot resolve to any V5 profile or generation variant", () => {
  assert.deepEqual(Object.keys(MODEL_PROFILES), [full, curated]);
  assert.deepEqual([current().params.model, current().params.effort, current().params.scale], [full, "high", 7]);
  for (const model of [null, undefined, "", "unrecognized", "constructor", "__proto__", [full], full + "-x"]) {
    const draft = current();
    const before = structuredClone(draft);
    assert.throws(() => getModelProfile(model));
    assert.throws(() => switchPresetModel(draft, model));
    assert.deepEqual(draft, before);
    draft.params.model = model;
    assert.equal(validatePreset(draft).ok, false);
    assert.throws(() => getV5ApiModel(draft));
    for (const mode of ["text-to-image","image-to-image","inpaint"]) assert.throws(() => buildModeGeneratePayload(draft, { mode }));
  }
  assert.equal(validatePreset({ ...current(), raw: "false" }).ok, false);
});

test("All eight supported mode combinations keep the same logical model, preset and exact variant", () => {
  for (const [model, effort, variant] of [[full,"high",full],[full,"medium",full+"-medium"],[curated,"high",curated]]) {
    const draft = createDefaultPreset({ params: { model, effort, seed: 64 } });
    const before = structuredClone(draft);
    for (const mode of ["text-to-image","image-to-image","inpaint"]) {
      const state = { mode, width: 64, height: 64, source_image_base64: "YWJj", mask_image_base64: "YWJj" };
      if (model === curated && mode === "inpaint") {
        assert.throws(() => buildModeGeneratePayload(draft, state), /Inpaint/);
        continue;
      }
      const payload = buildModeGeneratePayload(draft, state);
      assert.equal(payload.model, variant + (mode === "inpaint" ? "-inpainting" : ""));
      assert.equal(validateModeGeneratePayload(payload, state).ok, true);
      assert.equal(validateModeGeneratePayload({ ...payload, model: "unknown" }, state).ok, false);
      const imported = parseRawJsonImport(payload);
      assert.deepEqual([imported.parsed.params.model, imported.parsed.params.effort], [model, effort]);
    }
    assert.deepEqual(draft, before);
  }
});

test("Read metadata without applying unsupported or conflicting models, even when a hash is recognized", () => {
  const draft = current();
  const before = structuredClone(draft);
  const png = encodeRgbPng(Buffer.alloc(64*64*3),64,64);
  for (const data of [{ model: "unsupported", model_hash: "0ADF9AB7" }, { model_name: "unrecognized" },
    { params: { model: "unsupported" } }, { model_hash: "unsupported" }, { model: full, model_name: "invalid" },
    { model: "unsupported", Comment: JSON.stringify({model:full}) }, { model: curated, model_hash:"0ADF9AB7" }, { model: curated, generation: { model: full } }, { model: curated, effort: "medium" }]) {
    const parsed = parseRawJsonImport({ prompt, ...data });
    assert.throws(() => applyImportToPreset(draft, parsed, { applyParams: true }));
    assert.throws(() => applyImportToPreset(draft, parsed, { applyBasePrompt: true }));
    assert.deepEqual(draft, before);
  }
  for (const [label, model] of [["NovelAI Diffusion V5 Curated", curated], ["NovelAI Diffusion V5 0ADF9AB7", full], ["NovelAI Diffusion unsupported", null]]) {
    const bytes = appendPngText(appendPngText(png, "Source", label), "Comment", JSON.stringify({prompt}));
    const copy = Buffer.from(bytes);
    const parsed = parseNovelAiPngMetadata(bytes);
    assert.equal(parsed.parsed.params.model, model);
    assert.equal(parsed.parsed.base_prompt, prompt);
    if (!model) assert.throws(() => applyImportToPreset(draft, parsed, { applyBasePrompt: true }));
    else assert.equal(applyImportToPreset(draft, parsed, { applyParams: true }).preset.params.model, model);
    assert.deepEqual(bytes, copy);
  }
  const edited = appendPngText(png, "Chaessi Image Operation", JSON.stringify({
    schema:"chaessi.image-operation.v1", prompt_origin:{...draft, model:"unsupported"}
  }));
  const origin = parseNovelAiPngMetadata(edited);
  assert.equal(origin.parsed.params.model,null);
  assert.throws(() => applyImportToPreset(draft,origin,{applyParams:true}));
  const text = parseRawJsonImport({prompt});
  assert.deepEqual(applyImportToPreset(draft, text, {applyBasePrompt:true}).preset.params, draft.params);
  assert.equal(applyImportToPreset(draft, text, {applyBasePrompt:true}).preset.prompt_parts.base, prompt);
  assert.deepEqual(draft, before);
});

test("Native prompt parts, character placement, V5 options and save revision survive JSON import", () => {
  const source = createDefaultPreset({
    params: {model: full, effort:"medium", dataset:"furry", qualityPreset:"none", transparentBackground:true},
    prompt_parts: {base:prompt, undesired:"extra", characters:[{prompt, position_mode:"custom", centers:[{x:0.2,y:0.9}]}]},
  });
  const target = current();
  target.metadata.updated_at = "2024-02-01T00:00:00.000Z";
  target.raw = true;
  const result = applyImportToPreset(target, parseRawJsonImport(JSON.stringify(source)), {
    applyBasePrompt:true, applyUndesired:true, applyCharacters:true, applyParams:true
  }).preset;
  assert.deepEqual(result.prompt_parts, source.prompt_parts);
  for (const key of ["model","effort","qualityPreset","dataset","transparentBackground"]) assert.equal(result.params[key], source.params[key]);
  assert.equal(result.raw,true);
  assert.equal(result.metadata.updated_at,target.metadata.updated_at);
});

test("Mixed libraries keep unsupported files intact while V5 records can be listed, applied and edited", async t => {
  const rootDir = await mkdtemp(join(tmpdir(), "v5-mixed-"));
  t.after(() => rm(rootDir, {recursive:true, force:true}));
  const store = createPresetStore({rootDir});
  const camera = createCameraInputStore(rootDir);
  const good = await store.savePreset(current());
  const bad = createDefaultPreset({metadata:{id:"unknown"},params:{model:"unrecognized"}});
  const bytes = JSON.stringify(bad);
  const folder = join(rootDir,"data","presets","unknown");
  const file = join(folder, "preset.json");
  await mkdir(folder);
  await writeFile(file, bytes);
  assert.ok((await store.listPresets()).some(item => item.id === good.metadata.id));
  const draft = current();
  const before = structuredClone(draft);
  for (const settings of [true,false]) assert.throws(() => applySavedPreset(draft,bad,settings));
  assert.deepEqual(draft,before);
  await assert.rejects(store.savePreset(bad));
  await assert.rejects(store.savePreset({...draft, metadata:bad.metadata}));
  await assert.rejects(camera.save({name:"unsupported",camera:defaultCamera(true),preset:bad}));
  good.prompt_parts.base = prompt;
  const saved = await store.savePreset(good);
  assert.equal((await store.getPreset(saved.metadata.id)).prompt_parts.base,prompt);
  assert.equal(await readFile(file,"utf8"),bytes);
});

test("Raw Qwen analysis counts weighted strings, literal alternatives and long prompts without truncation", async () => {
  const base = prompt + "sun ".repeat(1600);
  const draft = createDefaultPreset({ prompt_parts: {base, undesired:"  1.2::gray::  "} });
  draft.raw = true;
  const report = await countTokens(draft);
  assert.equal(report.basePrompt.combinations, 1);
  assert.equal(report.limit, 1471);
  assert.ok(report.positiveContext.max > 1471);
  assert.equal(buildModeGeneratePayload(draft).input, base);
  draft.params.model = curated;
  assert.equal((await countTokens(draft)).limit, 703);
  draft.params.model = "unknown";
  await assert.rejects(countTokens(draft));
});
