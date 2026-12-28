import assert from "node:assert/strict";
import { access, readFile, readdir, rm } from "node:fs/promises";
import path from "node:path";

import { createDefaultPreset } from "./src/adapters/preset.js";
import {
  buildModeGeneratePayload,
  GENERATION_MODES,
} from "./src/adapters/generation-modes.js";
import { attachV5Precise } from "./src/adapters/novelai-v5-precise.js";
import { encodeRgbPng } from "./src/services/generation-image-utils.js";
import { createGenerationStore } from "./src/services/generation-store.js";

const rootDir = path.resolve(`.test-precise-reference-${process.pid}`);
const preset = createDefaultPreset({ params: { seed: 1234, extra_noise_seed: 1234 } });
const modes = [
  [GENERATION_MODES.TEXT_TO_IMAGE, {}],
  [GENERATION_MODES.IMAGE_TO_IMAGE, { width: 64, height: 64, source_image_base64: "YWJj", strength: 0.7, noise: 0.05 }],
  [GENERATION_MODES.INPAINT, { width: 64, height: 64, source_image_base64: "YWJj", mask_image_base64: "ZGVm", strength: 1 }],
];

try {
  for (const [mode, state] of modes) {
    const payload = buildModeGeneratePayload(preset, { mode, ...state });
    const untouched = structuredClone(payload);
    assert.deepEqual(await attachV5Precise(payload, []), { images: [], summary: [] });
    assert.deepEqual(payload, untouched, `${mode} payload must not change without references`);
  }

  const referenceBytes = [27, 194].map(v => encodeRgbPng(Buffer.alloc(1024 * 1024 * 3, v), 1024, 1024));
  const references = [
    { type: "character", strength: 0.8, fidelity: 0.7, image_base64: referenceBytes[0].toString("base64") },
    { enabled: false, type: "style" },
    { type: "character&style", strength: -0.25, fidelity: 1, image_base64: referenceBytes[1].toString("base64") },
  ];
  const payload = buildModeGeneratePayload(preset);
  const { images, summary } = await attachV5Precise(payload, references);
  assert.equal(images.length, 2);
  assert.deepEqual(summary.map(ref => ref.fidelity), [0.7, 1]);
  assert.deepEqual(payload.parameters.director_reference_descriptions.map(entry => entry.caption.base_caption), ["character", "character&style"]);
  assert.deepEqual(payload.parameters.director_reference_information_extracted, [1, 1]);
  assert.deepEqual(payload.parameters.director_reference_strength_values, [0.8, -0.25]);
  assert.ok(Math.abs(payload.parameters.director_reference_secondary_strength_values[0] - 0.3) < 1e-12);
  assert.equal(payload.parameters.director_reference_secondary_strength_values[1], 0);
  for (const bad of [{ type: "unknown" }, { strength: Infinity }, { fidelity: 1.2 }]) {
    await assert.rejects(attachV5Precise(buildModeGeneratePayload(preset), [{ ...references[0], ...bad }]));
  }
  const store = createGenerationStore({ rootDir });
  const saved = await store.saveGeneration({
    preset,
    payload,
    imageBytes: referenceBytes[0],
    responseInfo: {
      generation_id: "precise_reference_test",
      created_at: "2026-08-01T00:00:00.000Z",
    },
    sourceAssets: {
      preciseUsage: summary,
      referenceAssets: referenceBytes.map((bytes, index) => ({
        bytes,
        file_name: `reference-${index + 1}.png`,
        original_width: 512,
        original_height: 768,
        transmitted_width: index ? 1472 : 1024,
        transmitted_height: index ? 1472 : 1536,
        type: index ? "character&style" : "character",
        strength: index ? -0.25 : 0.8,
        fidelity: index ? 1 : 0.7,
      })),
    },
  });
  const storedPayload = JSON.parse(await readFile(path.join(rootDir, saved.payload_path), "utf8"));
  for (const ref of references.filter(item => item.enabled !== false)) assert.ok(!JSON.stringify(storedPayload).includes(ref.image_base64));
  const sidecar = JSON.parse(await readFile(path.join(rootDir, saved.sidecar_path), "utf8"));
  assert.equal(sidecar.reference_assets.length, 2);
  assert.equal(sidecar.reference_assets[0].image_filename.endsWith(".reference-01.png"), true);
  assert.equal(sidecar.reference_assets[1].image_filename.endsWith(".reference-02.png"), true);
  for (const item of sidecar.reference_assets) await access(path.join(rootDir, item.image_filename));

  const html = await readFile(new URL("./index.html", import.meta.url), "utf8");
  const controller = await readFile(new URL("./src/ui/precise-reference-controller.js", import.meta.url), "utf8");
  for (const id of ["preciseReferenceInput", "preciseReferenceList", "preciseReferenceCount", "preciseReferenceWarning"]) {
    assert.equal(html.includes(`id="${id}"`), true, `missing UI element ${id}`);
  }
  for (const type of ["character", "style", "character&style"]) assert.equal(controller.includes(type), true);

  await store.deleteGeneration(saved.id);
  assert.deepEqual(await readdir(path.dirname(path.join(rootDir, saved.image_path))), []);

  console.log(JSON.stringify({
    ok: true,
    no_reference_payloads_unchanged: modes.length,
    active_reference_order_preserved: true,
    type_mapping: summary.map(ref => ref.type),
    history_assets_redacted_and_deleted: true,
  }));
} finally {
  await rm(rootDir, { recursive: true, force: true });
}
