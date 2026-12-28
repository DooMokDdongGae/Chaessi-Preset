// Encode decoded pixels only. The local library keeps the original, including its original format.
export async function referencePixels(file, { maxBytes, crop, maxPixels = 16_777_216 }) {
  if (!file) throw new Error("An original reference image is required.");
  const image = await createImageBitmap(file);
  try {
    const { width, height } = image;
    if (!(width > 0 && height > 0) || width * height > maxPixels) {
      throw new Error("Reference image exceeds the local pixel limit.");
    }
    const target = crop?.(width, height);
    const canvas = document.createElement("canvas");
    canvas.width = target?.width ?? width;
    canvas.height = target?.height ?? height;
    const context = canvas.getContext("2d");
    if (target) {
      context.drawImage(image, -target.left, -target.top, target.resizeWidth, target.resizeHeight);
    } else {
      context.drawImage(image, 0, 0);
    }
    const base64 = await encodeCanvas(canvas, maxBytes);
    const result = { originalWidth: width, originalHeight: height, width: canvas.width, height: canvas.height, base64 };
    // Local History uses the original PNG bytes or a full-size PNG of a JPEG/WebP source.
    if (target && file.type !== "image/png") {
      if (target.unchanged) result.originalPng = base64;
      else {
        canvas.width = width;
        canvas.height = height;
        context.drawImage(image, 0, 0);
        result.originalPng = await encodeCanvas(canvas);
      }
    }
    return result;
  } finally {
    image.close();
  }
}

async function encodeCanvas(canvas, maxBytes = Infinity) {
  const png = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
  if (!png || png.size > maxBytes) throw new Error("Reference PNG exceeds the request size limit.");
  return new Uint8Array(await png.arrayBuffer()).toBase64();
}
