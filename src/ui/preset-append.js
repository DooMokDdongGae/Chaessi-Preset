// Append a saved preset's prompt text onto the prompt that is already in a slot.
// Used by the "Add" action in the character preset dialog so one character slot
// can hold a character preset plus extra presets (outfit, pose, ...), instead of
// spreading one person over several character slots.
// Pure text helpers only: saved preset files are never changed here.

const splitTags = (text) => String(text || "")
  .split(",")
  .map((tag) => tag.trim())
  .filter(Boolean);

function containsTagSequence(haystack, needle) {
  if (!needle.length || needle.length > haystack.length) return false;
  for (let start = 0; start + needle.length <= haystack.length; start += 1) {
    if (needle.every((tag, offset) => haystack[start + offset] === tag)) return true;
  }
  return false;
}

// Returns the merged text. Joins with ", " (NovelAI tag separator).
// Skips the addition when the same comma-separated tags already appear in order.
export function appendPromptText(current, addition) {
  const base = String(current || "").replace(/[\s,]+$/u, "");
  const extra = String(addition || "").replace(/^[\s,]+/u, "").replace(/[\s,]+$/u, "");
  if (!extra) return String(current || "");
  if (!base) return extra;
  if (containsTagSequence(splitTags(base), splitTags(extra))) return String(current || "");
  return `${base}, ${extra}`;
}

// Merges a saved preset into an existing character slot.
// Keeps the slot's own id, name, on/off state and position; only prompt text grows.
export function appendPresetToCharacter(character, preset) {
  return {
    ...character,
    prompt: appendPromptText(character?.prompt, preset?.prompt),
    undesired: appendPromptText(character?.undesired, preset?.undesired),
  };
}

// offsets use the textarea's UTF-16 selection units. Never trim existing content.
export function insertPresetText(current, addition, offset) {
  const text = String(current ?? "");
  const extra = String(addition ?? "").replace(/^[\s,]+|[\s,]+$/gu, "");
  if (!extra || containsTagSequence(splitTags(text), splitTags(extra))) return { text, offset };
  if (!Number.isInteger(offset) || offset < 0 || offset > text.length) {
    return { text: text + (text && !text.endsWith("\n") ? "\n" : "") + extra, offset: null };
  }
  const left = text.slice(0, offset);
  const right = text.slice(offset);
  const before = !left.trim() || /[\n,][^\S\n]*$/u.test(left)
    ? (left.endsWith(",") ? " " : "") : ", ";
  const after = !right.trim() || /^[^\S\n]*[\n,]/u.test(right) ? "" : /^\s/u.test(right) ? "," : ", ";
  const inserted = left + before + extra;
  return { text: inserted + after + right, offset: inserted.length };
}
