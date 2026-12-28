import "./mock-image-tools-provider.mjs";
import { once } from "node:events";

const provider = globalThis.fetch;
let active = 0;
let gate = true;
globalThis.fetch = async (url, options = {}) => {
  const endpoint = String(url);
  if (endpoint === "https://image.novelai.net/user/data") return provider(url, options);
  if (!/^https:\/\/image\.novelai\.net\/ai\/(generate-image-stream|upscale|augment-image)$/.test(endpoint)) {
    throw new Error("Network disabled for queue tests");
  }
  const payload = JSON.parse(await options.body.get("request").text());
  const { input = "upscale" } = payload;
  const tag = input.match(/QUEUE_[A-Z]+/)?.[0] || input;
  try {
    active++;
    process.send({ channel: "synthetic-provider", tag, active, payload,
      mask:options.body.has('mask') ? Buffer.from(await options.body.get('mask').arrayBuffer()).toString('base64') : null });
    if ((tag === "QUEUE_A" && gate) || tag === "QUEUE_STOP" || tag === "QUEUE_DROP") {
      gate = false;
      while ((await once(process, "message", { signal: options.signal }))[0] !== "release") { /* unrelated IPC */ }
    }
    if (tag === "QUEUE_FAIL") throw new Error("Synthetic interrupted response");
    return await provider(url, options);
  } finally {
    active--;
  }
};
