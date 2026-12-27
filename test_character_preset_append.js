import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { appendPresetToCharacter, appendPromptText } from "./src/ui/preset-append.js";
import { messages } from "./src/ui/translations.js";

// Joins with NovelAI's comma separator and tidies stray commas/spaces.
assert.equal(appendPromptText("1boy, minseo, black hair", "white shirt, jeans"), "1boy, minseo, black hair, white shirt, jeans");
assert.equal(appendPromptText("1boy, minseo,  ", " , white shirt,"), "1boy, minseo, white shirt");
assert.equal(appendPromptText("", "white shirt"), "white shirt");
assert.equal(appendPromptText("1boy", ""), "1boy");
assert.equal(appendPromptText(undefined, undefined), "");
// Multi-line prompts keep their line breaks.
assert.equal(appendPromptText("1boy,\nminseo", "jeans"), "1boy,\nminseo, jeans");
// The same tags already present in order are not added twice.
assert.equal(appendPromptText("1boy, white shirt, jeans, smile", "white shirt, jeans"), "1boy, white shirt, jeans, smile");
// A tag that only contains the new tag as a substring is not a duplicate.
assert.equal(appendPromptText("1boy, t-shirt", "shirt"), "1boy, t-shirt, shirt");

// Slot identity, name, on/off state and position are kept; only prompt text grows.
const slot = { id: "character_1", name: "Minseo", enabled: true, prompt: "1boy, minseo", undesired: "bad hands", centers: [{ x: 0.3, y: 0.5 }], position_mode: "custom" };
const outfit = { name: "Suit", prompt: "black suit, necktie", undesired: "casual", centers: [{ x: 0.9, y: 0.9 }], enabled: false };
const merged = appendPresetToCharacter(slot, outfit);
assert.deepEqual(merged, { ...slot, prompt: "1boy, minseo, black suit, necktie", undesired: "bad hands, casual" });
assert.equal(slot.prompt, "1boy, minseo", "original slot object is not mutated");

// UI wiring: dialog button, per-card button and translations exist.
const html = await readFile(new URL("./index.html", import.meta.url), "utf8");
const app = await readFile(new URL("./src/app.js", import.meta.url), "utf8");
assert.match(html, /id="dialogAddCharacterPresetButton"/);
assert.match(app, /data-dialog-character-add=/);
assert.match(app, /\$\("dialogAddCharacterPresetButton"\)\.addEventListener/);
assert.match(await readFile(new URL("./src/ui/workbench-controller.js", import.meta.url), "utf8"), /"dialogAddCharacterPresetButton"\]\) browseActions/);
assert.match(app, /closest\("\[data-dialog-character-add\]"\)/);
for (const key of ["Add", "Add to Prompt", "Keep this slot and append the preset prompt", "Replace this slot with the preset", "{name} added to {target}. Add more or close this window.", "{name} is already in {target}."]) {
  assert.ok(messages[key]?.ko && messages[key]?.ja, `missing translation: ${key}`);
}

console.log("Character preset append tests passed.");
