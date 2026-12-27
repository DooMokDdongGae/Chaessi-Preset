import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createDefaultPreset } from "../src/state/preset-schema.js";
import {
  decodePngPixels,
  encodeRgbPng,
  encodeRgbaPng,
  pngPixelsToRgba,
} from "../src/services/generation-image-utils.js";
import { createBackgroundLibrary, maskCoverage } from "../src/services/background-library.js";
import {
  buildPairEntries,
  crc32,
  createAreaLayer,
  createStoredZip,
  PAIR_FILES,
} from "../src/services/background-pair-export.js";

const W = 128;
const H = 64;

function gradientPng(width = W, height = H) {
  const rgb = Buffer.alloc(width * height * 3);
  for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) {
    const i = (y * width + x) * 3;
    rgb[i] = x * 2; rgb[i + 1] = y * 4; rgb[i + 2] = 90;
  }
  return encodeRgbPng(rgb, width, height);
}

// Browser-style mask: white with alpha where painted, transparent elsewhere.
function spotMaskPng({ x0 = 0, x1 = W / 2, width = W, height = H } = {}) {
  const rgba = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y += 1) for (let x = x0; x < x1; x += 1) {
    rgba.fill(255, (y * width + x) * 4, (y * width + x) * 4 + 4);
  }
  return encodeRgbaPng(rgba, width, height);
}

function readStoredZip(buffer) {
  let end = -1;
  for (let i = buffer.length - 22; i >= 0; i -= 1) if (buffer.readUInt32LE(i) === 0x06054b50) { end = i; break; }
  assert.ok(end >= 0, "zip end record");
  const count = buffer.readUInt16LE(end + 10);
  let offset = buffer.readUInt32LE(end + 16);
  const files = new Map();
  for (let n = 0; n < count; n += 1) {
    assert.equal(buffer.readUInt32LE(offset), 0x02014b50);
    const crc = buffer.readUInt32LE(offset + 16);
    const size = buffer.readUInt32LE(offset + 20);
    const nameLength = buffer.readUInt16LE(offset + 28);
    const local = buffer.readUInt32LE(offset + 42);
    const name = buffer.toString("utf8", offset + 46, offset + 46 + nameLength);
    const start = local + 30 + buffer.readUInt16LE(local + 26) + buffer.readUInt16LE(local + 28);
    const bytes = buffer.subarray(start, start + size);
    assert.equal(crc32(bytes), crc, `crc of ${name}`);
    files.set(name, bytes);
    offset += 46 + nameLength + buffer.readUInt16LE(offset + 30) + buffer.readUInt16LE(offset + 32);
  }
  return files;
}

