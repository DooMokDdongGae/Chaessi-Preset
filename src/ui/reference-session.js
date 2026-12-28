import { isV5Model, NOVELAI_V5_CURATED_MODEL, NOVELAI_V5_FULL_MODEL } from "../state/model-profiles.js";

export const MAX_REFERENCES = 16;

export function supportsOutfitPreference(type) {
  return type === "character" || type === "character&style";
}

// Editing and saved order survive mode changes. Only active cards incur a fee.
export function planReferences(cards, { model, mode, effort, capabilities = {} }) {
  const text = mode === "text-to-image";
  const curated = model === NOVELAI_V5_CURATED_MODEL;
  const canGenerate = isV5Model(model) && (effort === "high" || (!curated && effort === "medium")) &&
    (text || mode === "image-to-image" || (!curated && mode === "inpaint"));
  const preciseAvailable = canGenerate && capabilities.v5HighPrecise === true && effort === "high" &&
    ((model === NOVELAI_V5_FULL_MODEL && text) || curated);
  const enabled = cards.filter(card => card.enabled);
  const precise = preciseAvailable ? enabled.filter(card => card.kind === "precise") : [];
  return { preciseAvailable, precise, held: enabled.length - precise.length, fee: precise.length * 5, canGenerate };
}

export function newImageCard(item) {
  return {
    kind: "precise", type: "character&style", strength: 1, fidelity: 1, preferSameOutfit: true,
    enabled: true, fileName: item.fileName, original: item.file,
  };
}

export function preciseInput(card, image, originalPng) {
  return {
    id: card.id, enabled: true, type: card.type, strength: card.strength, fidelity: card.fidelity ?? 1,
    ...(supportsOutfitPreference(card.type) ? { prefer_same_outfit: card.preferSameOutfit } : {}),
    image_base64: image.base64,
    ...(originalPng ? { original_image_base64: originalPng } : {}),
    source_info: { file_name: card.fileName, original_width: image.originalWidth, original_height: image.originalHeight,
      transmitted_width: image.width, transmitted_height: image.height },
  };
}
