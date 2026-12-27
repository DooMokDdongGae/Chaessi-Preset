import path from "node:path";
import { constants } from "node:fs";
import { copyFile, lstat, readdir, readFile, realpath } from "node:fs/promises";

const validId = id => typeof id === "string" && /^[A-Za-z0-9_-]+$/.test(id) &&
  !/^(?:con|prn|aux|nul|com\d|lpt\d)$/i.test(id);

async function copyUnique(source, destination, id) {
  for (let i = 0; ; i++) {
    const file = path.join(destination, i ? `${id} (${i}).png` : `${id}.png`);
    try {
      await copyFile(source, file, constants.COPYFILE_EXCL);
      return;
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
    }
  }
}

// The renderer supplies IDs only. Index directory entries once, then read a
// single selected sidecar at a time. Never put exported copies in userData.
export async function exportHistory(profile, directory, ids) {
  const root = await realpath(profile);
  const target = await realpath(directory);
  const relative = path.relative(root, target);
  if (!relative || !(path.isAbsolute(relative) || relative === ".." || relative.startsWith(".." + path.sep))) {
    throw new Error("PROFILE_DESTINATION");
  }
  const selected = new Set(ids);
  const records = new Map();
  const history = path.join(root, "data", "generations");
  if (path.relative(history, await realpath(history))) throw new Error("UNSAFE_HISTORY");
  for (const date of await readdir(history, { withFileTypes: true })) {
    if (!date.isDirectory() || !/^\d{4}-\d{2}-\d{2}$/.test(date.name)) continue;
    const folder = path.join(history, date.name);
    let entries;
    try { entries = await readdir(folder, { withFileTypes: true }); }
    catch { continue; }
    for (const entry of entries) {
      if (!entry.isFile() || !entry.name.endsWith(".json")) continue;
      const id = entry.name.slice(0, -5);
      if (selected.has(id) && validId(id)) records.set(id, records.has(id) ? null : folder);
    }
  }
  let saved = 0;
  for (const id of selected) {
    const folder = records.get(id);
    if (!folder) continue;
    try {
      const sidecar = path.join(folder, id + ".json");
      const image = path.join(folder, id + ".png");
      if (!(await lstat(image)).isFile() || path.relative(image, await realpath(image)) ||
          path.relative(sidecar, await realpath(sidecar))) continue;
      const item = JSON.parse(await readFile(sidecar, "utf8"));
      const stored = item.output?.image_filename;
      if (item.generation_id !== id || (stored && path.relative(image, path.resolve(root, stored)))) continue;
      await copyUnique(image, target, id);
      saved++;
    } catch { /* A missing, locked or damaged record does not skip the next one. */ }
  }
  return { saved, failed: selected.size - saved };
}

export function attachHistoryExport(window, origin, profile, dialog) {
  let busy = false;
  window.webContents.ipc.handle("history:export", async (event, ids) => {
    if (busy || event.senderFrame !== window.webContents.mainFrame ||
        event.senderFrame.url !== origin + "/" || !Array.isArray(ids) || !ids.length ||
        !ids.every(validId)) return { error: true };
    busy = true;
    try {
      const choice = await dialog.showOpenDialog(window, { properties: ["openDirectory", "createDirectory"] });
      if (choice.canceled || !choice.filePaths.length) return { canceled: true };
      return await exportHistory(profile, choice.filePaths[0], ids);
    } catch (error) {
      return { error: true, profileDestination: error.message === "PROFILE_DESTINATION" };
    } finally {
      busy = false;
    }
  });
}
