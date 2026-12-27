// No URLs, page state or synthetic events. Each call uses a fresh detached canvas.
import { inspectImageFile } from '../ui/image-intake.js';
import { referencePixels } from '../ui/reference-images.js';
import { v5ReferenceCrop } from '../state/v5-reference-buckets.js';
import { paintMaskSegment, exportMaskPngBase64 } from '../ui/generation-mode-controller.js';
import { createToolCanvas } from '../ui/image-tools-canvas.js';
import { frameToSource } from '../image-tools/composition-geometry.js';
import { runPixelJob } from '../ui/pixel-snap-worker.js';

const pngUrl = data => 'data:image/png;base64,' + data;
const bytes = data => Uint8Array.fromBase64(data);
const canvas = () => document.createElement('canvas');

function pointsFor(stroke, frame) {
  if (!Array.isArray(stroke.points) || !stroke.points.length ||
    stroke.points.some(p => !p || !Number.isFinite(p.x) || !Number.isFinite(p.y) ||
      p.x < 0 || p.y < 0 || p.x >= frame.width || p.y >= frame.height)) {
    throw new Error('Supply points within the image.');
  }
  return stroke.points;
}

async function editCanvas({data, actions}) {
  const layer = canvas();
  let current;
  const editor = createToolCanvas(layer, {
    getTool: () => current.tool, getColor: () => current.color ?? '#ff0000',
    getSize: () => current.size ?? 20,
  });
  await editor.load(pngUrl(data));
  for (current of actions) {
    if (current.tool === 'resize') editor.resize(current.width, current.height);
    else if (current.tool === 'crop') editor.crop({x: current.x, y: current.y, width: current.width, height: current.height});
    else if (['pen', 'fill', 'eraser'].includes(current.tool)) editor.paint(pointsFor(current, layer));
    else throw new Error('Invalid editing tool.');
  }
  return {...editor.size(), png: editor.base64()};
}

async function mask({width, height, data, strokes, recipe, channel}) {
  const layer = canvas();
  layer.width = width;
  layer.height = height;
  const context = layer.getContext('2d');
  if (data) {
    const bitmap = await createImageBitmap(new Blob([bytes(data)], {type: 'image/png'}));
    try {
      if (bitmap.width !== width || bitmap.height !== height) throw new Error('Mask size mismatch.');
      context.drawImage(bitmap, 0, 0);
    } finally { bitmap.close(); }
    // History stores black/white selection masks. Saved spots use alpha.
    if (channel === 'rgb') {
      const image = context.getImageData(0, 0, width, height);
      const d = image.data;
      for (let i = 0; i < d.length; i += 4) {
        d[i+3] = Math.round(Math.max(d[i], d[i+1], d[i+2]) * d[i+3] / 255);
        d[i] = d[i+1] = d[i+2] = 255;
      }
      context.putImageData(image, 0, 0);
    }
  }
  for (const stroke of strokes ?? []) {
    const points = pointsFor(stroke, recipe?.frame ?? layer);
    const size = (stroke.size ?? 48) / (recipe?.transform.scale ?? 1);
    let previous;
    for (const point of points) {
      const end = recipe ? frameToSource(point, recipe) : point;
      paintMaskSegment(layer, previous ?? end, end, size, stroke.tool);
      previous = end;
    }
  }
  const selection = context.getImageData(0, 0, width, height);
  let count = 0;
  for (let i = 3; i < selection.data.length; i += 4) if (selection.data[i]) count++;
  return {png:layer.toDataURL('image/png').split(',')[1], binary:exportMaskPngBase64(selection), coverage:count/(width*height)};
}

export async function renderImage(payload) {
  const {op, data, fileName, settings} = payload;
  if (op === 'mask') return mask(payload);
  if (op === 'canvas') return editCanvas(payload);
  if (op === 'pixel' || op === 'detect') {
    const result = await runPixelJob(bytes(data).buffer, settings, op === 'detect');
    if (result.detection) return result;
    return {...result, png:new Uint8Array(result.png).toBase64()};
  }
  if (op !== 'source' && op !== 'reference') throw new Error('Unknown operation.');
  const item = await inspectImageFile(new File([bytes(data)], fileName), {createPreview:false});
  const image = await referencePixels(item.file, op === 'reference'
    ? {maxBytes:16*1024*1024, crop:v5ReferenceCrop}
    : {maxPixels:4_194_304});
  return {...image, fileName:item.fileName, mimeType:item.mimeType};
}
