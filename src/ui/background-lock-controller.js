// Fixed background workflow (Inpaint): keep one finished background as the
// source, paint only the character spot, generate at Strength 1.0 as often as
// needed, then export background/result pairs for an external editor.
import { deleteJson, getJson, postJson } from "../api/client.js";
import { t } from "./i18n.js";

const API = "/api/backgrounds";
const MAX_REPEAT = 20;
const MAX_RESULTS_SHOWN = 30;
const MAX_EXPORT = 50;
export const WIDE_MASK_RATIO = 0.35;
export const SMALL_MASK_RATIO = 0.005;

export function describeMaskCoverage(ratio) {
  const pct = Math.round(ratio * 1000) / 10;
  if (!ratio) return { level: "empty", text: t("No character spot painted yet.") };
  if (ratio < SMALL_MASK_RATIO) return { level: "small", text: t("The spot covers {pct}% of the background. A very small spot may be too tight for a whole character.", { pct }) };
  if (ratio > WIDE_MASK_RATIO) return { level: "wide", text: t("The spot covers {pct}% of the background. Less of the original light and layout stays visible, so the character may not match the scene.", { pct }) };
  return { level: "ok", text: t("The spot covers {pct}% of the background.", { pct }) };
}

export function createBackgroundLockController({
  modeController,
  showToast,
  confirmAction,
  confirmDeletion,
  getGenerations,
  loadHistory,
  generate,
  getLatestGenerationId,
  viewGeneration,
  getSeedText,
  getCostText,
}) {
  const state = {
    items: [],
    currentId: null,
    currentMaskId: null,
    loadingFromLibrary: false,
    applyingMask: false,
    repeatRunning: false,
    stopRequested: false,
    coverageFrame: 0,
    historyLoaded: false,
  };
  const el = {};
  const byId = (id) => {
    const node = document.getElementById(id);
    if (!node) throw new Error(`Missing Fixed background UI element: ${id}`);
    return node;
  };

  function bind() {
    for (const id of [
      "backgroundLockPanel", "backgroundLockToggle", "backgroundLockStatus", "backgroundNameInput",
      "saveBackgroundButton", "backgroundLibraryList", "backgroundSpotList", "backgroundSpotName",
      "saveBackgroundSpotButton", "backgroundMaskCoverage", "backgroundRepeatCount", "backgroundRepeatButton",
      "backgroundRepeatStopButton", "backgroundRepeatProgress", "backgroundResultList", "exportBackgroundResultsButton",
    ]) el[id] = byId(id);
    el.backgroundLockToggle.addEventListener("change", () => void setLocked(el.backgroundLockToggle.checked));
    el.saveBackgroundButton.addEventListener("click", () => void saveCurrentBackground());
    el.saveBackgroundSpotButton.addEventListener("click", () => void saveSpot());
    el.backgroundRepeatButton.addEventListener("click", () => void runRepeat());
    el.backgroundRepeatStopButton.addEventListener("click", () => {
      state.stopRequested = true;
      el.backgroundRepeatStopButton.disabled = true;
      el.backgroundRepeatProgress.textContent = t("Stopping after the current image...");
    });
    el.exportBackgroundResultsButton.addEventListener("click", () => {
      const ids = resultsForCurrent().slice(0, MAX_EXPORT).map((item) => item.id);
      void exportPairs(ids);
    });
    el.backgroundLibraryList.addEventListener("click", (event) => void handleLibraryClick(event));
    el.backgroundSpotList.addEventListener("click", (event) => void handleSpotClick(event));
    el.backgroundResultList.addEventListener("click", (event) => void handleResultClick(event));
    document.addEventListener("chaessi:language-change", () => render());
    syncMode();
    void refresh();
  }

  async function refresh() {
    try {
      state.items = (await getJson(API)).items || [];
    } catch (error) {
      state.items = [];
      showToast(error.message, true);
    }
    if (state.currentId && !state.items.some((item) => item.id === state.currentId)) {
      state.currentId = null;
      state.currentMaskId = null;
    }
    render();
  }

  function current() {
    return state.items.find((item) => item.id === state.currentId) || null;
  }

  function render() {
    renderLibrary();
    renderSpots();
    renderStatus();
    renderResults();
    updateCoverage();
  }

  function renderStatus() {
    const locked = modeController.isSourceLocked();
    const item = current();
    el.backgroundLockToggle.checked = locked;
    el.backgroundLockToggle.disabled = state.repeatRunning;
    el.backgroundLockStatus.classList.toggle("is-locked", locked);
    if (locked && item) {
      el.backgroundLockStatus.textContent = t("Locked: {name} ({width}×{height}). Inpaint Strength stays at 1.00.", { name: item.name, width: item.width, height: item.height });
    } else if (item) {
      el.backgroundLockStatus.textContent = t("Using library background: {name}. Turn on the lock to keep it fixed.", { name: item.name });
    } else if (modeController.getSourceInfo()) {
      el.backgroundLockStatus.textContent = t("The current source is not in the background library yet. Locking saves it first.");
    } else {
      el.backgroundLockStatus.textContent = t("Choose a finished background image or pick one from the library.");
    }
    el.saveBackgroundSpotButton.disabled = !item || state.repeatRunning;
    el.backgroundRepeatButton.disabled = state.repeatRunning;
    el.backgroundRepeatButton.hidden = state.repeatRunning;
    el.backgroundRepeatStopButton.hidden = !state.repeatRunning;
  }

  function renderLibrary() {
    el.backgroundLibraryList.replaceChildren();
    if (!state.items.length) {
      const empty = document.createElement("p");
      empty.className = "mode-help";
      empty.textContent = t("No saved backgrounds yet.");
      el.backgroundLibraryList.append(empty);
      return;
    }
    for (const item of state.items) {
      const card = document.createElement("article");
      card.className = "background-card";
      card.classList.toggle("is-current", item.id === state.currentId);
      card.dataset.backgroundId = item.id;
      const image = document.createElement("img");
      image.src = `/${item.image_path}`;
      image.alt = "";
      image.loading = "lazy";
      image.dataset.useBackground = item.id;
      const name = document.createElement("strong");
      name.textContent = item.name;
      name.dataset.noI18n = "";
      name.title = item.name;
      const meta = document.createElement("small");
      meta.dataset.noI18n = "";
      meta.textContent = `${item.width}×${item.height} · ${item.masks.length} ${t("spots")}`;
      const actions = document.createElement("div");
      actions.className = "actions compact-actions";
      actions.append(button(t("Use"), { useBackground: item.id }), button(t("Delete"), { deleteBackground: item.id }, "danger-button"));
      card.append(image, name, meta, actions);
      el.backgroundLibraryList.append(card);
    }
  }

  function renderSpots() {
    el.backgroundSpotList.replaceChildren();
    const item = current();
    if (!item) {
      el.backgroundSpotList.append(helpText(t("Save or pick a library background to keep character spots.")));
      return;
    }
    if (!item.masks.length) {
      el.backgroundSpotList.append(helpText(t("No saved spots. Paint where the character goes, then save it as a spot.")));
      return;
    }
    for (const mask of item.masks) {
      const row = document.createElement("div");
      row.className = "background-spot";
      row.classList.toggle("is-current", mask.id === state.currentMaskId);
      const label = document.createElement("span");
      label.dataset.noI18n = "";
      label.textContent = `${mask.name} · ${Math.round(mask.coverage * 1000) / 10}%`;
      row.append(label, button(t("Apply"), { applySpot: mask.id }), button(t("Delete"), { deleteSpot: mask.id }, "danger-button"));
      el.backgroundSpotList.append(row);
    }
  }

  // History is normally loaded when its tab opens; the panel needs it earlier.
  async function ensureHistory() {
    if (state.historyLoaded || (getGenerations() || []).length) return;
    state.historyLoaded = true;
    try {
      await loadHistory?.();
    } catch (error) {
      state.historyLoaded = false;
      showToast(error.message, true);
    }
  }

  function resultsForCurrent() {
    if (!state.currentId) return [];
    return (getGenerations() || []).filter((item) => item.background_id === state.currentId);
  }

  function renderResults() {
    if (!el.backgroundResultList) return;
    const results = resultsForCurrent();
    el.backgroundResultList.replaceChildren();
    el.exportBackgroundResultsButton.disabled = !results.length;
    if (!results.length) {
      el.backgroundResultList.append(helpText(t("Results generated on this background appear here.")));
      return;
    }
    for (const item of results.slice(0, MAX_RESULTS_SHOWN)) {
      const card = document.createElement("figure");
      card.className = "background-result";
      const image = document.createElement("img");
      image.src = `/${item.image_path}`;
      image.alt = "";
      image.loading = "lazy";
      image.dataset.viewResult = item.id;
      const caption = document.createElement("figcaption");
      const seed = document.createElement("small");
      seed.dataset.noI18n = "";
      seed.textContent = `Seed ${item.seed ?? "?"}`;
      caption.append(seed, button(t("Export pair"), { exportResult: item.id }));
      card.append(image, caption);
      el.backgroundResultList.append(card);
    }
    if (results.length > MAX_RESULTS_SHOWN) {
      el.backgroundResultList.append(helpText(t("Showing the latest {shown} of {total}. History has the rest.", { shown: MAX_RESULTS_SHOWN, total: results.length })));
    }
  }

  function updateCoverage() {
    if (state.coverageFrame) return;
    state.coverageFrame = requestAnimationFrame(() => {
      state.coverageFrame = 0;
      if (!modeController.getSourceInfo()) {
        el.backgroundMaskCoverage.textContent = "";
        el.backgroundMaskCoverage.dataset.level = "";
        return;
      }
      const { level, text } = describeMaskCoverage(modeController.getMaskCoverage());
      el.backgroundMaskCoverage.textContent = text;
      el.backgroundMaskCoverage.dataset.level = level;
    });
  }

  async function ensureLibraryBackground() {
    if (current()) return current();
    const info = modeController.getSourceInfo();
    if (!info) throw new Error(t("Choose a background image first."));
    const name = el.backgroundNameInput.value.trim() || info.fileName.replace(/\.[^.]+$/, "") || t("Background");
    const response = await postJson(API, { name, image_base64: modeController.getSourcePngBase64() });
    state.currentId = response.item.id;
    state.currentMaskId = null;
    el.backgroundNameInput.value = "";
    showToast(response.duplicate ? t("This background was already in the library: {name}", { name: response.item.name }) : t("Saved to the background library."));
    await refresh();
    return current();
  }

  async function saveCurrentBackground() {
    try {
      if (current()) {
        showToast(t("This background is already in the library."));
        return;
      }
      await ensureLibraryBackground();
    } catch (error) {
      showToast(error.message, true);
    }
  }

  async function setLocked(locked) {
    try {
      if (!locked) {
        modeController.setSourceLock(false);
        return;
      }
      await ensureLibraryBackground();
      if (modeController.getMode() !== "inpaint") modeController.setMode("inpaint");
      if (!modeController.setSourceLock(true)) throw new Error(t("Choose a background image first."));
      await ensureHistory();
      renderResults();
    } catch (error) {
      modeController.setSourceLock(false);
      showToast(error.message, true);
    } finally {
      renderStatus();
    }
  }

  async function useBackground(id) {
    const item = state.items.find((entry) => entry.id === id);
    if (!item || state.repeatRunning) return;
    const wasLocked = modeController.isSourceLocked();
    state.loadingFromLibrary = true;
    let loaded = false;
    try {
      if (modeController.getMode() !== "inpaint") modeController.setMode("inpaint");
      loaded = await modeController.loadLockedSource(`/${item.image_path}`, `${item.name}.png`);
    } finally {
      state.loadingFromLibrary = false;
    }
    if (!loaded) return;
    state.currentId = item.id;
    state.currentMaskId = null;
    if (wasLocked) modeController.setSourceLock(true);
    render();
    await ensureHistory();
    renderResults();
  }

  async function saveSpot() {
    const item = current();
    if (!item) return showToast(t("Save or pick a library background to keep character spots."), true);
    if (!modeController.hasPaintedMask()) return showToast(t("Paint where the character goes before saving a spot."), true);
    try {
      const name = el.backgroundSpotName.value.trim() || t("Spot {n}", { n: item.masks.length + 1 });
      const response = await postJson(`${API}/${encodeURIComponent(item.id)}/masks`, { name, mask_base64: modeController.getMaskPngBase64() });
      state.currentMaskId = response.item.masks.at(-1)?.id || null;
      el.backgroundSpotName.value = "";
      showToast(t("Spot saved."));
      await refresh();
    } catch (error) {
      showToast(error.message, true);
    }
  }

  async function applySpot(maskId) {
    const mask = current()?.masks.find((entry) => entry.id === maskId);
    if (!mask) return;
    state.applyingMask = true;
    try {
      await modeController.loadMaskFromUrl(`/${mask.image_path}`);
      state.currentMaskId = mask.id;
      renderSpots();
    } catch (error) {
      showToast(error.message, true);
    } finally {
      state.applyingMask = false;
    }
  }

  async function handleLibraryClick(event) {
    const target = event.target instanceof Element ? event.target : null;
    const use = target?.closest("[data-use-background]");
    if (use) return useBackground(use.dataset.useBackground);
    const remove = target?.closest("[data-delete-background]");
    if (!remove) return;
    const item = state.items.find((entry) => entry.id === remove.dataset.deleteBackground);
    if (!item || state.repeatRunning) return;
    if (!await confirmDeletion({ name: item.name, image: `/${item.image_path}`, impact: t("The background and its saved spots are removed from the library. History results and their exported pairs keep their own copy.") })) return;
    try {
      await deleteJson(`${API}/${encodeURIComponent(item.id)}`);
      if (state.currentId === item.id) {
        modeController.setSourceLock(false);
        state.currentId = null;
        state.currentMaskId = null;
      }
      await refresh();
    } catch (error) {
      showToast(error.message, true);
    }
  }

  async function handleSpotClick(event) {
    const target = event.target instanceof Element ? event.target : null;
    const apply = target?.closest("[data-apply-spot]");
    if (apply) return applySpot(apply.dataset.applySpot);
    const remove = target?.closest("[data-delete-spot]");
    if (!remove || !current()) return;
    const mask = current().masks.find((entry) => entry.id === remove.dataset.deleteSpot);
    if (!mask || !await confirmDeletion({ name: mask.name, image: `/${mask.image_path}`, impact: t("The saved spot is removed. The mask on the canvas stays as it is.") })) return;
    try {
      await deleteJson(`${API}/${encodeURIComponent(current().id)}/masks/${encodeURIComponent(mask.id)}`);
      if (state.currentMaskId === mask.id) state.currentMaskId = null;
      await refresh();
    } catch (error) {
      showToast(error.message, true);
    }
  }

  async function handleResultClick(event) {
    const target = event.target instanceof Element ? event.target : null;
    const exportButton = target?.closest("[data-export-result]");
    if (exportButton) return exportPairs([exportButton.dataset.exportResult]);
    const view = target?.closest("[data-view-result]");
    if (view) return viewGeneration(view.dataset.viewResult);
  }

  async function runRepeat() {
    if (state.repeatRunning) return;
    const count = Math.max(1, Math.min(MAX_REPEAT, Math.floor(Number(el.backgroundRepeatCount.value) || 1)));
    el.backgroundRepeatCount.value = String(count);
    if (modeController.getMode() !== "inpaint" || !modeController.isSourceLocked() || !current()) {
      showToast(t("Lock a background in Inpaint before repeating."), true);
      return;
    }
    if (!modeController.hasPaintedMask()) {
      showToast(t("Paint where the character goes before generating."), true);
      return;
    }
    const seed = String(getSeedText?.() ?? "").trim();
    const message = [
      t("Generate {n} images on the locked background, one after another?", { n: count }),
      t("Cost per image: {cost}", { cost: getCostText?.() || t("Unknown") }),
      seed ? t("The seed is fixed at {seed}, so every image may come out the same. Clear the seed for variations.", { seed }) : t("Each image uses a new random seed."),
    ].join("\n");
    if (!await confirmAction(message)) return;
    state.repeatRunning = true;
    state.stopRequested = false;
    el.backgroundRepeatStopButton.disabled = false;
    renderStatus();
    let made = 0;
    try {
      for (let index = 0; index < count && !state.stopRequested; index += 1) {
        el.backgroundRepeatProgress.textContent = t("Generating {current} / {total}...", { current: index + 1, total: count });
        const before = getLatestGenerationId();
        await generate();
        if (getLatestGenerationId() === before) {
          showToast(t("Repeat stopped: an image was not generated. Check the status message."), true);
          break;
        }
        made += 1;
      }
    } finally {
      state.repeatRunning = false;
      el.backgroundRepeatProgress.textContent = t("{made} of {total} images generated on this background.", { made, total: count });
      renderStatus();
      renderResults();
    }
  }

  async function exportPairs(ids) {
    const list = (ids || []).filter(Boolean);
    if (!list.length) return;
    try {
      const response = await fetch("/api/background-pairs/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: list }),
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload?.error?.message || `HTTP ${response.status}`);
      }
      const fileName = /filename="([^"]+)"/.exec(response.headers.get("content-disposition") || "")?.[1] || "chaessi-pair.zip";
      const url = URL.createObjectURL(await response.blob());
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = fileName;
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      showToast(t("Pair export ready: {name}", { name: fileName }));
    } catch (error) {
      showToast(error.message, true);
    }
  }

  function handleSourceChange() {
    if (!state.loadingFromLibrary) {
      state.currentId = null;
      state.currentMaskId = null;
    }
    if (el.backgroundLibraryList) render();
  }

  function handleMaskChange() {
    if (!el.backgroundMaskCoverage) return;
    if (!state.applyingMask && state.currentMaskId) {
      state.currentMaskId = null;
      renderSpots();
    }
    updateCoverage();
  }

  function syncMode() {
    if (!el.backgroundLockPanel) return;
    el.backgroundLockPanel.hidden = modeController.getMode() !== "inpaint";
    renderStatus();
  }

  function decorateRequest(modeRequest) {
    if (modeRequest?.mode !== "inpaint" || !state.currentId || !modeRequest.mode_state) return modeRequest;
    modeRequest.mode_state.background_lock = { background_id: state.currentId, mask_id: state.currentMaskId };
    return modeRequest;
  }

  function button(label, data, className = "") {
    const node = document.createElement("button");
    node.type = "button";
    node.textContent = label;
    if (className) node.className = className;
    for (const [key, value] of Object.entries(data)) node.dataset[key] = value;
    return node;
  }

  function helpText(text) {
    const node = document.createElement("p");
    node.className = "mode-help";
    node.textContent = text;
    return node;
  }

  return {
    bind,
    refresh,
    renderResults,
    syncMode,
    decorateRequest,
    exportPairs,
    handleSourceChange,
    handleMaskChange,
    isRepeating: () => state.repeatRunning,
  };
}
