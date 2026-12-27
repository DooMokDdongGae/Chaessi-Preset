import assert from "node:assert/strict";
import test from "node:test";
import { setImmediate as tick } from "node:timers/promises";
import { createWorkQueue } from "../src/services/work-queue.js";

const saved = id => ({ generation: { id } });

async function until(condition) {
  for (let i = 0; i < 500; i++) {
    if (condition()) return;
    await tick();
  }
  assert.fail("Queue did not reach the expected state");
}

test("one turn per actor, including multiple jobs from one actor and queued UI priority", async () => {
  const queue = createWorkQueue();
  const calls = [];
  const gate = Promise.withResolvers();
  let busy = 0, maxBusy = 0, firstSignal;
  const work = name => async (index, signal) => {
    calls.push(name + index);
    maxBusy = Math.max(maxBusy, ++busy);
    if (calls.length === 1) {
      firstSignal = signal;
      await gate.promise;
    }
    await tick();
    busy--;
    return saved(name + index);
  };
  const first = queue.submit("studio-a", "same", 2, work("A"));
  queue.submit("studio-a", "another", 1, work("a"));
  for (const label of ["B", "C", "D"]) queue.submit("studio-" + label.toLowerCase(), "same", 2, work(label));
  await until(() => firstSignal);
  assert.equal(queue.ownsTurn("studio-a", firstSignal), true);
  assert.equal(queue.ownsTurn("studio-b", firstSignal), false);
  const ui = [queue.runUser("same", work("U")), queue.runUser("next", work("V"))];
  assert.throws(() => queue.runUser("same", work("bad")), { type: "duplicate_request" });
  assert.equal(queue.submit("studio-a", "same", 10, work("bad")).id, first.id);
  await tick();
  assert.deepEqual(calls, ["A0"]);
  assert.equal(firstSignal.aborted, false);
  gate.resolve();
  await Promise.all(ui);
  await until(() => queue.get("studio-a", first.id).status === "completed");
  assert.deepEqual(calls, ["A0", "U0", "V0", "B0", "C0", "D0", "a0", "B1", "C1", "D1", "A1"]);
  assert.equal(maxBusy, 1);
  assert.equal(queue.ownsTurn("studio-a", firstSignal), false);
  assert.throws(() => queue.runUser("same", work("bad")), { type: "duplicate_request" });
  assert.deepEqual(queue.lookup("user", "same").generation_ids, ["U0"]);
});

test("late arrivals during UI work, removal, re-entry and single-actor continuation", async () => {
  const queue = createWorkQueue();
  const calls = [];
  const gate = Promise.withResolvers();
  const work = label => () => {
    calls.push(label);
    return saved(label);
  };
  const first = queue.submit("solo", "start", 5, async index => {
    if (!index) await gate.promise;
    return work("A")();
  });
  await until(() => queue.get("solo", first.id).status === "running");
  let uiStarted = false;
  const uiGate = Promise.withResolvers();
  const ui = queue.runUser("priority", async () => {
    uiStarted = true;
    await uiGate.promise;
    return work("U")();
  });
  gate.resolve();
  await until(() => uiStarted);
  queue.submit("late", "b", 2, work("B"));
  const removed = queue.submit("returning", "c", 1, work("bad"));
  assert.equal(queue.cancel("returning", removed.id).status, "cancelled");
  queue.submit("newcomer", "d", 1, work("D"));
  assert.equal(queue.submit("returning", "c", 1, work("bad")).status, "cancelled");
  queue.submit("returning", "again", 1, work("C"));
  uiGate.resolve();
  await ui;
  await until(() => queue.get("solo", first.id).status === "completed");
  assert.deepEqual(calls, ["A", "U", "B", "D", "C", "A", "B", "A", "A", "A"]);
});

test("actor-scoped receipts survive failures, stops and reconnects without resending work", async () => {
  const queue = createWorkQueue();
  const key = "shared:request:1";
  const calls = [];
  let runningSignal;
  const stopped = queue.submit("first", key, 2, async (_, signal) => {
    calls.push("first");
    runningSignal = signal;
    await new Promise(resolve => signal.addEventListener("abort", resolve, { once: true }));
    signal.throwIfAborted();
  });
  const failed = queue.submit("second", key, 3, () => {
    calls.push("second");
    throw Error("synthetic uncertain response");
  });
  const receipt = queue.submit("third", key, 1, () => {
    calls.push("third");
    return { ...saved("ok"), image: "discard me" };
  });
  await until(() => runningSignal);
  assert.throws(() => queue.cancel("second", stopped.id), { type: "job_not_found" });
  assert.throws(() => queue.get("first", receipt.id), { type: "job_not_found" });
  assert.equal(queue.cancel("first", stopped.id).cancel_requested, true);
  assert.equal(runningSignal.aborted, true);
  await until(() => queue.get("third", receipt.id).status === "completed");
  for (const [job, status] of [[stopped, "cancelled"], [failed, "failed"], [receipt, "completed"]]) {
    const replay = queue.submit(job.actor, key, 9, () => calls.push("bad"));
    assert.equal(replay.id, job.id);
    assert.equal(replay.status, status);
    assert.deepEqual(queue.list(job.actor), [replay]);
    replay.generation_ids.push("forged");
    assert.ok(!queue.lookup(job.actor, key).generation_ids.includes("forged"));
  }
  assert.equal(queue.lookup("first", [key]), null);
  assert.equal(queue.lookup("first", "request:1"), null);
  assert.equal(queue.lookup("second", key).error.type, "generation_failed");
  assert.equal(queue.lookup("third", key).image, undefined);
  await tick();
  assert.deepEqual(calls, ["first", "second", "third"]);
});

test("AI cannot claim the UI lane, and a failed UI request needs a new ID", async () => {
  const queue = createWorkQueue();
  for (const invalid of ["user", "USER", " user ", "../escape", "con", "", null]) {
    assert.throws(() => queue.submit(invalid, "bad", 1, saved), { type: "invalid_job" });
  }
  await assert.rejects(queue.runUser("ui", () => { throw Error("uncertain"); }), /uncertain/);
  assert.throws(() => queue.runUser("ui", saved), { type: "duplicate_request" });
  assert.deepEqual(await queue.runUser("new-ui", () => saved("ok")), saved("ok"));
  assert.equal(queue.lookup("user", "ui").status, "failed");
});

test("a larger cohort rotates without depending on predefined actor names or a fixed actor count", async () => {
  const queue = createWorkQueue();
  const actors = Array.from({ length: 31 }, (_, i) => "worker-" + (31 - i));
  const turns = [];
  for (const actor of actors) {
    queue.submit(actor, "batch", 3, index => {
      turns.push(actor);
      return saved(actor + index);
    });
  }
  await until(() => queue.lookup(actors.at(-1), "batch").status === "completed");
  assert.deepEqual(turns, [...actors, ...actors, ...actors]);
});