test("background library stores, de-duplicates and validates spots", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "chaessi-bg-lib-"));
  try {
    const library = createBackgroundLibrary({ rootDir: root });
    const image = gradientPng().toString("base64");
    const first = await library.create({ name: "  Cafe at dusk  ", image_base64: image });
    assert.equal(first.duplicate, false);
    assert.equal(first.item.name, "Cafe at dusk");
    assert.deepEqual([first.item.width, first.item.height], [W, H]);
    const again = await library.create({ name: "other", image_base64: `data:image/png;base64,${image}` });
    assert.equal(again.duplicate, true);
    assert.equal(again.item.id, first.item.id);
    assert.equal((await library.list()).length, 1);

    await assert.rejects(library.addMask(first.item.id, { name: "x", mask_base64: spotMaskPng({ width: 64, height: 64, x1: 10 }).toString("base64") }), { type: "background_mask_size" });
    await assert.rejects(library.addMask(first.item.id, { name: "x", mask_base64: spotMaskPng({ x1: 0 }).toString("base64") }), { type: "background_mask_empty" });
    const withSpot = await library.addMask(first.item.id, { name: "Left sofa", mask_base64: spotMaskPng().toString("base64") });
    assert.equal(withSpot.masks.length, 1);
    assert.equal(withSpot.masks[0].name, "Left sofa");
    assert.equal(withSpot.masks[0].coverage, 0.5);
    const stored = await readFile(path.join(root, withSpot.masks[0].image_path));
    assert.equal(maskCoverage(stored), 0.5);

    assert.deepEqual(await library.describe(first.item.id, withSpot.masks[0].id), {
      background_id: first.item.id, background_name: "Cafe at dusk", mask_id: withSpot.masks[0].id, mask_name: "Left sofa",
    });
    assert.equal(await library.describe("missing_id", null), null);
    assert.equal(await library.describe("../escape", null), null);

    assert.equal((await library.rename(first.item.id, "Cafe night")).name, "Cafe night");
    assert.equal((await library.removeMask(first.item.id, withSpot.masks[0].id)).masks.length, 0);
    await assert.rejects(library.removeMask(first.item.id, withSpot.masks[0].id), { type: "background_mask_not_found" });
    await library.remove(first.item.id);
    assert.equal((await library.list()).length, 0);
    await assert.rejects(library.get(first.item.id), { type: "background_not_found" });
    await assert.rejects(library.create({ name: "bad", image_base64: "not-png" }));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("inpaint-area layer keeps result pixels only inside the mask, on the same canvas", () => {
  const layer = decodePngPixels(createAreaLayer(gradientPng(), spotMaskPng()), "layer");
  assert.deepEqual([layer.width, layer.height, layer.colorType], [W, H, 6]);
  const rgba = pngPixelsToRgba(layer);
  const at = (x, y) => [...rgba.subarray((y * W + x) * 4, (y * W + x) * 4 + 4)];
  assert.deepEqual(at(10, 10), [20, 40, 90, 255]);
  assert.equal(at(100, 10)[3], 0);
  assert.throws(() => createAreaLayer(gradientPng(), spotMaskPng({ width: 64, height: 64, x1: 10 })), { type: "pair_size_mismatch" });
});

test("pair entries refuse non-Inpaint records and zip entries round-trip", () => {
  assert.throws(() => buildPairEntries({ sidecar: { generation: { mode: "text-to-image" } }, image: gradientPng() }), { type: "not_an_inpaint_pair" });
  assert.throws(() => buildPairEntries({ sidecar: { generation: { mode: "inpaint" } }, image: gradientPng(), source: null }), { type: "not_an_inpaint_pair" });
  const entries = buildPairEntries({
    sidecar: { generation_id: "g1", generation: { mode: "inpaint", seed: 7, strength: 1 }, background_lock: { background_name: "카페" } },
    image: gradientPng(), source: gradientPng(), mask: spotMaskPng(), generationMask: spotMaskPng({ x1: 80 }),
  }, "g1/");
  assert.deepEqual(entries.map((entry) => entry.name), [
    `g1/${PAIR_FILES.background}`, `g1/${PAIR_FILES.result}`, `g1/${PAIR_FILES.area}`,
    `g1/${PAIR_FILES.mask}`, `g1/${PAIR_FILES.generationMask}`, `g1/${PAIR_FILES.info}`,
  ]);
  const files = readStoredZip(createStoredZip(entries));
  const info = JSON.parse(files.get(`g1/${PAIR_FILES.info}`).toString("utf8"));
  assert.equal(info.background_lock.background_name, "카페");
  assert.equal(info.generation.inpaint_strength, 1);
  assert.ok(info.files.includes(PAIR_FILES.area));
});

test("HTTP: lock a library background, inpaint on it, and export aligned pairs", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "chaessi-bg-http-"));
  const port = 4193;
  const base = `http://127.0.0.1:${port}`;
  const child = spawn(process.execPath, ["--import", "./tests/mock-novelai.mjs", "server.mjs"], {
    cwd: new URL("../", import.meta.url), windowsHide: true, stdio: "ignore",
    env: { ...process.env, PORT: String(port), CHAESSI_USER_DATA_DIR: root, NAI_ACCESS_TOKEN: "test-local-only" },
  });
  async function request(route, body, status = 200, method = "POST") {
    const response = await fetch(base + route, { method, headers: { "Content-Type": "application/json" }, ...(body ? { body: JSON.stringify(body) } : {}) });
    const value = await response.json();
    assert.equal(response.status, status, JSON.stringify(value));
    return value;
  }
  try {
    for (let i = 0; i < 100; i += 1) { try { if ((await fetch(`${base}/api/health`)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 100)); }
    const source = gradientPng().toString("base64");
    const mask = spotMaskPng().toString("base64");
    const created = await request("/api/backgrounds", { name: "Rooftop", image_base64: source });
    const bgId = created.item.id;
    const spot = (await request(`/api/backgrounds/${bgId}/masks`, { name: "Center", mask_base64: mask })).item.masks[0];
    assert.equal((await request("/api/backgrounds", null, 200, "GET")).items.length, 1);

    const served = await fetch(`${base}/${created.item.image_path}`);
    assert.equal(served.status, 200);
    assert.equal(served.headers.get("content-type"), "image/png");
    assert.equal((await fetch(`${base}/data/backgrounds/${bgId}/meta.json`)).status, 404);
    assert.equal((await fetch(`${base}/data/backgrounds/..%2F..%2Fpackage.json`)).status, 404);
    assert.equal((await fetch(`${base}/api/backgrounds`, { headers: { Origin: "http://evil.example" } })).status, 403);

    const ids = [];
    for (const lock of [{ background_id: bgId, mask_id: spot.id }, { background_id: "bg_missing", mask_id: null }]) {
      const preset = createDefaultPreset({ params: { model: "nai-diffusion-5-full", width: W, height: H, seed: 11 }, prompt_parts: { base: "1girl, sitting" } });
      const prepared = await request("/api/novelai/prepare", { preset, mode: "inpaint" });
      const modeState = { mode: "inpaint", width: W, height: H, source_image_base64: source, mask_image_base64: mask, strength: 1, noise: 0, generation_padding: 16, background_lock: lock };
      const result = await request("/api/novelai/generate", { prepared_id: prepared.prepared_id, preset, mode: "inpaint", mode_state: modeState });
      ids.push(result.generation.id);
      const captured = JSON.parse(await readFile(path.join(root, "captured-request.json"), "utf8"));
      assert.equal(captured.parameters.inpaintImg2ImgStrength, 1);
      assert.equal(JSON.stringify(captured).includes("background_lock"), false, "lock info is never sent to NovelAI");
    }
    const history = (await request("/api/generations", null, 200, "GET")).items;
    const locked = history.find((item) => item.id === ids[0]);
    const unknown = history.find((item) => item.id === ids[1]);
    assert.equal(locked.background_id, bgId);
    assert.equal(locked.background_mask_id, spot.id);
    assert.equal(unknown.background_id, null, "unknown background ids are not recorded");
    const sidecar = (await request(`/api/generations/${ids[0]}`, null, 200, "GET")).generation;
    assert.deepEqual(sidecar.background_lock, { background_id: bgId, background_name: "Rooftop", mask_id: spot.id, mask_name: "Center" });

    const single = await fetch(`${base}/api/background-pairs/export`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids: [ids[0]] }) });
    assert.equal(single.status, 200);
    assert.equal(single.headers.get("content-type"), "application/zip");
    assert.match(single.headers.get("content-disposition"), /chaessi-pair-/);
    const files = readStoredZip(Buffer.from(await single.arrayBuffer()));
    for (const name of [PAIR_FILES.background, PAIR_FILES.result, PAIR_FILES.area, PAIR_FILES.mask, PAIR_FILES.generationMask, PAIR_FILES.info, PAIR_FILES.readme]) {
      assert.ok(files.has(name), `missing ${name}`);
    }
    for (const name of [PAIR_FILES.background, PAIR_FILES.result, PAIR_FILES.area, PAIR_FILES.mask]) {
      const decoded = decodePngPixels(files.get(name), name);
      assert.deepEqual([decoded.width, decoded.height], [W, H], `${name} keeps the canvas size`);
    }
    const sentSource = pngPixelsToRgba(decodePngPixels(files.get(PAIR_FILES.background)));
    const original = pngPixelsToRgba(decodePngPixels(gradientPng()));
    assert.ok(sentSource.equals(original), "exported background is the exact fixed background");
    assert.equal(JSON.parse(files.get(PAIR_FILES.info)).background_lock.background_name, "Rooftop");

    const both = await fetch(`${base}/api/background-pairs/export`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids }) });
    const many = readStoredZip(Buffer.from(await both.arrayBuffer()));
    assert.ok(many.has(`${ids[0]}/${PAIR_FILES.background}`) && many.has(`${ids[1]}/${PAIR_FILES.result}`));

    const t2iPreset = createDefaultPreset({ params: { model: "nai-diffusion-5-full", width: 64, height: 64, seed: 3 } });
    const t2iPrepared = await request("/api/novelai/prepare", { preset: t2iPreset, mode: "text-to-image" });
    const t2i = await request("/api/novelai/generate", { prepared_id: t2iPrepared.prepared_id, preset: t2iPreset });
    assert.equal((await request("/api/background-pairs/export", { ids: [t2i.generation.id] }, 400)).error.type, "not_an_inpaint_pair");
    assert.equal((await request("/api/background-pairs/export", { ids: [] }, 400)).error.type, "empty_pair_export");

    await request(`/api/backgrounds/${bgId}`, null, 200, "DELETE");
    assert.equal((await request("/api/backgrounds", null, 200, "GET")).items.length, 0);
    assert.equal(readStoredZip(Buffer.from(await (await fetch(`${base}/api/background-pairs/export`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids: [ids[0]] }) })).arrayBuffer())).has(PAIR_FILES.background), true, "History keeps its own copy after the library entry is deleted");
  } finally {
    const exit = new Promise((resolve) => child.once("exit", resolve));
    child.kill();
    await exit;
    await rm(root, { recursive: true, force: true });
  }
});
