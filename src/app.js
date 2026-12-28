import { renumberCharacters, sanitizeCharacters, sanitizePresetSnapshot, clampUnit, withHistoryParams } from "./state/editor-state.js";
import { protectWindowClose } from "./ui/window-close-guard.js";
import { deleteJson, getJson, postForm, postImage, postJson } from "./api/client.js";
import { createCameraInputController } from './ui/camera-input-controller.js';
import { createGenerationModeController } from "./ui/generation-mode-controller.js";
import { createBackgroundLockController } from "./ui/background-lock-controller.js";
import { confirmAction } from "./ui/confirmation.js";
import { installComposite } from "./ui/composite-editor.js";
import { createImageToolsController, getImageToolLabel } from "./ui/image-tools-controller.js";
import { installGenerationCost } from "./ui/generation-cost.js";
import { createPreciseReferenceController } from "./ui/precise-reference-controller.js";
import { createImageIntakeController } from "./ui/image-intake-controller.js";
import { createLatestRequestGuard } from "./ui/latest-request.js";
import { createPagedListController } from "./ui/paged-list.js";
import { createHistorySelectionController } from "./ui/history-selection.js";
import { createCharacterPositionPad } from "./ui/character-position-pad.js";
import { createCharacterPresetPreferences } from "./ui/character-preset-preferences.js";
import { createWorkbenchController } from "./ui/workbench-controller.js";
import { insertPresetText } from "./ui/preset-append.js";
import {createResolutionController} from './ui/resolution-controller.js';
import {applyResolutionToDraft} from './state/resolutions.js';
import { installDesktopSettings } from "./ui/desktop-settings.js";
import { installAIConnect } from "./ui/ai-connect.js";
import { bindPromptTools, readLiteral } from "./ui/prompt-tools.js";
import { runAction } from "./actions/ui.js";
import { applySavedPreset, isPromptRecord } from "./state/preset-content.js";
import { assertRawPrompt } from "./state/raw-prompt.js";
import { installLanguageUI, getLanguage, t, formatUIError } from "./ui/i18n.js";
import { createSortControl, sortPresets } from "./ui/preset-sorting.js";
import { confirmDeletion } from "./ui/delete-confirmation.js";
import { createManualReader } from "./ui/manual-reader.js";
import {
  getAdjacentHistoryIdAfterRemoval,
  getHistoryNavigation,
  isHistoryNavigationEditingTarget,
} from "./ui/history-navigation.js";
import {
  getImageFilesFromTransfer,
  hasFileTransfer,
} from "./ui/image-intake.js";
import { loadNovelAiQwenTokenizer } from "./ui/novelai-qwen-tokenizer.js";
import {
  analyzePresetPromptTokens,
  formatPromptTokenCounter,
  getPromptTokenCounterState,
  NOVELAI_V5_CURATED_TOKEN_PROFILE,
  NOVELAI_V5_FULL_TOKEN_PROFILE,
} from "./ui/prompt-token-counter.js";
import { isV5Model, NOVELAI_V5_CURATED_MODEL, getEffectiveParams, getModelProfile, NOVELAI_V5_FULL_MODEL } from "./state/model-profiles.js";
import { switchPresetModel, syncActiveModelState } from "./state/model-state.js";
import { switchPresetEffort } from "./state/effort-state.js";
import { createPromptWorkflow } from "./ui/prompt-workflow.js";
import { createWildcardController } from "./ui/wildcard-controller.js";
import {
  DEFAULT_CHARACTER_PRESET_CATEGORY,
  cloneBuiltInCharacterPresetCategories,
  normalizeCharacterPresetCategoryName,
  sortClothingSubcategories,
} from "./state/character-preset-categories.js";

const $ = (id) => document.getElementById(id);
const builtInCategoryLabels = new Set(cloneBuiltInCharacterPresetCategories().flatMap(category => [category.name, ...category.subcategories]));
function categoryDisplayName(value) { return builtInCategoryLabels.has(value) ? t(value) : value; }
function categoryMarkup(value) { return `<span data-no-i18n ${builtInCategoryLabels.has(value) ? `data-category-label="${escapeHtml(value)}"` : ''}>${escapeHtml(categoryDisplayName(value))}</span>`; }
function categoryOption(value) { return `<option data-no-i18n ${builtInCategoryLabels.has(value) ? `data-category-label="${escapeHtml(value)}"` : ''} value="${escapeHtml(value)}">${escapeHtml(categoryDisplayName(value))}</option>`; }
let rawJsonImportTimer = null;
let generationModeController = null;
let backgroundLockController = null;
let preciseReferenceController = null;
let referenceCapabilities = {};
let imageIntakeController = null;
let characterPositionPadController = null;
let workbenchController = null;
let promptTokenizer = null;
let promptTokenCounterTimer = null;
let promptTokenizerError = null;
let promptTokenizerInitialized = false;
let lastAccountUsageRefreshAt = 0;
let pendingImageViewerCloseEvents = 0;
const ACCOUNT_USAGE_FOCUS_REFRESH_MS = 60_000;
const historyPages = createPagedListController(50);
const characterPresetNavigation = new Map();
let initialCharacterPresetSort = "name-asc";
let renderedCharacterPresetNavigation = null;
const characterPresetListGuard = createLatestRequestGuard();
const characterPresetPreferences = createCharacterPresetPreferences();
const historyViewGuard = createLatestRequestGuard();
const historySelection = createHistorySelectionController();
const state = {
  currentPreset: null,
  importResult: null,
  lastImportedSource: "",
  lastGeneratedImage: "",
  lastGenerationResponse: null,
  imageViewerContext: null,
  presets: [],
  generations: [],
  selectedHistoryGenerationId: "",
  historyLoadingGenerationId: "",
  characterPresets: [],
  characterPresetCategories: cloneBuiltInCharacterPresetCategories(),
  characterUiState: [],
  characterPresetContextType: "slot",
  characterPresetContextIndex: null,
  presetSaveForceNew: false,
  presetThumbnailBlob: null,
  presetThumbnailPreviewUrl: "",
  characterThumbnailBlob: null,
  characterThumbnailPreviewUrl: "",
  characterThumbnailCleared: false,
  imageImportPreviewUrl: "",
  selectedDialogCharacterPresetId: "",
  dialogCharacterCategoryFilter: "",
  dialogCharacterSubCategoryFilter: "",
  basePresetCategoryFilter: { category: "", subCategory: "" },
  characterPresetSearches: {},
  modeByModel: {},
  selectedCharacterPositionIndex: 0,
  useFreshModeDefaults: true,
};
const promptWorkflow = createPromptWorkflow();
const promptOnlyIds = new Set();
let imageToolsController;
let generationCostController;
let resolutionController;
let cameraInputController;

const fields = {
  model: $("paramModel"),
  effort: $("paramEffort"),
  dataset: $("paramDataset"),
  presetName: $("presetName"),
  basePrompt: $("basePrompt"),
  undesiredPrompt: $("undesiredPrompt"),
  charactersJson: $("charactersJson"),
  width: $("paramWidth"),
  height: $("paramHeight"),
  steps: $("paramSteps"),
  scale: $("paramScale"),
  cfgRescale: $("paramCfgRescale"),
  sampler: $("paramSampler"),
  seed: $("paramSeed"),
  noiseSchedule: $("paramNoiseSchedule"),
  ucPreset: $("paramUcPreset"),
  qualityPreset: $("paramQualityPreset"),
  transparentBackground: $("paramTransparentBackground"),
};

const importFields = {
  base: $("importBasePrompt"),
  undesired: $("importUndesired"),
  characters: $("importCharactersJson"),
  width: $("importWidth"),
  height: $("importHeight"),
  steps: $("importSteps"),
  scale: $("importScale"),
  cfgRescale: $("importCfgRescale"),
  sampler: $("importSampler"),
  seed: $("importSeed"),
  noiseSchedule: $("importNoiseSchedule"),
};

const presetCarets = new WeakMap();
document.addEventListener("focusout", ({ target }) => {
  if (!target.matches('#basePrompt, #undesiredPrompt, #characterCards textarea[data-character-field]')) return;
  if (target.selectionStart === target.selectionEnd) {
    presetCarets.set(target, { text: target.value, offset: target.selectionStart });
  } else {
    presetCarets.delete(target);
  }
}, true);

init().catch((error) => showToast(error.message, true));

async function init() {
  workbenchController = createWorkbenchController();
  installLanguageUI();
  installAIConnect(getLanguage);
  installDesktopSettings();
  createManualReader();
  createSortControl('characterPresetSort', document.querySelector('.library-search').parentElement, () => {
    const navigation = getCharacterPresetNavigation();
    const resetScroll = navigation.sort !== $('characterPresetSort').value;
    navigation.sort = $('characterPresetSort').value;
    renderDialogCharacterPresetCards(getFilteredDialogCharacterPresets(), { resetScroll });
  });
  initialCharacterPresetSort = $('characterPresetSort').value;
  const characterTools = document.createElement('div'); characterTools.className = 'preset-library-tools';
  document.querySelector('.library-search').before(characterTools);
  characterTools.append(document.querySelector('.library-search'), $('characterPresetSort').closest('label'));
  const presetTools = document.createElement('div'); presetTools.className = 'preset-library-tools';
  presetTools.innerHTML = '<label>Search presets<input type="search" id="presetSearch" placeholder="Preset name…"></label>';
  $('presetLoadList').before(presetTools);
  createSortControl('mainPresetSort', presetTools, renderPresetLibrary);
  document.addEventListener('chaessi:language-change', () => {
    syncCharacterPresetSaveCategoryOptions(state.characterPresets);
    syncCharacterCategoryFilterOptions(state.characterPresets);
    renderDialogCharacterPresetCards(getFilteredDialogCharacterPresets());
    if ($('characterPresetCategoryManagerDialog').open) renderCharacterPresetCategoryManager();
  });
  $('presetSearch').addEventListener('input', renderPresetLibrary);
  $('paramModel').prepend($('paramModel').querySelector('[value="nai-diffusion-5-full"]'));
  createWildcardController({ showToast });
  $("healthStatus").addEventListener("click", () => $("aboutDialog").showModal());
  $("aboutCloseButton").addEventListener("click", () => $("aboutDialog").close());
  characterPositionPadController = createCharacterPositionPad({
    root: $("characterPositionPadPanel"),
    pad: $("characterPositionPad"),
    markers: $("characterPositionMarkers"),
    warning: $("characterPositionOverlapWarning"),
    selectionLabel: $("characterPositionSelection"),
    resetButton: $("characterPositionResetSelected"),
    onPositionChange: applyCharacterPositionChange,
    onSelect: selectCharacterPosition,
  });
  generationModeController = createGenerationModeController({
    showToast,
    getLatestImagePath: () => state.lastGenerationResponse?.generation?.image_path
      ? toBrowserPath(state.lastGenerationResponse.generation.image_path)
      : "",
    getModel: () => state.currentPreset?.params?.model ?? NOVELAI_V5_FULL_MODEL,
    onMaskChange: () => backgroundLockController?.handleMaskChange(),
    onSourceChange: () => backgroundLockController?.handleSourceChange(),
    onModeChange: () => {
      backgroundLockController?.syncMode();
      resolutionController?.sync();
      preciseReferenceController?.refreshWarnings();
      $("datasetField").hidden = !isV5Model(state.currentPreset?.params?.model) || generationModeController.getMode() === "inpaint";
      // Preserve v3.5.0's fresh Inpaint Guidance; explicit/saved values always win.
      if (state.currentPreset?.params?.model === NOVELAI_V5_FULL_MODEL && state.useFreshModeDefaults && !state.currentPreset.metadata?.id) {
        state.currentPreset.params.scale = generationModeController.getMode() === "inpaint" ? 5 : getModelProfile(NOVELAI_V5_FULL_MODEL).defaults.scale;
        fields.scale.value = state.currentPreset.params.scale;
      }
    },
  });
  generationModeController.bind();
  backgroundLockController = createBackgroundLockController({
    modeController: generationModeController,
    showToast,
    confirmAction,
    confirmDeletion,
    getGenerations: () => state.generations,
    loadHistory: () => loadHistory(false),
    generate: generateImage,
    getLatestGenerationId: () => state.lastGenerationResponse?.generation?.id || null,
    viewGeneration: (id) => viewHistoryGeneration(id),
    getSeedText: () => fields.seed.value,
    getCostText: () => $("generationCostEstimate")?.textContent || "",
  });
  backgroundLockController.bind();
  generationCostController = installGenerationCost({ getPreset: () => state.currentPreset, getMode: () => generationModeController.getMode(),
    getReferencePlan: () => preciseReferenceController?.getPlan() });
  resolutionController = createResolutionController({
    getMode: () => generationModeController.getMode(),
    onChange: (width, height) => {
      state.currentPreset = applyResolutionToDraft(state.currentPreset, width, height);
      renderCharacterPositionPad();
      updateCurrentSummary();
      generationCostController.render();
    },
  });
  imageToolsController = createImageToolsController({
    getLatest: () => state.lastGenerationResponse?.generation?.id ? { id: state.lastGenerationResponse.generation.id, url: state.lastGeneratedImage } : null,
    getViewed: () => state.imageViewerContext?.imagePath ? { id: state.imageViewerContext.id || null, url: state.imageViewerContext.imagePath } : null,
    getPreset: () => { syncPresetFromForm(); return structuredClone(state.currentPreset); },
    showToast,
    onUseSource: async (url, mode) => { await generationModeController.loadSourceFromUrl(url, 'image-tool-result.png'); generationModeController.setMode(mode); closeImageViewer(); workbenchController.showWorkbench(); },
    onSaved: async (response) => {
      const summary = { mode: 'image-tool', action: response.operation.tool, image_tool: response.operation.tool, ...response.operation.actual_output_size };
      state.lastGeneratedImage = toBrowserPath(response.generation.image_path);
      state.lastGenerationResponse = { generation: response.generation, summary };
      $('generatedImage').src = state.lastGeneratedImage;
      $('latestResultActions').hidden = false;
      $('generationSummary').innerHTML = renderGenerationSummary(state.lastGenerationResponse);
      updateCurrentSummary();
      await loadHistory(false);
      if(response.operation.estimated_cost?.kind!=='local')await refreshAccountUsage();
    },
  });
  installComposite({
    generation: generationModeController, tools: imageToolsController,
    modes: () => getModelProfile(state.currentPreset.params.model).modes,
    history: async () => { await loadHistory(false); return state.generations; },
    showWorkbench: () => workbenchController.showWorkbench(),
  });
  $('openInpaintComposition').onclick=()=>{try{const source=generationModeController.getCompositionSource();void imageToolsController.openComposition(source);}catch(error){showToast(error.message,true);}};
  preciseReferenceController = createPreciseReferenceController({
    showToast,
    getContext: () => ({
      model: state.currentPreset?.params.model || NOVELAI_V5_FULL_MODEL,
      effort: state.currentPreset?.params.effort || "high",
      mode: generationModeController.getMode(),
      capabilities: referenceCapabilities,
    }),
    onChange: plan => {
      $("generateButton").disabled = !state.currentPreset || state.generationBusy || !plan.canGenerate || state.currentPreset.params.effort === "unknown";
      generationCostController.render();
    },
  });
  preciseReferenceController.bind();
  imageIntakeController = createImageIntakeController({
    showToast,
    inspectMetadata: async (file) => (await postImage("/api/import/image", file)).import_result,
    routeToSource: async (item, mode) => {
      await generationModeController.loadSourceItem(item, mode);
      $("importWorkspaceDialog").close();
      workbenchController.showWorkbench(); workbenchController.selectPane("result");
    },
    routeToReferences: async (items) => {
      await preciseReferenceController.addIntakeItems(items);
      $("importWorkspaceDialog").close();
      workbenchController.showWorkbench(); workbenchController.selectPane("result");
    },
    applyMetadata: applyIntakeMetadata,
    getReferenceCapacity: () => preciseReferenceController.getCapacity(),
  });
  imageIntakeController.bind();
  bindActions();
  $("rawPrompt").addEventListener("change", () => schedulePromptTokenCounterUpdate(0));
  bindImageIntake();
  const health = await refreshHealth();
  await refreshTokenStatus();
  await refreshAccountUsage(health.accountRefreshOnStartup);
  await loadCharacterPresetCategories();
  const defaultResponse = await getJson("/api/preset/default");
  state.currentPreset = defaultResponse.preset;
  promptWorkflow.markSaved(state.currentPreset);
  renderPresetForm();
  void initializePromptTokenCounters();
  updateCurrentSummary();
  cameraInputController = createCameraInputController({
    getPreset: () => { syncPresetFromForm(); return structuredClone(state.currentPreset); },
    applyPreset: async preset => {
      syncPresetFromForm(); promptWorkflow.checkpoint(state.currentPreset);
      state.currentPreset = sanitizePresetSnapshot(preset); state.characterUiState = [];
      state.useFreshModeDefaults = false; renderPresetForm(); updateCurrentSummary();
    },
    importMetadata: async metadata => {
      syncPresetFromForm(); promptWorkflow.checkpoint(state.currentPreset);
      const response = await postJson('/api/import/apply', {current_preset: state.currentPreset, import_result: metadata,
        options: {applyBasePrompt:true,applyUndesired:true,applyCharacters:true,applyParams:true}});
      state.currentPreset = response.preset; state.characterUiState = []; state.useFreshModeDefaults = false;
      renderPresetForm(); updateCurrentSummary();
    },
    getMode: () => generationModeController.getMode(),
    setTextMode: () => generationModeController.setMode('text-to-image'), showToast,
  });
  for (const [action, label] of [['camera-new','New absolute camera'],['camera-resume','Resume v3.8.2 camera']]) {
    const button = document.createElement('button'); button.type='button'; button.dataset.viewerReuse=action; button.textContent=label;
    $('viewerReuseActions').append(button);
  }
  const latestCamera = document.createElement('button'); latestCamera.type='button'; latestCamera.id='cameraInputLatest'; latestCamera.textContent='New absolute camera';
  latestCamera.onclick=async()=>{try{const id=state.lastGenerationResponse?.generation?.id;if(id)await cameraInputController.fromHistory((await getJson(`/api/generations/${encodeURIComponent(id)}`)).generation);}catch(error){showToast(error.message,true);}};
  $('latestResultActions').append(latestCamera);
}

