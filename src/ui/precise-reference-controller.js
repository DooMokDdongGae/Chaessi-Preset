import { NOVELAI_V5_FULL_MODEL } from "../state/model-profiles.js";
import { v5ReferenceCrop } from "../state/v5-reference-buckets.js";
import { getImageFilesFromTransfer, hasFileTransfer, inspectImageFiles } from "./image-intake.js";
import { createReferenceLibraryUI } from "./reference-library-ui.js";
import { referencePixels } from "./reference-images.js";
import { t } from "./i18n.js";

import { MAX_REFERENCES, newImageCard, preciseInput, planReferences, supportsOutfitPreference } from "./reference-session.js";
const TYPES = { character: "Character", style: "Style", "character&style": "Character & Style", outfit: "Outfit" };

export function createPreciseReferenceController({ showToast, getContext, onChange }) {
  let cards = [];
  const $ = id => document.getElementById(id);
  const getPlan = () => planReferences(cards, getContext());
  const getCapacity = () => MAX_REFERENCES - cards.length;

  function bind() {
    const panel = $("preciseReferencePanel");
    const input = $("preciseReferenceInput");
    $("addPreciseReferenceButton").onclick = () => input.click();
    input.onchange = () => {
      const files = Array.from(input.files);
      input.value = "";
      void addFiles(files, "file-picker");
    };
    for (const name of ["dragenter", "dragover", "dragleave", "drop"]) {
      panel.addEventListener(name, event => {
        if (!hasFileTransfer(event.dataTransfer)) return;
        event.preventDefault();
        event.stopPropagation();
        panel.classList.toggle("is-over", name === "dragenter" || name === "dragover");
        if (name === "drop") void addFiles(getImageFilesFromTransfer(event.dataTransfer), "drag-and-drop");
      });
    }
    panel.addEventListener("paste", event => {
      const files = getImageFilesFromTransfer(event.clipboardData).filter(file => file.type.startsWith("image/"));
      if (!files.length) return;
      event.preventDefault();
      event.stopPropagation();
      void addFiles(files, "clipboard");
    });
    const list = $("preciseReferenceList");
    list.addEventListener("load", event => {
      if (event.target.tagName !== "IMG") return;
      const article = event.target.closest("article");
      const card = cards.find(item => item.id === article?.dataset.cardId);
      if (card?.original) showDimensions(article, card, event.target.naturalWidth, event.target.naturalHeight);
    }, true);
    list.addEventListener("input", handleField);
    list.addEventListener("change", handleField);
    list.addEventListener("click", handleClick);
    document.addEventListener("chaessi:language-change", render);
    createReferenceLibraryUI({
      container: $("referenceLibraryTools"),
      listCards: () => cards.map(card => ({ id: card.id, label: card.fileName })),
      capture, restore, showToast,
    });
    render();
  }

  async function addFiles(files, source) {
    if (!files.length) return;
    try {
      const items = await inspectImageFiles(files, { source, createPreview: false });
      addIntakeItems(items);
    } catch (error) { showToast(error.message, true); }
  }

  function addIntakeItems(items) {
    if (!items.length) return;
    const settings = items.map(newImageCard);
    if (settings.length > getCapacity()) throw new Error(t("Up to {n} reference cards can be registered.", { n: MAX_REFERENCES }));
    cards.push(...settings.map(createCard));
    render();
    $("preciseReferencePanel").closest("details").open = true;
  }

  // These are explicit library operations. No prompt snapshot includes a reference card.
  function capture(id) {
    const selection = id ? cards.filter(card => card.id === id) : cards;
    return { cards: selection.map(({ id, previewUrl, ...settings }) => structuredClone(settings)) };
  }

  function restore(snapshot, scope) {
    const incoming = snapshot.cards;
    if (incoming.length + (scope === "single" ? cards.length : 0) > MAX_REFERENCES) {
      throw new Error(t("Up to {n} reference cards can be registered.", { n: MAX_REFERENCES }));
    }
    const replacements = incoming.map(createCard);
    if (scope === "single") cards.push(...replacements);
    else {
      for (const card of cards) releasePreview(card);
      cards = replacements;
    }
    render();
    $("preciseReferencePanel").closest("details").open = true;
  }

  function handleField(event) {
    const target = event.target;
    const field = target.dataset.referenceField;
    if (!field) return;
    const card = cards.find(item => item.id === target.closest("article")?.dataset.cardId);
    if (!card) return;
    if (target.type === "checkbox" || target.tagName === "SELECT") {
      if (event.type !== "change") return;
      if (field === "type") {
        card.type = target.value;
        card.preferSameOutfit = card.type === "character&style";
      } else card[field] = target.checked;
      render();
      return;
    }
    if (!Number.isFinite(target.valueAsNumber) || !target.validity.valid) {
      if (event.type === "change") target.value = String(card[field]);
      return;
    }
    card[field] = target.valueAsNumber;
    for (const peer of target.closest("label").querySelectorAll("input")) {
      if (peer !== target) peer.value = String(card[field]);
    }
    updateSummary();
  }

  function handleClick(event) {
    const action = event.target.closest("[data-reference-action]")?.dataset.referenceAction;
    if (!action) return;
    const card = cards.find(item => item.id === event.target.closest("article")?.dataset.cardId);
    if (!card) return;
    const index = cards.indexOf(card);
    if (action === "remove") {
      releasePreview(card);
      cards.splice(index, 1);
    } else {
      const other = cards[index + (action === "up" ? -1 : 1)];
      if (!other) return;
      const otherIndex = cards.indexOf(other);
      [cards[index], cards[otherIndex]] = [other, card];
    }
    render();
  }

  async function getGenerateRequest() {
    const plan = getPlan();
    if (!plan.canGenerate) throw new Error(t("Choose a supported V5 model and mode."));
    // Snapshot card settings and order before preparing any image asynchronously.
    const body = {};
    const references = plan.precise.map(card => ({ ...card }));
    if (references.length) {
      body.precise_references = [];
      for (const card of references) {
        const image = await referencePixels(card.original, { maxBytes: 16 * 1024 * 1024, crop: v5ReferenceCrop });
        const original = image.originalPng ?? new Uint8Array(await card.original.arrayBuffer()).toBase64();
        body.precise_references.push(preciseInput(card, image, original));
      }
    }
    return body;
  }

  function updateSummary() {
    const context = getContext();
    const plan = getPlan();
    const count = plan.precise.length;
    $("preciseReferenceCount").textContent = t("{applied} ready / {total} registered", { applied: count, total: cards.length });
    $("preciseReferenceCost").textContent = plan.fee
      ? t("Reference fee {n} Anlas per image", { n: plan.fee }) : t("No additional reference cost.");
    const messages = [];
    if (!plan.preciseAvailable) {
      messages.push(context.model === NOVELAI_V5_FULL_MODEL && context.mode === "inpaint"
        ? "V5 Inpaint ignores Precise Reference. Your cards are kept."
        : context.model === NOVELAI_V5_FULL_MODEL && context.effort === "high" && context.mode === "text-to-image"
          ? "Precise Reference transmission is unavailable in this build. Your cards are kept."
          : "Precise Reference is held for this model or mode.");
    }
    $("preciseReferenceWarning").replaceChildren(...messages.map(message => {
      const row = document.createElement("div"); row.textContent = t(message); return row;
    }));
    $("preciseReferenceWarning").hidden = messages.length === 0;
    onChange?.(plan);
  }

  function render() {
    $("preciseReferenceEmpty").hidden = cards.length > 0;
    const list = $("preciseReferenceList");
    const focused = list.contains(document.activeElement) ? document.activeElement : null;
    const focusedId = focused?.closest("article")?.dataset.cardId;
    list.innerHTML = cards.map((card, index) => cardHtml(card, index, cards.length)).join("");
    for (const [index, article] of [...list.querySelectorAll("article")].entries()) {
      const card = cards[index];
      if (card.id === focusedId) {
        const controls = article.querySelectorAll("button, input, select");
        const next = [...controls].find(element => element.type === focused.type &&
          element.dataset.referenceAction === focused.dataset.referenceAction &&
          element.dataset.referenceField === focused.dataset.referenceField);
        next?.focus({ preventScroll: true });
      }
    }
    updateSummary();
  }

  function showDimensions(article, card, width, height) {
    if (!width || !height) return;
    const output = article.querySelector("[data-reference-dimensions]");
    const crop = getPlan().preciseAvailable ? v5ReferenceCrop(width, height) : null;
    output.textContent = crop && !crop.unchanged
      ? t("{width} × {height} · center crop {w} × {h}", { width, height, w: crop.width, h: crop.height })
      : `${width} × ${height}`;
  }

  return { bind, addIntakeItems, getCapacity, getGenerateRequest, getPlan, refreshWarnings: render };
}

