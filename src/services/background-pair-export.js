// Pair export for the fixed-background workflow. Cutting out the character and
// layer compositing happen in an external editor; this module only bundles the
// files that editor needs, all aligned on the same canvas.
import {
  decodePngPixels,
  encodeRgbaPng,
  pngPixelsToMask,
  pngPixelsToRgba,
} from "./generation-image-utils.js";
import { storeError } from "./file-store-utils.js";

export const MAX_PAIR_EXPORT_ITEMS = 50;

export const PAIR_FILES = Object.freeze({
  background: "01_background.png",
  result: "02_result.png",
  area: "03_inpaint-area.png",
  mask: "04_mask.png",
  generationMask: "05_generation-mask.png",
  info: "info.json",
  readme: "README.txt",
});

// assets: { sidecar, image, source, mask, generationMask } (Buffers or null)
export function buildPairEntries(assets, prefix = "") {
  const { sidecar } = assets;
  if (sidecar?.generation?.mode !== "inpaint" || !assets.source || !assets.image) {
    throw storeError(400, "not_an_inpaint_pair", "Only Inpaint results that kept their source image can be exported as a pair.");
  }
  const entries = [
    { name: prefix + PAIR_FILES.background, bytes: assets.source },
    { name: prefix + PAIR_FILES.result, bytes: assets.image },
  ];
  const notes = [];
  const areaMask = assets.generationMask || assets.mask;
  if (areaMask) {
    try {
      entries.push({ name: prefix + PAIR_FILES.area, bytes: createAreaLayer(assets.image, areaMask) });
    } catch (error) {
      notes.push(`inpaint-area layer skipped: ${error.publicMessage || error.message}`);
    }
  }
  if (assets.mask) entries.push({ name: prefix + PAIR_FILES.mask, bytes: assets.mask });
  if (assets.generationMask) entries.push({ name: prefix + PAIR_FILES.generationMask, bytes: assets.generationMask });
  entries.push({ name: prefix + PAIR_FILES.info, bytes: Buffer.from(`${JSON.stringify(pairInfo(sidecar, entries, prefix, notes), null, 2)}\n`, "utf8") });
  return entries;
}

// Result pixels kept only where NovelAI was allowed to repaint. The layer has
// the same canvas size as the background so it lines up when stacked.
export function createAreaLayer(resultPng, maskPng) {
  const result = decodePngPixels(resultPng, "result image");
  const maskDecoded = decodePngPixels(maskPng, "mask image");
  if (result.width !== maskDecoded.width || result.height !== maskDecoded.height) {
    throw storeError(400, "pair_size_mismatch", "The result and mask sizes differ.");
  }
  const rgba = pngPixelsToRgba(result);
  const mask = pngPixelsToMask(maskDecoded);
  for (let index = 0; index < mask.length; index += 1) {
    rgba[index * 4 + 3] = Math.min(rgba[index * 4 + 3], mask[index]);
  }
  return encodeRgbaPng(rgba, result.width, result.height);
}

function pairInfo(sidecar, entries, prefix, notes) {
  const generation = sidecar.generation || {};
  return {
    kind: "chaessi-background-pair",
    version: 1,
    generation_id: sidecar.generation_id,
    created_at: sidecar.created_at,
    app_version: sidecar.app?.version || null,
    background_lock: sidecar.background_lock || null,
    files: entries.map((entry) => entry.name.slice(prefix.length)),
    generation: {
      model: generation.model,
      seed: generation.seed,
      width: generation.width,
      height: generation.height,
      inpaint_strength: generation.strength,
      generation_padding: generation.generation_padding,
      steps: generation.steps,
      scale: generation.scale,
      sampler: generation.sampler,
      prompt: generation.prompt,
      undesired_prompt: generation.undesired_prompt,
      characterPrompts: generation.characterPrompts,
    },
    notes,
  };
}

export const PAIR_README = [
  "CHAESSI PRESET - Fixed background pair",
  "",
  "All PNG files share the same canvas size, so they line up when stacked as layers.",
  "",
  "01_background.png    The fixed background exactly as it was sent. Use it as the bottom layer.",
  "02_result.png        The full Inpaint result. The repainted area of the background may be distorted.",
  "03_inpaint-area.png  The result kept only inside the generation mask (transparent elsewhere).",
  "                     Cut the character out of this layer and place it over 01_background.png.",
  "04_mask.png          The mask you painted.",
  "05_generation-mask.png  The padded mask actually sent to NovelAI.",
  "info.json            Seed, strength, prompts and background name.",
  "",
  "Suggested order: 01 at the bottom, the cut-out character from 03 on top,",
  "then fix shadows, light and outlines in your editor.",
  "",
  "고정 배경 짝 내보내기",
  "모든 PNG는 같은 캔버스 크기라 레이어로 쌓으면 위치가 맞습니다.",
  "01 원본 배경을 맨 아래에 두고, 03에서 캐릭터만 누끼를 따서 위에 올린 뒤",
  "그림자·빛·윤곽선을 편집 프로그램에서 보정하세요. 02의 인페인트 영역 배경은 뒤틀려 있을 수 있습니다.",
  "",
].join("\r\n");

// Minimal ZIP writer (stored entries, UTF-8 names). PNGs are already compressed.
export function createStoredZip(entries) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  const { time, date } = dosDateTime(new Date());
  for (const entry of entries) {
    const name = Buffer.from(entry.name, "utf8");
    const bytes = Buffer.from(entry.bytes);
    const crc = crc32(bytes);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(0, 8);
    local.writeUInt16LE(time, 10);
    local.writeUInt16LE(date, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(bytes.length, 18);
    local.writeUInt32LE(bytes.length, 22);
    local.writeUInt16LE(name.length, 26);
    local.writeUInt16LE(0, 28);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(0, 10);
    central.writeUInt16LE(time, 12);
    central.writeUInt16LE(date, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(bytes.length, 20);
    central.writeUInt32LE(bytes.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt32LE(offset, 42);
    locals.push(local, name, bytes);
    centrals.push(central, name);
    offset += local.length + name.length + bytes.length;
  }
  const centralSize = centrals.reduce((sum, part) => sum + part.length, 0);
  if (offset > 0xffffffff || entries.length > 0xffff) throw storeError(413, "pair_export_too_large", "Too much data for one ZIP export.");
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralSize, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, ...centrals, end]);
}

function dosDateTime(date) {
  return {
    time: (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2),
    date: ((Math.max(1980, date.getFullYear()) - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate(),
  };
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

export function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}