function bindActions() {
  $("openImageIntakeButton").addEventListener("click", chooseImageForImport);
  $("importImageButton").addEventListener("click", chooseImageForImport);
  $("imageInput").addEventListener("change", importImage);
  $("importRawButton").addEventListener("click", importRawJson);
  $("rawJsonInput").addEventListener("input", scheduleRawJsonAutoImport);
  $("pushTextBaseButton").addEventListener("click", () => pushPlainText("base"));
  $("pushTextUndesiredButton").addEventListener("click", () => pushPlainText("undesired"));
  $("applyImportButton").addEventListener("click", applyImport);
  $("savePresetButton").addEventListener("click", () => openPresetSaveDialog(false));
  $("saveAsPresetButton").addEventListener("click", () => openPresetSaveDialog(true));
  $("restoreSavedPresetButton").addEventListener("click", () => {
    syncPresetFromForm(); promptWorkflow.checkpoint(state.currentPreset);
    state.currentPreset = promptWorkflow.saved(); state.characterUiState = []; renderPresetForm();
    state.useFreshModeDefaults = !state.currentPreset.metadata?.id;
  });
  $("previousWorkbenchButton").addEventListener("click", () => {
    syncPresetFromForm(); state.currentPreset = promptWorkflow.swapPrevious(state.currentPreset);
    state.useFreshModeDefaults = false;
    state.characterUiState = []; renderPresetForm();
  });
  $("presetRevisionsButton").addEventListener("click", () => openPresetRevisions().catch(error => showToast(error.message, true)));
  $("openPresetLoadButton").addEventListener("click", openPresetLoadDialog);
  $("confirmSavePresetButton").addEventListener("click", confirmPresetSave);
  $("presetUseCurrentImageButton").addEventListener("click", useCurrentImageAsPresetThumbnail);
  $("presetChooseThumbnailButton").addEventListener("click", () => $("presetThumbnailInput").click());
  $("presetClearThumbnailButton").addEventListener("click", clearPresetThumbnail);
  $("presetThumbnailInput").addEventListener("change", setPresetThumbnailFromFile);
  $("saveBasePromptButton").addEventListener("click", () => saveSectionPreset("base"));
  $("loadBasePromptListButton").addEventListener("click", () => loadSectionList("base"));
  $("applyBasePromptPresetButton").addEventListener("click", () => applySectionPreset("base"));
  $("deleteBasePromptPresetButton").addEventListener("click", () => deleteSectionPreset("base"));
  $("saveUndesiredButton").addEventListener("click", () => saveSectionPreset("undesired"));
  $("loadUndesiredListButton").addEventListener("click", () => loadSectionList("undesired"));
  $("applyUndesiredPresetButton").addEventListener("click", () => applySectionPreset("undesired"));
  $("deleteUndesiredPresetButton").addEventListener("click", () => deleteSectionPreset("undesired"));
  $("saveParamsButton").addEventListener("click", () => saveSectionPreset("params"));
  $("loadParamsListButton").addEventListener("click", () => loadSectionList("params"));
  $("applyParamsPresetButton").addEventListener("click", () => applySectionPreset("params"));
  $("deleteParamsPresetButton").addEventListener("click", () => deleteSectionPreset("params"));
  $("saveCharacterButton").addEventListener("click", saveCharacterSlot);
  $("loadCharacterListButton").addEventListener("click", loadCharacterList);
  $("applyCharacterPresetButton").addEventListener("click", applyCharacterPreset);
  $("deleteCharacterPresetButton").addEventListener("click", deleteCharacterPreset);
  bindPromptTools({
    withButton,
    current() { syncPresetFromForm(); return structuredClone(state.currentPreset); },
    commit(parts) {
      promptWorkflow.checkpoint(state.currentPreset);
      state.currentPreset.prompt_parts = parts;
      renderPresetForm();
    },
  });
  $("basePromptPresetButton").addEventListener("click", openBasePromptPresetDialog);
  $("dialogSaveCharacterPresetButton").addEventListener("click", saveCharacterSlotFromDialog);
  $("dialogSaveAsCharacterPresetButton").addEventListener("click", saveCharacterSlotAsFromDialog);
  $("dialogRefreshCharacterPresetButton").addEventListener("click", () => loadCharacterList({ dialog: true }));
  $("dialogApplyCharacterPresetButton").addEventListener("click", () => applyCharacterPreset({ dialog: true }));
  $("dialogAddCharacterPresetButton").addEventListener("click", () => addCharacterPresetToTarget().catch(error => showToast(error.message, true)));
  $("dialogDeleteCharacterPresetButton").addEventListener("click", () => deleteCharacterPreset({ dialog: true }));
  $("dialogCharacterPresetCards").addEventListener("click", handleDialogCharacterPresetClick);
  $("characterPresetDialog").addEventListener("click", rememberCharacterPresetScroll, true);
  $("characterPresetDialog").addEventListener("cancel", rememberCharacterPresetScroll);
  $("characterPresetDialog").addEventListener("click", (event) => {
    if (event.target.closest('[data-library-tab="browse"]')) restoreCharacterPresetScroll();
  });
  $("dialogCharacterPresetLoadMoreButton").addEventListener("click", loadMoreDialogCharacterPresets);
  $("dialogCharacterPresetShowAllButton").addEventListener("click", () => {
    getCharacterPresetNavigation().pages.showAll();
    renderDialogCharacterPresetCards();
  });
  $("characterPresetSearch").addEventListener("input", () => {
    state.characterPresetSearches[state.characterPresetContextType === "base" ? "base" : state.characterPresetContextIndex] = $("characterPresetSearch").value;
    renderDialogCharacterPresetCards(getFilteredDialogCharacterPresets(), { resetScroll: true });
  });
  for (const id of ["historySearch", "historyModelFilter", "historyModeFilter"]) {
    $(id).addEventListener("input", () => {
      historyPages.reset(getFilteredHistory());
      renderHistoryList();
    });
  }
  $("viewerReuseActions").addEventListener("click", async event => {
    const action = event.target.dataset.viewerReuse;
    const id = state.imageViewerContext?.kind === "history" ? state.imageViewerContext.id : "";
    if (!action || !id) return;
    try {
      if (action === 'camera-new' || action === 'camera-resume') {
        const record = (await getJson(`/api/generations/${encodeURIComponent(id)}`)).generation;
        closeImageViewer(); workbenchController.showWorkbench();
        await cameraInputController.fromHistory(record, action === 'camera-resume'); return;
      }
      if (action === "preset") await applyGenerationPreset(id);
      if (action === "seed") await applyGenerationSeed(id);
      if (action === "params") await applyGenerationParams(id);
      if (action === "preview") {
        const stored = (await getJson(`/api/generations/${encodeURIComponent(id)}`)).generation;
        const imagePath = stored.output?.image_filename || stored.image_path;
        state.lastGenerationResponse = { generation: { id, image_path: imagePath }, summary: stored.generation };
        state.lastGeneratedImage = toBrowserPath(imagePath);
        $("generatedImage").src = state.lastGeneratedImage;
        $("latestResultActions").hidden = false;
        $("generationSummary").innerHTML = renderGenerationSummary(state.lastGenerationResponse);
        showResolvedGenerationPrompt(stored.internal_preset);
        setSummary($("generateStatus"), "History image shown. Prompt edits unchanged.", true);
        updateCurrentSummary();
      }
      if (action === "source") {
        const item = state.generations.find(item => item.id === id);
        await generationModeController.loadSourceFromUrl(toBrowserPath(item.image_path), `${id}.png`);
        document.querySelector('[data-generation-mode="image-to-image"]')?.click();
      }
      closeImageViewer(); workbenchController.showWorkbench();
      workbenchController.selectPane(action === "source" || action === "preview" ? "result" : "edit");
    } catch (error) { showToast(error.message, true); }
  });
  $("manageCharacterPresetCategoriesButton").addEventListener("click", openCharacterPresetCategoryManager);
  $("categoryManagerParentCategorySelect").addEventListener("change", renderCategoryManagerSubcategories);
  $("categoryManagerAddCategoryButton").addEventListener("click", addManagedCharacterPresetCategory);
  $("categoryManagerAddSubCategoryButton").addEventListener("click", addManagedCharacterPresetSubcategory);
  $("dialogCharacterCategoryFilter").addEventListener("change", () => {
    state.dialogCharacterCategoryFilter = $("dialogCharacterCategoryFilter").value;
    if (!getCharacterPresetSubcategories(state.dialogCharacterCategoryFilter).length) state.dialogCharacterSubCategoryFilter = "";
    syncCharacterSubCategoryFilter();
    rememberCharacterPresetCategoryFilter();
    const filtered = getFilteredDialogCharacterPresets();
    if (state.selectedDialogCharacterPresetId && !filtered.some((item) => item.id === state.selectedDialogCharacterPresetId)) {
      state.selectedDialogCharacterPresetId = "";
    }
    renderDialogCharacterPresetCards(getFilteredDialogCharacterPresets(), { resetScroll: true });
  });
  $("dialogCharacterSubCategoryFilter").addEventListener("change", () => {
    state.dialogCharacterSubCategoryFilter = $("dialogCharacterSubCategoryFilter").value;
    rememberCharacterPresetCategoryFilter();
    const filtered = getFilteredDialogCharacterPresets();
    if (state.selectedDialogCharacterPresetId && !filtered.some((item) => item.id === state.selectedDialogCharacterPresetId)) {
      state.selectedDialogCharacterPresetId = "";
    }
    renderDialogCharacterPresetCards(filtered, { resetScroll: true });
  });
  $("characterPresetCategoryInput").addEventListener("change", () => syncCharacterSubCategoryInput());
  $("characterUseCurrentImageButton").addEventListener("click", useCurrentImageAsCharacterThumbnail);
  $("characterChooseThumbnailButton").addEventListener("click", () => $("characterThumbnailInput").click());
  $("characterClearThumbnailButton").addEventListener("click", clearCharacterThumbnail);
  $("characterThumbnailInput").addEventListener("change", setCharacterThumbnailFromFile);
  $("addCharacterButton").addEventListener("click", addCharacterCard);
  $("characterCards").addEventListener("pointerdown", handleCharacterCardSelection, true);
  $("characterCards").addEventListener("focusin", handleCharacterCardSelection);
  $("characterCards").addEventListener("change", handleCharacterPositionCommit);
  $("characterPositionMode").addEventListener("change", () => {
    syncPresetFromForm();
    const mode = $("characterPositionMode").value === "custom" ? "custom" : "auto";
    state.currentPreset.prompt_parts.characters = state.currentPreset.prompt_parts.characters.map((character) => ({ ...character, position_mode: mode }));
    renderPresetForm();
  });
  fields.model.addEventListener("change", () => {
    const targetModel = fields.model.value;
    const currentModel = state.currentPreset.params.model;
    fields.model.value = currentModel;
    if (!isV5Model(targetModel)) return;
    syncPresetFromForm();
    promptWorkflow.checkpoint(state.currentPreset);
    state.modeByModel[currentModel] = generationModeController.getMode();
    state.currentPreset = switchPresetModel(state.currentPreset, targetModel);
    renderPresetForm();
    showToast(`Switched to ${getModelProfile(targetModel).label}. Incompatible data remains preserved.`);
  });
  fields.effort.addEventListener("change", () => {
    const effort = fields.effort.value;
    fields.effort.value = state.currentPreset.params.effort || "high";
    syncPresetFromForm(); promptWorkflow.checkpoint(state.currentPreset);
    state.currentPreset = switchPresetEffort(state.currentPreset, effort); renderPresetForm();
  });
  $("generateButton").addEventListener("click", generateImage);
  $("generatedImage").addEventListener("click", () => {
    if (state.lastGenerationResponse) openGenerationViewer(state.lastGenerationResponse);
  });
  $("historyImage").addEventListener("click", () => {
    const imagePath = $("historyImage").getAttribute("src");
    if (imagePath) {
      openImageViewer({
        title: "History Preview",
        imagePath,
        rows: [],
      });
    }
  });
  $("viewLatestButton").addEventListener("click", () => {
    if (state.lastGenerationResponse) openGenerationViewer(state.lastGenerationResponse);
  });
  $("downloadLatestButton").addEventListener("click", () => {
    const generation = state.lastGenerationResponse?.generation;
    if (generation?.image_path) downloadPath(toBrowserPath(generation.image_path), `${generation.id}.png`);
  });
  $("deleteLatestButton").addEventListener("click", deleteLatestGeneration);
  $("imageViewerSaveButton").addEventListener("click", () => {
    const context = state.imageViewerContext;
    if (context?.imagePath) downloadPath(context.imagePath, `${context.id || "generation"}.png`);
  });
  $("imageViewerDeleteButton").addEventListener("click", deleteViewedGeneration);
  $("imageViewerPreviousButton").addEventListener("click", () => navigateHistoryViewer("previous"));
  $("imageViewerNextButton").addEventListener("click", () => navigateHistoryViewer("next"));
  $("imageViewerCloseButton").addEventListener("click", prepareImageViewerClose);
  $("imageViewerDialog").addEventListener("cancel", prepareImageViewerClose);
  $("imageViewerDialog").addEventListener("close", handleImageViewerClosed);
  document.addEventListener("keydown", handleHistoryViewerKeydown);
  $("loadHistoryButton").addEventListener("click", loadHistory);
  $("historyList").addEventListener("click", handleHistoryListClick);
  $("historyLoadMoreButton").addEventListener("click", loadMoreHistory);
  $("historyEnterSelectionButton").addEventListener("click", enterHistorySelectionMode);
  $("historySelectVisibleButton").addEventListener("click", selectDisplayedHistory);
  $("historySelectAllButton").addEventListener("click", () => {
    if (historySelection.snapshot().busy) return;
    historySelection.clear();
    historySelection.selectVisible(getFilteredHistory().map(item => item.id));
    syncHistorySelectionUi();
  });
  $("historySaveSelectedButton").addEventListener("click", saveSelectedHistory);
  $("historySaveRole").addEventListener("change", syncHistorySelectionUi);
  protectWindowClose({ isBusy: () => historySelection.snapshot().busy, isDirty: () => false }, showToast);
  $("historyClearSelectionButton").addEventListener("click", clearHistorySelection);
  $("historyDeleteSelectedButton").addEventListener("click", openHistoryBulkDeleteDialog);
  $("historyCancelSelectionButton").addEventListener("click", cancelHistorySelectionMode);
  $("historyBulkDeleteConfirmButton").addEventListener("click", confirmHistoryBulkDelete);
  $("historyBulkDeleteDialog").addEventListener("cancel", (event) => {
    if (historySelection.snapshot().busy) event.preventDefault();
  });
  $("refreshTokenStatusButton").addEventListener("click", async () => {
    await refreshTokenStatus();
    await refreshAccountUsage();
  });
  $("saveTokenButton").addEventListener("click", saveNovelAiToken);
  $("clearTokenButton").addEventListener("click", clearSavedNovelAiToken);
  window.addEventListener("focus", () => {
    if (!window.desktopPreferences && Date.now() - lastAccountUsageRefreshAt >= ACCOUNT_USAGE_FOCUS_REFRESH_MS) void refreshAccountUsage();
  });

  Object.values(fields).filter((field) => field !== fields.charactersJson && field !== fields.model && field !== fields.effort).forEach((field) => {
    field.addEventListener("input", () => {
      try {
        syncPresetFromForm();
        if (field === fields.scale) state.useFreshModeDefaults = false;
        if (field === fields.width || field === fields.height) renderCharacterPositionPad();
        updateCurrentSummary();
        schedulePromptTokenCounterUpdate();
      } catch {
        // JSON edits are validated when saving or generating.
      }
    });
  });
  fields.charactersJson.addEventListener("change", () => {
    try {
      const characters = parseCharactersJson(fields.charactersJson.value);
      state.currentPreset.prompt_parts.characters = sanitizeCharacters(characters);
      syncCharacterUiStateLength(state.currentPreset.prompt_parts.characters);
      renderCharacterCards(state.currentPreset.prompt_parts.characters);
      renderCharacterPositionPad();
      updateCurrentSummary();
      schedulePromptTokenCounterUpdate();
    } catch (error) {
      showToast(error.message, true);
    }
  });
}

function bindImageIntake() {
  const dropZone = $("dropZone");
  const dragOverlay = $("imageDragOverlay");
  let dragDepth = 0;

  dropZone.addEventListener("click", chooseImageForImport);
  ["dragenter", "dragover"].forEach((eventName) => {
    dropZone.addEventListener(eventName, (event) => {
      if (!hasFileTransfer(event.dataTransfer)) return;
      event.preventDefault();
      event.stopPropagation();
      dropZone.classList.add("is-over");
    });
  });
  ["dragleave", "drop"].forEach((eventName) => {
    dropZone.addEventListener(eventName, (event) => {
      if (!hasFileTransfer(event.dataTransfer)) return;
      event.preventDefault();
      event.stopPropagation();
      dropZone.classList.remove("is-over");
    });
  });
  dropZone.addEventListener("drop", async (event) => {
    event.stopImmediatePropagation();
    await imageIntakeController.openFiles(getImageFilesFromTransfer(event.dataTransfer), "drag-and-drop");
  });

  document.addEventListener("paste", async (event) => {
    const files = getImageFilesFromTransfer(event.clipboardData).filter((file) => file.type.startsWith("image/"));
    if (!files.length) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    await imageIntakeController.openFiles(files, "clipboard");
  });

  document.addEventListener("dragenter", (event) => {
    if (!hasFileTransfer(event.dataTransfer)) return;
    event.preventDefault();
    dragDepth += 1;
    dragOverlay.hidden = false;
  });
  document.addEventListener("dragover", (event) => {
    if (!hasFileTransfer(event.dataTransfer)) return;
    event.preventDefault();
  });
  document.addEventListener("dragleave", (event) => {
    if (!hasFileTransfer(event.dataTransfer)) return;
    dragDepth = Math.max(0, dragDepth - 1);
    if (!dragDepth) dragOverlay.hidden = true;
  });
  document.addEventListener("drop", async (event) => {
    if (!hasFileTransfer(event.dataTransfer)) return;
    event.preventDefault();
    dragDepth = 0;
    dragOverlay.hidden = true;
    await imageIntakeController.openFiles(getImageFilesFromTransfer(event.dataTransfer), "drag-and-drop");
  });
}
async function refreshHealth() {
  const health = await getJson("/api/health");
  referenceCapabilities = health.referenceCapabilities || {};
  preciseReferenceController?.refreshWarnings();
  $("aboutChannel").textContent = t(health.version ? "PUBLIC build" : "Version unavailable");
  $("aboutVersion").textContent = `Chaessi Preset ${health.version || "—"}`;
  return health;
}

async function refreshTokenStatus() {
  const response = await getJson("/api/settings/token-status");
  const token = response.token || {};
  setSummary(
    $("tokenStatus"),
    formatTokenStatus(token),
    Boolean(token.configured),
  );
}

async function refreshAccountUsage(enabled = true) {
  try {
    const response = await generationCostController.refreshAccount(enabled);
    if (!response) return;
    lastAccountUsageRefreshAt = Date.now();
    $("anlasBalanceStatus").textContent = formatAccountMetric("Anlas", response.anlas_balance);
    $("staminaStatus").textContent = formatAccountMetric("V5 Stamina", response.stamina_percent, "%");
    return response;
  } catch {
    lastAccountUsageRefreshAt = Date.now();
    $("anlasBalanceStatus").textContent = "Anlas unavailable";
    $("staminaStatus").textContent = "V5 Stamina unavailable";
    return null;
  }
}

function formatAccountMetric(label, value, suffix = "") {
  if (value === null || value === undefined || value === "") return `${label} —`;
  const number = Number(value);
  if (!Number.isFinite(number)) return `${label} —`;
  const formatted = suffix === "%"
    ? new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }).format(number)
    : new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(number);
  return `${label} ${formatted}${suffix}`;
}

function formatSamplerLabel(value) {
  return ({
    k_euler_ancestral: "Euler Ancestral",
    k_euler: "Euler",
    k_dpmpp_2s_ancestral: "DPM++ 2S Ancestral",
    k_dpmpp_2m_sde: "DPM++ 2M SDE",
    k_dpmpp_2m: "DPM++ 2M",
    k_dpmpp_sde: "DPM++ SDE",
  })[value] || value;
}

async function saveNovelAiToken() {
  const input = $("tokenInput");
  const token = input.value.trim();
  if (!token) return showToast("Paste a NovelAI token first.", true);
  return withButton($("saveTokenButton"), "Saving", async () => {
    await postJson("/api/settings/token", { provider: "novelai", token });
    input.value = "";
    await refreshTokenStatus();
    await refreshAccountUsage();
    showToast("NovelAI token saved.");
  });
}

