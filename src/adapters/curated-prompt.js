import { NOVELAI_V5_CURATED_MODEL } from "../state/model-profiles.js";

const textMarker = /(?:^|[\s,.:[\]{}、。])text:(?!:)/i;
const quotes = new Map([['"', '"'], ["“", "”"], ["「", "」"], ["'", "'"], ["‘", "’"]]);

function dialogue(text) {
  const lines = [];
  for (let i = 0; i < text.length; i++) {
    const close = quotes.get(text[i]);
    if (!close || (text[i] === "'" && i && !/[\s,.]/.test(text[i - 1]))) continue;
    let end = text.indexOf(close, i + 1);
    if (close === "'" || close === "’") {
      while (end >= 0 && /[\p{L}\p{N}]/u.test(text[end + 1] ?? "")) end = text.indexOf(close, end + 1);
    }
    if (end < 0) continue;
    const line = text.slice(i + 1, end).trim();
    if (line) lines.push(line);
    i = end;
  }
  return lines;
}

// In custom positioning, order the speakers by row, then from left to right.
function readingOrder(row) {
  if (row.length < 2) return row;
  const y = speaker => speaker.centers?.[0]?.y ?? 0.5;
  let split = 1, gap = 0;
  for (let i = 1; i < row.length; i++) {
    const distance = y(row[i]) - y(row[i - 1]);
    if (distance > gap) { split = i; gap = distance; }
  }
  if (gap > 0.1 || y(row.at(-1)) - y(row[0]) > 0.15) {
    return [...readingOrder(row.slice(0, split)), ...readingOrder(row.slice(split))];
  }
  return row.sort((a, b) => (a.centers?.[0]?.x ?? 0.5) - (b.centers?.[0]?.x ?? 0.5));
}

export function curatedPrompt(preset, base) {
  if (preset?.params?.model !== NOVELAI_V5_CURATED_MODEL) return base;
  const speakers = (preset.prompt_parts?.characters ?? []).slice(0, 32).filter(c => c.enabled !== false && c.prompt);
  if (textMarker.test(base) || speakers.some(c => textMarker.test(c.prompt))) return base;
  const ordered = speakers.every(c => c.position_mode === "custom")
    ? readingOrder(speakers.sort((a, b) => (a.centers?.[0]?.y ?? 0.5) - (b.centers?.[0]?.y ?? 0.5)))
    : speakers;
  const [first, ...rest] = base.split("|");
  const groups = [dialogue(first), ...ordered.map(c => dialogue(c.prompt))];
  const joined = groups.flat().join("");
  if (!joined) return base;
  const eastAsian = joined.match(/[\u3000-\u30ff\uff00-\uff9f\u3400-\u4dbf\u4e00-\u9faf]/gu)?.length ?? 0;
  if (eastAsian > joined.length * 0.3) groups.forEach(lines => lines.reverse());
  const prefix = first.replace(/[\s,]+$/u, "");
  const text = "teXt: " + groups.flat().join("\n\n");
  return [[prefix, text].filter(Boolean).join(", "), ...rest].join("|");
}