/**
 * The web photo picker (GYM-94.4, GYM-12): a plain file input and a canvas, no package needed.
 *
 * - A computer opens its file window; a phone browser offers its own camera and photo library from the same input,
 *   so the web offers one source and asks no "camera or library" question.
 * - The picture is opened with the browser (createImageBitmap, which follows the photo's rotation), a profile
 *   picture is cropped to the middle square, then it is drawn smaller and saved as a JPEG, lower quality and smaller
 *   each round, until it is under the limit (photo-core.ts fitImage). Re-drawing also drops the location and camera
 *   details a photo file can carry.
 * - The ready photo is a blob: address that fetch() can read (server.ts readFile). It is freed after the upload.
 */

import { canOpenType, fitImage, type Encoder, type PhotoPicker, type PhotoPurpose, type PhotoSource, type PickedImage, type PickHooks, type PickResult, type Rect } from './photo-core';

/** Files larger than this are not opened at all (a phone photo is 2 to 15 MB). */
const OPEN_LIMIT = 60 * 1024 * 1024;

type Bitmap = { width: number; height: number; source: CanvasImageSource; close: () => void };

/** Opens the file window and answers the chosen file, or null when it was closed without one. */
export function chooseFile(source: PhotoSource, purpose: PhotoPurpose): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    // On a phone browser, capture opens the camera straight away (front camera for a profile picture).
    if (source === 'camera') input.setAttribute('capture', purpose === 'avatar' ? 'user' : 'environment');
    input.setAttribute('aria-hidden', 'true');
    input.setAttribute('data-testid', 'photo-file-input');
    input.tabIndex = -1;
    Object.assign(input.style, { position: 'fixed', left: '-10000px', top: '0', width: '1px', height: '1px', opacity: '0' });
    let done = false;
    let blurred = false;
    const finish = (file: File | null) => {
      if (done) return;
      done = true;
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
      input.remove();
      resolve(file);
    };
    const onBlur = () => {
      blurred = true;
    };
    // Browsers without the cancel event: the window gets focus back after the file window closes. A chosen file
    // fires change right after; if none came within a second, it was closed without one.
    const onFocus = () => {
      if (blurred) setTimeout(() => finish(input.files?.[0] ?? null), 1000);
    };
    input.addEventListener('change', () => finish(input.files?.[0] ?? null));
    input.addEventListener('cancel', () => finish(null));
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
    document.body.appendChild(input);
    input.click();
  });
}

async function openBitmap(file: Blob): Promise<Bitmap | null> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
      return { width: bitmap.width, height: bitmap.height, source: bitmap, close: () => bitmap.close() };
    } catch {
      // Fall through to an <img>, which some browsers open when createImageBitmap does not.
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode();
    if (!img.naturalWidth || !img.naturalHeight) return null;
    return { width: img.naturalWidth, height: img.naturalHeight, source: img, close: () => URL.revokeObjectURL(url) };
  } catch {
    URL.revokeObjectURL(url);
    return null;
  }
}

function canvasEncoder(bitmap: Bitmap): Encoder<{ size: number; blob: Blob }> {
  return (crop: Rect, width: number, height: number, quality: number) =>
    new Promise((resolve, reject) => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error('no canvas'));
      // A transparent PNG becomes a JPEG on the app's black, not on a random colour.
      ctx.fillStyle = '#0A0A0A';
      ctx.fillRect(0, 0, width, height);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(bitmap.source, crop.x, crop.y, crop.width, crop.height, 0, 0, width, height);
      canvas.toBlob((blob) => (blob ? resolve({ size: blob.size, blob }) : reject(new Error('could not encode'))), 'image/jpeg', quality);
    });
}

/** Gets one chosen file ready: open, crop, shrink, compress, under the limit. */
export async function prepareFile(file: Blob & { name?: string }, purpose: PhotoPurpose, limit?: number): Promise<PickResult> {
  if (!canOpenType(file.type, file.name)) return { ok: false, reason: 'bad_type' };
  if (file.size > OPEN_LIMIT) return { ok: false, reason: 'too_big' };
  const bitmap = await openBitmap(file);
  if (!bitmap) return { ok: false, reason: 'bad_type' };
  try {
    const fit = await fitImage({ width: bitmap.width, height: bitmap.height }, purpose, canvasEncoder(bitmap), limit);
    if (!fit.ok) return { ok: false, reason: 'too_big' };
    const image: PickedImage = {
      uri: URL.createObjectURL(fit.out.blob),
      mimeType: 'image/jpeg',
      width: fit.width,
      height: fit.height,
      size: fit.out.size,
    };
    return { ok: true, image };
  } catch {
    return { ok: false, reason: 'failed' };
  } finally {
    bitmap.close();
  }
}

/** Frees a blob: address the picker made. */
export function releaseImage(image: PickedImage) {
  if (image.uri.startsWith('blob:')) URL.revokeObjectURL(image.uri);
}

export const webPicker: PhotoPicker = {
  kind: 'web',
  sources: ['library'],
  async pick(source: PhotoSource, purpose: PhotoPurpose, hooks?: PickHooks): Promise<PickResult> {
    if (typeof document === 'undefined') return { ok: false, reason: 'unavailable', source };
    let file: File | null;
    try {
      file = await chooseFile(source, purpose);
    } catch {
      return { ok: false, reason: 'failed', source };
    }
    if (!file) return { ok: false, reason: 'canceled', source };
    hooks?.preparing?.();
    return prepareFile(file, purpose);
  },
};

/**
 * Test builds only: a drawn picture (orange, with the pose and the time) in place of a real file, so the fake
 * picker can give a real image without a file window.
 */
export async function drawnTestImage(purpose: PhotoPurpose, label: string, width = 1200, height = 1600): Promise<PickedImage | null> {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const g = ctx.createLinearGradient(0, 0, width, height);
  g.addColorStop(0, '#FF7A1A');
  g.addColorStop(1, '#3A1A05');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.ellipse(width / 2, height * 0.3, width * 0.13, width * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(width * 0.3, height * 0.45, width * 0.4, height * 0.5);
  ctx.fillStyle = '#0A0A0A';
  ctx.font = `bold ${Math.round(width / 12)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(label, width / 2, height * 0.7);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92));
  if (!blob) return null;
  const ready = await prepareFile(blob, purpose);
  return ready.ok ? ready.image : null;
}

