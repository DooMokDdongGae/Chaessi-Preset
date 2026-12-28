import fs from 'node:fs';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { isActor } from '../../mcp/actor.mjs';
import { assertNoSecretMaterial, storeError } from './file-store-utils.js';

export function digest(value) {
  return createHash('sha256').update(JSON.stringify(value, (_, item) => {
    if (item && Object.getPrototypeOf(item) === Object.prototype)
      return Object.fromEntries(Object.keys(item).sort().map(key => [key, item[key]]));
    return item;
  })).digest('hex');
}

const unavailable = () => storeError(503,'receipt_store_unavailable','Cannot verify prior paid requests. No automatic retry.');

// Exclusive initial reservation precedes the queue and any provider call.
// Never persist a prompt, source, response body, authorization or callback.
export function createReceiptStore(rootDir) {
  const folder = path.join(rootDir, 'ai-job-receipts');
  const filename = r => digest([r.actor,r.request_id])+'.json';
  let blocked = false;
  function protect(fn) {
    if (blocked) throw unavailable();
    try {
      fs.mkdirSync(folder,{recursive:true,mode:0o700});
      if (fs.lstatSync(folder).isSymbolicLink()) throw unavailable();
      return fn();
    } catch {
      blocked = true;
      throw unavailable();
    }
  }
  function load() {
    return protect(() => {
      const records = [];
      for (const file of fs.readdirSync(folder)) {
        if (file.endsWith('.tmp')) continue; // original reservation still exists
        const target = path.join(folder,file);
        const stat = fs.lstatSync(target);
        if (!stat.isFile() || stat.nlink !== 1) throw unavailable();
        const { receipt:r, fingerprint, checksum } = JSON.parse(fs.readFileSync(target,'utf8'));
        if (!isActor(r.actor) || typeof r.request_id !== 'string' || filename(r) !== file ||
            !/^[0-9a-f]{64}$/.test(fingerprint) || digest([r,fingerprint]) !== checksum ||
            !['running','queued','completed','cancelled','failed','unknown'].includes(r.status) ||
            !Array.isArray(r.generation_ids) || r.generation_ids.length !== r.completed) throw unavailable();
        assertNoSecretMaterial(r,'job');
        if (['running','queued'].includes(r.status)) {
          r.status = 'unknown';
          r.delivery_unknown = true;
          r.error = {type:'interrupted_request',message:'App restarted. Check history and balance. Do not resubmit.'};
        }
        records.push({receipt:r,fingerprint});
      }
      return records;
    });
  }
  function save(job, initial=false) {
    const {receipt, fingerprint} = job;
    protect(() => {
      const target = path.join(folder,filename(receipt));
      const output = initial ? target : path.join(folder, randomUUID()+'.tmp');
      const data = {receipt,fingerprint,checksum:digest([receipt,fingerprint])};
      assertNoSecretMaterial(data,'job');
      const fd = fs.openSync(output,'wx',0o600);
      try { fs.writeFileSync(fd, JSON.stringify(data)); fs.fsyncSync(fd); }
      finally { fs.closeSync(fd); }
      if (!initial) fs.renameSync(output,target);
    });
  }
  return {load,save};
}
