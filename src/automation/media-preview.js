import sharp from 'sharp';
import {shaOptions} from '../image-tools/image-assets.js';
import {assertMaskHasPaintedPixels,decodeBase64Png,normalizePngToRgb} from '../services/generation-image-utils.js';
import {createInpaintGenerationMask,normalizeInpaintGenerationPadding} from '../services/inpaint-composite-utils.js';

export function generationMaskPng(ws,data,padding) {
  const settings = ws.imageSettings?.[ws.preset?.params?.model];
  const selected = decodeBase64Png(data ?? ws.mask?.binary,'selection mask image');
  assertMaskHasPaintedPixels(selected.bytes);
  const rgb = normalizePngToRgb(selected.bytes,'selection mask image');
  return createInpaintGenerationMask(rgb,normalizeInpaintGenerationPadding(padding ?? settings?.generationPadding ?? 16));
}

// Re-encode without copying text, EXIF, colour profiles or hidden transparent pixels.
export function previewPng(bytes) {
  return sharp(bytes,shaOptions).autoOrient().toColourspace('srgb')
    .flatten({background:'#ffffff'}).resize(512,512,{fit:'inside',withoutEnlargement:true}).png().toBuffer();
}
