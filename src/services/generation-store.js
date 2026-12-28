import { access, lstat, readFile, realpath, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { createHash } from "node:crypto";
import { historyFile, inventory, historyFolder, historyAttachments } from "./history-assets.js";
import {
  createTimestampId,
  ensureDir,
  listDirectories,
  listFiles,
  readJsonFile,
  sanitizeStoreId,
  storeError,
  toPosixPath,
  writeJsonFile,
} from "./file-store-utils.js";
import { buildSidecar } from "../adapters/preset.js";
import {
  GENERATION_MODES,
  redactPayloadAssets,
} from "../adapters/generation-modes.js";

// Retain the original resolution for History. Only the independently
// validated V5 crop is sent to the provider.
export async function originalReference(input) {
  const invalid = () => storeError(400, "invalid_reference_original", "Choose a valid original PNG up to 16,777,216 pixels.");
  if (typeof input !== "string") throw invalid();
  const encoded = input.replace(/^data:image\/png;base64,/, "").replace(/[\r\n]/g,"");
  const bytes = Buffer.from(encoded,"base64");
  if (!bytes.length || bytes.toString("base64") !== encoded) throw invalid();
  try {
    const image = sharp(bytes, {limitInputPixels: 16_777_216, failOn:"error"});
    const {width,height,format,pages} = await image.metadata();
    if (format !== "png" || pages > 1 || width * height > 16_777_216) throw invalid();
    await image.resize(1,1).raw().toBuffer();
    return {width,height,bytes};
  } catch { throw invalid(); }
}

export function createGenerationStore({ rootDir }) {
  const generationsDir = path.join(rootDir, "data", "generations");
  const sidecarPathById = new Map();
  let mutationQueue = Promise.resolve();

  return {
    async saveGeneration({ preset, payload, imageBytes, responseInfo, mode = GENERATION_MODES.TEXT_TO_IMAGE, modeSettings = {}, sourceAssets = {}, cameraInput = null, wildcardSelection = null, backgroundLock = null }) {
      const createdAt = responseInfo.created_at ? new Date(responseInfo.created_at) : new Date();
      const date = datePart(createdAt);
      const id = sanitizeStoreId(responseInfo.generation_id || createTimestampId(createdAt));
      const relativeFolder = path.join("data", "generations", date);
      const absoluteFolder = path.join(rootDir, relativeFolder);
      await ensureDir(absoluteFolder);

      const imageRelativePath = toPosixPath(path.join(relativeFolder, `${id}.png`));
      const sidecarRelativePath = toPosixPath(path.join(relativeFolder, `${id}.json`));
      const payloadRelativePath = toPosixPath(path.join(relativeFolder, `${id}.payload.json`));
      const sourceRelativePath = sourceAssets.sourceBytes
        ? toPosixPath(path.join(relativeFolder, `${id}.source.png`))
        : null;
      const requestSourcePath = sourceAssets.requestSourceBytes
        ? toPosixPath(path.join(relativeFolder, id + ".request-source.png")) : null;
      const maskRelativePath = sourceAssets.maskBytes
        ? toPosixPath(path.join(relativeFolder, `${id}.mask.png`))
        : null;
      const generationMaskRelativePath = sourceAssets.generationMaskBytes
        ? toPosixPath(path.join(relativeFolder, `${id}.generation-mask.png`))
        : null;
      const referenceAssets = (sourceAssets.referenceAssets || []).map((reference, index) => ({
        ...reference,
        requestPath: reference.requestBytes
          ? toPosixPath(path.join(relativeFolder, id + ".request-reference-" + String(index+1).padStart(2, "0") + ".png")) : null,
        storedAs: toPosixPath(path.join(relativeFolder, `${id}.reference-${String(index + 1).padStart(2, "0")}.png`)),
      }));
      const storedPayload = redactPayloadAssets(payload, {
        sourceBytes: sourceAssets.requestSourceBytes || sourceAssets.sourceBytes,
        sourcePath: requestSourcePath || sourceRelativePath,
        maskBytes: sourceAssets.generationMaskBytes || sourceAssets.maskBytes,
        maskPath: generationMaskRelativePath || maskRelativePath,
        referenceAssets,
      });

      const sidecar = buildSidecar({
        preset,
        payload: storedPayload,
        status: "success",
        responseInfo: {
          ...responseInfo,
          generation_id: id,
          created_at: createdAt.toISOString(),
          image_filename: imageRelativePath,
          sidecar_filename: sidecarRelativePath,
        },
      });
      sidecar.generation.mode = mode;
      sidecar.generation.model = payload.model;
      sidecar.generation.action = payload.action;
      sidecar.generation.width = payload.parameters.width;
      sidecar.generation.height = payload.parameters.height;
      if (mode !== GENERATION_MODES.TEXT_TO_IMAGE) {
        sidecar.generation.strength = modeSettings.strength;
        sidecar.generation.noise = modeSettings.noise;
        sidecar.generation.request_type = payload.parameters.request_type ?? null;
        if (mode === GENERATION_MODES.INPAINT) {
          sidecar.generation.add_original_image = modeSettings.add_original_image === true;
          sidecar.generation.generation_padding = Number(modeSettings.generation_padding) || 0;
          if (modeSettings.image_strength !== undefined) sidecar.generation.image_strength = modeSettings.image_strength;
          if (modeSettings.image_noise !== undefined) sidecar.generation.image_noise = modeSettings.image_noise;
        }
        sidecar.source_assets = {
          source_image_filename: sourceRelativePath,
          request_source_image_filename: requestSourcePath,
          mask_image_filename: maskRelativePath,
          generation_mask_image_filename: generationMaskRelativePath,
          source_info: modeSettings.source_info || {},
        };
      }
      if (referenceAssets.length) {
        sidecar.reference_assets = referenceAssets.map((reference) => ({
          image_filename: reference.storedAs,
          sha256: createHash("sha256").update(reference.bytes).digest("hex"),
          request_image_filename: reference.requestPath,
          file_name: reference.file_name,
          original_width: reference.original_width,
          original_height: reference.original_height,
          transmitted_width: reference.transmitted_width,
          transmitted_height: reference.transmitted_height,
          type: reference.type,
          strength: reference.strength,
          fidelity: reference.fidelity,
          enabled: true,
        }));
      }
      if (sourceAssets.preciseUsage?.length) sidecar.precise_reference_usage = sourceAssets.preciseUsage;
      sidecar.raw_payload = storedPayload;
      if (cameraInput) sidecar.camera_input = structuredClone(cameraInput);
      if (wildcardSelection) sidecar.wildcard_selection = structuredClone(wildcardSelection);
      if (backgroundLock && mode === GENERATION_MODES.INPAINT) sidecar.background_lock = structuredClone(backgroundLock);

      await writeFile(path.join(absoluteFolder, `${id}.png`), imageBytes, {flag:"wx"});
      if (sourceAssets.sourceBytes) await writeFile(path.join(absoluteFolder, `${id}.source.png`), sourceAssets.sourceBytes);
      if (requestSourcePath) await writeFile(resolveGenerationPath(rootDir, requestSourcePath), sourceAssets.requestSourceBytes);
      if (sourceAssets.maskBytes) await writeFile(path.join(absoluteFolder, `${id}.mask.png`), sourceAssets.maskBytes);
      if (sourceAssets.generationMaskBytes) {
        await writeFile(path.join(absoluteFolder, `${id}.generation-mask.png`), sourceAssets.generationMaskBytes);
      }
      for (const reference of referenceAssets) {
        await writeFile(resolveGenerationPath(rootDir, reference.storedAs), reference.bytes);
        if (reference.requestPath) await writeFile(resolveGenerationPath(rootDir, reference.requestPath), reference.requestBytes);
      }
      await writeJsonFile(path.join(absoluteFolder, `${id}.payload.json`), storedPayload);
      await writeJsonFile(path.join(absoluteFolder, `${id}.json`), sidecar);
      sidecarPathById.set(id, path.join(absoluteFolder, `${id}.json`));

      return {
        id,
        image_path: imageRelativePath,
        sidecar_path: sidecarRelativePath,
        payload_path: payloadRelativePath,
        sidecar,
      };
    },

    async listGenerations() {
      await ensureDir(generationsDir);
      const dateDirs = await listDirectories(generationsDir);
      const items = [];
      for (const dateDir of dateDirs) {
        const folder = path.join(generationsDir, dateDir);
        const files = await listFiles(folder);
        for (const fileName of files.filter((name) => name.endsWith(".json") && !name.endsWith(".payload.json"))) {
          try {
            const raw = await readFile(path.join(folder, fileName));
            const sidecar = JSON.parse(raw);
            if (!sidecar.generation_id || fileName !== sidecar.generation_id + ".json") continue;
            sidecarPathById.set(sidecar.generation_id, path.join(folder, fileName));
            items.push({...toGenerationSummary(sidecar, dateDir), version:createHash("sha256").update(raw).digest("hex")});
          } catch {
            // Ignore incomplete generation sidecars.
          }
        }
      }
      items.sort((a, b) => String(b.created_at || "").localeCompare(String(a.created_at || "")) || String(a.id).localeCompare(String(b.id)));
      return items;
    },

    async getGeneration(id) {
      const generationId = sanitizeStoreId(id);
      const sidecarPath = await findGenerationSidecarPath(generationId);
      const sidecar = await readGenerationSidecar(sidecarPath);
      if (sidecar.generation_id !== generationId) {
        sidecarPathById.delete(generationId);
        throw storeError(404, "generation_not_found", "Generation not found.");
      }
      return sidecar;
    },

    async describeGenerationAssets(id, record = null) {
      record ??= await this.getGeneration(id);
      if (record.generation_id !== sanitizeStoreId(id)) throw storeError(404,"generation_not_found","Generation not found.");
      return inventory(rootDir, path.dirname(await findGenerationSidecarPath(id)), record);
    },

    async readGenerationAsset(id, asset = 'image', index = 0) {
      const record = await this.getGeneration(id);
      const folder = path.dirname(await findGenerationSidecarPath(id));
      const candidate = await historyFile(rootDir, folder, record, asset, index);
      if (!candidate.file) throw storeError(404,'missing_asset','Requested image unavailable: '+candidate.status);
      return readFile(candidate.file);
    },

    // Image, source and masks of one record, for the fixed-background pair export.
    async readGenerationAssets(id) {
      const generationId = sanitizeStoreId(id);
      const sidecarPath = await findGenerationSidecarPath(generationId);
      const sidecar = await readGenerationSidecar(sidecarPath);
      if (sidecar.generation_id !== generationId) throw storeError(404, "generation_not_found", "Generation not found.");
      const result = {sidecar};
      for (const asset of ['image','source','mask','generationMask']) {
        const {file} = await historyFile(rootDir, path.dirname(sidecarPath), sidecar, asset, 0);
        result[asset] = file ? await readFile(file).catch(() => null) : null;
      }
      return result;
    },

    async deleteGeneration(id) {
      return enqueueMutation(() => deleteGenerationInternal(id));
    },

    async deleteGenerations(ids) {
      if (!Array.isArray(ids)) {
        throw storeError(400, "invalid_generation_ids", "Generation ids must be an array.");
      }
      if (!ids.length) {
        throw storeError(400, "empty_generation_ids", "Select at least one generation to delete.");
      }
      return enqueueMutation(() => deleteGenerationsInternal(ids));
    },
  };

  function enqueueMutation(task) {
    const result = mutationQueue.then(task, task);
    mutationQueue = result.catch(() => undefined);
    return result;
  }

  async function deleteGenerationsInternal(ids) {
    const uniqueIds = [];
    const seenIds = new Set();
    const duplicateIds = [];
    const failed = [];

    ids.forEach((value, inputIndex) => {
      try {
        const generationId = sanitizeStoreId(value);
        if (seenIds.has(generationId)) {
          duplicateIds.push(generationId);
          return;
        }
        seenIds.add(generationId);
        uniqueIds.push(generationId);
      } catch {
        failed.push({
          id: null,
          input_index: inputIndex,
          reason: "Invalid generation id.",
        });
      }
    });

    const deletedIds = [];
    const missingIds = [];
    for (const generationId of uniqueIds) {
      try {
        await deleteGenerationInternal(generationId);
        deletedIds.push(generationId);
      } catch (error) {
        if (error?.type === "generation_not_found" && Number(error?.statusCode) === 404) {
          sidecarPathById.delete(generationId);
          missingIds.push(generationId);
          continue;
        }
        failed.push({
          id: generationId,
          reason: error?.publicMessage || "Generation could not be deleted.",
        });
      }
    }

    return {
      requested_count: ids.length,
      unique_count: uniqueIds.length,
      deleted_ids: deletedIds,
      missing_ids: missingIds,
      duplicate_ids: [...new Set(duplicateIds)],
      failed,
    };
  }

  async function deleteGenerationInternal(id) {
    const generationId = sanitizeStoreId(id);
    const sidecarPath = await findGenerationSidecarPath(generationId);
    const sidecar = await readGenerationSidecar(sidecarPath);
    if (sidecar.generation_id !== generationId) {
      sidecarPathById.delete(generationId);
      throw storeError(404, "generation_not_found", "Generation not found.");
    }
    const folder = await historyFolder(rootDir, path.dirname(sidecarPath), sidecar);
    const unsafe = () => storeError(400, "invalid_generation_path", "Generation storage path is invalid.");
    const assets = [path.join(folder,generationId+".png"),path.join(folder,generationId+".payload.json")];
    for (const [stored,suffix] of historyAttachments(sidecar)) {
      const expected = path.join(folder,generationId+suffix);
      if (typeof stored !== "string" || path.resolve(rootDir,stored) !== expected) throw unsafe();
      assets.push(expected);
    }
    const receipts = sidecar.image_operation?.provider_receipt_files ?? [];
    if (receipts.length) assets.push(...await ownedReceipts(sidecar,receipts,unsafe));

    // Validate every sidecar-provided path before deleting any file. Keep the
    // sidecar until last so an interrupted deletion can be retried safely.
    const assetPaths = new Set(assets);
    for (const file of assetPaths) {
      try {
        if (!(await lstat(file)).isFile() || path.relative(file, await realpath(file))) throw unsafe();
      } catch (error) {
        if (error.code !== "ENOENT") throw error;
      }
    }
    for (const file of assetPaths) await rm(file, {force:true});
    await rm(sidecarPath, {force:true});
    sidecarPathById.delete(generationId);
    return {
      id: generationId,
      deleted: true,
      delete_mode: "image_sidecar_payload_mode_assets",
    };
  }

  async function ownedReceipts(sidecar,receipts,unsafe) {
    if (!Array.isArray(receipts)) throw unsafe();
    const files = receipts.map(value => resolveGenerationPath(rootDir,value));
    const capture = path.basename(files[0]).split(".receipt-")[0];
    if (!/^\d{4}-\d{2}-\d{2}_\d{6}_[a-f0-9]{6}$/.test(capture)) throw unsafe();
    const dir = path.resolve(generationsDir,capture.slice(0,10));
    for (const file of files) {
      if (path.dirname(file)!==dir || !path.basename(file).startsWith(capture+".receipt-") ||
          !/\.receipt-(response\.bin|metadata|(?:original|image|mask)\.png)$/.test(file)) throw unsafe();
    }
    if (capture === sidecar.generation_id) return files;
    if (sidecar.image_operation.provider_receipt_id !== undefined) throw unsafe();
    // Earlier captures were assigned an independent ID. Verify the complete
    // manifest and reject references shared with any other saved operation.
    const manifest = path.join(dir,capture+".receipt-metadata");
    if (!files.includes(manifest) || await realpath(manifest).catch(()=>null) !== manifest) throw unsafe();
    const metadata = await readJsonFile(manifest).catch(()=>null);
    if (!metadata || !metadata.source_sha256 || metadata.source_sha256 !== sidecar.image_operation.input_sha256 ||
        metadata.tool !== sidecar.image_operation.tool || JSON.stringify(metadata.files) !== JSON.stringify(receipts)) throw unsafe();
    for (const date of await listDirectories(generationsDir)) {
      const directory = path.join(generationsDir,date);
      for (const file of await listFiles(directory)) {
        if (!/^[a-zA-Z0-9_-]+\.json$/.test(file) || file === sidecar.generation_id+".json") continue;
        const other = await readJsonFile(path.join(directory,file)).catch(()=>null);
        const claimed = other?.image_operation?.provider_receipt_files;
        if (other?.generation_id === capture || (Array.isArray(claimed) && claimed.some(
          value => typeof value === "string" && files.some(asset=>!path.relative(asset,path.resolve(rootDir,value)))))) throw unsafe();
      }
    }
    return files.filter(file=>file!==manifest).concat(manifest);
  }

  async function findGenerationSidecarPath(generationId) {
    const indexedPath = sidecarPathById.get(generationId);
    if (indexedPath) {
      try {
        await access(indexedPath);
        return indexedPath;
      } catch {
        sidecarPathById.delete(generationId);
      }
    }

    const datePrefix = generationId.match(/^(\d{4}-\d{2}-\d{2})_/u)?.[1];
    if (datePrefix) {
      const directPath = path.join(generationsDir, datePrefix, `${generationId}.json`);
      try {
        await access(directPath);
        sidecarPathById.set(generationId, directPath);
        return directPath;
      } catch {
        // Fall through for legacy records whose folder does not match their id prefix.
      }
    }

    for (const dateDir of await listDirectories(generationsDir)) {
      const folder = path.join(generationsDir, dateDir);
      if ((await listFiles(folder)).includes(`${generationId}.json`)) {
        const legacyPath = path.join(folder, `${generationId}.json`);
        sidecarPathById.set(generationId, legacyPath);
        return legacyPath;
      }
    }
    throw storeError(404, "generation_not_found", "Generation not found.");
  }

  async function readGenerationSidecar(sidecarPath) {
    try {
      if (path.relative(sidecarPath, await realpath(sidecarPath))) throw new Error("Unsafe sidecar.");
      return await readJsonFile(sidecarPath);
    } catch {
      throw storeError(404, "generation_not_found", "Generation not found.");
    }
  }
}

function toGenerationSummary(sidecar, dateDir) {
  const id = sidecar.generation_id;
  const prefix = typeof id === "string" && id.match(/^(\d{4}-\d{2}-\d{2})_/)?.[1];
  const payloadDate = prefix && sidecar.output?.image_filename === "data/generations/"+prefix+"/"+id+".png" ? prefix : dateDir;
  return {
    id,
    created_at: sidecar.created_at,
    image_path: sidecar.output?.image_filename || toPosixPath(path.join("data", "generations", dateDir, `${id}.png`)),
    sidecar_path: sidecar.output?.sidecar_filename || toPosixPath(path.join("data", "generations", dateDir, `${id}.json`)),
    payload_path: toPosixPath(path.join("data", "generations", payloadDate, `${id}.payload.json`)),
    model: sidecar.generation?.model,
    logical_model: sidecar.generation?.logical_model,
    effort: sidecar.generation?.effort || (String(sidecar.generation?.model).includes("-medium") ? "medium" : String(sidecar.generation?.model).includes("diffusion-5") ? "high" : null),
    width: sidecar.generation?.width,
    height: sidecar.generation?.height,
    seed: sidecar.generation?.seed,
    mode: sidecar.generation?.mode || GENERATION_MODES.TEXT_TO_IMAGE,
    strength: sidecar.generation?.strength,
    noise: sidecar.generation?.noise,
    add_original_image: sidecar.generation?.add_original_image,
    feather: sidecar.generation?.feather,
    generation_padding: sidecar.generation?.generation_padding,
    image_tool: sidecar.image_operation?.tool || null,
    actual_anlas: sidecar.image_operation?.actual_anlas ?? null,
    background_id: sidecar.background_lock?.background_id || null,
    background_mask_id: sidecar.background_lock?.mask_id || null,
  };
}


function resolveGenerationPath(rootDir, storedPath) {
  const root = path.resolve(rootDir);
  const generationsRoot = path.resolve(root, "data", "generations");
  const resolved = path.resolve(root, String(storedPath || ""));
  if (resolved === generationsRoot || !resolved.startsWith(`${generationsRoot}${path.sep}`)) {
    throw storeError(400, "invalid_generation_path", "Generation storage path is invalid.");
  }
  return resolved;
}
function datePart(date) {
  return date.toISOString().slice(0, 10);
}
