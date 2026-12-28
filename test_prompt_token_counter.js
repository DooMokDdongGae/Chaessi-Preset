import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolvePresetRandomPrompts } from "./src/services/prompt-random-resolver.js";
import { inflateRawSync } from "node:zlib";
import { NovelAiQwenTokenizer } from "./src/ui/novelai-qwen-tokenizer.js";
import {
  analyzePresetPromptTokens,
  countPromptText,
  expandRandomPrompt,
  formatPromptTokenCounter,
  getPromptTokenCounterState,
} from "./src/ui/prompt-token-counter.js";

const data = await readFile(new URL("./assets/tokenizers/qwen35-tokenizer.deflate", import.meta.url));
const tokenizer = new NovelAiQwenTokenizer(JSON.parse(inflateRawSync(data)));

const preset = {
  prompt_parts: {
    base: "girl",
    undesired: "",
    characters: [{ id: "c1", enabled: true, prompt: "girl, ", undesired: "" }],
  },
  params: { model: "nai-diffusion-5-full", qualityPreset: "standard", ucPreset: 0 },
};
const analysis = analyzePresetPromptTokens(preset, tokenizer);
assert.deepEqual(analysis.basePrompt, {
  min: 9,
  max: 9,
  estimated: false,
  combinations: 1,
  context: { min: 12, max: 12, estimated: false },
});
assert.equal(analysis.characters[0].prompt.min, 3);
assert.deepEqual(analysis.positiveContext, { min: 12, max: 12, estimated: false });
assert.equal(analysis.baseUndesired.min, 60);
assert.equal(analysis.characters[0].undesired.min, 0);
assert.deepEqual(analysis.negativeContext, { min: 60, max: 60, estimated: false });

const withoutQuality = structuredClone(preset);
withoutQuality.params.qualityPreset = "none";
assert.equal(analyzePresetPromptTokens(withoutQuality, tokenizer).basePrompt.min, 1);

const disabledCharacter = structuredClone(preset);
disabledCharacter.prompt_parts.characters[0].enabled = false;
const disabledAnalysis = analyzePresetPromptTokens(disabledCharacter, tokenizer);
assert.equal(disabledAnalysis.characters.length, 0);
assert.equal(disabledAnalysis.positiveContext.max, 9);
assert.equal(disabledAnalysis.negativeContext.max, 60);

function assertExactMaximum(text) {
  const expanded = expandRandomPrompt(text, Number.MAX_SAFE_INTEGER, tokenizer);
  const expected = Math.max(...expanded.variants.map((variant) => tokenizer.count(variant)));
  const range = countPromptText(text, tokenizer);
  assert.equal(range.max, expected, text);
  assert.equal(range.estimated, false, text);
  assert.notEqual(range.max, tokenizer.count(text), `Unresolved syntax was counted: ${text}`);
  return range;
}

for (const text of [
  "||a|B|c||",
  "girl, ||red dress|blue jacket|black evening gown||",
  "||red|blue|deep crimson||, long hair",
  "portrait of ||a woman|two women|a woman standing beside a window||, soft lighting",
  "||red|blue|| dress, ||indoors|city street|luxury hotel lobby||",
]) {
  assertExactMaximum(text);
}

const randomRange = countPromptText("||red|blue|deep crimson||", tokenizer);
assert.deepEqual(randomRange, { min: 1, max: 2, estimated: false, combinations: 3 });
assert.equal(formatPromptTokenCounter(randomRange, 1471), "2 tokens | context 2 / 1471");
assert.equal(formatPromptTokenCounter(randomRange, 1471).includes("-"), false);

const twoBlocks = expandRandomPrompt(
  "||red|blue|| dress, ||smiling|shy|| expression",
  256,
  tokenizer,
);
assert.equal(twoBlocks.exact, true);
assert.equal(twoBlocks.variants.length, 4);
assert.ok(twoBlocks.variants.includes("blue dress, shy expression"));

assert.ok(tokenizer.count("a1b2c3d4") > tokenizer.count("internationalization"));
assert.ok("a1b2c3d4".length < "internationalization".length);
const tokenOrderRange = assertExactMaximum("||internationalization|a1b2c3d4||");
assert.equal(tokenOrderRange.max, tokenizer.count("a1b2c3d4"));

const emptyBlock = "||||";
const emptyPreset = structuredClone(preset);
emptyPreset.prompt_parts.base = emptyBlock;
const emptyResolved = resolvePresetRandomPrompts(emptyPreset, () => 0);
assert.equal(emptyResolved.prompt_parts.base, emptyBlock);
assert.equal(countPromptText(emptyBlock, tokenizer).max, tokenizer.count(emptyBlock));

const exactly256 = Array(4).fill("||a|B|c|deep crimson||").join(", ");
const exactly256Expanded = expandRandomPrompt(exactly256, 256, tokenizer);
assert.equal(exactly256Expanded.exact, true);
assert.equal(exactly256Expanded.combinations, 256);
assert.equal(exactly256Expanded.variants.length, 256);
assertExactMaximum(exactly256);

const over256 = Array(5).fill("||internationalization|a1b2c3d4|A|B||").join(", ");
const over256Set = expandRandomPrompt(over256, 256, tokenizer);
assert.equal(over256Set.exact, false);
assert.equal(over256Set.combinations, 1024);
assert.equal(over256Set.variants.length, 1);
assert.equal(over256Set.variants[0].includes("||"), false);
assert.equal(over256Set.variants[0].includes("|"), false);
assert.equal(over256Set.variants[0], Array(5).fill("a1b2c3d4").join(", "));
const over256Range = countPromptText(over256, tokenizer, 256);
assert.equal(over256Range.estimated, true);
assert.equal(over256Range.min, over256Range.max);
assert.equal(over256Range.max, tokenizer.count(over256Set.variants[0]));
assert.notEqual(over256Range.max, tokenizer.count(over256));

const manyBlocks = Array(100).fill("||a|B|c||").join(", ");
const startedAt = performance.now();
const manyRange = countPromptText(manyBlocks, tokenizer, 256);
const elapsedMs = performance.now() - startedAt;
assert.equal(manyRange.estimated, true);
assert.equal(manyRange.min, manyRange.max);
assert.ok(elapsedMs < 1000, `Large Random Prompt count took ${elapsedMs.toFixed(1)}ms`);

for (const [wordCount, expectedTotal, expectedState] of [
  [1459, 1470, "near"],
  [1460, 1471, "near"],
  [1461, 1472, "over"],
]) {
  const boundaryPreset = structuredClone(preset);
  boundaryPreset.prompt_parts.base = Array(wordCount).fill("girl").join(" ");
  const boundary = analyzePresetPromptTokens(boundaryPreset, tokenizer);
  assert.equal(boundary.positiveContext.max, expectedTotal);
  assert.equal(getPromptTokenCounterState(boundary.basePrompt, boundary.limit), expectedState);
}

const randomPreset = structuredClone(preset);
randomPreset.prompt_parts.base = "||red|blue|deep crimson|| dress";
const original = structuredClone(randomPreset);
const resolved = resolvePresetRandomPrompts(randomPreset, () => 0.5);
assert.deepEqual(randomPreset, original);
assert.equal(resolved.prompt_parts.base.includes("||"), false);
const resolvedAnalysis = analyzePresetPromptTokens(resolved, tokenizer);
assert.equal(resolvedAnalysis.basePrompt.min, resolvedAnalysis.basePrompt.max);
assert.equal(resolvedAnalysis.basePrompt.estimated, false);

console.log("Prompt token counter tests passed.");