function createCard(settings) {
  const { original, thumbnail } = settings;
  const preview = original || thumbnail;
  return { ...settings, id: crypto.randomUUID(),
    fileName: settings.fileName || original?.name || "reference", previewUrl: preview ? URL.createObjectURL(preview) : "" };
}

function releasePreview(card) {
  if (card.previewUrl) URL.revokeObjectURL(card.previewUrl);
}

function cardHtml(card, index, total) {
  const fields = preciseFields(card);
  const preview = `<img alt="" src="${card.previewUrl}">`;
  return `<article class="precise-reference-card" data-card-id="${card.id}" data-enabled="${card.enabled}">
    ${preview}
    <div class="precise-reference-fields">
      <div class="section-row">
        <strong data-no-i18n>${escapeHtml(card.fileName)}</strong>
        ${check("enabled", "Enabled", card.enabled)}
      </div>
      <small data-reference-dimensions></small>
      ${fields}
      <div class="actions reference-card-actions">
        <button type="button" data-reference-action="up" ${index === 0 ? "disabled" : ""}>Up</button>
        <button type="button" data-reference-action="down" ${index + 1 === total ? "disabled" : ""}>Down</button>
        <button type="button" class="danger" data-reference-action="remove">Remove</button>
      </div>
    </div>
  </article>`;
}

function preciseFields(card) {
  const types = Object.entries(TYPES);
  const options = types.map(([type, label]) =>
    `<option value="${type}" ${card.type === type ? "selected" : ""}>${escapeHtml(label)}</option>`);
  let extra = "";
  if (supportsOutfitPreference(card.type)) extra = check("preferSameOutfit", "Prefer same outfit", card.preferSameOutfit);
  return `<label>Type<select data-reference-field="type">${options.join("")}</select></label>
    ${numeric(card, "strength", "Strength", 5, true, 0.05)}
    ${numeric(card, "fidelity", "Fidelity", 1, false, 0.05)}
    ${extra}`;
}

function numeric(card, field, label, max, freeNumber = false, step = 0.01) {
  const value = Number(card[field] ?? 1);
  const attrs = `data-reference-field="${field}" value="${value}"`;
  return `<label class="precise-reference-number"><span>${label}</span>
    <input type="range" min="0" max="${max}" step="${step}" aria-label="${label}" ${attrs}>
    <input type="number" aria-label="${label}" step="any" ${freeNumber ? "" : `min="0" max="${max}"`} ${attrs}>
  </label>`;
}

function check(field, label, checked) {
  return `<label class="inline"><input type="checkbox" data-reference-field="${field}" ${checked ? "checked" : ""}> ${label}</label>`;
}

function escapeHtml(value) {
  return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}
