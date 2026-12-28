import {testConnection} from './ai-connect-fixture.mjs';
import assert from "node:assert/strict";
import { fork } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { createDefaultPreset } from "../src/state/preset-schema.js";
import { createWorkQueue } from "../src/services/work-queue.js";
import { encodeRgbPng } from "../src/services/generation-image-utils.js";

async function until(check) {
  for (let attempt = 0; attempt < 500; attempt++) {
    const result = await check();
    if (result) return result;
    await delay(10);
  }
  throw new Error("Queue test timed out");
}

test("one-image turns, partial results, deduplication, actor ownership and stop during save", async () => {
  const queue = createWorkQueue();
  const seen = [];
  const work = label => async index => {
    seen.push(label);
    return { generation: { id: label + index } };
  };
  const a = queue.submit("assistant-a", "same", 3, work("a"));
  const b = queue.submit("assistant-b", "same", 2, work("b"));
  assert.throws(() => queue.cancel("assistant-b", a.id), { type: "job_not_found" });
  assert.equal(queue.submit("assistant-a", "same", 5, work("duplicate")).id, a.id);
  await queue.runUser("ui", work("u"));
  await until(() => queue.get("assistant-a", a.id).status === "completed");
  assert.deepEqual(seen, ["u","a","b","a","b","a"]);
  assert.deepEqual(queue.get("assistant-b", b.id).generation_ids, ["b0","b1"]);
  const stopped = queue.submit("assistant-b", "save", 3, async () => {
    queue.cancel("assistant-b", stopped.id);
    return { generation: { id: "saved" } };
  });
  await until(() => queue.get("assistant-b", stopped.id).status === "cancelled");
  assert.deepEqual(queue.get("assistant-b", stopped.id).generation_ids, ["saved"]);
  const failed = queue.submit("assistant-a", "partial", 4, async i => {
    if (i > 0) throw new Error("private detail");
    return { generation: { id: "first" } };
  });
  await until(() => queue.get("assistant-a", failed.id).status === "failed");
  assert.deepEqual(queue.get("assistant-a", failed.id).generation_ids, ["first"]);
  assert.ok(!JSON.stringify(queue.list("assistant-a")).includes("private detail"));
});

async function start(t) {
  const root = await mkdtemp(path.join(tmpdir(), "chaessi-queue-test-"));
  const child = fork(new URL("../server.mjs", import.meta.url), [], {
    windowsHide: true, silent: true, execArgv: ["--import", new URL("queue402-provider.mjs", import.meta.url).href],
    env: { SystemRoot:process.env.SystemRoot, PATH:process.env.PATH, TEMP:root, TMP:root, PORT:"0",
      CHAESSI_ELECTRON_SERVER:"1", CHAESSI_USER_DATA_DIR:root, CHAESSI_PRIVATE_TEST_PROFILE:root,
      NAI_ACCESS_TOKEN:"synthetic-queue-fixture" },
  });
  const exit = once(child, "exit");
  t.after(async () => {
    if (child.connected) child.disconnect();
    await exit;
    await rm(root, { recursive:true, force:true });
  });
  const calls = [];
  child.on("message", event => {
    if (event.channel === "synthetic-provider") calls.push(event);
    if (event.channel === "ai-approval") child.send({channel:"ai-approval-result",id:event.id,digest:event.digest,approved:true});
  });
  const [ready] = await once(child, "message", { signal: AbortSignal.timeout(15000) });
  const { port, secret } = JSON.parse(await readFile(path.join(root,"automation-public-endpoint.json"),"utf8"));
  assert.equal(port, ready.port);
  const base = "http://127.0.0.1:" + port;
  const post = async (route, body, headers = {}) => {
    const response = await fetch(base + route, {
      method: "POST", headers: { "Content-Type":"application/json", ...headers },
      body: JSON.stringify(body),
    });
    const value = await response.json();
    assert.ok(!JSON.stringify(value).includes(secret));
    assert.ok(!JSON.stringify(value).includes("synthetic-queue-fixture"));
    return value;
  };
  const connection=await testConnection(root);
  const raw = (actor, name, args = {}, extra) => post("/api/automation", { actor, name, args, connection },
    { Authorization:"Bearer " + secret, Connection:"close", ...extra });
  const call = actor => async (name, args = {}) => {
    const response = await raw(actor, name, args);
    assert.equal(response.ok, true, JSON.stringify(response.error));
    return response.result;
  };
  const done = (api, job) => until(async () => {
    const receipt = await api("job_status", { id:job.id });
    return ["completed","failed","cancelled"].includes(receipt.status) && receipt;
  });
  return { child, base, raw, post, done, calls, call, a:call("assistant-a"), b:call("assistant-b") };
}

