import { randomUUID } from "node:crypto";
import { isActor } from "../../mcp/actor.mjs";
import { assertNoSecretMaterial, storeError } from "./file-store-utils.js";

const cancelled = () => storeError(409, "generation_cancelled", "Generation stopped. A request already sent may still be charged.");

// The app owns this in-memory queue. No client stream, connection or timer
// owns a job. Terminal records keep only the receipt, never the work closure.
export function createWorkQueue() {
  const pending = new Map();
  const byId = new Map();
  const byRequest = new Map();
  let lastAI = null;
  let running = null;
  let scheduled = false;

  function lookup(actor, key) {
    const job = byRequest.get(actor)?.get(key);
    return job ? snapshot(job) : null;
  }

  function snapshot(job) {
    return structuredClone(job.receipt);
  }

  function owned(actor, id) {
    const job = byId.get(id);
    if (!job || job.receipt.actor !== actor) throw storeError(404, "job_not_found", "Job not found.");
    return job;
  }

  function enqueue(job) {
    const { actor } = job.receipt;
    if (!pending.has(actor)) pending.set(actor, []);
    pending.get(actor).push(job);
  }

  // Map insertion order gives each waiting actor one slot, even if that
  // actor submitted several jobs. Rotate only when taking the next AI turn
  // so arrivals during an image or an intervening UI request count too.
  function takeNext() {
    let actor = "user";
    if (!pending.has(actor)) {
      if (pending.size > 1 && pending.has(lastAI)) {
        const jobs = pending.get(lastAI);
        pending.delete(lastAI);
        pending.set(lastAI, jobs);
      }
      actor = lastAI = pending.keys().next().value;
      if (!actor) return;
    }
    const jobs = pending.get(actor);
    const job = jobs.shift();
    if (!jobs.length) pending.delete(actor);
    return job;
  }

  function accept(actor, requestId, count, work, notify) {
    if (typeof requestId !== "string" || !requestId.trim() ||
        !Number.isSafeInteger(count) || count < 1 || typeof work !== "function") {
      throw storeError(400, "invalid_job", "Provide a request ID and a positive integer image count.");
    }
    assertNoSecretMaterial(requestId, "request ID");
    const prior = lookup(actor, requestId);
    if (prior) return prior;
    const id = randomUUID();
    const receipt = { id, actor, request_id: requestId, status: "queued", count, completed: 0, generation_ids: [] };
    const job = { receipt, work, notify };
    byId.set(id, job);
    if (!byRequest.has(actor)) byRequest.set(actor, new Map());
    byRequest.get(actor).set(requestId, job);
    enqueue(job);
    schedule();
    return snapshot(job);
  }

  function finish(job, status, error, result) {
    job.receipt.status = status;
    if (status === "failed") {
      // Provider bodies, stack traces, paths and private request data never
      // become part of a public receipt.
      const safe = error?.publicMessage && /^[a-z0-9_]+$/.test(error.type);
      job.receipt.error = safe
        ? { type: error.type, message: error.publicMessage }
        : { type: "generation_failed", message: "Generation failed. Check History and balance before retrying." };
      try { assertNoSecretMaterial(job.receipt.error, "error"); }
      catch { job.receipt.error = { type: "generation_failed", message: "Generation failed." }; }
    }
    job.notify?.(error, result);
    delete job.work;
    delete job.notify;
    delete job.controller;
  }

  function schedule() {
    if (scheduled || running) return;
    scheduled = true;
    setImmediate(dispatch);
  }

  async function dispatch() {
    scheduled = false;
    const job = takeNext();
    if (!job) return;
    const r = job.receipt;
    running = job;
    r.status = "running";
    const { signal } = job.controller = new AbortController();
    try {
      const result = await job.work(r.completed, signal);
      if (!result?.generation?.id) throw new Error("No generation receipt");
      r.generation_ids.push(result.generation.id);
      r.completed++;
      // A save already in progress must finish. Keep that result even if the
      // stop was requested during the save; never issue the next repetition.
      if (r.completed === r.count) finish(job, "completed", null, result);
      else if (signal.aborted) finish(job, "cancelled", cancelled());
      else {
        r.status = "queued";
        delete job.controller;
        enqueue(job);
      }
    } catch (error) {
      if (signal.aborted) finish(job, "cancelled", cancelled());
      else finish(job, "failed", error);
    } finally {
      running = null;
      schedule();
    }
  }

  function cancel(actor, id) {
    const job = owned(actor, id);
    if (job.receipt.status === "queued") {
      const list = pending.get(actor);
      list.splice(list.indexOf(job), 1);
      if (!list.length) pending.delete(actor);
      finish(job, "cancelled", cancelled());
    } else if (job.receipt.status === "running") {
      job.receipt.cancel_requested = true;
      job.controller.abort(cancelled());
    }
    return snapshot(job);
  }

  return {
    submit(actor, key, count, work) {
      if (!isActor(actor)) throw storeError(400, "invalid_job", "Invalid AI actor.");
      return accept(actor, key, count, work);
    },
    runUser(key, work) {
      if (lookup("user", key)) throw storeError(409, "duplicate_request", "This request ID was already used in this app run.");
      return new Promise((resolve, reject) => {
        accept("user", key, 1, work, (error, result) => error ? reject(error) : resolve(result));
      });
    },
    ownsTurn: (actor, signal) => Boolean(signal && running?.receipt.actor === actor && running.controller?.signal === signal),
    lookup,
    get: (actor, id) => snapshot(owned(actor, id)),
    list: actor => Array.from(byRequest.get(actor)?.values() ?? [], snapshot),
    cancel,
  };
}

// Both the original HTTP handlers and direct in-process calls share this
// chain. Do not put provider calls, queue waits or automation dispatch here.
export function createStoreLock() {
  let tail = Promise.resolve();
  return operation => {
    const next = tail.then(operation);
    tail = next.catch(() => {});
    return next;
  };
}