async function clearSavedNovelAiToken() {
  if (!await confirmDeletion({ name: 'NovelAI Token', impact: 'The saved NovelAI token will be removed. You will need to enter it again to generate.' })) return;
  return withButton($("clearTokenButton"), "Clearing", async () => {
    await deleteJson("/api/settings/token/novelai");
    $("tokenInput").value = "";
    await refreshTokenStatus();
    await refreshAccountUsage();
    showToast("Saved NovelAI token cleared.");
  });
}

function formatTokenStatus(token) {
  if (token.source === "safe_storage") return "NovelAI token saved in secure local storage.";
  if (token.source === "env") return "NovelAI token configured from environment or local .env.";
  return "NovelAI token is not configured.";
}

async function importImage() {
  const input = $("imageInput");
  const files = [...(input.files || [])];
  input.value = "";
  if (!files.length) return showToast("Choose at least one image.", true);
  await imageIntakeController.openFiles(files, "file-picker");
}

function chooseImageForImport() {
  $("imageInput").click();
}

function setImageImportPreview(file, sourceLabel) {
  if (state.imageImportPreviewUrl) URL.revokeObjectURL(state.imageImportPreviewUrl);
  state.imageImportPreviewUrl = URL.createObjectURL(file);
  const preview = $("imageImportPreview");
  preview.src = state.imageImportPreviewUrl;
  preview.hidden = false;
  $("imageImportTitle").textContent = sourceLabel || file.name || "Imported image";
  $("imageImportHint").textContent = "Metadata imported explicitly. Open another image to replace it.";
}

async function applyIntakeMetadata(item, options) {
  syncPresetFromForm();
  const response = await postJson("/api/import/apply", {
    current_preset: state.currentPreset,
    import_result: item.metadata,
    options,
  });
  if (options?.applyParams) state.useFreshModeDefaults = false;
  state.importResult = item.metadata;
  state.lastImportedSource = item.fileName || item.source;
  setImageImportPreview(item.file, item.fileName);
  state.currentPreset = response.preset;
  renderPresetForm();
  updateCurrentSummary();
  renderImportResult();
  $("importWorkspaceDialog").close();
  showToast("Selected NovelAI metadata imported.");
}
async function importRawJson() {
  const text = $("rawJsonInput").value.trim();
  if (!text) return showToast("Paste raw JSON first.", true);
  return importRawJsonText(text, { notify: true });
}

function scheduleRawJsonAutoImport() {
  const text = $("rawJsonInput").value.trim();
  clearTimeout(rawJsonImportTimer);
  if (!text) {
    setSummary($("rawJsonImportStatus"), "Paste valid raw JSON to import automatically.");
    return;
  }
  try {
    JSON.parse(text);
  } catch {
    setSummary($("rawJsonImportStatus"), "Waiting for valid JSON.", false);
    return;
  }
  setSummary($("rawJsonImportStatus"), "Valid JSON detected. Importing automatically...");
  rawJsonImportTimer = setTimeout(() => {
    importRawJsonText(text, { notify: false }).catch((error) => {
      setSummary($("rawJsonImportStatus"), error.message, false, true);
    });
  }, 450);
}

async function importRawJsonText(text, { notify = true } = {}) {
  return withButton($("importRawButton"), "Importing", async () => {
    const response = await postJson("/api/import/raw-json", { text });
    state.importResult = response.import_result;
    state.lastImportedSource = "raw JSON";
    renderImportResult();
    await applyImportedResultAutomatically(
      notify ? "Raw JSON imported and applied." : "Raw JSON imported automatically.",
    );
    setSummary($("rawJsonImportStatus"), "Imported automatically.", true);
    if ($("rawJsonInput").value.trim() === text) $("importWorkspaceDialog").close();
  });
}

function pushPlainText(target) {
  const text = $("plainTextInput").value;
  if (!text.trim()) return showToast("Paste text first.", true);
  if (target === "base") fields.basePrompt.value = text;
  if (target === "undesired") fields.undesiredPrompt.value = text;
  syncPresetFromForm();
  updateCurrentSummary();
  schedulePromptTokenCounterUpdate();
  showToast(target === "base" ? "Text applied to base prompt." : "Text applied to undesired prompt.");
}

async function applyImport() {
  if (!state.importResult) return showToast("Import something first.", true);
  return withButton($("applyImportButton"), "Applying", async () => {
    syncPresetFromForm();
    const response = await postJson("/api/import/apply", {
      current_preset: state.currentPreset,
      import_result: getEditedImportResult(),
      options: {
        applyBasePrompt: $("applyBasePrompt").checked,
        applyUndesired: $("applyUndesired").checked,
        applyCharacters: $("applyCharacters").checked,
        applyParams: $("applyParams").checked,
      },
    });
    if ($("applyParams").checked) state.useFreshModeDefaults = false;
    state.currentPreset = response.preset;
    renderPresetForm();
    updateCurrentSummary();
    $("importWorkspaceDialog").close();
    showToast("Import applied to current preset.");
  });
}

async function applyImportedResultAutomatically(message) {
  if (!state.importResult) return;
  syncPresetFromForm();
  const response = await postJson("/api/import/apply", {
    current_preset: state.currentPreset,
    import_result: state.importResult,
    options: {
      applyBasePrompt: true,
      applyUndesired: true,
      applyCharacters: true,
      applyParams: state.importResult.parsed.params?.model === state.currentPreset.params.model,
    },
  });
  if (response.applied.params) state.useFreshModeDefaults = false;
  state.currentPreset = response.preset;
  renderPresetForm();
  updateCurrentSummary();
  renderImportResult();
  showToast(message);
}

function updatePromptWorkflowStatus() {
  if (!state.currentPreset) return;
  const dirty = promptWorkflow.isDirty(state.currentPreset);
  $("presetEditStatus").textContent = t(dirty ? "Unsaved changes — Save updates this preset; Save As keeps a separate copy." : "Saved work — edit, generate one PNG, then save your changes.");
  $("restoreSavedPresetButton").disabled = !dirty;
  $("previousWorkbenchButton").disabled = !promptWorkflow.hasPrevious();
  $("presetRevisionsButton").disabled = !state.currentPreset.metadata?.id;
  $("savePresetButton").classList.toggle("is-dirty", Boolean(dirty));
}

async function openPresetRevisions() {
  syncPresetFromForm();
  const presetId = state.currentPreset.metadata?.id;
  if (!presetId) return;
  const response = await getJson(`/api/presets/${encodeURIComponent(presetId)}/revisions`);
  let dialog = $("presetRevisionsDialog");
  if (!dialog) {
    dialog = document.createElement("dialog"); dialog.id = "presetRevisionsDialog"; dialog.className = "workbench-tool-dialog";
    document.body.append(dialog);
  }
  dialog.innerHTML = `<header class="dialog-header"><h2>Saved revisions</h2><button type="button" data-revision-close>Close</button></header><p>Loading a revision changes the workbench. Save to keep it; Previous work restores your draft.</p><label class="inline"><input type="checkbox" data-revision-settings /> Restore saved settings too</label><div data-revision-list>${(response.items || []).map(item => `<button type="button" data-revision-id="${escapeHtml(item.revision_id)}"><span data-no-i18n>${escapeHtml(item.name)} · ${escapeHtml(item.updated_at)}</span></button>`).join("") || "<p>No earlier saved revisions.</p>"}</div>`;
  dialog.querySelector('[data-revision-close]').onclick = () => dialog.close();
  for (const button of dialog.querySelectorAll('[data-revision-id]')) button.onclick = () => withButton(button, "Loading", async () => {
    const result = await runAction('library_get', { kind: 'preset', id: presetId, revision_id: button.dataset.revisionId });
    syncPresetFromForm();
    if (state.currentPreset.metadata.id !== presetId) throw new Error('Draft changed. Reopen the editor.');
    const next = applySavedPreset(state.currentPreset, result.preset, dialog.querySelector('[data-revision-settings]').checked);
    next.metadata.updated_at = state.currentPreset.metadata.updated_at;
    next.metadata.thumbnail_path = state.currentPreset.metadata.thumbnail_path;
    promptWorkflow.checkpoint(state.currentPreset);
    state.currentPreset = next; state.characterUiState = []; renderPresetForm(); dialog.close();
  });
  dialog.showModal();
}

async function openPresetSaveDialog(forceNew) {
  syncPresetFromForm();
  state.presetSaveForceNew = Boolean(forceNew || !state.currentPreset?.metadata?.id);
  state.presetThumbnailBlob = null;
  $("presetSaveDialogTitle").textContent = state.presetSaveForceNew ? "Save As" : "Save";
  $("savePromptOnly").checked = promptOnlyIds.has(state.currentPreset.metadata?.id);
  $("presetSaveNameInput").value = state.currentPreset.metadata?.name || "Untitled Preset";
  setSummary($("presetSaveStatus"), state.presetSaveForceNew ? "Saving as a new preset." : "Saving current preset.");
  if (state.lastGeneratedImage) {
    await setPresetThumbnailPreviewFromSource(state.lastGeneratedImage, { makeBlob: true });
  } else if (!state.presetSaveForceNew && state.currentPreset.metadata?.thumbnail_path) {
    setPresetThumbnailPreview(toBrowserPath(state.currentPreset.metadata.thumbnail_path));
  } else {
    clearPresetThumbnail();
  }
  $("presetSaveDialog").showModal();
}

async function confirmPresetSave() {
  return withButton($("confirmSavePresetButton"), "Saving", async () => {
    syncPresetFromForm();
    state.currentPreset = syncActiveModelState(state.currentPreset);
    const preset = structuredClone(state.currentPreset);
    preset.metadata = preset.metadata || {};
    preset.metadata.name = $("presetSaveNameInput").value.trim() || "Untitled Preset";
    if (state.presetSaveForceNew) {
      preset.metadata.id = null;
      if (!state.presetThumbnailBlob) preset.metadata.thumbnail_path = null;
    }

    const options = { kind: 'preset', prompt_only: $("savePromptOnly").checked, data: preset };
    if (state.presetThumbnailBlob) {
      const blob = state.presetThumbnailBlob;
      const url = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(blob);
      });
      options.thumbnail = { mimeType: blob.type, data: url.split(',')[1] };
    }
    const response = state.presetSaveForceNew
      ? await runAction('library_create', options)
      : await runAction('library_update', { ...options, id: preset.metadata.id, updated_at: preset.metadata.updated_at });
    const saved = response.preset;
    if (isPromptRecord(saved)) promptOnlyIds.add(saved.metadata.id);
    else promptOnlyIds.delete(saved.metadata.id);
    state.currentPreset = isPromptRecord(saved) ? applySavedPreset(state.currentPreset, saved) : saved;
    promptWorkflow.markSaved(state.currentPreset);
    renderPresetForm();
    updateCurrentSummary();
    $("presetSaveDialog").close();
    showToast(state.presetSaveForceNew ? "Preset saved as new." : "Preset saved.");
  });
}

async function openPresetLoadDialog() {
  $("restorePresetSettings").checked = false;
  await loadPresetList();
  $("presetLoadDialog").showModal();
}

async function loadPresetList() {
  const response = await getJson("/api/presets");
  state.presets = response.items || [];
  renderPresetLibrary();
}

function renderPresetLibrary() {
  const query = $('presetSearch').value.trim().toLocaleLowerCase(getLanguage());
  const items = sortPresets(state.presets.filter(item => !query || String(item.name || '').toLocaleLowerCase(getLanguage()).includes(query)), $('mainPresetSort').value);
  $("presetLoadList").innerHTML = items.map(renderPresetLoadCard).join("")
    || "<div class=\"summary\">No saved presets yet.</div>";
  document.querySelectorAll("[data-load-preset]").forEach((button) => {
    button.addEventListener("click", () => withButton(button, "Loading", () => loadPresetById(button.dataset.loadPreset)));
  });
  document.querySelectorAll("[data-delete-preset]").forEach((button) => {
    button.addEventListener("click", async () => {
      const item = state.presets.find(item => item.id === button.dataset.deletePreset);
      if (!await confirmDeletion({ name: item?.name || button.dataset.deletePreset, image: item?.thumbnail_path ? toBrowserPath(item.thumbnail_path) : '' })) return;
      await deleteJson(`/api/presets/${encodeURIComponent(button.dataset.deletePreset)}`);
      await loadPresetList();
      showToast("Preset deleted.");
    });
  });
  setSummary($("presetLoadStatus"), `${state.presets.length} presets loaded.`, true);
}

async function loadPresetById(id) {
  const settings = $("restorePresetSettings").checked;
  const { preset } = await runAction('library_get', { kind: 'preset', id });
  syncPresetFromForm();
  const next = applySavedPreset(state.currentPreset, preset, settings);
  if (isPromptRecord(preset)) promptOnlyIds.add(id);
  else promptOnlyIds.delete(id);
  state.useFreshModeDefaults = false;
  promptWorkflow.checkpoint(state.currentPreset);
  state.currentPreset = next;
  promptWorkflow.markSaved(state.currentPreset);
  state.characterUiState = [];
  renderPresetForm();
  updateCurrentSummary();
  $("presetLoadDialog").close();
  showToast("Preset loaded.");
}

function renderPresetLoadCard(item) {
  const supported = item.prompt_only || isV5Model(item.model);
  const thumb = item.thumbnail_path
    ? `<img src="${escapeHtml(toBrowserPath(item.thumbnail_path))}?v=${encodeURIComponent(item.updated_at || "")}" alt="" />`
    : "<div class=\"preset-card-thumb\"></div>";
  return `
    <article class="preset-card">
      ${thumb}
      <div>
        <strong data-no-i18n>${escapeHtml(item.name || "Untitled Preset")}</strong>
        <small>${escapeHtml(item.updated_at || "")}</small>
        <small>${escapeHtml(item.prompt_only ? t("Prompts and cards only") : supported ? item.model : t("Unsupported model or effort."))}</small>
        <div class="actions">
          <button type="button" data-load-preset="${escapeHtml(item.id)}"${supported ? "" : " disabled"}>Load</button>
          <button type="button" data-delete-preset="${escapeHtml(item.id)}">Delete</button>
        </div>
      </div>
    </article>
  `;
}

async function useCurrentImageAsPresetThumbnail() {
  if (!state.lastGeneratedImage) return showToast("Generate or select an image first.", true);
  await setPresetThumbnailPreviewFromSource(state.lastGeneratedImage, { makeBlob: true });
  setSummary($("presetSaveStatus"), "Using current image as thumbnail.", true);
}

async function setPresetThumbnailFromFile(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  await setPresetThumbnailPreviewFromSource(URL.createObjectURL(file), { makeBlob: true });
  setSummary($("presetSaveStatus"), "Using selected file as thumbnail.", true);
  event.target.value = "";
}

function clearPresetThumbnail() {
  state.presetThumbnailBlob = null;
  if (state.presetThumbnailPreviewUrl) URL.revokeObjectURL(state.presetThumbnailPreviewUrl);
  state.presetThumbnailPreviewUrl = "";
  $("presetThumbnailPreview").classList.remove("has-image");
  $("presetThumbnailPreview").innerHTML = "No thumbnail";
}

async function setPresetThumbnailPreviewFromSource(src, { makeBlob }) {
  setPresetThumbnailPreview(src);
  if (makeBlob) state.presetThumbnailBlob = await makeThumbnailBlob(src);
}

function setPresetThumbnailPreview(src) {
  $("presetThumbnailPreview").classList.add("has-image");
  $("presetThumbnailPreview").innerHTML = `<img src="${escapeHtml(src)}" alt="" />`;
}

async function makeThumbnailBlob(src) {
  const image = await loadImage(src);
  const canvas = document.createElement("canvas");
  const size = 320;
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  context.clearRect(0, 0, size, size);
  const scale = Math.max(size / image.naturalWidth, size / image.naturalHeight);
  const width = image.naturalWidth * scale;
  const height = image.naturalHeight * scale;
  context.drawImage(image, (size - width) / 2, (size - height) / 2, width, height);
  return await new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Could not create thumbnail."));
    }, "image/webp", 0.82);
  });
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Could not load thumbnail image."));
    image.src = src;
  });
}

const sectionConfig = {
  base: {
    endpoint: "/api/base-prompts",
    listId: "basePromptList",
    makePreset: () => ({ name: fields.presetName.value || "Base Prompt", prompt: fields.basePrompt.value, undesired: fields.undesiredPrompt.value }),
    apply: (preset) => {
      replacePromptPair(fields.basePrompt, fields.undesiredPrompt, {
        prompt: preset.prompt, undesired: preset.undesired ?? fields.undesiredPrompt.value,
      });
    },
  },
  undesired: {
    endpoint: "/api/undesired-prompts",
    listId: "undesiredList",
    makePreset: () => ({ name: fields.presetName.value || "Undesired Prompt", undesired: fields.undesiredPrompt.value }),
    apply: (preset) => { fields.undesiredPrompt.value = preset.undesired || ""; },
  },
  params: {
    endpoint: "/api/params-presets",
    listId: "paramsPresetList",
    makePreset: () => {
      syncPresetFromForm();
      return { name: fields.presetName.value || "Params", params: state.currentPreset.params };
    },
    apply: (preset) => {
      const params = { ...state.currentPreset.params, ...(preset.params || {}) };
      if (!isV5Model(params.model) || (params.model === NOVELAI_V5_CURATED_MODEL && params.effort !== "high")) {
        throw new Error("Unsupported model or effort.");
      }
      state.useFreshModeDefaults = false;
      state.currentPreset.params = params;
      renderPresetForm();
    },
  },
};

async function saveSectionPreset(kind) {
  const config = sectionConfig[kind];
  syncPresetFromForm();
  const response = await postJson(config.endpoint, { preset: config.makePreset() });
  await loadSectionList(kind);
  showToast(`${response.preset.name} saved.`);
}

async function loadSectionList(kind) {
  const config = sectionConfig[kind];
  const response = await getJson(config.endpoint);
  renderSelect($(config.listId), response.items || []);
}

async function applySectionPreset(kind) {
  const config = sectionConfig[kind];
  const id = $(config.listId).value;
  if (!id) return showToast("Select a section preset first.", true);
  const response = await getJson(`${config.endpoint}/${encodeURIComponent(id)}`);
  if (kind === "base") {
    config.apply(response.preset);
    return showToast("Section preset applied.");
  }
  config.apply(response.preset);
  syncPresetFromForm();
  renderPresetForm();
  showToast("Section preset applied.");
}

async function deleteSectionPreset(kind) {
  const config = sectionConfig[kind];
  const id = $(config.listId).value;
  if (!id) return showToast("Select a section preset first.", true);
  if (!await confirmDeletion({ name: $(config.listId).selectedOptions[0]?.textContent || id })) return;
  await deleteJson(`${config.endpoint}/${encodeURIComponent(id)}`);
  await loadSectionList(kind);
  showToast("Section preset deleted.");
}

async function saveCharacterSlot() {
  syncPresetFromForm();
  const index = Math.max(0, numberValue($("characterSlotInput").value, 1) - 1);
  const character = state.currentPreset.prompt_parts.characters[index];
  if (!character) return showToast("No character in that slot.", true);
  const response = await saveCharacterPresetRequest({
    name: character.name || `Character ${index + 1}`,
    category: DEFAULT_CHARACTER_PRESET_CATEGORY,
    prompt: character.prompt || "",
    undesired: character.undesired || "",
  }, { includeThumbnail: false });
  await loadCharacterList();
  showToast(`${response.preset.name} saved.`);
}