test("four custom actors rotate across fresh connections and identical request IDs", async t => {
  const { child, raw, done, calls, call } = await start(t);
  const actors = ["desk-a", "두번째", "作業者3", "desk-4"];
  const clients = actors.map(call);
  const tags = ["QUEUE_A", "QUEUE_B", "QUEUE_C", "QUEUE_D"];
  const payload = { request_id: "same:batch", count: 2 };
  await Promise.all(clients.map((api, i) => api("workspace_edit", {
    base: tags[i], params: { width: 64, height: 64, seed: 100 + i },
  })));
  const jobs = [await clients[0]("generation_submit", payload)];
  await until(() => calls.length === 1);
  for (const api of clients.slice(1)) jobs.push(await api("generation_submit", payload));
  assert.equal(new Set(jobs.map(job => job.id)).size, actors.length);
  const other = await raw(actors[1], "job_cancel", { id: jobs[0].id });
  assert.equal(other.error.type, "job_not_found");
  const reconnect = call(actors[0]);
  assert.equal((await reconnect("generation_submit", payload)).id, jobs[0].id);
  assert.equal((await reconnect("job_status", { request_id: payload.request_id })).status, "running");
  assert.equal(calls.length, 1);
  child.send("release");
  const final = await Promise.all(clients.map((api, i) => done(api, jobs[i])));
  for (const [i, receipt] of final.entries()) {
    assert.equal(receipt.actor, actors[i]);
    assert.equal(receipt.status, "completed");
    assert.equal(receipt.completed, 2);
    assert.deepEqual((await call(actors[i])("job_status")).jobs, [receipt]);
    assert.deepEqual(await call(actors[i])("generation_submit", payload), receipt);
  }
  assert.deepEqual(calls.map(event => event.tag), [...tags, ...tags]);
  assert.ok(calls.every(event => event.active === 1));
  assert.equal((await reconnect("library_list", { kind: "history" })).total, 8);
});

