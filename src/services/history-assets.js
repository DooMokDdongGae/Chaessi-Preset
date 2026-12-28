import path from 'node:path';
import {lstat, realpath} from 'node:fs/promises';
import {storeError, sanitizeStoreId} from './file-store-utils.js';

const singles = {
  source: ['source_image_filename','source'],
  requestSource: ['request_source_image_filename','request-source'],
  mask: ['mask_image_filename','mask'],
  generationMask: ['generation_mask_image_filename','generation-mask'],
  manualMask: ['manual_mask_image_filename','manual-mask'],
  applyMask: ['apply_mask_image_filename','apply-mask'],
};
export const historyRoles = Object.freeze(['image', ...Object.keys(singles), 'reference','variant']);

export function validSelection(asset, index) {
  return historyRoles.includes(asset) && Number.isSafeInteger(index) && index >= 0 &&
    (index === 0 || asset === 'reference' || asset === 'variant');
}

const invalidPath = () => storeError(400,'invalid_generation_path','Generation storage path is invalid.');

// A moved sidecar still owns its original dated files. A second sidecar in
// that directory is ambiguous and must never authorize cross-record access.
export async function historyFolder(root, folder, record) {
  const id = sanitizeStoreId(record.generation_id);
  const base = path.resolve(root,'data','generations');
  const local = path.resolve(folder);
  const valid = dir => path.dirname(dir) === base && /^\d{4}-\d{2}-\d{2}$/.test(path.basename(dir));
  if (!valid(local)) throw invalidPath();
  const stored = record.output?.image_filename;
  if (!stored) return local;
  if (typeof stored !== 'string') throw invalidPath();
  const file = path.resolve(root,stored);
  const original = path.dirname(file);
  if (!valid(original) || path.basename(file) !== id+'.png') throw invalidPath();
  if (original !== local) {
    if (!id.startsWith(path.basename(original)+'_') ||
        path.resolve(root,record.output.sidecar_filename ?? '') !== path.join(original,id+'.json')) throw invalidPath();
    try {
      await lstat(path.join(original,id+'.json'));
      throw invalidPath();
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  return original;
}

export function historyAttachments(record) {
  const paths = [];
  for (const [key,name] of Object.values(singles)) paths.push([record.source_assets?.[key],'.'+name+'.png']);
  for (const [i,ref] of (record.reference_assets ?? []).entries()) {
    const number = String(i+1).padStart(2,'0');
    paths.push([ref?.image_filename,'.reference-'+number+'.png'],[ref?.request_image_filename,'.request-reference-'+number+'.png']);
  }
  for (const [i,variant] of (record.image_operation?.variants ?? []).entries()) {
    paths.push([variant?.image_filename,'.variant-'+i+'.png']);
  }
  return paths.filter(([stored])=>stored);
}

// A sidecar cannot change the expected role, ID or extension.
export async function historyFile(root, folder, record, asset, index) {
  if (!validSelection(asset,index)) throw storeError(400,'invalid_input','Invalid image role or index.');
  const id = sanitizeStoreId(record.generation_id);
  let stored, suffix;
  if (asset === 'image') {
    stored = record.output?.image_filename ?? path.join(folder,id+'.png');
    suffix = '';
  } else if (asset === 'reference') {
    stored = record.reference_assets?.[index]?.image_filename;
    suffix = '.reference-'+String(index+1).padStart(2,'0');
  } else if (asset === 'variant') {
    stored = record.image_operation?.variants?.[index]?.image_filename;
    suffix = '.variant-'+index;
  } else {
    const [key, name] = singles[asset];
    stored = record.source_assets?.[key];
    suffix = '.'+name;
  }
  if (!stored) return {status:'not_stored'};
  let directory;
  try { directory = await historyFolder(root,folder,record); }
  catch { return {status:'unsafe'}; }
  const file = path.resolve(directory,id+suffix+'.png');
  if (typeof stored !== 'string' || path.relative(file,path.resolve(root,stored))) return {status:'unsafe'};
  try {
    const stat = await lstat(file);
    if (!stat.isFile() || path.relative(file,await realpath(file))) return {status:'unsafe'};
    return stat.size ? {status:'available',file,bytes:stat.size} : {status:'missing'};
  } catch (e) {
    return {status:e.code === 'ENOENT' ? 'missing' : 'unreadable'};
  }
}

export async function inventory(root, folder, record) {
  const assets = [], asset_counts = {};
  for (const asset of historyRoles) {
    const length = asset === 'reference'
      ? Math.max(...[record.reference_assets,record.precise_reference_usage].map(v => Array.isArray(v) ? v.length : 0))
      : asset === 'variant' ? (Array.isArray(record.image_operation?.variants) ? record.image_operation.variants.length : 0) : 1;
    asset_counts[asset] = 0;
    for (let index=0; index<length; index++) {
      const {status,bytes} = await historyFile(root,folder,record,asset,index);
      if (status === 'available') asset_counts[asset]++;
      assets.push({asset,index,status,...(bytes ? {bytes} : {})});
    }
  }
  return {assets,asset_counts};
}