async function saveCharacterSlotFromDialog() {
  if (!hasCharacterPresetDialogContext()) return showToast("No preset context selected.", true);
  if (!state.selectedDialogCharacterPresetId) {
    setSummary($("characterPresetDialogStatus"), "Select a saved preset to overwrite, or use Save As to create a new one.", true);
    return showToast("Select a character preset or use Save As.", true);
  }
  const response = await saveCharacterSlotFromDialogBase({ forceNew: false });
  if (!response) return;
  setSummary($("characterPresetDialogStatus"), `${response.preset.name} saved.`, true);
  $("characterPresetDialog").close();
  showToast(`${response.preset.name} saved.`);
}

async function saveCharacterSlotAsFromDialog() {
  if (!hasCharacterPresetDialogContext()) return showToast("No preset context selected.", true);
  const response = await saveCharacterSlotFromDialogBase({ forceNew: true });
  if (!response) return;
  setSummary($("characterPresetDialogStatus"), `${response.preset.name} saved as a new character preset.`, true);
  $("characterPresetDialog").close();
  showToast(`${response.preset.name} saved as new.`);
}

async function saveCharacterSlotFromDialogBase({ forceNew }) {
  const name = $("characterPresetNameInput").value.trim();
  const source = getCharacterPresetDialogSource();
  if (!source) return null;
  const response = await saveCharacterPresetRequest({
    id: forceNew ? undefined : state.selectedDialogCharacterPresetId,
    updated_at: forceNew ? undefined : state.characterPresets.find(item => item.id === state.selectedDialogCharacterPresetId)?.updated_at,
    name: name || source.name,
    category: $("characterPresetCategoryInput").value || DEFAULT_CHARACTER_PRESET_CATEGORY,
    subCategory: getCharacterPresetSubCategoryInputValue(),
    prompt: source.prompt,
    undesired: source.undesired,
  }, { includeThumbnail: true });
  await loadCharacterList({ dialog: true });
  selectDialogCharacterPreset(response.preset.id);
  return response;
}

async function saveCharacterPresetRequest(preset, { includeThumbnail = true } = {}) {
  if (includeThumbnail && state.characterThumbnailCleared && !state.characterThumbnailBlob) {
    preset.thumbnail_path = null;
  }
  const form = new FormData();
  form.append("preset", JSON.stringify(preset));
  if (includeThumbnail && state.characterThumbnailBlob) {
    form.append("thumbnail", state.characterThumbnailBlob, "thumbnail.webp");
  }
  return await postForm("/api/character-presets", form);
}

async function openBasePromptPresetDialog() {
  rememberCharacterPresetScroll();
  const opening = characterPresetListGuard.begin();
  syncPresetFromForm();
  await loadCharacterPresetCategories();
  if (!characterPresetListGuard.isCurrent(opening)) return;
  state.characterPresetContextType = "base";
  state.characterPresetContextIndex = null;
  $("characterPresetSort").value = getCharacterPresetNavigation().sort;
  $("characterPresetSearch").value = state.characterPresetSearches.base || "";
  restoreCharacterPresetCategoryFilter();
  initializeCharacterPresetCategoryControls();
  state.selectedDialogCharacterPresetId = "";
  clearCharacterThumbnailPreview({ markCleared: false });
  updateCharacterPresetDialog();
  $("characterPresetDialog").showModal();
  await loadCharacterList({ dialog: true, restoreScroll: true });
}

async function openCharacterPresetDialog(index) {
  rememberCharacterPresetScroll();
  const opening = characterPresetListGuard.begin();
  syncPresetFromForm();
  await loadCharacterPresetCategories();
  if (!characterPresetListGuard.isCurrent(opening)) return;
  state.characterPresetContextType = "slot";
  state.characterPresetContextIndex = index;
  $("characterPresetSort").value = getCharacterPresetNavigation().sort;
  $("characterPresetSearch").value = state.characterPresetSearches[index] || "";
  restoreCharacterPresetCategoryFilter();
  initializeCharacterPresetCategoryControls();
  state.selectedDialogCharacterPresetId = "";
  clearCharacterThumbnailPreview({ markCleared: false });
  updateCharacterPresetDialog();
  $("characterPresetDialog").showModal();
  await loadCharacterList({ dialog: true, restoreScroll: true });
}

function updateCharacterPresetDialog() {
  renderedCharacterPresetNavigation = null;
  $("dialogCharacterPresetCards").replaceChildren();
  $("dialogCharacterPresetPagination").hidden = true;
  const source = getCharacterPresetDialogSource({ quiet: true });
  if (!source) return;
  $("characterPresetContext").textContent = source.label;
  $("characterPresetNameInput").value = source.name;
  if (!$("characterPresetCategoryInput").value) $("characterPresetCategoryInput").value = DEFAULT_CHARACTER_PRESET_CATEGORY;
  syncCharacterSubCategoryInput();
  $("characterPresetPromptPreview").textContent = source.prompt || "(empty)";
  $("characterPresetUndesiredPreview").textContent = source.undesired || "(empty)";
  updateCharacterPresetDialogStatusCopy();
}

function hasCharacterPresetDialogContext() {
  return state.characterPresetContextType === "base"
    || (state.characterPresetContextType === "slot" && state.characterPresetContextIndex !== null);
}

function getCharacterPresetDialogSource({ quiet = false } = {}) {
  syncPresetFromForm();
  if (state.characterPresetContextType === "base") {
    return {
      label: "Base Prompt",
      name: fields.presetName.value.trim() || "Base Prompt",
      prompt: fields.basePrompt.value || "",
      undesired: fields.undesiredPrompt.value || "",
    };
  }
  const index = state.characterPresetContextIndex;
  const character = state.currentPreset.prompt_parts.characters[index];
  if (!character) {
    if (!quiet) showToast("No character in that slot.", true);
    return null;
  }
  return {
    label: `Character ${index + 1} / ${character.name || "Untitled"}`,
    name: character.name || `Character ${index + 1}`,
    prompt: character.prompt || "",
    undesired: character.undesired || "",
  };
}

async function useCurrentImageAsCharacterThumbnail() {
  if (!state.lastGeneratedImage) return showToast("Generate or select an image first.", true);
  await setCharacterThumbnailPreviewFromSource(state.lastGeneratedImage, { makeBlob: true });
  setSummary($("characterPresetDialogStatus"), "Using current image as thumbnail.", true);
}

async function setCharacterThumbnailFromFile(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const url = URL.createObjectURL(file);
  try {
    await setCharacterThumbnailPreviewFromSource(url, { makeBlob: true });
    setSummary($("characterPresetDialogStatus"), "Using selected file as thumbnail.", true);
  } finally {
    URL.revokeObjectURL(url);
    event.target.value = "";
  }
}

function clearCharacterThumbnail() {
  clearCharacterThumbnailPreview({ markCleared: true });
  setSummary($("characterPresetDialogStatus"), "Thumbnail cleared. Save to update the preset.", false);
}

function clearCharacterThumbnailPreview({ markCleared = false } = {}) {
  state.characterThumbnailBlob = null;
  state.characterThumbnailCleared = markCleared;
  if (state.characterThumbnailPreviewUrl) URL.revokeObjectURL(state.characterThumbnailPreviewUrl);
  state.characterThumbnailPreviewUrl = "";
  $("characterPresetThumbnailPreview").classList.remove("has-image");
  $("characterPresetThumbnailPreview").innerHTML = "No thumbnail";
}

async function setCharacterThumbnailPreviewFromSource(src, { makeBlob }) {
  setCharacterThumbnailPreview(src);
  if (makeBlob) state.characterThumbnailBlob = await makeThumbnailBlob(src);
}

function setCharacterThumbnailPreview(src) {
  state.characterThumbnailCleared = false;
  $("characterPresetThumbnailPreview").classList.add("has-image");
  $("characterPresetThumbnailPreview").innerHTML = `<img src="${escapeHtml(src)}" alt="" />`;
}

async function loadCharacterList({ dialog = false, restoreScroll = false } = {}) {
  const navigation = dialog ? getCharacterPresetNavigation() : null;
  const request = dialog ? characterPresetListGuard.begin() : null;
  const response = await getJson("/api/character-presets");
  if (dialog && (!characterPresetListGuard.isCurrent(request)
    || !$("characterPresetDialog").open || navigation !== getCharacterPresetNavigation())) return;
  state.characterPresets = response.items || [];
  if (dialog && state.selectedDialogCharacterPresetId && !state.characterPresets.some((item) => item.id === state.selectedDialogCharacterPresetId)) {
    state.selectedDialogCharacterPresetId = "";
  }
  renderSelect($("characterPresetList"), response.items || []);
  renderSelect($("dialogCharacterPresetList"), response.items || []);
  if (dialog) {
    syncCharacterPresetSaveCategoryOptions(response.items || []);
    syncCharacterCategoryFilterOptions(response.items || []);
    renderDialogCharacterPresetCards(getFilteredDialogCharacterPresets(), { restoreScroll });
    const filteredCount = getFilteredDialogCharacterPresets().length;
    setSummary($("characterPresetDialogStatus"), `${response.items?.length || 0} character presets loaded. ${filteredCount} shown. Select a card to load into ${getCharacterPresetDialogTargetLabel()}.`, true);
  }
}

async function applyCharacterPreset({ dialog = false } = {}) {
  const list = dialog ? $("dialogCharacterPresetList") : $("characterPresetList");
  const id = dialog ? state.selectedDialogCharacterPresetId || list.value : list.value;
  if (!id) return showToast("Select a character preset first.", true);
  const response = await getJson(`/api/character-presets/${encodeURIComponent(id)}`);
  if (dialog && state.characterPresetContextType === "base") {
    applyCharacterPresetToBasePrompt(response.preset);
    $("characterPresetDialog").close();
    showToast("Character preset loaded into Base Prompt.");
    return;
  }
  const index = dialog
    ? state.characterPresetContextIndex
    : Math.max(0, numberValue($("characterSlotInput").value, 1) - 1);
  if (index === null || index === undefined) return showToast("No character slot selected.", true);
  applyCharacterPresetToSlot(response.preset, index);
  if (dialog) {
    updateCharacterPresetDialog();
    $("characterPresetDialog").close();
  }
  showToast("Character preset applied.");
}

async function addCharacterPresetToTarget() {
  const id = state.selectedDialogCharacterPresetId || $("dialogCharacterPresetList").value;
  if (!id) return showToast("Select a character preset first.", true);
  if (!hasCharacterPresetDialogContext()) return showToast("No preset context selected.", true);
  const response = await getJson(`/api/character-presets/${encodeURIComponent(id)}`);
  const preset = response.preset;
  const target = getCharacterPresetDialogTargetLabel();
  syncPresetFromForm();
  const card = $("characterCards").querySelector(`[data-character-index="${state.characterPresetContextIndex}"]`);
  const inputs = state.characterPresetContextType === "base"
    ? [fields.basePrompt, fields.undesiredPrompt]
    : ["prompt", "undesired"].map(key => card?.querySelector(`textarea[data-character-field="${key}"]`));
  if (inputs.some(input => !input)) return showToast("No preset context selected.", true);
  let unchanged = true;
  for (const [index, input] of inputs.entries()) {
    const caret = presetCarets.get(input);
    const result = insertPresetText(input.value, index ? preset.undesired : preset.prompt,
      caret?.text === input.value ? caret.offset : null);
    if (result.text === input.value) continue;
    if (unchanged) promptWorkflow.checkpoint(state.currentPreset);
    unchanged = false;
    input.value = result.text;
    presetCarets.set(input, { text: input.value, offset: result.offset });
    input.dispatchEvent(new Event("input", { bubbles: true }));
  }
  syncPresetFromForm();
  updateCurrentSummary();
  refreshCharacterPresetDialogPreview();
  const message = unchanged
    ? `${preset.name || id} is already in ${target}.`
    : `${preset.name || id} added to ${target}. Add more or close this window.`;
  setSummary($("characterPresetDialogStatus"), message, true);
  showToast(message);
}

function refreshCharacterPresetDialogPreview() {
  const source = getCharacterPresetDialogSource({ quiet: true });
  if (!source) return;
  $("characterPresetContext").textContent = source.label;
  $("characterPresetPromptPreview").textContent = source.prompt || "(empty)";
  $("characterPresetUndesiredPreview").textContent = source.undesired || "(empty)";
}

function replacePromptPair(positive, negative, preset, characterName) {
  syncPresetFromForm();
  promptWorkflow.checkpoint(state.currentPreset);
  presetCarets.delete(positive);
  presetCarets.delete(negative);
  // The prompt input handlers sync all three fields against the same checkpoint.
  if (characterName) characterName.value = preset.name;
  positive.value = preset.prompt || "";
  negative.value = preset.undesired || "";
  positive.dispatchEvent(new Event("input", { bubbles: true }));
  negative.dispatchEvent(new Event("input", { bubbles: true }));
}

function applyCharacterPresetToBasePrompt(preset) {
  replacePromptPair(fields.basePrompt, fields.undesiredPrompt, preset);
}

function applyCharacterPresetToSlot(preset, index) {
  const card = $("characterCards").querySelector(`[data-character-index="${index}"]`);
  if (card) {
    replacePromptPair(card.querySelector('[data-character-field="prompt"]'),
      card.querySelector('[data-character-field="undesired"]'), preset, card.querySelector('[data-character-field="name"]'));
    return;
  }
  syncPresetFromForm();
  const characters = [...(state.currentPreset.prompt_parts.characters || [])];
  while (characters.length <= index) {
    characters.push({ id: `character_${characters.length + 1}`, name: `Character ${characters.length + 1}`, enabled: true, prompt: "", undesired: "", centers: [{ x: 0.5, y: 0.5 }] });
  }
  promptWorkflow.checkpoint(state.currentPreset);
  characters[index] = {
    ...characters[index],
    name: preset.name,
    prompt: preset.prompt || "",
    undesired: preset.undesired || "",
  };
  state.currentPreset.prompt_parts.characters = characters;
  renderPresetForm();
  updateCurrentSummary();
}

async function deleteCharacterPreset({ dialog = false } = {}) {
  const list = dialog ? $("dialogCharacterPresetList") : $("characterPresetList");
  const id = dialog ? state.selectedDialogCharacterPresetId || list.value : list.value;
  if (!id) return showToast("Select a character preset first.", true);
  const item = state.characterPresets.find(item => item.id === id);
  if (!await confirmDeletion({ name: item?.name || id, image: item?.thumbnail_path ? toBrowserPath(item.thumbnail_path) : '' })) return;
  await deleteJson(`/api/character-presets/${encodeURIComponent(id)}`);
  if (dialog && state.selectedDialogCharacterPresetId === id) state.selectedDialogCharacterPresetId = "";
  await loadCharacterList({ dialog });
  showToast("Character preset deleted.");
}

async function initializePromptTokenCounters() {
  setAllPromptTokenCounters("Loading tokenizer...", "is-loading");
  try {
    promptTokenizer = await loadNovelAiQwenTokenizer();
    promptTokenizerError = null;
    promptTokenizerInitialized = true;
    schedulePromptTokenCounterUpdate(0);
  } catch (error) {
    promptTokenizer = null;
    promptTokenizerError = error.message;
    promptTokenizerInitialized = true;
    setAllPromptTokenCounters("Token count unavailable", "is-unavailable");
  }
}

function schedulePromptTokenCounterUpdate(delay = 80) {
  clearTimeout(promptTokenCounterTimer);
  promptTokenCounterTimer = setTimeout(renderPromptTokenCounters, delay);
}

function renderPromptTokenCounters() {
  const parts = state.currentPreset?.prompt_parts;
  const medium = state.currentPreset?.params.effort === "medium";
  const activeTexts = parts ? [parts.base, ...(medium ? [] : [parts.undesired]), ...parts.characters.filter(c => c.enabled !== false && c.prompt).flatMap(c => medium ? [c.prompt] : [c.prompt, c.undesired])] : [];
  const raw = $("rawPrompt").checked;
  if (!raw && activeTexts.some(text => /__[^\s]+?__/.test(text))) {
    setAllPromptTokenCounters("Wildcard | counted after selection at Generate", "is-unavailable");
    return;
  }
  const profile = getActiveTokenProfile();
  if (!promptTokenizer || !state.currentPreset) {
    setAllPromptTokenCounters(
      promptTokenizerInitialized || promptTokenizerError ? "Token count unavailable" : "Loading tokenizer...",
      promptTokenizerInitialized || promptTokenizerError ? "is-unavailable" : "is-loading",
    );
    return;
  }

  try {
    const analysis = analyzePresetPromptTokens({ ...state.currentPreset, raw }, promptTokenizer, profile);
    setPromptTokenCounter($("basePromptTokenCounter"), analysis.basePrompt, analysis.limit,
      "Includes enabled Quality Tags and all enabled Character Prompts in the shared context.");
    setPromptTokenCounter($("undesiredPromptTokenCounter"), analysis.baseUndesired, analysis.limit,
      "Includes the selected UC preset and all enabled Character Undesired fields in the shared context.");

    document.querySelectorAll('#characterCards [data-character-scope="preset"]').forEach((card) => {
      const index = Number(card.dataset.characterIndex);
      const character = state.currentPreset.prompt_parts?.characters?.[index];
      const counter = card.querySelector("[data-character-token-counter]");
      if (!counter) return;
      if (character?.enabled === false) {
        setPromptTokenCounterMessage(counter, "Disabled | excluded from context", "is-unavailable");
        return;
      }
      const entry = analysis.characters.find((item) => item.id === character?.id);
      const activeRange = getCharacterActiveTab(index) === "undesired"
        ? entry?.undesired
        : entry?.prompt;
      setPromptTokenCounter(counter, activeRange, analysis.limit,
        "This field count is shown with the shared Base and enabled Character context total.");
    });
  } catch (error) {
    promptTokenizerError = error.message;
    setAllPromptTokenCounters("Token count unavailable", "is-unavailable");
  }
}

function setPromptTokenCounter(element, range, limit, title) {
  if (!element || !range) {
    setPromptTokenCounterMessage(element, "Token count unavailable", "is-unavailable");
    return;
  }
  const stateName = getPromptTokenCounterState(range, limit);
  setPromptTokenCounterMessage(element, formatPromptTokenCounter(range, limit), `is-${stateName}`);
  const estimated = range.estimated || range.context?.estimated;
  element.title = estimated ? `${title} Maximum estimated token count.` : title;
}

function setAllPromptTokenCounters(message, className) {
  const counters = [
    $("basePromptTokenCounter"),
    $("undesiredPromptTokenCounter"),
    ...document.querySelectorAll("[data-character-token-counter]"),
  ];
  counters.forEach((counter) => setPromptTokenCounterMessage(counter, message, className));
}

function setPromptTokenCounterMessage(element, message, className) {
  if (!element) return;
  element.textContent = message;
  element.classList.remove("is-loading", "is-unavailable", "is-normal", "is-near", "is-over");
  element.classList.add(className);
  element.removeAttribute("title");
}

