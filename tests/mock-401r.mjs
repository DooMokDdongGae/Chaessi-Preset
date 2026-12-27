// Synthetic workbench only. No provider or account request leaves this process.
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { encode } from "@msgpack/msgpack";
import sharp from "sharp";
import assert from "node:assert/strict";

const folder = process.env.CHAESSI_PRIVATE_TEST_PROFILE;
assert.ok(folder && folder === process.env.CHAESSI_USER_DATA_DIR && process.send);
let index = 0;
globalThis.fetch = async (url, options) => {
  if (String(url) === "https://image.novelai.net/user/data") {
    return Response.json({ subscription: { trainingStepsLeft: { fixedTrainingStepsLeft: 0, purchasedTrainingSteps: 0 }, usage: 0 } });
  }
  assert.equal(String(url), "https://image.novelai.net/ai/generate-image-stream");
  const body = options.body;
  const payload = JSON.parse(await body.get("request").text());
  const { width, height, image_format } = payload.parameters;
  index++;
  for (const part of ["image", "mask", "director_ref_0"]) {
    if (body.has(part)) await writeFile(join(folder, index + "-" + part + ".png"), Buffer.from(await body.get(part).arrayBuffer()));
  }
  await writeFile(join(folder, index + ".json"), JSON.stringify(payload));
  // Nonuniform colors make source replacement and distortion detectable.
  const pixels = Buffer.alloc(width * height * 3);
  for (let i = 0; i < pixels.length; i++) pixels[i] = ((i % (width * 3)) + 19 * index + Math.floor(i / (width * 3))) % 241;
  const raw = sharp(pixels, { raw: { width, height, channels: 3 } });
  const image = await (image_format === "png" ? raw.png() : raw.webp({ lossless: true })).toBuffer();
  const event = encode({ event_type: "final", image });
  const header = Buffer.alloc(4);
  header.writeUInt32BE(event.length);
  return new Response(Buffer.concat([header, event]), { headers: { "content-type": "application/msgpack" } });
};