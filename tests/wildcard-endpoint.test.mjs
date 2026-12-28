import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { fork } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createDefaultPreset } from "../src/state/preset-schema.js";
import { encodeRgbPng } from "../src/services/generation-image-utils.js";

test("HTTP store, frozen preparation, and High/Medium request/History across V5 T2I/I2I/Inpaint; unsupported model rejection", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "chaessi-wildcard-http-"));
  const child = fork(new URL("../server.mjs", import.meta.url), [], {
    execArgv: ["--import", new URL("./mock-novelai.mjs", import.meta.url).href],
    windowsHide: true, silent: true,
    env: { SystemRoot: process.env.SystemRoot, TEMP: root, TMP: root, PORT: "0", CHAESSI_ELECTRON_SERVER: "1",
      CHAESSI_PRIVATE_TEST_PROFILE: root, CHAESSI_USER_DATA_DIR: root, NAI_ACCESS_TOKEN: "test-local-only" },
  });
  const stopped = once(child, "exit");
  let base;
  async function request(route, body, status = 200, method = "POST") {
    const response = await fetch(base + route, { method, headers: { "Content-Type": "application/json" }, ...(body ? { body: JSON.stringify(body) } : {}) });
    const value = await response.json(); assert.equal(response.status, status, JSON.stringify(value)); return value;
  }
  try {
    const [ready] = await once(child, "message", { signal: AbortSignal.timeout(15000) });
    assert.equal(ready.channel, "server-ready");
    base = "http://127.0.0.1:" + ready.port;
    let tops = (await request("/api/wildcards", { key: "tops", text: "blue shirt\nwhite shirt" })).wildcard;
    await request("/api/wildcards", { key: "poses", text: "standing\nsitting" });
    await request("/api/wildcards", { key: "tops", text: "duplicate" }, 409);
    await request("/api/wildcards", { key: "empty", text: "\n" }, 400);
    assert.equal((await request("/api/wildcards", null, 200, "GET")).items.length, 2);
    assert.equal((await request(`/api/wildcards/${tops.id}`, null, 200, "GET")).wildcard.key, "tops");
    const source = encodeRgbPng(Buffer.alloc(64 * 64 * 3, 255), 64, 64).toString("base64");
    const unsupported = createDefaultPreset({ params: { model: "unsupported" } });
    const curated = createDefaultPreset({ params: { model: "nai-diffusion-5-curated" } });
    for (const route of ["/api/novelai/prepare", "/api/payload/preview", "/api/novelai/generate"]) {
      assert.equal((await request(route, { preset: unsupported }, 400)).error.type, "unsupported_model");
      assert.equal((await request(route, { preset: curated, mode:"inpaint" }, 400)).error.type, "mode_unavailable");
    }
    assert.equal((await request("/api/params-presets", {preset: unsupported}, 400)).error.type, "unsupported_model");
    const import_result = {ok:true, parsed:{base_prompt:"do not apply", params:unsupported.params}};
    assert.equal((await request("/api/import/apply", {current_preset:curated, import_result, options:{applyBasePrompt:true}}, 400)).error.type, "unsupported_model");
    const multi = createDefaultPreset({ params: { model: "nai-diffusion-5-full", n_samples: 2 } });
    assert.equal((await request("/api/novelai/generate", { preset: multi }, 400)).error.type, "one_image_only");
    for(const [width,height]of [[1000,1000],[832.25,1216],[4096,4096],[0,64]]){
      const invalid=createDefaultPreset({params:{model:'nai-diffusion-5-full',width,height}});
      for(const route of ['/api/novelai/prepare','/api/payload/preview','/api/novelai/generate'])assert.equal((await request(route,{preset:invalid},400)).error.type,'invalid_resolution');
    }
    await assert.rejects(readFile(path.join(root,'captured-request.json')),{code:'ENOENT'});
    for (const effort of ["high", "medium"]) {
      const model = "nai-diffusion-5-full";
      for (const mode of ["text-to-image", "image-to-image", "inpaint"]) {
        const preset = createDefaultPreset({ params: { model, effort, width: 64, height: 64, seed: 123 }, prompt_parts: { base: "1girl, __tops__, __poses__, ||outdoors|indoors||", undesired: "__tops__", characters: [{ prompt: "__tops__", undesired: "||text|blur||" }, { enabled: false, prompt: "__missing__" }] } });
        preset.model_states = { other: { prompt_parts: { base: "__missing__" } } };
        const prepared = await request("/api/novelai/prepare", { preset, mode });
        const edited = await request("/api/wildcards", { ...tops, text: "red shirt", entries: ["red shirt"] });
        const modeState = { mode, width: 64, height: 64, source_image_base64: source, mask_image_base64: source, strength: .5, noise: 0, generation_padding: 16 };
        const result = await request("/api/novelai/generate", { prepared_id: prepared.prepared_id, preset: { ignored: "__missing__" }, mode, mode_state: modeState });
        const history = (await request(`/api/generations/${result.generation.id}`, null, 200, "GET")).generation;
        const transmitted = JSON.parse(await readFile(path.join(root, "captured-request.json"), "utf8"));
        assert.equal(history.generation.prompt, transmitted.input);
        assert.equal(history.generation.effort, effort);
        assert.equal(history.internal_preset.prompt_parts.base, prepared.preset.prompt_parts.base);
        assert.equal(JSON.stringify(history).includes("__"), false);
        assert.equal(JSON.stringify(history).includes("||"), false);
        assert.equal(history.internal_preset.model_states, undefined);
        await request("/api/novelai/generate", { prepared_id: prepared.prepared_id }, 409);
        tops = (await request("/api/wildcards", { ...edited.wildcard, entries: tops.entries })).wildcard;
      }
    }
    const missing = createDefaultPreset({ params: { model: "nai-diffusion-5-full" }, prompt_parts: { base: "__not_here__" } });
    await request("/api/novelai/prepare", { preset: missing }, 400);
    await request(`/api/wildcards/${tops.id}`, null, 200, "DELETE");
    await request(`/api/wildcards/${tops.id}`, null, 404, "GET");
  } finally {
    if (child.connected) child.disconnect();
    await stopped;
    await rm(root, { recursive: true, force: true });
  }
});
