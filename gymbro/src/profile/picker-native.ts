/**
 * The phone photo picker (GYM-94.4, GYM-12) with expo-image-picker, and expo-image-manipulator when it is there.
 *
 * NOT IN ANY BUILD YET. expo-image-picker waits for Ryan's approval. picker.ts loads this file only behind
 * `process.env.EXPO_PUBLIC_IMAGE_PICKER === '1'`, which build-tools/optional-packages.js sets to '1' only when the
 * package is installed, so until then Metro never sees the require below and nothing here is bundled.
 * Install and permission text steps: docs/changes/GYM-94.4-photo-picking.md.
 *
 * The package is not installed, so this file types the few calls it makes itself (ImagePickerApi below) and loads
 * the package with require: tsc and eslint stay clean today, and nothing changes once it is installed.
 *
 * What it does:
 * - Camera: asks for camera access the first time (the phone shows the permission text from app.json). Denied
 *   answers 'denied' with canAsk, so the screen can say to use Settings when the phone will not ask again.
 * - Library: the system photo picker needs no permission on iOS 14+ and Android 13+, so none is asked; an
 *   older phone that refuses answers 'denied'.
 * - Profile picture: the picker's own crop box, locked to a square (allowsEditing, aspect 1:1).
 * - Then, with expo-image-manipulator: crop to the square (if the phone's crop box did not), shrink and compress
 *   until it is under the limit (photo-core fitImage). Without it: the picker's own JPEG quality, and a picture
 *   still over the limit is refused with plain words (too_big).
 */

import { Platform } from 'react-native';

import { fitImage, maxBytes, type Encoder, type PhotoPicker, type PhotoPurpose, type PhotoSource, type PickedImage, type PickHooks, type PickResult, type Rect } from './photo-core';

// ---- the calls this file makes (expo-image-picker 17 and expo-image-manipulator 14, SDK 58) ---------------------

type Permission = { granted: boolean; canAskAgain: boolean; status: 'granted' | 'denied' | 'undetermined' };
type Asset = { uri: string; width: number; height: number; mimeType?: string | null; fileSize?: number | null; fileName?: string | null };
type PickerAnswer = { canceled: true; assets: null } | { canceled: false; assets: Asset[] };
type LaunchOptions = {
  mediaTypes: ['images'];
  allowsEditing?: boolean;
  aspect?: [number, number];
  quality?: number;
  exif?: boolean;
  selectionLimit?: number;
  cameraType?: unknown;
};
type ImagePickerApi = {
  getCameraPermissionsAsync(): Promise<Permission>;
  requestCameraPermissionsAsync(): Promise<Permission>;
  launchCameraAsync(options: LaunchOptions): Promise<PickerAnswer>;
  launchImageLibraryAsync(options: LaunchOptions): Promise<PickerAnswer>;
  CameraType?: { front: unknown; back: unknown };
};
type ManipulatorContext = {
  crop(rect: { originX: number; originY: number; width: number; height: number }): ManipulatorContext;
  resize(size: { width: number; height: number }): ManipulatorContext;
  renderAsync(): Promise<{ saveAsync(options: { compress: number; format: unknown }): Promise<{ uri: string; width: number; height: number }> }>;
};
type ImageManipulatorApi = {
  ImageManipulator: { manipulate(uri: string): ManipulatorContext };
  SaveFormat: { JPEG: unknown };
};

// eslint-disable-next-line @typescript-eslint/no-require-imports
const ImagePicker = require('expo-image-picker') as ImagePickerApi;
/** Loaded only when expo-image-manipulator is installed too (same build-time test as the picker). */
const Manipulator: ImageManipulatorApi | null =
  process.env.EXPO_PUBLIC_IMAGE_MANIPULATOR === '1'
    ? // eslint-disable-next-line @typescript-eslint/no-require-imports
      (require('expo-image-manipulator') as ImageManipulatorApi)
    : null;

