// Fixed-background library: stores finished backgrounds and named character
// "spot" masks so the same background can be inpainted again and again.
// Layout: <root>/data/backgrounds/<id>/{background.png, meta.json, masks/<maskId>.png}
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  createId,
  ensureDir,
  listDirectories,
  readJsonFile,
  removePath,
  sanitizeStoreId,
  storeError,
  toPosixPath,
  writeJsonFile,
} from "./file-store-utils.js";
import {
  decodeBase64Png,
  decodePngPixels,
  normalizePngToRgba,
  pngPixelsToMask,
} from "./generation-image-utils.js";

export const MAX_BACKGROUNDS = 200;
export const MAX_MASKS_PER_BACKGROUND = 40;
const MAX_NAME_LENGTH = 80;

export function createBackgroundLibrary({ rootDir }) {
  const backgroundsDir = path.join(rootDir, "data", "backgrounds");
  let mutationQueue = Promise.resolve();

  function enqueue(task) {
    const result = mutationQueue.then(task, task);
    mutationQueue = result.catch(() => undefined);
    return result;
  }

  function folderOf(id) {
    return path.join(backgroundsDir, sanitizeStoreId(id));
  }

  async function readMeta(id) {
    try {
      const meta = await readJsonFile(path.join(folderOf(id), "meta.json"));
      if (meta.id !== id) throw new Error("mismatch");
      return meta;
    } catch {
      throw storeError(404, "background_not_found", "Background not found.");
    }
  }

  function toPublic(meta) {
    const base = toPosixPath(path.join("data", "backgrounds", meta.id));
    return {
      id: meta.id,
      name: meta.name,
      width: meta.width,
      height: meta.height,
      created_at: meta.created_at,
      updated_at: meta.updated_at,
      sha256: meta.sha256,
      image_path: `${base}/background.png`,
      masks: (meta.masks || []).map((mask) => ({
        id: mask.id,
        name: mask.name,
        coverage: mask.coverage,
        created_at: mask.created_at,
        image_path: `${base}/masks/${mask.id}.png`,
      })),
    };
  }

  async function listMetas() {
    const items = [];
    for (const dir of await listDirectories(backgroundsDir)) {
      try {
        items.push(await readMeta(sanitizeStoreId(dir)));
      } catch {
        // Ignore incomplete folders (for example an interrupted save).
      }
    }
    items.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
    return items;
  }

  return {
    async list() {
      return (await listMetas()).map(toPublic);
    },

    async get(id) {
      return toPublic(await readMeta(sanitizeStoreId(id)));
    },

    // Returns the existing entry when the same pixels were saved before.
    async create({ name, image_base64 } = {}) {
      return enqueue(async () => {
        const decoded = decodeBase64Png(image_base64, "background image");
        const bytes = normalizePngToRgba(decoded.bytes, "background image");
        const sha256 = createHash("sha256").update(bytes).digest("hex");
        const metas = await listMetas();
        const existing = metas.find((meta) => meta.sha256 === sha256);
        if (existing) return { item: toPublic(existing), duplicate: true };
        if (metas.length >= MAX_BACKGROUNDS) {
          throw storeError(400, "background_library_full", `The background library can hold up to ${MAX_BACKGROUNDS} backgrounds.`);
        }
        const id = createId("bg");
        const now = new Date().toISOString();
        const meta = {
          id,
          name: cleanName(name, "Background"),
          width: decoded.width,
          height: decoded.height,
          sha256,
          created_at: now,
          updated_at: now,
          masks: [],
        };
        const folder = folderOf(id);
        await ensureDir(path.join(folder, "masks"));
        await writeFile(path.join(folder, "background.png"), bytes);
        await writeJsonFile(path.join(folder, "meta.json"), meta);
        return { item: toPublic(meta), duplicate: false };
      });
    },

    async rename(id, name) {
      return enqueue(async () => {
        const meta = await readMeta(sanitizeStoreId(id));
        meta.name = cleanName(name, meta.name);
        meta.updated_at = new Date().toISOString();
        await writeJsonFile(path.join(folderOf(meta.id), "meta.json"), meta);
        return toPublic(meta);
      });
    },

    async remove(id) {
      return enqueue(async () => {
        const meta = await readMeta(sanitizeStoreId(id));
        await removePath(folderOf(meta.id));
        return { id: meta.id, deleted: true };
      });
    },

    async addMask(id, { name, mask_base64 } = {}) {
      return enqueue(async () => {
        const meta = await readMeta(sanitizeStoreId(id));
        if ((meta.masks || []).length >= MAX_MASKS_PER_BACKGROUND) {
          throw storeError(400, "background_mask_limit", `A background can keep up to ${MAX_MASKS_PER_BACKGROUND} spots.`);
        }
        const decoded = decodeBase64Png(mask_base64, "spot mask");
        if (decoded.width !== meta.width || decoded.height !== meta.height) {
          throw storeError(400, "background_mask_size", "The spot mask size does not match the background.");
        }
        const coverage = maskCoverage(decoded.bytes);
        if (coverage <= 0) throw storeError(400, "background_mask_empty", "Paint the character spot before saving it.");
        const maskId = createId("spot");
        const now = new Date().toISOString();
        await ensureDir(path.join(folderOf(meta.id), "masks"));
        await writeFile(path.join(folderOf(meta.id), "masks", `${maskId}.png`), normalizePngToRgba(decoded.bytes, "spot mask"));
        meta.masks = [...(meta.masks || []), { id: maskId, name: cleanName(name, "Spot"), coverage, created_at: now }];
        meta.updated_at = now;
        await writeJsonFile(path.join(folderOf(meta.id), "meta.json"), meta);
        return toPublic(meta);
      });
    },

    async removeMask(id, maskId) {
      return enqueue(async () => {
        const meta = await readMeta(sanitizeStoreId(id));
        const cleanMaskId = sanitizeStoreId(maskId);
        if (!(meta.masks || []).some((mask) => mask.id === cleanMaskId)) {
          throw storeError(404, "background_mask_not_found", "Spot not found.");
        }
        meta.masks = meta.masks.filter((mask) => mask.id !== cleanMaskId);
        meta.updated_at = new Date().toISOString();
        await removePath(path.join(folderOf(meta.id), "masks", `${cleanMaskId}.png`));
        await writeJsonFile(path.join(folderOf(meta.id), "meta.json"), meta);
        return toPublic(meta);
      });
    },

    // Used to label History records; returns null instead of throwing.
    async describe(id, maskId) {
      if (!id) return null;
      try {
        const meta = await readMeta(sanitizeStoreId(id));
        const mask = maskId ? (meta.masks || []).find((item) => item.id === maskId) : null;
        return {
          background_id: meta.id,
          background_name: meta.name,
          mask_id: mask?.id || null,
          mask_name: mask?.name || null,
        };
      } catch {
        return null;
      }
    },

    async readBackgroundBytes(id) {
      const meta = await readMeta(sanitizeStoreId(id));
      return readFile(path.join(folderOf(meta.id), "background.png"));
    },
  };
}

export function maskCoverage(maskPngBytes) {
  const mask = pngPixelsToMask(decodePngPixels(maskPngBytes, "mask image"));
  let painted = 0;
  for (const value of mask) if (value > 0) painted += 1;
  return mask.length ? Number((painted / mask.length).toFixed(4)) : 0;
}

function cleanName(value, fallback) {
  const text = String(value ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, MAX_NAME_LENGTH);
  return text || fallback;
}