function reportResolvedPromptLimits(preset) {
  const profile = getActiveTokenProfile(preset);
  if (!promptTokenizer) return;
  const analysis = analyzePresetPromptTokens(preset, promptTokenizer, profile);
  const exceeded = [];
  if (analysis.positiveContext.max > analysis.limit) exceeded.push("Prompt");
  if (analysis.negativeContext.max > analysis.limit) exceeded.push("Undesired Content");
  if (exceeded.length) {
    showToast(`${exceeded.join(" and ")} exceed the ${analysis.limit}-token context. NovelAI will truncate the excess.`, true);
  }
}

function getActiveTokenProfile(preset = state.currentPreset) {
  if (preset?.params?.model === NOVELAI_V5_CURATED_MODEL) return NOVELAI_V5_CURATED_TOKEN_PROFILE;
  return NOVELAI_V5_FULL_TOKEN_PROFILE;
}

async function generateImage() {
  if (state.generationBusy) return;
  state.generationBusy = true;
  try { return await withButton($("generateButton"), "Generating", async () => {
    resolutionController.validate();
    syncPresetFromForm();
    if(!await generationCostController.confirmSizeCost())return;
    const sourcePreset = structuredClone(state.currentPreset);
    const cameraSnapshot = cameraInputController?.request();
    const raw = $("rawPrompt").checked;
    if (raw) {
      assertRawPrompt(sourcePreset);
      if (cameraSnapshot?.enabled) throw new Error("Turn off camera input to use raw prompts.");
    }
    const modeRequest = backgroundLockController.decorateRequest(generationModeController.getGenerateRequest());
    const referenceRequest = await preciseReferenceController.getGenerateRequest();
    getModelProfile(sourcePreset.params?.model);
    await refreshAccountUsage();
    setSummary($("generateStatus"), "Generating one image...", false);
    const prepared = await postJson("/api/novelai/prepare", { raw, preset: sourcePreset, mode: modeRequest.mode,
      ...(cameraSnapshot ? {camera_input:cameraSnapshot} : {}) });
    const resolvedPreset = prepared.preset;
    reportResolvedPromptLimits(resolvedPreset);
    showResolvedGenerationPrompt(resolvedPreset);
    if (!await cameraInputController.confirmPrepared(prepared)) { setSummary($('generateStatus'), 'Generation cancelled.', false); return; }
    const requestBody = {
      raw, preset: resolvedPreset,
      prepared_id: prepared.prepared_id,
      ...(prepared.camera_input ? {camera_ack: prepared.camera_input.review_key} : {}),
      ...(modeRequest.mode === "text-to-image" ? {} : modeRequest),
      ...referenceRequest,
    };
    const stop = document.createElement("button");
    stop.type = "button";
    stop.id = "stopGenerationButton";
    stop.textContent = t("Cancel");
    stop.addEventListener("click", async () => {
      stop.disabled = true;
      try { await postJson("/api/novelai/generate", { action: "cancel", request_id: prepared.prepared_id }); }
      catch (error) { if (stop.isConnected) { stop.disabled = false; showToast(error.message, true); } }
    });
    $("generateButton").after(stop);
    let response;
    try { response = await postJson("/api/novelai/generate", { ...requestBody, request_id: prepared.prepared_id }); }
    finally { stop.remove(); }
    setSummary($("generateStatus"), "Generation saved.", true);
    $("generationSummary").innerHTML = renderGenerationSummary(response);
    $("generatedImage").src = toBrowserPath(response.generation.image_path);
    $("latestResultActions").hidden = false;
    state.lastGeneratedImage = toBrowserPath(response.generation.image_path);
    state.lastGenerationResponse = response;
    updateCurrentSummary();
    await refreshAccountUsage();
    await loadHistory(false);
  }, async (error) => {
    setSummary($("generateStatus"), error.message, false, true);
    await refreshAccountUsage();
  }); } finally {
    state.generationBusy = false;
    applyModelCapabilities(getModelProfile(state.currentPreset.params.model));
  }
}

async function deleteLatestGeneration() {
  const generation = state.lastGenerationResponse?.generation;
  if (!generation?.id) return showToast("No latest generation to delete.", true);
  if (!await confirmDeletion({ name: generation.id, impact: 'This History image, metadata and associated files will be permanently deleted.', image: state.lastGeneratedImage })) return;
  await deleteJson(`/api/generations/${encodeURIComponent(generation.id)}`);
  $("generatedImage").removeAttribute("src");
  $("latestResultActions").hidden = true;
  $("generationSummary").innerHTML = "";
  state.lastGeneratedImage = "";
  state.lastGenerationResponse = null;
  updateCurrentSummary();
  await loadHistory(false);
  setSummary($("generateStatus"), "Generation deleted with image, sidecar, and payload.", true);
}

function showResolvedGenerationPrompt(preset) {
  const parts = preset?.prompt_parts;
  $("resolvedGenerationDetails").hidden = !parts;
  $("resolvedGenerationPrompt").textContent = parts ? [
    `Base: ${parts.base || ""}`,
    `Undesired: ${parts.undesired || ""}`,
    ...(parts.characters || []).map((c, i) => `Character ${i + 1}: ${c.prompt}\nUndesired: ${c.undesired}`),
  ].join("\n\n") : "";
}

async function loadHistory(showMessage = true) {
  const response = await getJson("/api/generations");
  state.generations = response.items || [];
  historySelection.reconcile(state.generations.map((item) => item.id));
  const visibleCount = historyPages.snapshot().visibleCount;
  historyPages.reset(getFilteredHistory());
  while (historyPages.snapshot().hasMore && historyPages.snapshot().visibleCount < visibleCount) historyPages.loadMore();
  renderHistoryList();
  reconcileHistoryViewerWithList();
  backgroundLockController?.renderResults();
  if (showMessage) showToast("History loaded.");
}

function getFilteredHistory() {
  const query = $("historySearch").value.trim().toLocaleLowerCase();
  const model = $("historyModelFilter").value;
  const mode = $("historyModeFilter").value;
  return state.generations.filter(item => (!model || item.logical_model === model || item.model === model || item.model === `${model}-inpainting` || model === NOVELAI_V5_FULL_MODEL && String(item.model).startsWith(`${model}-medium`))
    && (!mode || (item.mode || "text-to-image") === mode)
    && (!query || [item.seed, item.model, item.effort, item.mode, item.created_at, item.id].join(" ").toLocaleLowerCase().includes(query)));
}

async function viewHistoryGeneration(id) {
  if (!state.generations.some((item) => item.id === id)) return false;
  const requestToken = historyViewGuard.begin();
  state.selectedHistoryGenerationId = id;
  state.historyLoadingGenerationId = id;
  updateHistorySelection(id, true);
  syncHistoryViewerNavigation();
  $("historyStatus").textContent = "Loading generation details…";
  await waitForNextPaint();
  try {
    const response = await getJson(`/api/generations/${encodeURIComponent(id)}`);
    if (!historyViewGuard.isCurrent(requestToken)) return false;
    const generation = response.generation || {};
    if ((generation.generation_id || generation.id) !== id) {
      throw new Error("History detail response did not match the requested item.");
    }
    $("historyImage").src = toBrowserPath(generation.output?.image_filename || generation.image_path);
    state.historyLoadingGenerationId = "";
    updateHistorySelection(id, false);
    $("historyStatus").textContent = "Generation details loaded.";
    openStoredGenerationViewer(generation);
    return true;
  } catch (error) {
    if (!historyViewGuard.isCurrent(requestToken)) return false;
    state.historyLoadingGenerationId = "";
    state.selectedHistoryGenerationId = state.imageViewerContext?.kind === "history"
      ? state.imageViewerContext.id
      : "";
    updateHistorySelection(id, false);
    syncHistoryViewerNavigation();
    $("historyStatus").textContent = "Generation details could not be loaded.";
    showToast(error.message, true);
    return false;
  }
}

function renderHistoryList() {
  const page = historyPages.snapshot();
  const selection = historySelection.snapshot();
  $("historyFilterCount").textContent = `${page.totalCount} / ${state.generations.length} records`;
  $("historyList").classList.toggle("is-selection-mode", selection.active);
  $("historyList").innerHTML = page.items.map(renderHistoryItem).join("") || "<div class=\"summary\">No generations yet.</div>";
  updateHistorySelection(
    state.selectedHistoryGenerationId,
    state.historyLoadingGenerationId === state.selectedHistoryGenerationId,
  );
  $("historyLoadMoreButton").hidden = !page.hasMore;
  $("historyLoadMoreButton").textContent = page.hasMore
    ? `Load ${Math.min(50, page.totalCount - page.visibleCount)} more (${page.visibleCount}/${page.totalCount})`
    : `All ${page.totalCount} loaded`;
  syncHistorySelectionUi();
}

function loadMoreHistory() {
  if (historySelection.snapshot().busy) return;
  historyPages.loadMore();
  renderHistoryList();
}