async function fileSize(uri: string, known?: number | null): Promise<number> {
  if (typeof known === 'number' && known > 0) return known;
  try {
    const answer = await fetch(uri);
    return (await answer.blob()).size;
  } catch {
    return Number.POSITIVE_INFINITY;
  }
}

function manipulatorEncoder(uri: string): Encoder<{ size: number; uri: string }> {
  return async (crop: Rect, width: number, height: number, quality: number) => {
    const context = Manipulator!.ImageManipulator.manipulate(uri)
      .crop({ originX: crop.x, originY: crop.y, width: crop.width, height: crop.height })
      .resize({ width, height });
    const rendered = await context.renderAsync();
    const saved = await rendered.saveAsync({ compress: quality, format: Manipulator!.SaveFormat.JPEG });
    return { uri: saved.uri, size: await fileSize(saved.uri) };
  };
}

async function cameraAllowed(): Promise<{ ok: true } | { ok: false; canAsk: boolean }> {
  let permission = await ImagePicker.getCameraPermissionsAsync();
  if (!permission.granted && permission.canAskAgain) permission = await ImagePicker.requestCameraPermissionsAsync();
  return permission.granted ? { ok: true } : { ok: false, canAsk: permission.canAskAgain };
}

function looksDenied(error: unknown): boolean {
  return /permission|denied|not authori[sz]ed/i.test(String((error as { message?: string })?.message ?? error));
}

function looksNoCamera(error: unknown): boolean {
  return /camera.*(unavailable|not available)|no camera|simulator/i.test(String((error as { message?: string })?.message ?? error));
}

export const nativePicker: PhotoPicker = {
  kind: 'native',
  sources: ['camera', 'library'],
  async pick(source: PhotoSource, purpose: PhotoPurpose, hooks?: PickHooks): Promise<PickResult> {
    if (source === 'camera') {
      const allowed = await cameraAllowed();
      if (!allowed.ok) return { ok: false, reason: 'denied', source, canAsk: allowed.canAsk };
    }
    const options: LaunchOptions = {
      mediaTypes: ['images'],
      allowsEditing: purpose === 'avatar',
      aspect: purpose === 'avatar' ? [1, 1] : undefined,
      // With the manipulator the full picture is kept and compressed once below; without it the picker compresses.
      quality: Manipulator ? 1 : 0.7,
      exif: false,
      selectionLimit: 1,
      cameraType: source === 'camera' && purpose === 'avatar' ? ImagePicker.CameraType?.front : undefined,
    };
    let answer: PickerAnswer;
    try {
      answer = source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
    } catch (error) {
      if (looksDenied(error)) return { ok: false, reason: 'denied', source, canAsk: false };
      if (source === 'camera' && looksNoCamera(error)) return { ok: false, reason: 'unavailable', source };
      return { ok: false, reason: 'failed', source };
    }
    if (answer.canceled || !answer.assets?.[0]) return { ok: false, reason: 'canceled', source };
    const asset = answer.assets[0];
    hooks?.preparing?.();
    if (Manipulator) {
      try {
        const fit = await fitImage({ width: asset.width, height: asset.height }, purpose, manipulatorEncoder(asset.uri));
        if (!fit.ok) return { ok: false, reason: 'too_big', source };
        const image: PickedImage = { uri: fit.out.uri, mimeType: 'image/jpeg', width: fit.width, height: fit.height, size: fit.out.size };
        return { ok: true, image };
      } catch {
        return { ok: false, reason: 'failed', source };
      }
    }
    // No manipulator: the picker already cropped (avatar) and compressed; check the size and the type.
    const size = await fileSize(asset.uri, asset.fileSize);
    if (size > maxBytes(purpose)) return { ok: false, reason: 'too_big', source };
    const mimeType = asset.mimeType ?? (Platform.OS === 'ios' ? 'image/jpeg' : null);
    return { ok: true, image: { uri: asset.uri, mimeType, width: asset.width, height: asset.height, size } };
  },
};
