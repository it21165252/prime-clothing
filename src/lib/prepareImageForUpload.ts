/**
 * Resize large images and convert to WebP before the R2 upload.
 * Same approach as Prime Racing (src/lib/prepareImageForUpload.ts).
 */
const MAX_DIMENSION = 1920;
const TARGET_MAX_BYTES = 800 * 1024;
const MAX_INPUT_BYTES = 20 * 1024 * 1024;
const INITIAL_WEBP_QUALITY = 0.85;
const MIN_WEBP_QUALITY = 0.5;
const QUALITY_STEP = 0.08;

const INPUT_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/avif']);

function canvasToWebp(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Failed to convert image to WebP'))), 'image/webp', quality);
  });
}

async function loadImageBitmap(file: File): Promise<ImageBitmap> {
  if (typeof createImageBitmap === 'function') {
    return createImageBitmap(file, { imageOrientation: 'from-image' });
  }
  throw new Error('This browser cannot process images. Try a recent Chrome, Edge, Safari or Firefox.');
}

function scaled(width: number, height: number) {
  const longest = Math.max(width, height);
  if (longest <= MAX_DIMENSION) return { width, height };
  const s = MAX_DIMENSION / longest;
  return { width: Math.max(1, Math.round(width * s)), height: Math.max(1, Math.round(height * s)) };
}

function outputFilename(originalName: string): string {
  const base = originalName.replace(/\.[^./\\]+$/, '').replace(/[^a-z0-9-]/gi, '-').toLowerCase();
  return `${base || 'image'}.webp`;
}

export async function prepareImageForUpload(file: File): Promise<File> {
  if (!INPUT_TYPES.has(file.type)) throw new Error('Unsupported image type. Use JPEG, PNG, WebP or AVIF.');
  if (file.size <= 0 || file.size > MAX_INPUT_BYTES) throw new Error('Image must be between 1 byte and 20 MB.');

  const bitmap = await loadImageBitmap(file);
  const { width, height } = scaled(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap.close?.();
    throw new Error('Could not process image in this browser.');
  }
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close?.();

  let quality = INITIAL_WEBP_QUALITY;
  let blob = await canvasToWebp(canvas, quality);
  while (blob.size > TARGET_MAX_BYTES && quality > MIN_WEBP_QUALITY) {
    quality = Math.max(MIN_WEBP_QUALITY, quality - QUALITY_STEP);
    blob = await canvasToWebp(canvas, quality);
  }
  return new File([blob], outputFilename(file.name), { type: 'image/webp' });
}