test("authenticated automation, UI priority, turn order, image tools, disconnect, cancellation and uncertain delivery", async t => {
  const { child, base, raw, post, done, calls, a, b } = await start(t);
  assert.equal((await post("/api/automation", {})).error.type, "automation_forbidden");
  assert.equal((await raw("assistant-a","status",{}, { Origin:base })).error.type, "automation_forbidden");
  assert.equal((await raw("user","status")).error.type, "invalid_automation_request");
  assert.equal((await fetch(base + "/automation-public-endpoint.json")).status, 404);
  assert.equal((await fetch(base + "/src/automation/engine.js")).status, 404);
  assert.equal((await fetch(base + "/src/state/editor-state.js")).status, 200);
  const edit = (api, tag) => api("workspace_edit", { base:tag, params:{ width:64,height:64,seed:123 } });
  await edit(a,"QUEUE_A");
  await edit(b,"QUEUE_B");
  const submit = (api, request_id, count=1) => api("generation_submit",{ request_id,count });
  const first = await submit(a,"first",3);
  await until(() => calls.length === 1);
  assert.equal((await a("job_status",{request_id:"first"})).status, "running");
  const second = await submit(b,"second",2);
  assert.equal((await submit(a,"first",3)).id,first.id);
  assert.equal((await raw("assistant-b","job_cancel",{id:first.id})).error.type,"job_not_found");
  await edit(a,"QUEUE_NEW");
  const unwanted = await submit(a,"unwanted");
  assert.equal((await a("job_cancel",{id:unwanted.id})).status,"cancelled");
  const preset = createDefaultPreset({params:{ model:"nai-diffusion-5-full",width:64,height:64,seed:456 },prompt_parts:{base:"QUEUE_USER"}});
  const png = encodeRgbPng(Buffer.alloc(64*64*3,140),64,64).toString("base64");
  const plan = await post("/api/image-tools/prepare",{tool:"upscale",source_png:png});
  assert.ok(plan.prepared_id);
  const generate = body => post("/api/novelai/generate",body);
  const ui = generate({preset,request_id:"ui"});
  const tool = post("/api/image-tools/run",{prepared_id:plan.prepared_id});
  const cancelUI = generate({preset,request_id:"stop-ui"});
  // Nothing else can start while the first provider call is held. File and
  // editor operations still run. Wait for admission before releasing it.
  await until(async () => (await generate({ action:"cancel",request_id:"stop-ui" })).ok);
  assert.equal((await cancelUI).error.type,"generation_cancelled");
  const again = await a("job_status",{request_id:"first"});
  assert.equal(again.id, first.id);
  assert.equal((await b("library_list",{kind:"history"})).total,0);
  assert.equal(calls.length,1);
  child.send("release");
  assert.ok((await ui).generation.id);
  assert.ok((await tool).generation.id);
  const final = await done(a, first);
  assert.equal(final.status,"completed");
  assert.equal(final.generation_ids.length,3);
  assert.equal((await done(b,second)).completed,2);
  assert.deepEqual(calls.slice(1,3).map(c=>c.tag).sort(),["QUEUE_USER","upscale"]);
  assert.deepEqual(calls.slice(3).map(c=>c.tag),["QUEUE_B","QUEUE_A","QUEUE_B","QUEUE_A"]);
  assert.equal((await b("library_list",{kind:"history"})).total,7);
  await edit(b,"QUEUE_STOP");
  const stop = await submit(b,"stop",2);
  await until(() => calls.at(-1)?.tag === "QUEUE_STOP");
  await b("job_cancel",{id:stop.id});
  assert.equal((await done(b,stop)).status,"cancelled");
  await edit(a,"QUEUE_FAIL");
  const fail = await submit(a,"failed",3);
  assert.equal((await done(a,fail)).status,"failed");
  assert.equal((await submit(a,"failed",3)).id,fail.id);
  await edit(a,"QUEUE_RECOVER");
  assert.equal((await done(a,await submit(a,"new"))).status,"completed");
  assert.equal(calls.filter(c=>c.tag==="QUEUE_FAIL").length,1);
  assert.equal(calls.filter(c=>c.tag==="QUEUE_STOP").length,1);
  // Each automation call used a fresh connection. Now disconnect an HTTP
  // user during an admitted request, before its response can be delivered.
  const drop = new AbortController();
  preset.prompt_parts.base = "QUEUE_DROP";
  const request = fetch(base + "/api/novelai/generate", {
    method:"POST",headers:{"content-type":"application/json"},signal:drop.signal,
    body:JSON.stringify({preset,request_id:"lost-user"}),
  });
  await until(() => calls.at(-1)?.tag === "QUEUE_DROP");
  drop.abort();
  await assert.rejects(request,{name:"AbortError"});
  const recovery = await submit(a,"after-drop");
  child.send("release");
  assert.equal((await done(a,recovery)).status,"completed");
  assert.equal((await a("library_list",{kind:"history"})).total,10);
  assert.equal((await generate({preset,request_id:"lost-user"})).error.type,"duplicate_request");
  assert.equal(calls.filter(c=>c.tag==="QUEUE_DROP").length,1);
  const review = await a("image_prepare",{tool:"upscale",data:png});
  const execute = {prepared_id:review.prepared_id,request_id:"one-upscale"};
  assert.equal((await raw("assistant-b","image_run",execute)).error.type,"tool_plan_expired");
  const upscale = await a("image_run",execute);
  assert.equal((await done(a,upscale)).status,"completed");
  assert.equal((await a("image_run",execute)).id,upscale.id);
  assert.equal(calls.filter(c=>c.tag==="upscale").length,2);
  assert.ok(calls.every(c=>c.active===1));
});

test("one UI and two AI writers sharing a revision cannot silently overwrite each other", async t => {
  const { post, raw, a } = await start(t);
  const {preset} = await post("/api/base-prompts",{preset:{name:"test",prompt:"initial"}});
  const args = {kind:"base",id:preset.id,updated_at:preset.updated_at};
  const results = await Promise.all([
    raw("assistant-b","library_update",{...args,data:{name:"b",prompt:"b"}}),
    raw("assistant-a","library_update",{...args,data:{name:"a",prompt:"a"}}),
    post("/api/base-prompts",{preset:{...preset,name:"user",prompt:"user"}}),
  ]);
  const winners = results.filter(r=>r.ok);
  assert.equal(winners.length,1,JSON.stringify(results));
  assert.equal(results.filter(r=>r.error?.type==="save_conflict").length,2);
  const saved = await a("library_get",{kind:"base",id:preset.id});
  assert.deepEqual(saved.preset,(winners[0].result || winners[0]).preset);
  assert.notEqual(saved.preset.updated_at,preset.updated_at);
});