async function handleHistoryListClick(event) {
  const target = event.target instanceof Element ? event.target : null;
  if (!target) return;
  try {
    const selection = historySelection.snapshot();
    if (selection.busy) return;
    if (selection.active) {
      const card = target.closest(".history-card[data-generation-id]");
      if (!card) return;
      historySelection.toggle(card.dataset.generationId);
      syncHistorySelectionUi();
      return;
    }
    const view = target.closest("[data-view-generation], button[data-generation-id]");
    if (view) return await viewHistoryGeneration(view.dataset.viewGeneration || view.dataset.generationId);
    const download = target.closest("[data-download-generation]");
    if (download) {
      const item = state.generations.find((generation) => generation.id === download.dataset.downloadGeneration);
      if (item) downloadPath(toBrowserPath(item.image_path), `${item.id}.png`);
      return;
    }
    const pair = target.closest("[data-export-pair]");
    if (pair) return await backgroundLockController.exportPairs([pair.dataset.exportPair]);
    const source = target.closest("[data-use-generation-source]");
    if (source) {
      const item = state.generations.find((generation) => generation.id === source.dataset.useGenerationSource);
      if (!item) return;
      await generationModeController.loadSourceFromUrl(toBrowserPath(item.image_path), `${item.id}.png`);
      document.querySelector('[data-generation-mode="image-to-image"]')?.click();
      workbenchController.showWorkbench(); workbenchController.selectPane("result");
      document.getElementById("panel-generate")?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    const remove = target.closest("[data-delete-generation]");
    if (remove) return await deleteHistoryGeneration(remove.dataset.deleteGeneration);
    const preset = target.closest("[data-apply-generation-preset]");
    if (preset) return await applyGenerationPreset(preset.dataset.applyGenerationPreset);
    const seed = target.closest("[data-apply-generation-seed]");
    if (seed) return await applyGenerationSeed(seed.dataset.applyGenerationSeed);
    const params = target.closest("[data-apply-generation-params]");
    if (params) return await applyGenerationParams(params.dataset.applyGenerationParams);
  } catch (error) {
    showToast(error.message, true);
  }
}

async function deleteHistoryGeneration(id) {
  if (historySelection.snapshot().busy) return showToast("History deletion is already in progress.", true);
  const item = state.generations.find(item => item.id === id);
  if (!await confirmDeletion({ name: id, impact: 'This History image, metadata and associated files will be permanently deleted.', image: item?.image_path ? toBrowserPath(item.image_path) : '' })) return;
  const previousItems = [...state.generations];
  const activeViewerId = getActiveHistoryViewerId();
  await deleteJson(`/api/generations/${encodeURIComponent(id)}`);
  if (state.lastGenerationResponse?.generation?.id === id) {
    clearLatestGenerationState();
  }
  await applyHistoryRemoval(previousItems, new Set([id]), activeViewerId);
  showToast("Generation deleted with image, sidecar, and payload.");
}

function enterHistorySelectionMode() {
  historySelection.enter();
  renderHistoryList();
}

function cancelHistorySelectionMode() {
  if (historySelection.snapshot().busy) return;
  historySelection.cancel();
  renderHistoryList();
}

function selectDisplayedHistory() {
  const displayedIds = historyPages.snapshot().items.map((item) => item.id);
  historySelection.selectVisible(displayedIds);
  syncHistorySelectionUi();
}

async function saveSelectedHistory() {
  const selection = historySelection.snapshot();
  if (!selection.active || selection.busy || !selection.count) return;
  const status = $("historySaveStatus");
  historySelection.setBusy(true);
  syncHistorySelectionUi();
  status.textContent = t("Saving selected images…");
  try {
    const asset = $("historySaveRole").value;
    const index = ["reference","variant"].includes(asset) ? $("historySaveNumber").valueAsNumber - 1 : 0;
    if (!Number.isSafeInteger(index) || index < 0) {
      status.textContent = t("Choose an image number starting at 1.");
      return;
    }
    const result = await window.historyExport.save(asset === "image" ? selection.selectedIds :
      { ids: selection.selectedIds, asset, index });
    if (result.canceled) status.textContent = "";
    else if (result.profileDestination) status.textContent = t("Choose a folder outside the app profile.");
    else if (result.error) status.textContent = t("Could not save the selection.");
    else status.textContent = t("Saved {saved}, failed {failed}.", result);
  } catch {
    status.textContent = t("Could not save the selection.");
  } finally {
    historySelection.setBusy(false);
    syncHistorySelectionUi();
  }
}

function clearHistorySelection() {
  historySelection.clear();
  syncHistorySelectionUi();
}

function syncHistorySelectionUi() {
  const selection = historySelection.snapshot();
  $("historySelectionToolbar").hidden = !selection.active;
  $("historyEnterSelectionButton").hidden = selection.active;
  $("historySelectionCount").textContent = `${selection.count} selected`;
  if (!selection.active) $("historySaveStatus").textContent = "";
  $("historySaveSelectedButton").hidden = !window.historyExport;
  $("historySaveRoleLabel").hidden = !window.historyExport;
  $("historySaveNumberLabel").hidden = !window.historyExport || !["reference","variant"].includes($("historySaveRole").value);
  $("historySaveRole").disabled = $("historySaveNumber").disabled = selection.busy;
  $("historySaveSelectedButton").disabled = selection.busy || !selection.count;
  $("historySelectAllButton").disabled = selection.busy || !historyPages.snapshot().visibleCount;
  $("historyDeleteSelectedButton").disabled = selection.busy || selection.count === 0;
  $("historySelectVisibleButton").disabled = selection.busy || historyPages.snapshot().visibleCount === 0;
  $("historyClearSelectionButton").disabled = selection.busy || selection.count === 0;
  $("historyCancelSelectionButton").disabled = selection.busy;
  $("historyLoadMoreButton").disabled = selection.busy;
  $("loadHistoryButton").disabled = selection.busy;
  $("imageViewerDeleteButton").disabled = selection.busy;
  document.querySelectorAll(".history-card[data-generation-id]").forEach((card) => {
    const selected = historySelection.has(card.dataset.generationId);
    card.classList.toggle("is-selection-mode", selection.active);
    card.classList.toggle("is-bulk-selected", selected);
    const toggle = card.querySelector("[data-select-generation]");
    if (toggle) toggle.setAttribute("aria-pressed", String(selected));
  });
  syncHistoryViewerNavigation();
}

function openHistoryBulkDeleteDialog() {
  const selection = historySelection.snapshot();
  if (!selection.active || selection.busy || selection.count === 0) {
    return showToast("Select at least one History item to delete.", true);
  }
  $("historyBulkDeleteCount").textContent = `${selection.count} History item${selection.count === 1 ? "" : "s"} will be deleted.`;
  $("historyBulkDeleteStatus").textContent = "Deletion has not started.";
  $("historyBulkDeleteConfirmButton").disabled = false;
  $("historyBulkDeleteCancelButton").disabled = false;
  $("historyBulkDeleteCancelButton").textContent = "Cancel";
  $("historyBulkDeleteDialog").showModal();
  $('historyBulkDeleteCancelButton').focus();
}

async function confirmHistoryBulkDelete() {
  const selection = historySelection.snapshot();
  if (!selection.active || selection.busy || selection.count === 0) return;
  const ids = [...selection.selectedIds];
  const previousItems = [...state.generations];
  const activeViewerId = getActiveHistoryViewerId();
  historySelection.setBusy(true);
  $("historyBulkDeleteConfirmButton").disabled = true;
  $("historyBulkDeleteCancelButton").disabled = true;
  $("historyBulkDeleteStatus").textContent = `Deleting… (0/${ids.length})`;
  syncHistorySelectionUi();

  try {
    const response = await postJson("/api/generations/delete-batch", { ids });
    const result = response.result || {};
    const deletedIds = Array.isArray(result.deleted_ids) ? result.deleted_ids : [];
    const missingIds = Array.isArray(result.missing_ids) ? result.missing_ids : [];
    const failed = Array.isArray(result.failed) ? result.failed : [];
    const removedIds = new Set([...deletedIds, ...missingIds]);
    historySelection.setBusy(false);
    if (removedIds.has(state.lastGenerationResponse?.generation?.id)) clearLatestGenerationState();
    await applyHistoryRemoval(previousItems, removedIds, activeViewerId);
    const summary = `Deleted ${deletedIds.length}, already missing ${missingIds.length}, failed ${failed.length}.`;
    $("historyBulkDeleteStatus").textContent = `${summary} (${deletedIds.length + missingIds.length + failed.length}/${ids.length})`;
    $("historyBulkDeleteCancelButton").disabled = false;
    $("historyBulkDeleteCancelButton").textContent = "Close";
    showToast(summary, failed.length > 0);

    if (!failed.length) {
      $("historyBulkDeleteDialog").close();
      historySelection.cancel();
      renderHistoryList();
    }
  } catch (error) {
    historySelection.setBusy(false);
    $("historyBulkDeleteStatus").textContent = error.message || "Selected History could not be deleted.";
    $("historyBulkDeleteConfirmButton").disabled = false;
    $("historyBulkDeleteCancelButton").disabled = false;
    syncHistorySelectionUi();
    showToast(error.message, true);
  }
}

function clearLatestGenerationState() {
  $("generatedImage").removeAttribute("src");
  $("latestResultActions").hidden = true;
  $("generationSummary").innerHTML = "";
  state.lastGeneratedImage = "";
  state.lastGenerationResponse = null;
  updateCurrentSummary();
}

async function applyHistoryRemoval(previousItems, removedIds, activeViewerId) {
  const removed = removedIds instanceof Set ? removedIds : new Set(removedIds || []);
  const removedSelectedHistory = removed.has(state.selectedHistoryGenerationId);
  state.generations = previousItems.filter((item) => !removed.has(item.id));
  historySelection.reconcile(state.generations.map((item) => item.id));
  historyPages.reset(getFilteredHistory());

  if (removedSelectedHistory) {
    state.selectedHistoryGenerationId = "";
    $("historyImage").removeAttribute("src");
  }
  renderHistoryList();

  if (!$("imageViewerDialog").open || state.imageViewerContext?.kind !== "history") {
    syncHistoryViewerNavigation();
    return;
  }
  if (!removed.has(activeViewerId)) {
    syncHistoryViewerNavigation();
    return;
  }

  const adjacentId = getAdjacentHistoryIdAfterRemoval(previousItems, activeViewerId, removed);
  historyViewGuard.cancel();
  state.historyLoadingGenerationId = "";
  if (adjacentId && state.generations.some((item) => item.id === adjacentId)) {
    await viewHistoryGeneration(adjacentId);
    return;
  }
  closeImageViewer();
}

function updateHistorySelection(id, loading) {
  document.querySelectorAll(".history-card[data-generation-id]").forEach((card) => {
    const selected = Boolean(id) && card.dataset.generationId === id;
    card.classList.toggle("is-selected", selected);
    card.classList.toggle("is-loading", selected && loading);
    if (selected && loading) card.setAttribute("aria-busy", "true");
    else card.removeAttribute("aria-busy");
  });
}

function cancelPendingHistoryView() {
  historyViewGuard.cancel();
  state.historyLoadingGenerationId = "";
  updateHistorySelection(state.selectedHistoryGenerationId, false);
  state.imageViewerContext = null;
  syncHistoryViewerNavigation();
}

function prepareImageViewerClose() {
  cancelPendingHistoryView();
  pendingImageViewerCloseEvents += 1;
}

function handleImageViewerClosed() {
  if (pendingImageViewerCloseEvents > 0) {
    pendingImageViewerCloseEvents -= 1;
    return;
  }
  cancelPendingHistoryView();
}

function closeImageViewer() {
  if (!$("imageViewerDialog").open) return;
  prepareImageViewerClose();
  $("imageViewerDialog").close();
}

function getActiveHistoryViewerId() {
  if (state.imageViewerContext?.kind !== "history") return "";
  return state.historyLoadingGenerationId || state.imageViewerContext.id || "";
}

function syncHistoryViewerNavigation() {
  const isHistoryViewer = state.imageViewerContext?.kind === "history";
  const currentId = getActiveHistoryViewerId();
  const navigation = getHistoryNavigation(state.generations, currentId);
  const busy = historySelection.snapshot().busy;
  const previousButton = $("imageViewerPreviousButton");
  const nextButton = $("imageViewerNextButton");
  document.querySelector(".image-viewer-stage")?.classList.toggle("has-history-navigation", isHistoryViewer);
  previousButton.hidden = !isHistoryViewer;
  nextButton.hidden = !isHistoryViewer;
  previousButton.disabled = !isHistoryViewer || busy || !navigation.previousId;
  nextButton.disabled = !isHistoryViewer || busy || !navigation.nextId;
  $("imageViewerPosition").hidden = !isHistoryViewer;
  $("imageViewerPosition").textContent = isHistoryViewer && navigation.index >= 0
    ? `${navigation.index + 1} of ${navigation.total}`
    : "";
}

function reconcileHistoryViewerWithList() {
  if (!$("imageViewerDialog").open || state.imageViewerContext?.kind !== "history") return;
  const currentId = getActiveHistoryViewerId();
  if (!state.generations.some((item) => item.id === currentId)) {
    closeImageViewer();
    return;
  }
  syncHistoryViewerNavigation();
}

function navigateHistoryViewer(direction) {
  if (!$("imageViewerDialog").open || state.imageViewerContext?.kind !== "history") return;
  if (historySelection.snapshot().busy) return;
  const navigation = getHistoryNavigation(state.generations, getActiveHistoryViewerId());
  const targetId = direction === "previous" ? navigation.previousId : navigation.nextId;
  if (targetId) void viewHistoryGeneration(targetId);
}

function handleHistoryViewerKeydown(event) {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
  if (!$("imageViewerDialog").open || state.imageViewerContext?.kind !== "history") return;
  if (isHistoryNavigationEditingTarget(event.target)) return;
  event.preventDefault();
  navigateHistoryViewer(event.key === "ArrowLeft" ? "previous" : "next");
}

function waitForNextPaint() {
  return Promise.race([
    new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    new Promise((resolve) => setTimeout(resolve, 120)),
  ]);
}

async function applyGenerationSeed(id) {
  const response = await getJson(`/api/generations/${encodeURIComponent(id)}`);
  const seed = response.generation?.generation?.seed;
  if (seed === undefined || seed === null) return showToast("This generation has no seed.", true);
  syncPresetFromForm();
  state.currentPreset.params.seed = seed;
  renderPresetForm();
  showToast(`Seed ${seed} applied to current preset.`);
  workbenchController.showWorkbench(); workbenchController.selectPane("edit");
}

async function applyGenerationParams(id) {
  const response = await getJson(`/api/generations/${encodeURIComponent(id)}`);
  const record = response.generation || {};
  syncPresetFromForm();
  const next = withHistoryParams(state.currentPreset, record);
  if (!next) return showToast("This generation has no reusable params.", true);
  state.useFreshModeDefaults = false;
  promptWorkflow.checkpoint(state.currentPreset);
  state.currentPreset = next;
  renderPresetForm();
  showToast("Generation params applied to current preset.");
  workbenchController.showWorkbench(); workbenchController.selectPane("edit");
}

async function applyGenerationPreset(id) {
  const response = await getJson(`/api/generations/${encodeURIComponent(id)}`);
  const generation = response.generation || {};
  const preset = generation.internal_preset;
  if (!preset?.prompt_parts || !preset?.params) return showToast("This generation has no internal preset snapshot.", true);
  const snapshot = sanitizePresetSnapshot(preset);
  syncPresetFromForm(); promptWorkflow.checkpoint(state.currentPreset);
  state.useFreshModeDefaults = false;
  state.currentPreset = snapshot;
  if (generation.generation?.seed !== undefined && generation.generation?.seed !== null) {
    state.currentPreset.params.seed = generation.generation.seed;
  }
  state.characterUiState = [];
  renderPresetForm();
  showToast("Generation preset applied to current preset.");
  workbenchController.showWorkbench(); workbenchController.selectPane("edit");
}

function renderImportResult() {
  const result = state.importResult;
  const parsed = result?.parsed || {};
  const detected = result?.detected || {};
  importFields.base.value = parsed.base_prompt || "";
  importFields.undesired.value = parsed.undesired || "";
  importFields.characters.value = safeJson(parsed.characters || []);
  renderImportCharacterCards(parsed.characters || []);
  const params = parsed.params || {};
  importFields.width.value = params.width ?? "";
  importFields.height.value = params.height ?? "";
  importFields.steps.value = params.steps ?? "";
  importFields.scale.value = params.scale ?? "";
  importFields.cfgRescale.value = params.cfg_rescale ?? "";
  importFields.sampler.value = params.sampler ?? "";
  importFields.seed.value = params.seed ?? "";
  importFields.noiseSchedule.value = params.noise_schedule ?? "";
  const summary = [
    ["Source", result?.source_type || "unknown"],
    ["Image", detected.image_type || "n/a"],
    ["Base", parsed.base_prompt ? `${parsed.base_prompt.length} chars` : "none"],
    ["Undesired", parsed.undesired ? `${parsed.undesired.length} chars` : "none"],
    ["Characters", parsed.characters?.length || 0],
    ["Params", summarizeImportedParams(parsed.params || {})],
    ["Warnings", result?.warnings?.length || 0],
  ];
  $("importSummary").innerHTML = summary
    .map(([label, value]) => `<div><strong>${escapeHtml(label)}</strong><span>${escapeHtml(value)}</span></div>`)
    .join("");
  $("importSummary").classList.add("ok");
  $("importSummary").classList.remove("error");
}

function summarizeImportedParams(params) {
  const parts = [];
  if (params.width && params.height) parts.push(`${params.width}x${params.height}`);
  if (params.steps !== undefined) parts.push(`${params.steps} steps`);
  if (params.scale !== undefined) parts.push(`scale ${params.scale}`);
  if (params.cfg_rescale !== undefined) parts.push(`rescale ${params.cfg_rescale}`);
  if (params.seed !== undefined) parts.push(`seed ${params.seed}`);
  return parts.join(" / ") || "none";
}

function getEditedImportResult() {
  const result = structuredClone(state.importResult);
  result.parsed = result.parsed || {};
  result.parsed.base_prompt = importFields.base.value;
  result.parsed.undesired = importFields.undesired.value;
  result.parsed.characters = parseCharactersJson(importFields.characters.value);
  result.parsed.params = {
    ...(result.parsed.params || {}),
    width: optionalNumber(importFields.width.value),
    height: optionalNumber(importFields.height.value),
    steps: optionalNumber(importFields.steps.value),
    scale: optionalNumber(importFields.scale.value),
    cfg_rescale: optionalNumber(importFields.cfgRescale.value),
    sampler: importFields.sampler.value.trim() || undefined,
    seed: optionalNumber(importFields.seed.value),
    noise_schedule: importFields.noiseSchedule.value.trim() || undefined,
  };
  Object.keys(result.parsed.params).forEach((key) => {
    if (result.parsed.params[key] === undefined) delete result.parsed.params[key];
  });
  return result;
}

function renderPresetForm() {
  presetCarets.delete(fields.basePrompt);
  presetCarets.delete(fields.undesiredPrompt);
  const focus = workbenchController?.captureFocus();
  state.currentPreset = sanitizePresetSnapshot(state.currentPreset);
  const preset = state.currentPreset;
  fields.presetName.value = preset.metadata?.name || "";
  fields.basePrompt.value = preset.prompt_parts?.base || "";
  fields.undesiredPrompt.value = preset.prompt_parts?.undesired || "";
  fields.charactersJson.value = safeJson(preset.prompt_parts?.characters || []);
  syncCharacterUiStateLength(preset.prompt_parts?.characters || []);

  const params = preset.params || {};
  const profile = getModelProfile(params.model);
  fields.model.value = profile.id;
  fields.effort.value = params.effort || "high";
  fields.dataset.value = params.dataset || "anime";
  fields.width.value = params.width ?? "";
  fields.height.value = params.height ?? "";
  fields.steps.value = params.effort === "medium" ? 14 : params.steps ?? "";
  fields.scale.value = params.scale ?? "";
  fields.cfgRescale.value = params.effort === "medium" ? 0 : params.cfg_rescale ?? "";
  fields.sampler.innerHTML = profile.samplers.map((sampler) => `<option value="${escapeHtml(sampler)}">${escapeHtml(formatSamplerLabel(sampler))}</option>`).join("");
  fields.sampler.value = params.effort === "medium" ? "k_euler_ancestral" : profile.samplers.includes(params.sampler) ? params.sampler : profile.defaults.sampler;
  fields.seed.value = params.seed ?? "";
  fields.noiseSchedule.value = params.noise_schedule ?? "";
  fields.ucPreset.value = params.effort === "medium" ? 0 : params.ucPreset ?? 0;
  fields.qualityPreset.value = params.qualityPreset || "standard";
  fields.transparentBackground.checked = params.transparentBackground === true;
  const visibleCharacters = (preset.prompt_parts?.characters || []).slice(0, profile.maxCharacters);
  $("characterPositionMode").value = visibleCharacters.length > 0 && visibleCharacters.every((character) => character.position_mode === "custom") ? "custom" : "auto";
  applyModelCapabilities(profile);
  renderCharacterCards(preset.prompt_parts?.characters || []);
  renderCharacterPositionPad();
  schedulePromptTokenCounterUpdate();
  updateCurrentSummary();
  updatePromptWorkflowStatus();
  workbenchController?.restoreFocus(focus);
  generationCostController?.render();
  resolutionController?.sync();
}

function syncPresetFromForm() {
  const preset = structuredClone(state.currentPreset);
  preset.metadata = preset.metadata || {};
  preset.prompt_parts = preset.prompt_parts || {};
  preset.params = preset.params || {};
  preset.params.model = getModelProfile(fields.model.value || preset.params.model).id;

  preset.metadata.name = fields.presetName.value.trim() || "Untitled Preset";
  preset.prompt_parts.base = readLiteral(fields.basePrompt, preset.prompt_parts.base);
  preset.prompt_parts.undesired = readLiteral(fields.undesiredPrompt, preset.prompt_parts.undesired);
  preset.prompt_parts.characters = sanitizeCharacters(getCharactersFromCards());
  // Preserve invalid/empty edits as invalid dimensions; never silently generate
  // at a fallback size after a model/Effort change. Submission validates first.
  preset.params.width = Number(fields.width.value);
  preset.params.height = Number(fields.height.value);
  if (preset.params.effort !== "medium") preset.params.steps = numberValue(fields.steps.value, 23);
  preset.params.scale = numberValue(fields.scale.value, getModelProfile(preset.params.model).defaults.scale);
  if (preset.params.effort !== "medium") {
    preset.params.cfg_rescale = numberValue(fields.cfgRescale.value, 0);
    preset.params.sampler = fields.sampler.value.trim() || "k_euler_ancestral";
    preset.params.ucPreset = numberValue(fields.ucPreset.value, 0);
  }
  preset.params.seed = fields.seed.value === "" ? null : numberValue(fields.seed.value, null);
  preset.params.noise_schedule = fields.noiseSchedule.value.trim() || "karras";
  preset.params.qualityPreset = fields.qualityPreset.value || "standard";
  preset.params.transparentBackground = fields.transparentBackground.checked;
  preset.params.n_samples = 1;
  preset.params.dataset = fields.dataset.value || "anime";
  preset.params.effort ??= "high";

  state.currentPreset = preset;
  updatePromptWorkflowStatus();
}

function parseCharactersJson(value) {
  try {
    const parsed = JSON.parse(value || "[]");
    if (!Array.isArray(parsed)) throw new Error("Characters JSON must be an array.");
    return parsed;
  } catch (error) {
    throw new Error(`Characters JSON error: ${error.message}`);
  }
}

function renderCharacterCards(characters) {
  syncCharacterUiStateLength(characters);
  const maxCharacters = getModelProfile(state.currentPreset?.params?.model).maxCharacters;
  const visibleCharacters = characters.slice(0, maxCharacters);
  $("characterCards").innerHTML = visibleCharacters.map((character, index) => renderCharacterCard(character, index, "preset")).join("")
    || "<div class=\"summary\">No character prompts. Add one or import metadata with characters.</div>";
  // Setting the value directly preserves a leading newline when a card is redrawn.
  for (const card of $("characterCards").querySelectorAll("[data-character-index]")) {
    const character = visibleCharacters[Number(card.dataset.characterIndex)];
    card.querySelector('[data-character-field="prompt"]').value = character.prompt;
    card.querySelector('[data-character-field="undesired"]').value = character.undesired;
  }
  bindCharacterCardActions();
}

function renderCharacterPositionPad() {
  if (!characterPositionPadController || !state.currentPreset) return;
  const profile = getModelProfile(state.currentPreset.params?.model);
  const characters = (state.currentPreset.prompt_parts?.characters || []).slice(0, profile.maxCharacters);
  const activeIndexes = characters
    .map((character, index) => (character.enabled === false ? -1 : index))
    .filter((index) => index >= 0);
  if (!activeIndexes.includes(state.selectedCharacterPositionIndex)) {
    state.selectedCharacterPositionIndex = activeIndexes[0] ?? 0;
  }
  characterPositionPadController.render({
    characters,
    selectedIndex: state.selectedCharacterPositionIndex,
    visible: $("characterPositionMode").value === "custom",
    width: state.currentPreset.params?.width,
    height: state.currentPreset.params?.height,
  });
}

function handleCharacterCardSelection(event) {
  const card = event.target.closest?.('#characterCards [data-character-scope="preset"]');
  if (!card) return;
  selectCharacterPosition(Number(card.dataset.characterIndex));
}

function selectCharacterPosition(index) {
  if (!Number.isInteger(index) || index < 0) return;
  state.selectedCharacterPositionIndex = index;
  characterPositionPadController?.setSelectedIndex(index, false);
}

function handleCharacterPositionCommit(event) {
  const field = event.target;
  if (!["x", "y"].includes(field.dataset?.characterField)) return;
  syncPresetFromForm();
  const index = Number(field.closest(".character-card").dataset.characterIndex);
  const position = state.currentPreset.prompt_parts.characters[index].centers[0];
  applyCharacterPositionChange(index, position);
  characterPositionPadController?.setPosition(index, position, { notify: false });
}

function applyCharacterPositionChange(index, position) {
  const characters = state.currentPreset.prompt_parts.characters;
  if (!characters[index]) return;
  characters[index].centers = [
    { x: position.x, y: position.y },
    ...characters[index].centers.slice(1),
  ];
  state.currentPreset.prompt_parts.characters = characters;
  fields.charactersJson.value = safeJson(characters);
  const card = document.querySelector(`#characterCards [data-character-index="${index}"]`);
  const xInput = card?.querySelector('[data-character-field="x"]');
  const yInput = card?.querySelector('[data-character-field="y"]');
  if (xInput) xInput.value = String(position.x);
  if (yInput) yInput.value = String(position.y);
}

function renderImportCharacterCards(characters) {
  $("importCharacterCards").innerHTML = characters.map((character, index) => renderImportCharacterCard(character, index)).join("")
    || "<div class=\"summary\">No imported character prompts.</div>";
}

function renderCharacterCard(character, index, scope) {
  const positionStep = "0.001";
  const centers = Array.isArray(character.centers) && character.centers.length ? character.centers : [{ x: 0.5, y: 0.5 }];
  const center = centers[0] || { x: 0.5, y: 0.5 };
  const medium = state.currentPreset.params.effort === "medium";
  const activeTab = medium ? "prompt" : getCharacterActiveTab(index);
  const category = characterPresetPreferences.get(index);
  const categoryLabel = [category.category, category.subCategory].filter(Boolean).map(categoryMarkup).join(" › ") || "All categories";
  const collapsed = state.characterUiState[index]?.collapsed === true;
  return `
    <article class="character-card${collapsed ? " is-collapsed" : ""}${character.enabled === false ? " is-disabled" : ""}" data-character-scope="${scope}" data-character-index="${index}">
      <header>
        <div class="character-title">
          <strong>Character ${index + 1}</strong>
          <input data-character-field="name" type="text" value="${escapeHtml(character.name || `Character ${index + 1}`)}" />
        </div>
        <div class="actions">
          <button type="button" data-collapse-character aria-expanded="${!collapsed}" aria-label="Fold Character ${index + 1}">${collapsed ? "Expand" : "Fold"}</button>
          <button type="button" data-move-character="up" ${index === 0 ? "disabled" : ""}>Up</button>
          <button type="button" data-move-character="down" ${index === (state.currentPreset.prompt_parts?.characters?.length || 0) - 1 ? "disabled" : ""}>Down</button>
          <button type="button" data-toggle-character>${character.enabled === false ? "Off" : "On"}</button>
          <button type="button" data-character-preset-save="${index}">Preset</button>
          <button type="button" data-remove-character="${index}">Delete</button>
        </div>
      </header>
      <div class="character-category-memory" data-category-memory="${index}">${categoryLabel}</div>
      <p class="character-folded-preview">${escapeHtml(character.prompt || "Empty prompt")}</p>
      <div class="character-edit-body">
      <div class="character-tabs">
        <button type="button" data-character-wildcard>Wildcard</button>
        <button type="button" class="${activeTab === "prompt" ? "is-active" : ""}" data-character-tab="prompt">Prompt</button>
        <button type="button" class="${activeTab === "undesired" ? "is-active" : ""}" data-character-tab="undesired" ${medium ? "hidden" : ""}>Undesired Content</button>
        <button type="button" data-expand-prompt="" title="Open a large prompt editor">Expand editor</button>
      </div>
      <textarea class="character-pane ${activeTab === "prompt" ? "is-active" : ""}" data-character-field="prompt" spellcheck="false"></textarea>
      <textarea class="character-pane ${activeTab === "undesired" ? "is-active" : ""}" data-character-field="undesired" ${medium ? "hidden" : ""} spellcheck="false"></textarea>
      <div class="prompt-token-counter character-token-counter is-loading" data-character-token-counter>Loading tokenizer...</div>
      <details class="character-position">
        <summary>${positionStep === "0.001" ? "Position (Advanced)" : "Position"}</summary>
        <div class="center-grid">
          <label>X <input data-character-field="x" type="number" min="0" max="1" step="${positionStep}" value="${escapeHtml(center.x ?? 0.5)}" ${$("characterPositionMode")?.value === "custom" ? "" : "disabled"} /></label>
          <label>Y <input data-character-field="y" type="number" min="0" max="1" step="${positionStep}" value="${escapeHtml(center.y ?? 0.5)}" ${$("characterPositionMode")?.value === "custom" ? "" : "disabled"} /></label>
        </div>
      </details>
      </div>
    </article>
  `;
}

function renderImportCharacterCard(character, index) {
  const centers = Array.isArray(character.centers) && character.centers.length ? character.centers : [{ x: 0.5, y: 0.5 }];
  const center = centers[0] || { x: 0.5, y: 0.5 };
  return `
    <article class="character-card character-import-card">
      <header><h4>Imported Character ${index + 1}</h4></header>
      <p><strong>Prompt</strong>: ${escapeHtml(character.prompt || "(empty)")}</p>
      <p><strong>Undesired</strong>: ${escapeHtml(character.undesired || "(empty)")}</p>
      <p><strong>Position</strong>: ${escapeHtml(center.x ?? 0.5)}, ${escapeHtml(center.y ?? 0.5)}</p>
    </article>
  `;
}

function bindCharacterCardActions() {
  document.querySelectorAll("#characterCards [data-collapse-character]").forEach(button => {
    button.addEventListener("click", () => {
      const card = button.closest(".character-card");
      const index = Number(card.dataset.characterIndex);
      const collapsed = !card.classList.contains("is-collapsed");
      state.characterUiState[index] = { ...state.characterUiState[index], collapsed };
      card.classList.toggle("is-collapsed", collapsed);
      button.textContent = collapsed ? "Expand" : "Fold"; button.setAttribute("aria-expanded", String(!collapsed));
    });
  });
  document.querySelectorAll('#characterCards [data-character-field]').forEach((field) => {
    field.addEventListener("input", () => {
      fields.charactersJson.value = safeJson(getCharactersFromCards());
      syncPresetFromForm();
      const card = field.closest(".character-card");
      if (field.dataset.characterField === "prompt") card.querySelector(".character-folded-preview").textContent = field.value || "Empty prompt";
      const index = Number(card?.dataset.characterIndex);
      if ((field.dataset.characterField === "x" || field.dataset.characterField === "y") && Number.isInteger(index)) {
        selectCharacterPosition(index);
        characterPositionPadController?.setPosition(index, state.currentPreset.prompt_parts.characters[index]?.centers?.[0], { notify: false });
      }
      updateCurrentSummary();
      schedulePromptTokenCounterUpdate();
    });
  });
  document.querySelectorAll("#characterCards [data-character-tab]").forEach((button) => {
    button.addEventListener("click", () => {
      const index = Number(button.closest(".character-card").dataset.characterIndex);
      const characters = getCharactersFromCards();
      setCharacterActiveTab(index, button.dataset.characterTab);
      state.currentPreset.prompt_parts.characters = sanitizeCharacters(characters);
      const card = button.closest(".character-card");
      card.querySelectorAll("[data-character-tab]").forEach(tab => tab.classList.toggle("is-active", tab === button));
      card.querySelectorAll("textarea").forEach(input => input.classList.toggle("is-active", input.dataset.characterField === button.dataset.characterTab));
      card.querySelector(`textarea[data-character-field="${button.dataset.characterTab}"]`).focus();
    });
  });
  document.querySelectorAll("#characterCards [data-move-character]").forEach((button) => {
    button.addEventListener("click", () => {
      const index = Number(button.closest(".character-card").dataset.characterIndex);
      const target = button.dataset.moveCharacter === "up" ? index - 1 : index + 1;
      const characters = getCharactersFromCards();
      if (target < 0 || target >= characters.length) return;
      [characters[index], characters[target]] = [characters[target], characters[index]];
      if (state.selectedCharacterPositionIndex === index) state.selectedCharacterPositionIndex = target;
      else if (state.selectedCharacterPositionIndex === target) state.selectedCharacterPositionIndex = index;
      state.currentPreset.prompt_parts.characters = sanitizeCharacters(renumberCharacters(characters));
      moveCharacterUiState(index, target);
      renderPresetForm();
    });
  });
  document.querySelectorAll("#characterCards [data-toggle-character]").forEach((button) => {
    button.addEventListener("click", () => {
      const index = Number(button.closest(".character-card").dataset.characterIndex);
      const characters = getCharactersFromCards();
      characters[index].enabled = characters[index].enabled === false;
      state.currentPreset.prompt_parts.characters = sanitizeCharacters(characters);
      renderPresetForm();
    });
  });
  document.querySelectorAll("#characterCards [data-character-preset-save]").forEach((button) => {
    button.addEventListener("click", () => {
      openCharacterPresetDialog(Number(button.dataset.characterPresetSave));
    });
  });
  document.querySelectorAll("[data-remove-character]").forEach((button) => {
    button.addEventListener("click", async () => {
      const index = Number(button.dataset.removeCharacter);
      const name = button.closest('.character-card').querySelector('[data-character-field="name"]').value;
      if (!await confirmDeletion({ name: name || `Character ${index + 1}`, impact: 'This Character slot and its unsaved prompt will be removed. Saved presets are kept.' })) return;
      const characters = getCharactersFromCards();
      const removedIndex = Number(button.dataset.removeCharacter);
      characters.splice(removedIndex, 1);
      if (state.selectedCharacterPositionIndex > removedIndex) state.selectedCharacterPositionIndex -= 1;
      else if (state.selectedCharacterPositionIndex === removedIndex) state.selectedCharacterPositionIndex = Math.min(removedIndex, characters.length - 1);
      state.currentPreset.prompt_parts.characters = sanitizeCharacters(renumberCharacters(characters));
      state.characterUiState.splice(Number(button.dataset.removeCharacter), 1);
      renderPresetForm();
    });
  });
}

function getCharactersFromCards() {
  const cards = [...document.querySelectorAll('#characterCards [data-character-scope="preset"]')];
  if (!cards.length) return parseCharactersJson(fields.charactersJson.value);
  const edited = cards.map((card, index) => {
    const value = (field) => card.querySelector(`[data-character-field="${field}"]`);
    return {
      id: state.currentPreset.prompt_parts?.characters?.[index]?.id || `character_${index + 1}`,
      name: value("name").value.trim() || `Character ${index + 1}`,
      enabled: state.currentPreset.prompt_parts?.characters?.[index]?.enabled !== false,
      prompt: readLiteral(value("prompt"), state.currentPreset.prompt_parts?.characters?.[index]?.prompt),
      undesired: readLiteral(value("undesired"), state.currentPreset.prompt_parts?.characters?.[index]?.undesired),
      centers: [{
        x: clampUnit(value("x").value, 0.5),
        y: clampUnit(value("y").value, 0.5),
      }, ...structuredClone((state.currentPreset.prompt_parts?.characters?.[index]?.centers || []).slice(1))],
      position_mode: state.currentPreset.prompt_parts?.characters?.[index]?.position_mode === "custom" ? "custom" : "auto",
    };
  });
  const existing = state.currentPreset.prompt_parts?.characters || [];
  return [...edited, ...structuredClone(existing.slice(cards.length))];
}

function addCharacterCard() {
  syncPresetFromForm();
  const maxCharacters = getModelProfile(state.currentPreset.params?.model).maxCharacters;
  if (state.currentPreset.prompt_parts.characters.length >= maxCharacters) return showToast(`This model supports ${maxCharacters} Character Prompt slots.`, true);
  state.currentPreset.prompt_parts.characters.push({
    id: `character_${Date.now()}`,
    name: `Character ${state.currentPreset.prompt_parts.characters.length + 1}`,
    enabled: true,
    prompt: "",
    undesired: "",
    centers: [{ x: 0.5, y: 0.5 }],
    position_mode: $("characterPositionMode").value === "custom" ? "custom" : "auto",
  });
  state.selectedCharacterPositionIndex = state.currentPreset.prompt_parts.characters.length - 1;
  state.characterUiState.push({ activeTab: "prompt" });
  renderPresetForm();
}

function applyModelCapabilities(profile) {
  const medium = state.currentPreset.params.effort === "medium";
  if (profile.id === NOVELAI_V5_CURATED_MODEL) fields.scale.max = "10";
  else fields.scale.removeAttribute("max");
  $("effortField").hidden = profile.id !== NOVELAI_V5_FULL_MODEL;
  $("effortNotice").hidden = !medium;
  fields.undesiredPrompt.closest("label").hidden = medium;
  for (const field of [fields.steps, fields.sampler, fields.cfgRescale, fields.ucPreset]) field.closest("label").hidden = medium;
  const modelBadge = $("headerModelLabel");
  modelBadge.textContent = `NovelAI Diffusion ${profile.label}`;
  modelBadge.dataset.model = profile.id;
  $("qualityPresetField").hidden = !profile.capabilities.qualityPreset;
  $("transparentBackgroundField").hidden = !profile.capabilities.transparency;
  $("noiseScheduleField").hidden = true;
  $("addCharacterButton").disabled = (state.currentPreset.prompt_parts?.characters?.length || 0) >= profile.maxCharacters;
  const overflow = Math.max(0, (state.currentPreset.prompt_parts?.characters?.length || 0) - profile.maxCharacters);
  $("characterLimitNotice").textContent = overflow ? `${overflow} additional V5 character slots are preserved but excluded from ${profile.label} generation.` : `${profile.label}: up to ${profile.maxCharacters} Character Prompt slots.`;
  $("modelCapabilityNotice").textContent = profile.id === NOVELAI_V5_CURATED_MODEL
    ? "V5 Curated does not support Inpaint."
    : "V5 Full: generate one PNG at a time. Inpaint keeps the existing cost-saving strategy.";
  generationModeController.setSupportedModes(profile.modes, state.modeByModel[profile.id]);
  $("datasetField").hidden = generationModeController.getMode() === "inpaint";
}

function syncCharacterUiStateLength(characters) {
  const count = Array.isArray(characters) ? characters.length : 0;
  while (state.characterUiState.length < count) state.characterUiState.push({ activeTab: "prompt" });
  if (state.characterUiState.length > count) state.characterUiState.length = count;
}

function getCharacterActiveTab(index) {
  if (state.currentPreset?.params.effort === "medium") return "prompt";
  return state.characterUiState[index]?.activeTab === "undesired" ? "undesired" : "prompt";
}

function setCharacterActiveTab(index, activeTab) {
  syncCharacterUiStateLength(state.currentPreset.prompt_parts?.characters || []);
  state.characterUiState[index] = {
    ...(state.characterUiState[index] || {}),
    activeTab: activeTab === "undesired" ? "undesired" : "prompt",
  };
}

function moveCharacterUiState(from, to) {
  syncCharacterUiStateLength(state.currentPreset.prompt_parts?.characters || []);
  [state.characterUiState[from], state.characterUiState[to]] = [state.characterUiState[to], state.characterUiState[from]];
}

function renderHistoryItem(item) {
  const size = item.width && item.height ? `${item.width}x${item.height}` : "unknown size";
  const selection = historySelection.snapshot();
  const selected = historySelection.has(item.id);
  return `
    <article class="history-card${selection.active ? " is-selection-mode" : ""}${selected ? " is-bulk-selected" : ""}" data-generation-id="${escapeHtml(item.id)}">
      ${selection.active ? `<button type="button" class="history-select-toggle" data-select-generation="${escapeHtml(item.id)}" aria-label="Select History item" aria-pressed="${selected}">✓</button>` : ""}
      <img src="${escapeHtml(toBrowserPath(item.image_path))}" alt="Generated image, seed ${escapeHtml(item.seed ?? "unknown")}" loading="lazy" data-view-generation="${escapeHtml(item.id)}" />
      <div>
        <span class="history-mode">${escapeHtml(item.image_tool ? getImageToolLabel(item.image_tool) : formatGenerationMode(item.mode))}</span>
        <strong>Seed ${escapeHtml(item.seed ?? "unknown")}</strong>
        <small>${escapeHtml(size)} · ${escapeHtml(item.model || "")} ${escapeHtml(item.effort || "")}</small>
        <small>${escapeHtml(formatDateTime(item.created_at))}</small>
        <div class="actions compact-actions">
          <button data-generation-id="${escapeHtml(item.id)}">View</button>
          <button data-download-generation="${escapeHtml(item.id)}">Save</button>
          ${item.mode === "inpaint" ? `<button data-export-pair="${escapeHtml(item.id)}">Export pair</button>` : ""}
          <button data-delete-generation="${escapeHtml(item.id)}">Delete</button>
        </div>
        <details class="history-reuse-details">
          <summary>Reuse</summary>
          <div class="actions compact-actions">
            <button data-apply-generation-preset="${escapeHtml(item.id)}">Apply Preset</button>
            <button data-apply-generation-seed="${escapeHtml(item.id)}">Apply Seed</button>
            <button data-apply-generation-params="${escapeHtml(item.id)}">Apply Params</button>
            <button data-use-generation-source="${escapeHtml(item.id)}">Use as Source</button>
          </div>
        </details>
      </div>
    </article>
  `;
}

function renderGenerationSummary(response) {
  const summary = response.summary || {};
  return `
      <div class="result-meta-line">${escapeHtml(formatGenerationMeta(summary))}</div>
    `;
}

function openGenerationViewer(response) {
  const generation = response.generation || {};
  const summary = response.summary || {};
  openImageViewer({
    title: `Seed ${summary.seed ?? "unknown"}`,
    imagePath: toBrowserPath(generation.image_path),
    meta: formatGenerationMeta(summary),
    id: generation.id,
    kind: "latest",
  });
}

function openStoredGenerationViewer(generation) {
  const info = generation.generation || {};
  const imagePath = generation.output?.image_filename || generation.image_path;
  openImageViewer({
    title: generation.image_operation ? getImageToolLabel(generation.image_operation.tool) : `Seed ${info.seed ?? "unknown"}`,
    imagePath: toBrowserPath(imagePath),
    meta: formatGenerationMeta(info),
    id: generation.generation_id || generation.id,
    kind: "history",
    generation,
  });
}

function openImageViewer({ title, imagePath, meta = "", id = "", kind = "generic", generation = null }) {
  $("viewerReuseActions").hidden = kind !== "history";
  if (kind !== "history") {
    historyViewGuard.cancel();
    state.historyLoadingGenerationId = "";
  }
  $("imageViewerTitle").textContent = title || "Generation Preview";
  $("imageViewerMeta").textContent = meta || "Preview image";
  $("imageViewerImage").src = imagePath || "";
  $("imageViewerImage").dataset.historyGenerationId = kind === "history" ? id : "";
  $("imageViewerSummary").textContent = meta || "";
  state.imageViewerContext = { id, imagePath, kind };
  $("imageViewerDeleteButton").hidden = !id;
  renderHistoryViewerDetails(kind === "history" ? generation : null);
  if (!$("imageViewerDialog").open) $("imageViewerDialog").showModal();
  syncHistoryViewerNavigation();
}

function renderHistoryViewerDetails(generation) {
  const details = $("imageViewerHistoryDetails");
  details.hidden = !generation;
  if (!generation) {
    details.open = false;
    for (const id of ["imageViewerHistoryId", "imageViewerCreatedAt", "imageViewerPrompt", "imageViewerUndesired", "imageViewerHistoryMetadata"]) {
      $(id).textContent = "";
    }
    return;
  }
  const info = generation.generation || {};
  $("imageViewerHistoryId").textContent = generation.generation_id || generation.id || "";
  $("imageViewerCreatedAt").textContent = generation.created_at || "Unknown";
  $("imageViewerPrompt").textContent = info.prompt || "(empty)";
  $("imageViewerUndesired").textContent = info.undesired_prompt || "(empty)";
  $("imageViewerHistoryMetadata").textContent = [
    generation.preset?.name ? `Preset ${generation.preset.name}` : "",
    generation.preset?.schema ? `Schema ${generation.preset.schema}` : "",
    generation.app?.version ? `Chaessi ${generation.app.version}` : "",
    generation.output?.response_content_type || "",
  ].filter(Boolean).join(" · ") || "No additional metadata.";
}

async function deleteViewedGeneration() {
  if (historySelection.snapshot().busy) return showToast("History deletion is already in progress.", true);
  const context = state.imageViewerContext;
  if (!context?.id) return showToast("No viewed generation to delete.", true);
  if (!await confirmDeletion({ name: context.id, impact: 'This History image, metadata and associated files will be permanently deleted.', image: $('imageViewerImage').src })) return;
  const previousItems = [...state.generations];
  const activeViewerId = getActiveHistoryViewerId();
  await deleteJson(`/api/generations/${encodeURIComponent(context.id)}`);
  if (state.lastGenerationResponse?.generation?.id === context.id) {
    clearLatestGenerationState();
    setSummary($("generateStatus"), "Generation deleted with image, sidecar, and payload.", true);
  }
  if (context.kind === "history") {
    await applyHistoryRemoval(previousItems, new Set([context.id]), activeViewerId || context.id);
  } else {
    closeImageViewer();
    await loadHistory(false);
  }
  showToast("Generation deleted with image, sidecar, and payload.");
}

function formatGenerationMeta(source) {
  if (source.mode === 'image-tool') return [getImageToolLabel(source.image_tool || source.action), source.width && source.height ? `${source.width}x${source.height}` : '', source.effort ? t('Prompt origin: Effort {value}', { value: source.effort }) : ''].filter(Boolean).join(' · ');
  return [
    source.mode ? formatGenerationMode(source.mode) : "",
    source.model,
    source.effort ? `Effort ${source.effort === "medium" ? "Medium" : "High"}` : "",
    source.width && source.height ? `${source.width}x${source.height}` : "",
    source.steps !== undefined ? `${source.steps} steps` : "",
    source.scale !== undefined ? `scale ${source.scale}` : "",
    source.cfg_rescale !== undefined ? `cfg ${source.cfg_rescale}` : "",
    source.sampler,
    source.noise_schedule,
    source.seed !== undefined ? `seed ${source.seed}` : "",
    source.strength !== undefined ? `strength ${source.strength}` : "",
    source.mode === "image-to-image" && source.noise !== undefined ? `noise ${source.noise}` : "",
    source.mode === "inpaint" && source.feather !== undefined ? `feather ${source.feather}%` : "",
    source.mode === "inpaint" && source.generation_padding !== undefined ? `padding ${source.generation_padding}px` : "",
    source.mode === "inpaint" && source.add_original_image !== undefined
      ? `original ${source.add_original_image ? "on" : "off"}`
      : "",
  ].filter(Boolean).join(" · ");
}

function formatGenerationMode(mode) {
  if (mode === 'image-tool') return 'Image tools';
  if (mode === "image-to-image") return "Image to Image";
  if (mode === "inpaint") return "Inpaint";
  return "Text to Image";
}

function formatDateTime(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

function updateCurrentSummary() {
  updatePromptWorkflowStatus();
  if (!state.currentPreset) return;
  const preset = state.currentPreset;
  const params = preset.params?.effort === "medium" ? getEffectiveParams(preset) : preset.params || {};
  const characters = preset.prompt_parts?.characters || [];
  $("summaryName").textContent = preset.metadata?.name || "Untitled";
  $("summaryModel").textContent = params.model || "";
  $("summaryBase").textContent = `${(preset.prompt_parts?.base || "").length} chars`;
  $("summaryUndesired").textContent = params.effort === "medium" ? t("Heavy UC (fixed)") : `${(preset.prompt_parts?.undesired || "").length} chars`;
  $("summaryCharacters").textContent = `${characters.filter((item) => item.enabled !== false).length} enabled`;
  $("summarySize").textContent = `${params.width} x ${params.height} / ${params.steps} steps / scale ${params.scale}`;
  $("summarySampler").textContent = params.sampler || "k_euler_ancestral";
  $("summarySeed").textContent = params.seed ?? "random";
  $("summaryImport").textContent = state.lastImportedSource || "none";
  if (state.lastGeneratedImage) $("summaryThumb").src = state.lastGeneratedImage;
  else $("summaryThumb").removeAttribute("src");
}

function setSummary(element, text, ok = false, error = false) {
  if (error) text = formatUIError(text);
  element.title = text;
  element.textContent = text;
  element.classList.toggle("ok", ok);
  element.classList.toggle("error", error);
}

async function withButton(button, label, fn, onError) {
  const previous = button.textContent;
  button.disabled = true;
  button.textContent = label;
  try {
    return await fn();
  } catch (error) {
    if (onError) await onError(error);
    showToast(error.message, true);
  } finally {
    button.disabled = false;
    button.textContent = previous;
  }
}

function showToast(message, isError = false) {
  if (isError) message = formatUIError(message);
  const toast = $("toast");
  toast.textContent = message;
  toast.style.borderColor = isError ? "rgba(251, 113, 133, 0.55)" : "rgba(103, 232, 249, 0.35)";
  toast.classList.add("is-visible");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("is-visible"), 2600);
}

function numberValue(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function optionalNumber(value) {
  if (value === "" || value === null || value === undefined) return undefined;
  const number = Number(value);
  return Number.isFinite(number) ? number : undefined;
}

function renderSelect(select, items) {
  select.innerHTML = sortPresets(items)
    .map((item) => `<option data-no-i18n value="${escapeHtml(item.id)}">${escapeHtml(item.name || item.id)} - ${escapeHtml(item.updated_at || "")}</option>`)
    .join("");
}

async function loadCharacterPresetCategories() {
  const response = await getJson("/api/character-preset-categories");
  applyCharacterPresetCategoryResponse(response);
  if (response.warning) showToast(response.warning, true);
  return response;
}

function applyCharacterPresetCategoryResponse(response) {
  state.characterPresetCategories = Array.isArray(response?.categories) && response.categories.length
    ? response.categories.map((category, order) => ({
      name: normalizeCharacterPresetCategory(category.name),
      order: Number.isFinite(Number(category.order)) ? Number(category.order) : order,
      builtIn: category.builtIn === true,
      subcategories: uniqueNames(category.subcategories || []),
    }))
    : cloneBuiltInCharacterPresetCategories();
  syncCharacterPresetSaveCategoryOptions(state.characterPresets);
  syncCharacterCategoryFilterOptions(state.characterPresets);
}

function initializeCharacterPresetCategoryControls() {
  syncCharacterPresetSaveCategoryOptions(state.characterPresets, DEFAULT_CHARACTER_PRESET_CATEGORY);
  $("characterPresetSubCategoryInput").innerHTML = `<option value="">None</option>`;
  $("characterPresetSubCategoryInput").value = "";
  syncCharacterSubCategoryInput();
  syncCharacterCategoryFilterOptions(state.characterPresets);
}

// Save numbered-field preferences separately from presets and temporary editor UI state.
function rememberCharacterPresetCategoryFilter() {
  const filter = {
    category: state.dialogCharacterCategoryFilter,
    subCategory: state.dialogCharacterSubCategoryFilter,
  };
  if (state.characterPresetContextType === "base") {
    state.basePresetCategoryFilter = filter;
    return;
  }
  if (!characterPresetPreferences.set(state.characterPresetContextIndex, filter)) {
    showToast("Could not save Preset category preferences on this device. This selection may not survive an app restart.", true);
  }
  const badge = document.querySelector(`[data-category-memory="${state.characterPresetContextIndex}"]`);
  if (badge) badge.innerHTML = [filter.category, filter.subCategory].filter(Boolean).map(categoryMarkup).join(" › ") || "All categories";
}

function restoreCharacterPresetCategoryFilter() {
  const filter = state.characterPresetContextType === "base"
    ? state.basePresetCategoryFilter
    : characterPresetPreferences.get(state.characterPresetContextIndex);
  state.dialogCharacterCategoryFilter = filter?.category || "";
  state.dialogCharacterSubCategoryFilter = filter?.subCategory || "";
}

function updateCharacterPresetDialogStatusCopy() {
  setSummary(
    $("characterPresetDialogStatus"),
    `Choose a saved character preset to load into ${getCharacterPresetDialogTargetLabel()}, or use Save As to create a new one.`,
    false,
  );
}

function getCharacterPresetDialogTargetLabel() {
  if (state.characterPresetContextType === "base") return "Base Prompt";
  if (state.characterPresetContextIndex !== null) return `Slot ${state.characterPresetContextIndex + 1}`;
  return "the selected target";
}

function syncCharacterPresetSaveCategoryOptions(items, preferredValue) {
  const select = $("characterPresetCategoryInput");
  const selected = preferredValue ?? select.value ?? DEFAULT_CHARACTER_PRESET_CATEGORY;
  const categories = getAllCharacterPresetCategories(items).map((category) => category.name);
  select.innerHTML = categories
    .map(categoryOption)
    .join("");
  select.value = categories.includes(normalizeCharacterPresetCategory(selected))
    ? normalizeCharacterPresetCategory(selected)
    : DEFAULT_CHARACTER_PRESET_CATEGORY;
  syncCharacterSubCategoryInput();
}

function syncCharacterCategoryFilterOptions(items) {
  const categories = getAllCharacterPresetCategories(items).map((category) => category.name);
  $("dialogCharacterCategoryFilter").innerHTML = [
    `<option value="">All categories</option>`,
    ...categories.map(categoryOption),
  ].join("");
  if (!categories.includes(state.dialogCharacterCategoryFilter)) state.dialogCharacterCategoryFilter = "";
  $("dialogCharacterCategoryFilter").value = state.dialogCharacterCategoryFilter;
  syncCharacterSubCategoryFilter();
}

function syncCharacterSubCategoryInput(preferredValue) {
  const input = $("characterPresetSubCategoryInput");
  const subcategories = getCharacterPresetSubcategories($("characterPresetCategoryInput").value);
  const selected = preferredValue ?? input.value ?? "";
  $("characterPresetSubCategoryLabel").hidden = !subcategories.length;
  input.disabled = !subcategories.length;
  input.innerHTML = [
    `<option value="">None</option>`,
    ...subcategories.map(categoryOption),
  ].join("");
  input.value = subcategories.includes(selected) ? selected : "";
}

function syncCharacterSubCategoryFilter() {
  const subcategories = getCharacterPresetSubcategories(state.dialogCharacterCategoryFilter);
  $("dialogCharacterSubCategoryFilterLabel").hidden = !subcategories.length;
  $("dialogCharacterSubCategoryFilter").disabled = !subcategories.length;
  $("dialogCharacterSubCategoryFilter").innerHTML = [
    `<option value="">All subcategories</option>`,
    ...subcategories.map(categoryOption),
  ].join("");
  if (!subcategories.includes(state.dialogCharacterSubCategoryFilter)) state.dialogCharacterSubCategoryFilter = "";
  $("dialogCharacterSubCategoryFilter").value = state.dialogCharacterSubCategoryFilter;
}

function getCharacterPresetSubCategoryInputValue() {
  return $("characterPresetSubCategoryInput").disabled ? "" : $("characterPresetSubCategoryInput").value || "";
}

function getFilteredDialogCharacterPresets() {
  const category = state.dialogCharacterCategoryFilter;
  let items = state.characterPresets;
  if (category) items = items.filter((item) => normalizeCharacterPresetCategory(item.category) === category);
  if (category && state.dialogCharacterSubCategoryFilter) {
    items = items.filter((item) => normalizeCharacterPresetSubCategory(item) === state.dialogCharacterSubCategoryFilter);
  }
  const query = $("characterPresetSearch").value.trim().toLocaleLowerCase();
  items = query ? items.filter(item => [item.name, item.category, item.subCategory, t(item.category || ''), t(item.subCategory || '')].join(" ").toLocaleLowerCase(getLanguage()).includes(query)) : items;
  return sortPresets(items, $('characterPresetSort')?.value);
}

function normalizeCharacterPresetCategory(value) {
  return normalizeCharacterPresetCategoryName(value);
}

function normalizeCharacterPresetSubCategory(item) {
  return String(item?.subCategory ?? item?.subcategory ?? "").trim();
}

function getAllCharacterPresetCategories(items = state.characterPresets) {
  const categories = state.characterPresetCategories.map((category) => ({
    ...category,
    subcategories: [...(category.subcategories || [])],
  }));
  for (const item of items || []) {
    const categoryName = normalizeCharacterPresetCategory(item.category);
    let category = categories.find((candidate) => candidate.name === categoryName);
    if (!category) {
      category = { name: categoryName, order: categories.length, builtIn: false, orphan: true, subcategories: [] };
      categories.push(category);
    }
    const subCategory = normalizeCharacterPresetSubCategory(item);
    if (subCategory && !category.subcategories.includes(subCategory)) category.subcategories.push(subCategory);
  }
  const collator = new Intl.Collator(getLanguage(), { numeric: true, sensitivity: 'base' });
  return categories.map(category => ({ ...category, subcategories: [...category.subcategories].sort((a, b) => collator.compare(categoryDisplayName(a), categoryDisplayName(b))) }))
    .sort((a, b) => collator.compare(categoryDisplayName(a.name), categoryDisplayName(b.name)));
}

function getCharacterPresetSubcategories(category, items = state.characterPresets) {
  if (!category) return [];
  return getAllCharacterPresetCategories(items)
    .find((item) => item.name === normalizeCharacterPresetCategory(category))?.subcategories || [];
}

function uniqueNames(values) {
  const names = [];
  for (const value of values) {
    const name = String(value || "").trim();
    if (name && !names.includes(name)) names.push(name);
  }
  return names;
}

function openCharacterPresetCategoryManager() {
  renderCharacterPresetCategoryManager();
  setSummary($("categoryManagerStatus"), "Add-only category management. Existing names are not changed or deleted.", false);
  $("characterPresetCategoryManagerDialog").showModal();
}

function renderCharacterPresetCategoryManager(preferredCategory) {
  const categories = state.characterPresetCategories;
  $("categoryManagerCategoryList").innerHTML = categories.map((category) => `
    <li>
      <strong>${categoryMarkup(category.name)}</strong>
      <span>${category.builtIn ? "Built-in" : "Custom"} | ${category.subcategories.length} subcategories</span>
    </li>
  `).join("");
  const parentSelect = $("categoryManagerParentCategorySelect");
  const selected = preferredCategory || parentSelect.value || categories[0]?.name || "";
  parentSelect.innerHTML = categories
    .map(category => categoryOption(category.name))
    .join("");
  parentSelect.value = categories.some((category) => category.name === selected) ? selected : categories[0]?.name || "";
  renderCategoryManagerSubcategories();
}

function renderCategoryManagerSubcategories() {
  const category = state.characterPresetCategories.find((item) => item.name === $("categoryManagerParentCategorySelect").value);
  $("categoryManagerSubCategoryList").innerHTML = category?.subcategories.length
    ? category.subcategories.map((name) => `<li>${categoryMarkup(name)}</li>`).join("")
    : "<li>No subcategories yet.</li>";
}

async function addManagedCharacterPresetCategory() {
  const button = $("categoryManagerAddCategoryButton");
  await withButton(button, "Adding", async () => {
    const response = await postJson("/api/character-preset-categories", {
      name: $("categoryManagerNewCategoryInput").value,
    });
    applyCharacterPresetCategoryResponse(response);
    $("categoryManagerNewCategoryInput").value = "";
    renderCharacterPresetCategoryManager(response.categories.at(-1)?.name);
    setSummary($("categoryManagerStatus"), "Category added.", true);
  }, (error) => setSummary($("categoryManagerStatus"), error.message, false, true));
}

async function addManagedCharacterPresetSubcategory() {
  const button = $("categoryManagerAddSubCategoryButton");
  await withButton(button, "Adding", async () => {
    const parent = $("categoryManagerParentCategorySelect").value;
    const response = await postJson("/api/character-preset-categories/subcategories", {
      category: parent,
      name: $("categoryManagerNewSubCategoryInput").value,
    });
    applyCharacterPresetCategoryResponse(response);
    $("categoryManagerNewSubCategoryInput").value = "";
    renderCharacterPresetCategoryManager(parent);
    setSummary($("categoryManagerStatus"), "Subcategory added.", true);
  }, (error) => setSummary($("categoryManagerStatus"), error.message, false, true));
}

function getCharacterPresetNavigation() {
  // Navigation belongs to numbered fields, independently of their loaded preset.
  const key = state.characterPresetContextType === "base" ? "base" : state.characterPresetContextIndex;
  if (!characterPresetNavigation.has(key)) {
    characterPresetNavigation.set(key, {
      pages: createPagedListController(50, { rememberLimit: true }),
      scrollTop: 0,
      sort: initialCharacterPresetSort,
    });
  }
  return characterPresetNavigation.get(key);
}

function rememberCharacterPresetScroll() {
  const cards = $("dialogCharacterPresetCards");
  // Hidden browse panes report zero, which must not replace their saved position.
  if ($("characterPresetDialog").open && cards.getClientRects().length
    && renderedCharacterPresetNavigation === getCharacterPresetNavigation()) {
    getCharacterPresetNavigation().scrollTop = cards.scrollTop;
  }
}

function restoreCharacterPresetScroll() {
  const cards = $("dialogCharacterPresetCards");
  if ($("characterPresetDialog").open && cards.getClientRects().length) {
    cards.scrollTop = getCharacterPresetNavigation().scrollTop;
  }
}

function renderDialogCharacterPresetCards(items, { resetScroll = false, restoreScroll = false } = {}) {
  if (!restoreScroll) rememberCharacterPresetScroll();
  const navigation = getCharacterPresetNavigation();
  if (resetScroll) navigation.scrollTop = 0;
  if (items !== undefined) navigation.pages.reset(items);
  const page = navigation.pages.snapshot();
  const selectedId = state.selectedDialogCharacterPresetId || "";
  $("dialogCharacterPresetCards").innerHTML = page.items.map((item) => renderDialogCharacterPresetCard(item, selectedId)).join("")
    || "<div class=\"summary\">No character presets in this category.</div>";
  if (selectedId) {
    selectDialogCharacterPreset(selectedId, { silent: true });
  } else {
    $("dialogCharacterPresetList").value = "";
  }
  $("dialogCharacterPresetPagination").hidden = !page.hasMore;
  $("dialogCharacterPresetLoadMoreButton").textContent = page.hasMore
    ? `Load ${Math.min(50, page.totalCount - page.visibleCount)} more (${page.visibleCount}/${page.totalCount})`
    : `All ${page.totalCount} loaded`;
  renderedCharacterPresetNavigation = navigation;
  restoreCharacterPresetScroll();
}

function loadMoreDialogCharacterPresets() {
  getCharacterPresetNavigation().pages.loadMore();
  renderDialogCharacterPresetCards();
}

async function handleDialogCharacterPresetClick(event) {
  const target = event.target instanceof Element ? event.target : null;
  if (!target) return;
  try {
    const load = target.closest("[data-dialog-character-load]");
    if (load) {
      selectDialogCharacterPreset(load.dataset.dialogCharacterLoad);
      await applyCharacterPreset({ dialog: true });
      return;
    }
    const add = target.closest("[data-dialog-character-add]");
    if (add) {
      selectDialogCharacterPreset(add.dataset.dialogCharacterAdd);
      await addCharacterPresetToTarget();
      return;
    }
    const remove = target.closest("[data-dialog-character-delete]");
    if (remove) {
      selectDialogCharacterPreset(remove.dataset.dialogCharacterDelete);
      await deleteCharacterPreset({ dialog: true });
      return;
    }
    const card = target.closest("[data-dialog-character-preset-id]");
    if (card) selectDialogCharacterPreset(card.dataset.dialogCharacterPresetId);
  } catch (error) {
    showToast(error.message, true);
  }
}

function renderDialogCharacterPresetCard(item, selectedId) {
  const thumb = item.thumbnail_path
    ? `<img src="${escapeHtml(toBrowserPath(item.thumbnail_path))}?v=${encodeURIComponent(item.updated_at || "")}" alt="" loading="lazy" decoding="async" />`
    : "Slot";
  const name = item.name || item.id;
  const category = normalizeCharacterPresetCategory(item.category);
  const subCategory = normalizeCharacterPresetSubCategory(item);
  const categoryLabel = [category, subCategory].filter(Boolean).map(categoryMarkup).join(' / ');
  return `
    <article class="character-preset-card ${item.id === selectedId ? "is-selected" : ""}" data-dialog-character-preset-id="${escapeHtml(item.id)}">
      <div class="character-preset-thumb">${thumb}</div>
      <div>
        <strong data-no-i18n>${escapeHtml(name)}</strong>
        <span class="character-preset-category">${categoryLabel}</span>
        <small>Updated ${escapeHtml(item.updated_at || "unknown")}</small>
        <div class="actions">
          <button type="button" data-dialog-character-load="${escapeHtml(item.id)}" title="Replace this slot with the preset">Load</button>
          <button type="button" data-dialog-character-add="${escapeHtml(item.id)}" title="Keep this slot and append the preset prompt">Add</button>
          <button type="button" data-dialog-character-delete="${escapeHtml(item.id)}">Delete</button>
        </div>
      </div>
    </article>
  `;
}

function selectDialogCharacterPreset(id, { silent = false } = {}) {
  state.selectedDialogCharacterPresetId = id || "";
  $("dialogCharacterPresetList").value = state.selectedDialogCharacterPresetId;
  document.querySelectorAll("[data-dialog-character-preset-id]").forEach((card) => {
    card.classList.toggle("is-selected", card.dataset.dialogCharacterPresetId === state.selectedDialogCharacterPresetId);
  });
  const item = state.characterPresets.find((preset) => preset.id === state.selectedDialogCharacterPresetId);
  if (item?.thumbnail_path) {
    setCharacterThumbnailPreview(`${toBrowserPath(item.thumbnail_path)}?v=${encodeURIComponent(item.updated_at || "")}`);
    state.characterThumbnailBlob = null;
  } else if (id) {
    clearCharacterThumbnailPreview({ markCleared: false });
  }
  if (item?.category) syncCharacterPresetSaveCategoryOptions(state.characterPresets, normalizeCharacterPresetCategory(item.category));
  syncCharacterSubCategoryInput(normalizeCharacterPresetSubCategory(item));
  if (item?.name) $("characterPresetNameInput").value = item.name;
  if (!silent && id) {
    setSummary(
      $("characterPresetDialogStatus"),
      `Character preset selected. Load will replace ${getCharacterPresetDialogTargetLabel()}; Save overwrites the preset.`,
      true,
    );
  }
}

function downloadPath(path, filename) {
  const anchor = document.createElement("a");
  anchor.href = path;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
}

function safeJson(value) {
  return JSON.stringify(value, null, 2);
}

function toBrowserPath(filePath) {
  if (!filePath) return "";
  return `/${String(filePath).replaceAll("\\", "/")}`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
