import assert from "node:assert/strict";
import { mkdir, readFile, writeFile, readdir } from "node:fs/promises";
import path from "node:path";
import net from "node:net";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { createDefaultPreset } from "../src/state/preset-schema.js";
import { createPresetStore } from "../src/services/preset-store.js";
import { decodePngPixels, encodeRgbPng } from "../src/services/generation-image-utils.js";
import { crc32 } from "../src/services/background-pair-export.js";

// Actual Electron, actual local API and stores; isolated profile and synthetic data.
// The test provider answers NovelAI image requests locally and blocks every other
// external request, so no account or paid generation is touched.
const root = fileURLToPath(new URL("../", import.meta.url));
const require = createRequire(import.meta.url);
const { _electron } = require(process.env.CHAESSI_PLAYWRIGHT || "playwright");
const folder = path.join(root, ".cache", "background-lock-verification", `run-${Date.now()}`);
const downloads = path.join(folder, "downloads");
await mkdir(downloads, { recursive: true });

const W = 512, H = 384;
const rgb = Buffer.alloc(W * H * 3);
for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
  const i = (y * W + x) * 3; rgb[i] = (x * 255 / W) | 0; rgb[i + 1] = (y * 255 / H) | 0; rgb[i + 2] = 120;
}
const backgroundFile = path.join(folder, "rooftop-dusk.png");
await writeFile(backgroundFile, encodeRgbPng(rgb, W, H));
const otherFile = path.join(folder, "other.png");
await writeFile(otherFile, encodeRgbPng(Buffer.alloc(64 * 64 * 3, 30), 64, 64));
const fixture = createDefaultPreset({ metadata: { name: "Background lock check" },
  params: { model: "nai-diffusion-5-full", effort: "high", width: 832, height: 1216, seed: null },
  prompt_parts: { base: "1girl, sitting, looking at viewer", undesired: "lowres" } });
await createPresetStore({ rootDir: folder }).savePreset(fixture);

const probe = net.createServer(); probe.listen(0, "127.0.0.1"); await once(probe, "listening");
const port = probe.address().port; await new Promise((resolve) => probe.close(resolve));
const checks = [], errors = [], generateBodies = [];
const pass = (message) => { checks.push(message); console.log(`PASS ${message}`); };
let app, page;

async function launch() {
  const env = { ...process.env, PORT: String(port), NAI_ACCESS_TOKEN: "test-local-only", NOVELAI_TOKEN: "",
    CHAESSI_TEST_PROVIDER_MODULE: new URL("../tests/mock-workbench-provider.mjs", import.meta.url).href,
    CHAESSI_ELECTRON_TEST_DATA: folder };
  delete env.ELECTRON_RUN_AS_NODE;
  app = await _electron.launch({ executablePath: process.env.CHAESSI_ELECTRON || require("electron"), args: ["tests/electron-fixture.cjs"], cwd: root, env, timeout: 45_000 });
  page = await app.firstWindow();
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => { if (message.type() === "error") console.error("renderer:", message.text()); });
  page.on("request", (request) => { if (request.method() === "POST" && request.url().endsWith("/api/novelai/generate")) generateBodies.push(request.postDataJSON()); });
  await page.waitForFunction(() => document.querySelector("#presetName")?.value.length > 0, null, { timeout: 30_000 });
  await app.evaluate(({ BrowserWindow, session }, dir) => {
    BrowserWindow.getAllWindows()[0].setSize(1440, 1050);
    for (const target of [session.defaultSession, BrowserWindow.getAllWindows()[0].webContents.session]) {
      target.removeAllListeners("will-download");
      target.on("will-download", (_event, item) => item.setSavePath(`${dir}\\${item.getFilename()}`));
    }
  }, downloads);
  await page.locator("#uiLanguage").selectOption("en");
}

async function paintMask(fromX, toX) {
  await page.locator("#sourceCanvasFrame").scrollIntoViewIfNeeded();
  const box = await page.locator("#inpaintMaskCanvas").boundingBox();
  const y = box.y + box.height * 0.5;
  await page.mouse.move(box.x + box.width * fromX, y);
  await page.mouse.down();
  for (let step = 1; step <= 10; step += 1) await page.mouse.move(box.x + box.width * (fromX + (toX - fromX) * step / 10), y);
  await page.mouse.up();
}

