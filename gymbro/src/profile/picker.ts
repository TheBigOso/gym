/**
 * Which photo picker this build uses (GYM-94.4 profile picture, GYM-12 progress photos). Loaded only by
 * photo-actions.ts, behind the server switch or the test flag, so a switch-off release bundle has none of it.
 *
 * In order:
 * 1. setPhotoPicker(...) when a test (or start-up code) installed one;
 * 2. test builds on the web: a fake picked with the address, ?picker=<mode> (see addressPicker below);
 * 3. the web: picker-web.ts, a plain file input (works today, no package);
 * 4. iOS and Android with expo-image-picker installed: picker-native.ts. Until Ryan approves the package,
 *    build-tools/optional-packages.js leaves EXPO_PUBLIC_IMAGE_PICKER empty, Metro drops the require, and the
 *    file is in no bundle;
 * 5. a phone test build without the package: the bundled 48 x 48 test image (assets/images/favicon.png);
 * 6. otherwise none: the screen says "Choosing a photo is not set up in this build yet."
 */

import { Image, Platform } from 'react-native';

import type { PhotoPicker, PhotoPurpose, PhotoSource, PickedImage, PickResult } from './photo-core';
import { FakePicker } from './picker-fake';
import { drawnTestImage, releaseImage as releaseWebImage, webPicker } from './picker-web';

const nativeModule: typeof import('./picker-native') | null =
  process.env.EXPO_PUBLIC_IMAGE_PICKER === '1'
    ? // eslint-disable-next-line @typescript-eslint/no-require-imports
      require('./picker-native')
    : null;

const testBuild = __DEV__ || process.env.EXPO_PUBLIC_TEST_BUILD === '1';

let installed: PhotoPicker | null = null;

/** Installs a picker (a test's fake, or null to go back to the build's own). */
export function setPhotoPicker(next: PhotoPicker | null) {
  installed = next;
}

/** True when this build has the phone picker (expo-image-picker is installed). */
export const hasNativePicker = nativeModule !== null;

function bundledTestImage(): PickedImage | null {
  const source = require('@/assets/images/favicon.png') as number | string | { uri: string };
  if (typeof source === 'string') return { uri: source, mimeType: 'image/png' };
  if (typeof source === 'object' && source?.uri) return { uri: source.uri, mimeType: 'image/png' };
  const resolved = Image.resolveAssetSource(source as number);
  return resolved?.uri ? { uri: resolved.uri, mimeType: 'image/png' } : null;
}

const bundledTestPicker: PhotoPicker = {
  kind: 'test',
  sources: ['library'],
  async pick(source: PhotoSource): Promise<PickResult> {
    const image = bundledTestImage();
    return image ? { ok: true, image } : { ok: false, reason: 'unavailable', source };
  },
};

let addressCache: { search: string; picker: PhotoPicker | null } | null = null;

/**
 * Test builds on the web only. ?picker=
 *   web           the real file input (as without the parameter; also turns on the photo flow with the switch off)
 *   fake          a drawn picture, no file window; camera and library are both offered, like a phone
 *   denied        camera refused (the phone may ask again); the library gives a drawn picture
 *   denied-final  camera refused for good (only the phone's settings can turn it on); the library works
 *   no-camera     this device has no camera; the library works
 *   canceled      every pick is closed without a photo
 *   bad           the file is not a picture
 *   big           still over the limit after shrinking
 *   failed        the picker breaks
 *   none          no picker in this build
 */
function addressPicker(): PhotoPicker | null {
  if (!testBuild || Platform.OS !== 'web' || typeof window === 'undefined') return null;
  const search = window.location.search;
  if (addressCache?.search === search) return addressCache.picker;
  const mode = new URLSearchParams(search).get('picker') ?? '';
  const drawn = async (source: PhotoSource, purpose: PhotoPurpose): Promise<PickResult> => {
    const image = await drawnTestImage(purpose, `${source === 'camera' ? 'Camera' : 'Library'} ${new Date().toLocaleTimeString()}`);
    return image ? { ok: true, image } : { ok: false, reason: 'failed', source };
  };
  const both: PhotoSource[] = ['camera', 'library'];
  let picker: PhotoPicker | null = null;
  if (mode === 'fake') picker = new FakePicker([], both, drawn);
  else if (mode === 'denied' || mode === 'denied-final' || mode === 'no-camera')
    picker = new FakePicker([], both, (source, purpose) =>
      source === 'camera'
        ? { ok: false, reason: mode === 'no-camera' ? 'unavailable' : 'denied', source, canAsk: mode === 'denied' }
        : drawn(source, purpose)
    );
  else if (mode === 'canceled') picker = new FakePicker([], both, { fail: 'canceled' });
  else if (mode === 'bad') picker = new FakePicker([], ['library'], { fail: 'bad_type' });
  else if (mode === 'big') picker = new FakePicker([], ['library'], { fail: 'too_big' });
  else if (mode === 'failed') picker = new FakePicker([], ['library'], { fail: 'failed' });
  else if (mode === 'none') picker = new FakePicker([], ['library'], { fail: 'unavailable' });
  addressCache = { search, picker };
  return picker;
}

/** The address asks for the photo flow in a test build (?picker=...), even with the server switch off. */
export function addressWantsPicker(): boolean {
  if (!testBuild || Platform.OS !== 'web' || typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).has('picker');
}

/** The picker this build uses, or null when it has none. */
export function getPhotoPicker(): PhotoPicker | null {
  if (installed) return installed;
  const fake = addressPicker();
  if (fake) return fake;
  if (Platform.OS === 'web') return typeof document === 'undefined' ? null : webPicker;
  if (nativeModule) return nativeModule.nativePicker;
  return testBuild ? bundledTestPicker : null;
}

/** Frees a picked file the app made itself, once it is uploaded or dropped. */
export function releaseImage(image: PickedImage) {
  if (Platform.OS === 'web') releaseWebImage(image);
}
