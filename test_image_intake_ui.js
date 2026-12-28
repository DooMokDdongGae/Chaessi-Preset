import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createPreciseReferenceController } from "./src/ui/precise-reference-controller.js";

import {isV5Model} from "./src/state/model-profiles.js";
for (const model of ["nai-diffusion-5-full","nai-diffusion-5-curated"]) assert.ok(isV5Model(model));
assert.equal(isV5Model("unknown"),false);
const [html, app, generation, precise] = await Promise.all([
  readFile(new URL("./index.html", import.meta.url), "utf8"),
  readFile(new URL("./src/app.js", import.meta.url), "utf8"),
  readFile(new URL("./src/ui/generation-mode-controller.js", import.meta.url), "utf8"),
  readFile(new URL("./src/ui/precise-reference-controller.js", import.meta.url), "utf8"),
]);

for (const id of [
  "openImageIntakeButton",
  "imageIntakeDialog",
  "imageIntakeI2IButton",
  "imageIntakeInpaintButton",
  "imageIntakePreciseButton",
  "imageIntakeMetadata",
  "imageIntakeApplyMetadataButton",
  "imageDragOverlay",
]) {
  assert.match(html, new RegExp(`id=["']${id}["']`));
}

assert.match(app, /imageIntakeController\.openFiles\(files, "clipboard"\)/);
assert.match(app, /imageIntakeController\.openFiles\(getImageFilesFromTransfer\(event\.dataTransfer\), "drag-and-drop"\)/);
assert.doesNotMatch(app, /getData\("text\/plain"\)/);
assert.doesNotMatch(generation, /document\.addEventListener\("paste"/);
assert.match(generation, /loadSourceItem\(item, mode/);
assert.match(generation, /settingsByModel: new Map\(\)/);
assert.match(generation, /i2iNoise: 0,/);
assert.match(generation, /return elements\.sourceCanvas\.toDataURL\("image\/png"\)/);
assert.match(app, /loadSourceItem\(item, mode\)/);
assert.match(app, /data-generation-mode="image-to-image"/);
assert.doesNotMatch(app, /V5 Full Image to Image is not supported/);
assert.match(precise, /panel\.addEventListener\("paste"[\s\S]*?getImageFilesFromTransfer\(event\.clipboardData\)[\s\S]*?addFiles\(files, "clipboard"\)/);
assert.doesNotMatch(precise, /document\.addEventListener\("paste"/);
assert.match(html, /id="preciseReferenceInput"[^>]*multiple/);
assert.match(html, /id="imageInput"[^>]*multiple/);

const nodes = new Map();
globalThis.document = {
  getElementById(id) {
    if (!nodes.has(id)) nodes.set(id, {
      querySelectorAll: () => [], contains: () => false, replaceChildren() {}, closest: () => ({}),
    });
    return nodes.get(id);
  },
  createElement: () => ({}),
};
const context = { model: "nai-diffusion-5-full", effort: "high", mode: "text-to-image",
  capabilities: { v5HighPrecise: true } };
const panel = createPreciseReferenceController({ getContext: () => context });
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a52AAAAAASUVORK5CYII=", "base64");
const images = ["first.png", "second.png"].map(fileName => ({
  fileName, file: new File([png], fileName, { type: "image/png" }),
}));
const capacity = panel.getCapacity();
panel.addIntakeItems(images);
assert.equal(panel.getCapacity(), capacity - 2);
assert.deepEqual(panel.getPlan().precise.map(card => card.fileName), ["first.png", "second.png"]);
assert.equal(panel.getPlan().held, 0);
assert.match(nodes.get("preciseReferenceList").innerHTML, /data-reference-field="fidelity"/);
context.effort = "medium";
assert.equal(panel.getPlan().held, 2);
assert.equal(panel.getPlan().fee, 0);
assert.throws(() => panel.addIntakeItems(Array(capacity).fill(images[0])));
assert.equal(panel.getCapacity(), capacity - 2);
delete globalThis.document;

console.log("image intake UI wiring tests passed");