async function waitForDownload(prefix) {
  for (let i = 0; i < 100; i += 1) {
    const found = (await readdir(downloads)).find((name) => name.startsWith(prefix) && name.endsWith(".zip"));
    if (found) {
      const bytes = await readFile(path.join(downloads, found));
      if (bytes.length > 22 && bytes.readUInt32LE(bytes.length - 22) === 0x06054b50) return { name: found, bytes };
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`Download ${prefix} did not appear.`);
}

function zipNames(buffer) {
  const end = buffer.length - 22;
  const count = buffer.readUInt16LE(end + 10);
  let offset = buffer.readUInt32LE(end + 16);
  const files = new Map();
  for (let n = 0; n < count; n += 1) {
    const crc = buffer.readUInt32LE(offset + 16), size = buffer.readUInt32LE(offset + 20), nameLength = buffer.readUInt16LE(offset + 28), local = buffer.readUInt32LE(offset + 42);
    const name = buffer.toString("utf8", offset + 46, offset + 46 + nameLength);
    const start = local + 30 + buffer.readUInt16LE(local + 26) + buffer.readUInt16LE(local + 28);
    const bytes = buffer.subarray(start, start + size);
    assert.equal(crc32(bytes), crc);
    files.set(name, bytes);
    offset += 46 + nameLength + buffer.readUInt16LE(offset + 30) + buffer.readUInt16LE(offset + 32);
  }
  return files;
}

try {
  await launch();
  await page.locator('[data-workspace-view="workbench"]').click().catch(() => {});
  await page.locator('[data-generation-mode="inpaint"]').click();
  await page.locator("#generationSourceInput").setInputFiles(backgroundFile);
  await page.waitForFunction(() => document.querySelector("#generationSourceInfo").textContent.includes("rooftop-dusk"));
  await page.locator("#backgroundLockPanel").waitFor({ state: "visible" });
  assert.match(await page.locator("#backgroundLockStatus").textContent(), /not in the background library/);
  pass("Fixed background panel appears in Inpaint with a fresh source");

  await page.locator('[data-generation-mode="image-to-image"]').click();
  assert.equal(await page.locator("#backgroundLockPanel").isHidden(), true);
  await page.locator('[data-generation-mode="inpaint"]').click();
  await page.locator("#backgroundLockPanel").waitFor({ state: "visible" });
  pass("Panel is shown only in Inpaint mode");

  await page.locator("#maskBrushSize").fill("120");
  await paintMask(0.3, 0.6);
  await page.waitForFunction(() => /covers [\d.]+% of the background/.test(document.querySelector("#backgroundMaskCoverage").textContent));
  assert.equal(await page.locator("#backgroundMaskCoverage").getAttribute("data-level"), "ok");
  pass("Painting a spot shows how much of the background it covers");

  await page.locator("#backgroundNameInput").fill("Rooftop at dusk");
  await page.locator("#backgroundLockToggle").check();
  await page.waitForFunction(() => document.querySelector("#backgroundLockStatus").classList.contains("is-locked"));
  assert.match(await page.locator("#backgroundLockStatus").textContent(), /Locked: Rooftop at dusk \(512×384\)/);
  assert.equal(await page.locator("#backgroundLibraryList .background-card").count(), 1);
  assert.equal(await page.locator("#generationStrength").isDisabled(), true);
  assert.equal(await page.locator("#generationStrengthValue").textContent(), "1.00");
  for (const id of ["chooseGenerationSourceButton", "useLatestAsSourceButton", "removeGenerationSourceButton"]) {
    assert.equal(await page.locator(`#${id}`).isDisabled(), true, `${id} disabled while locked`);
  }
  pass("Locking saves the source to the library, fixes Strength at 1.00 and disables source changes");

  await page.locator("#generationSourceInput").setInputFiles(otherFile);
  await page.waitForFunction(() => document.querySelector("#toast").textContent.includes("locked"));
  assert.match(await page.locator("#generationSourceInfo").textContent(), /rooftop-dusk/);
  pass("A different image cannot replace the locked background");

  await page.locator("#backgroundSpotName").fill("Bench");
  await page.locator("#saveBackgroundSpotButton").click();
  await page.locator("#backgroundSpotList .background-spot").waitFor();
  assert.match(await page.locator("#backgroundSpotList .background-spot").first().textContent(), /Bench/);
  await page.locator("#clearMaskButton").click();
  await page.waitForFunction(() => document.querySelector("#backgroundMaskCoverage").dataset.level === "empty");
  await page.locator("[data-apply-spot]").first().click();
  await page.waitForFunction(() => document.querySelector("#backgroundMaskCoverage").dataset.level === "ok");
  assert.equal(await page.locator("#backgroundSpotList .background-spot.is-current").count(), 1);
  pass("A painted spot is saved by name and re-applied after clearing the mask");

  await page.locator("#paramSeed").fill("");
  await page.locator("#backgroundRepeatCount").fill("2");
  await page.locator("#backgroundRepeatButton").click();
  await page.locator("#actionConfirmDialog").waitFor({ state: "visible" });
  const confirmText = await page.locator("#actionConfirmMessage").textContent();
  assert.match(confirmText, /Generate 2 images on the locked background/);
  assert.match(confirmText, /new random seed/);
  await page.locator("#actionConfirmAccept").click();
  await page.waitForFunction(() => /2 of 2 images generated/.test(document.querySelector("#backgroundRepeatProgress").textContent), null, { timeout: 60_000 });
  await page.waitForFunction(() => document.querySelectorAll("#backgroundResultList .background-result").length === 2);
  assert.equal(generateBodies.length, 2);
  for (const body of generateBodies) {
    assert.equal(body.mode, "inpaint");
    assert.equal(body.mode_state.strength, 1);
    assert.equal(body.mode_state.background_lock.background_id.startsWith("bg_"), true);
    assert.equal(body.mode_state.background_lock.mask_id.startsWith("spot_"), true);
  }
  const sentSource = decodePngPixels(Buffer.from(generateBodies[1].mode_state.source_image_base64, "base64"));
  assert.deepEqual([sentSource.width, sentSource.height], [W, H]);
  assert.equal(generateBodies[0].mode_state.source_image_base64, generateBodies[1].mode_state.source_image_base64, "same background every time");
  assert.match(await page.locator("#generationSourceInfo").textContent(), /rooftop-dusk/);
  pass("Repeat generation runs twice on the same locked background and spot, at Strength 1.00");

  await page.screenshot({ path: path.join(folder, "01-locked-panel-en.png") });
  await page.locator("#backgroundLockPanel").screenshot({ path: path.join(folder, "02-panel-en.png") });

  await page.locator("[data-export-result]").first().click();
  const single = await waitForDownload("chaessi-pair-");
  const files = zipNames(single.bytes);
  for (const name of ["01_background.png", "02_result.png", "03_inpaint-area.png", "04_mask.png", "05_generation-mask.png", "info.json", "README.txt"]) assert.ok(files.has(name), name);
  const exported = decodePngPixels(files.get("01_background.png"));
  assert.deepEqual([exported.width, exported.height], [W, H]);
  assert.equal(JSON.parse(files.get("info.json")).background_lock.background_name, "Rooftop at dusk");
  pass("Export pair downloads an aligned ZIP with background, result, area layer, masks and info");

  await page.locator("#exportBackgroundResultsButton").click();
  const all = await waitForDownload("chaessi-pairs-2");
  assert.equal([...zipNames(all.bytes).keys()].filter((name) => name.endsWith("/01_background.png")).length, 2);
  pass("Export all bundles every result of this background");

  await page.locator('[data-workspace-view="history"]').click().catch(() => {});
  await page.locator("#loadHistoryButton").click();
  await page.locator("[data-export-pair]").first().waitFor();
  assert.equal(await page.locator("[data-export-pair]").count(), 2);
  pass("History cards of Inpaint results offer Export pair");
  await page.locator('[data-workspace-view="workbench"]').click().catch(() => {});

  await page.locator("#backgroundLockToggle").uncheck();
  await page.waitForFunction(() => !document.querySelector("#backgroundLockStatus").classList.contains("is-locked"));
  assert.equal(await page.locator("#generationStrength").isDisabled(), false);
  assert.equal(await page.locator("#chooseGenerationSourceButton").isDisabled(), false);
  pass("Unlocking restores the normal Inpaint controls");

  await page.locator("#uiLanguage").selectOption("ko");
  await page.waitForFunction(() => document.querySelector("#backgroundLockHeading").textContent.trim() === "배경 고정");
  await page.locator("#backgroundLockPanel").screenshot({ path: path.join(folder, "03-panel-ko.png") });
  await page.locator("#uiLanguage").selectOption("ja");
  await page.waitForFunction(() => document.querySelector("#backgroundLockHeading").textContent.trim() === "背景固定");
  await page.locator("#uiLanguage").selectOption("en");
  pass("Panel text is translated to Korean and Japanese");

  await app.close();
  await launch();
  await page.locator('[data-workspace-view="workbench"]').click().catch(() => {});
  await page.locator('[data-generation-mode="inpaint"]').click();
  await page.locator("#backgroundLibraryList .background-card").waitFor();
  await page.locator("[data-use-background]").first().click();
  await page.waitForFunction(() => document.querySelector("#generationSourceInfo").textContent.includes("Rooftop at dusk"));
  await page.locator("#backgroundSpotList .background-spot").waitFor();
  await page.waitForFunction(() => document.querySelectorAll("#backgroundResultList .background-result").length === 2, null, { timeout: 15_000 });
  pass("After restart the library, spot and per-background results are still there");

  assert.deepEqual(errors, []);
  pass("No renderer errors");
  await writeFile(path.join(folder, "result.json"), JSON.stringify({ checks, paid_requests: 0, folder }, null, 2));
  console.log(JSON.stringify({ background_lock_ui_checks: checks.length, paid_requests: 0, folder }));
} catch (error) {
  await page?.screenshot({ path: path.join(folder, "failure.png") }).catch(() => {});
  console.error(error);
  process.exitCode = 1;
} finally {
  await app?.close().catch(() => {});
}
