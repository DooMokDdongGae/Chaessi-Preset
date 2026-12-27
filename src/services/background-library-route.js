import { sanitizeStoreId, storeError } from "./file-store-utils.js";
import {
  buildPairEntries,
  createStoredZip,
  MAX_PAIR_EXPORT_ITEMS,
  PAIR_FILES,
  PAIR_README,
} from "./background-pair-export.js";

export const BACKGROUND_ROUTE_BASE = "/api/backgrounds";
export const BACKGROUND_PAIR_EXPORT_PATH = "/api/background-pairs/export";

export function isBackgroundRoute(pathname) {
  return pathname === BACKGROUND_ROUTE_BASE
    || pathname.startsWith(`${BACKGROUND_ROUTE_BASE}/`)
    || pathname === BACKGROUND_PAIR_EXPORT_PATH;
}

function assertLocalRequest(req) {
  const host = req.headers.host || "";
  if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(host)
      || (req.headers.origin && req.headers.origin !== `http://${host}`)) {
    throw storeError(403, "invalid_origin", "Open the background library in this app.");
  }
}

export async function handleBackgroundRoute({ req, res, url, library, generationStore, readJsonBody, sendJson }) {
  assertLocalRequest(req);
  res.setHeader("Cache-Control", "no-store");

  if (url.pathname === BACKGROUND_PAIR_EXPORT_PATH) {
    if (req.method !== "POST") throw storeError(405, "method_not_allowed", "Method not allowed.");
    const body = await readJsonBody(req);
    const zip = await exportPairs(body?.ids, generationStore);
    res.writeHead(200, {
      "Content-Type": "application/zip",
      "Content-Length": zip.bytes.length,
      "Content-Disposition": `attachment; filename="${zip.fileName}"`,
      "X-Content-Type-Options": "nosniff",
    });
    res.end(zip.bytes);
    return;
  }

  const parts = url.pathname.slice(BACKGROUND_ROUTE_BASE.length).split("/").filter(Boolean);
  const [id, sub, maskId] = parts;
  let result;
  if (!parts.length && req.method === "GET") {
    result = { items: await library.list() };
  } else if (!parts.length && req.method === "POST") {
    result = await library.create(await readJsonBody(req));
  } else if (parts.length === 1 && req.method === "GET") {
    result = { item: await library.get(id) };
  } else if (parts.length === 1 && req.method === "DELETE") {
    result = await library.remove(id);
  } else if (parts.length === 2 && sub === "rename" && req.method === "POST") {
    result = { item: await library.rename(id, (await readJsonBody(req))?.name) };
  } else if (parts.length === 2 && sub === "masks" && req.method === "POST") {
    result = { item: await library.addMask(id, await readJsonBody(req)) };
  } else if (parts.length === 3 && sub === "masks" && req.method === "DELETE") {
    result = { item: await library.removeMask(id, maskId) };
  } else {
    throw storeError(404, "not_found", "Not found.");
  }
  sendJson(res, 200, { ok: true, ...result });
}

export async function exportPairs(ids, generationStore) {
  if (!Array.isArray(ids) || !ids.length) throw storeError(400, "empty_pair_export", "Choose at least one Inpaint result to export.");
  const unique = [...new Set(ids.map((value) => sanitizeStoreId(value)))];
  if (unique.length > MAX_PAIR_EXPORT_ITEMS) {
    throw storeError(400, "pair_export_limit", `Export up to ${MAX_PAIR_EXPORT_ITEMS} results at a time.`);
  }
  const entries = [];
  for (const id of unique) {
    const assets = await generationStore.readGenerationAssets(id);
    entries.push(...buildPairEntries(assets, unique.length === 1 ? "" : `${id}/`));
  }
  entries.push({ name: PAIR_FILES.readme, bytes: Buffer.from(PAIR_README, "utf8") });
  const fileName = unique.length === 1 ? `chaessi-pair-${unique[0]}.zip` : `chaessi-pairs-${unique.length}.zip`;
  return { bytes: createStoredZip(entries), fileName };
}
