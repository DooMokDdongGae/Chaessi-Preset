import { createHash } from 'node:crypto';
import { lstat, open, realpath } from 'node:fs/promises';
import path from 'node:path';
import { sanitizeStoreId, storeError } from '../services/file-store-utils.js';

export function check(ok, type = 'invalid_input') {
  if (!ok) throw storeError(type === 'snapshot_changed' ? 409 : 400, type,
    'Check the record, selection and supplied fields. Review again if the data changed.');
}

export function identifier(id) {
  check(typeof id === 'string' && id.length <= 180 && sanitizeStoreId(id) === id &&
    !/^(?:con|prn|aux|nul|com\d|lpt\d)$/i.test(id), 'invalid_id');
  return id;
}

export function displayName(name) {
  check(typeof name === 'string' && name.trim().length > 0 && name.trim().length <= 120 &&
    !/[\x00-\x1f\x7f]/.test(name.trim()), 'invalid_name');
  return name.trim();
}

const hashBytes = bytes => createHash('sha256').update(bytes).digest('hex');
export const hash = value => hashBytes(JSON.stringify(value));

// Read the existing app directories without creating them or following links.
// Components are constants, validated record IDs or UUID filenames.
export async function folder(ctx, ...parts) {
  let dir = path.resolve(ctx.rootDir);
  for (const segment of ['data', ...parts]) {
    dir = path.join(dir, segment);
    const info = await lstat(dir).catch(error => {
      if (error.code !== 'ENOENT') throw error;
    });
    if (!info) return null;
    check(info.isDirectory() && !info.isSymbolicLink() && !path.relative(dir,await realpath(dir)), 'invalid_path');
  }
  return dir;
}

export async function record(dir, name, optional = false, limit = 8 * 1024 * 1024) {
  const file = dir && path.join(dir,name);
  const info = file && await lstat(file).catch(error => {
    if (error.code !== 'ENOENT') throw error;
  });
  if (!info && optional) return null;
  check(info, 'not_found');
  check(info.isFile() && !info.isSymbolicLink() && info.nlink === 1, 'invalid_path');
  check(info.size <= limit, 'size_limit');
  const handle = await open(file,'r');
  try {
    const current = await handle.stat();
    check(current.dev === info.dev && current.ino === info.ino && current.nlink === 1 &&
      current.size === info.size, 'snapshot_changed');
    const bytes = await handle.readFile();
    check(bytes.length === info.size, 'snapshot_changed');
    let data;
    try { data = JSON.parse(bytes.toString('utf8')); } catch { check(false,'invalid_record'); }
    check(data && typeof data === 'object' && !Array.isArray(data),'invalid_record');
    return { data, sha256:hashBytes(bytes) };
  } finally { await handle.close(); }
}

export function page(items, {offset=0,limit=50,expected_snapshot}, identity=null) {
  const snapshot = hash([identity,items]);
  check(expected_snapshot === undefined || expected_snapshot === snapshot,'snapshot_changed');
  const end = offset + limit;
  return {total:items.length,offset,limit,snapshot,next_offset:end<items.length ? end : null,
    items:items.slice(offset,end)};
}
