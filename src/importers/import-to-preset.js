import { createDefaultPreset } from "../state/preset-schema.js";
import { DEFAULT_PARAMS } from "../state/defaults.js";
import { getModelProfile, isSupportedModel, NOVELAI_V5_CURATED_MODEL } from "../state/model-profiles.js";
import { syncActiveModelState } from "../state/model-state.js";
import { switchPresetEffort } from "../state/effort-state.js";

const DEFAULT_APPLY_OPTIONS = {
  applyBasePrompt: false,
  applyUndesired: false,
  applyCharacters: false,
  applyParams: false,
};

export function applyImportToPreset(currentPreset, parsedImport, options = {}) {
  if (!parsedImport?.ok || !parsedImport.parsed) {
    throw importerError(400, "invalid_import_result", "A valid parsed import result is required.");
  }

  const applyOptions = {
    ...DEFAULT_APPLY_OPTIONS,
    ...options,
  };
  const warnings = [];
  const parsed = parsedImport.parsed;
  if ((currentPreset && !isSupportedModel(currentPreset.params?.model)) ||
      ((applyOptions.applyParams || parsed.params?.model !== undefined) && !isSupportedModel(parsed.params?.model))) {
    throw importerError(400, "unsupported_model", "Import requires a supported V5 model.");
  }
  if (parsed.params?.model === NOVELAI_V5_CURATED_MODEL && (parsed.params.effort ?? "high") !== "high") {
    throw importerError(400, "unsupported_effort", "V5 Curated requires High.");
  }
  if (applyOptions.applyCharacters && parsed.characters?.length > getModelProfile(parsed.params?.model ?? currentPreset?.params?.model ?? DEFAULT_PARAMS.model).maxCharacters) {
    throw importerError(400, "character_limit", "Too many character slots for the selected model.");
  }
  let nextPreset = currentPreset ? structuredClone(currentPreset) : createDefaultPreset();
  if (applyOptions.applyParams && nextPreset.params.model === "nai-diffusion-5-full" && parsed.params?.model === "nai-diffusion-5-full" && ["high", "medium"].includes(parsed.params.effort)) nextPreset = switchPresetEffort(nextPreset, parsed.params.effort);

  if (applyOptions.applyBasePrompt) {
    nextPreset.prompt_parts.base = String(parsed.base_prompt ?? "");
  }
  if (applyOptions.applyUndesired) {
    nextPreset.prompt_parts.undesired = String(parsed.undesired ?? "");
  }
  if (applyOptions.applyCharacters) {
    nextPreset.prompt_parts.characters = Array.isArray(parsed.characters)
      ? parsed.characters.map((character, index) => ({
          id: character.id || `imported_character_${index + 1}`,
          name: character.name || `Imported Character ${index + 1}`,
          enabled: character.enabled !== false,
          prompt: String(character.prompt || ""),
          undesired: String(character.undesired || ""),
          centers: Array.isArray(character.centers) && character.centers.length
            ? character.centers
            : [{ x: 0.5, y: 0.5 }],
          position_mode: character.position_mode === "custom" ? "custom" : "auto",
        }))
      : [];
  }
  if (applyOptions.applyParams) {
    nextPreset.params = normalizeImportedParams(nextPreset.params, parsed.params);
  }

  nextPreset.sources = {
    ...nextPreset.sources,
    imported_raw_payload: parsed.raw_payload ?? null,
    imported_image_metadata: parsedImport.source_type ?? null,
  };

  const syncedPreset = syncActiveModelState(nextPreset);
  return {
    ok: true,
    preset: syncedPreset,
    applied: {
      base_prompt: Boolean(applyOptions.applyBasePrompt),
      undesired: Boolean(applyOptions.applyUndesired),
      characters: Boolean(applyOptions.applyCharacters),
      params: Boolean(applyOptions.applyParams),
    },
    warnings,
  };
}

function normalizeImportedParams(currentParams, params) {
  const importedModel = params.model;
  const profile = getModelProfile(importedModel);
  const output = {
    ...DEFAULT_PARAMS,
    ...profile.defaults,
    ...(currentParams ?? {}),
    model: importedModel,
  };

  for (const key of new Set([...Object.keys(DEFAULT_PARAMS), ...Object.keys(profile.defaults)])) {
    if (params[key] !== undefined) output[key] = params[key];
  }
  if (importedModel === NOVELAI_V5_CURATED_MODEL) output.effort = "high";
  return output;
}

function importerError(statusCode, type, publicMessage, details = "") {
  const error = new Error(publicMessage);
  error.statusCode = statusCode;
  error.type = type;
  error.publicMessage = publicMessage;
  error.details = details;
  return error;
}
