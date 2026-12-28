import { createReceiptStore, digest } from './ai-receipts.js';
import { randomUUID } from "node:crypto";
import { isActor } from "../../mcp/actor.mjs";
import { assertNoSecretMaterial, storeError } from "./file-store-utils.js";

const cancelled = () => storeError(409, "generation_cancelled", "Generation stopped. A request already sent may still be charged.");

// The app owns this queue and its durable AI receipts. No client stream or timer
// owns a job. Terminal records keep only the receipt, never the work closure.
export function createWorkQueue({rootDir} = {}) {
  const pending = new Map();
  const byId = new Map();
  const byRequest = new Map();
  let lastAI = null;
  let running = null;
  let scheduled = false;

  const journal = rootDir && createReceiptStore(rootDir);
  let storageError;
  function remember(job) {
    const {id,actor,request_id:key} = job.receipt;
    byId.set(id,job);
    if (!byRequest.has(actor)) byRequest.set(actor,new Map());
    byRequest.get(actor).set(key,job);
  }
  if (journal) {
    try { for (const restored of journal.load()) remember(restored); }
    catch (error) { storageError = error; } // keep direct UI generation independent
  }
  function persist(job, initial=false) {
    if (!journal || job.receipt.actor === 'user') return;
    if (storageError) throw storageError;
    try { journal.save(job,initial); }
    catch (error) { storageError = error; throw error; }
  }
  function lookup(actor, key, fingerprint) {
    const job = byRequest.get(actor)?.get(key);
    if (job && fingerprint && job.fingerprint !== fingerprint)
      throw storeError(409,'request_conflict','This request ID belongs to another operation or input. Check job_status.');
    if (!job && storageError && actor !== 'user') throw storageError;
    return job ? snapshot(job) : null;
  }

  function snapshot(job) {
    return structuredClone(job.receipt);
  }

  function owned(actor, id) {
    const job = byId.get(id);
    if (!job && storageError && actor !== "user") throw storageError;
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

  function accept(actor, requestId, count, work, notify, policy = {}) {
    if (typeof requestId !== "string" || !requestId.trim() ||
        !Number.isSafeInteger(count) || count < 1 || typeof work !== "function") {
      throw storeError(400, "invalid_job", "Provide a request ID and a positive integer image count.");
    }
    assertNoSecretMaterial(requestId, "request ID");
    const fingerprint = policy.fingerprint ?? (journal ? digest({count}) : undefined);
    const prior = lookup(actor, requestId, fingerprint);
    if (prior) return prior;
    const id = randomUUID();
    const receipt = { id, actor, request_id: requestId, status: "queued", count, completed: 0, generation_ids: [] };
    if (policy.approved) Object.assign(receipt, {
      max_anlas:policy.approved.max_anlas, estimated_anlas:policy.approved.estimated_anlas,
      approval_id:policy.approved.id, review_hash:policy.approved.digest,
      expires_at:policy.approved.expires_at, automatic_retry:false, actual_anlas:null,
    });
    const job = { receipt, work, notify, fingerprint };
    persist(job,true);
    remember(job);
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
    try { persist(job); }
    catch { job.receipt.delivery_unknown = true; job.receipt.status = 'unknown'; }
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
      persist(job);
      const result = await job.work(r.completed, signal);
      if (Number.isFinite(result?.operation?.actual_anlas)) r.actual_anlas = result.operation.actual_anlas;
      if (!result?.generation?.id) throw new Error("No generation receipt");
      r.generation_ids.push(result.generation.id);
      r.completed++;
      // A save already in progress must finish. Keep that result even if the
      // stop was requested during the save; never issue the next repetition.
      if (r.completed === r.count) finish(job, "completed", null, result);
      else if (signal.aborted) finish(job, "cancelled", cancelled());
      else {
        r.status = "queued";
        persist(job);
        delete job.controller;
        enqueue(job);
      }
    } catch (error) {
      if (r.approval_id) r.delivery_unknown = error?.beforeDispatch !== true;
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
    submit(actor, key, count, work, policy) {
      if (!isActor(actor)) throw storeError(400, "invalid_job", "Invalid AI actor.");
      return accept(actor, key, count, work, undefined, policy);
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
    list(actor) {
      if (storageError && actor !== 'user') throw storageError;
      return Array.from(byRequest.get(actor)?.values() ?? [], snapshot);
    },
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
