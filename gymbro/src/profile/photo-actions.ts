/**
 * Where a picked photo goes (GYM-94.4 profile picture, GYM-12 progress photos).
 *
 * photoMode():
 * - 'server': the server switch is on and someone is signed in. The photo is uploaded (profile/server.ts).
 * - 'local': a test build on the web with ?picker=... in the address and no server in use. The real picker (or
 *   the fake the address names) runs and the ready photo is kept on this device only, so the whole flow can be
 *   tried and checked in a browser. ?upload=slow|offline-once|offline|failed|needs-pro makes that local upload
 *   slow or fail, to show the upload states.
 * - null: everything stays exactly as before this ticket (the stand-in tiles and the "Photo" circle).
 *
 * picker.ts is required only behind the server switch or the test flag, which build-tools/inline-test-flag.js
 * turns into constants, so a switch-off release bundle has no picker code at all.
 */

import { Platform } from 'react-native';

import type { PhotoPicker, PhotoSource, PickedImage, UploadAnswer } from './photo-core';
import { poseLabel } from './photo-tile';
import { getProfile, liveProfile, setProfile, newId, type Pose } from './store';
import { dayText, today } from './units';

const pickerModule: typeof import('./picker') | null =
  process.env.EXPO_PUBLIC_USE_SERVER === '1' || process.env.EXPO_PUBLIC_TEST_BUILD === '1'
    ? // eslint-disable-next-line @typescript-eslint/no-require-imports
      require('./picker')
    : null;

export type PhotoMode = 'server' | 'local' | null;

export function photoMode(): PhotoMode {
  if (liveProfile()) return 'server';
  if (pickerModule?.addressWantsPicker()) return 'local';
  return null;
}

const noPicker: PhotoPicker = {
  kind: 'test',
  sources: ['library'],
  pick: async (source: PhotoSource) => ({ ok: false, reason: 'unavailable', source }),
};

/** The picker for this build; one that always says "not set up" when there is none. */
export function currentPicker(): PhotoPicker {
  return pickerModule?.getPhotoPicker() ?? noPicker;
}

export function releasePicked(image: PickedImage) {
  pickerModule?.releaseImage(image);
}

// ---- the local upload (test builds) ----------------------------------------------------------------------------

let localTries = 0;

function uploadSetting(): string {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return '';
  return new URLSearchParams(window.location.search).get('upload') ?? '';
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Keeps a copy of the ready photo on this device, as the server would keep the file, and answers its address. */
async function localUpload(image: PickedImage): Promise<{ ok: true; url: string } | { ok: false; message: string; code?: string }> {
  const setting = uploadSetting();
  localTries += 1;
  await wait(setting === 'slow' ? 1500 : 400);
  if (setting === 'offline' || (setting === 'offline-once' && localTries % 2 === 1)) return { ok: false, message: 'No connection. Try again when you are online.' };
  if (setting === 'failed') return { ok: false, message: 'Something went wrong on our side. Try again in a minute.' };
  if (setting === 'needs-pro') return { ok: false, message: 'Uploading a profile picture needs Pro. Free shows your initial.', code: 'needs_pro' };
  try {
    const blob = await (await fetch(image.uri)).blob();
    return { ok: true, url: typeof URL.createObjectURL === 'function' ? URL.createObjectURL(blob) : image.uri };
  } catch {
    return { ok: false, message: 'That picture could not be read. Pick another one.', code: 'bad_image' };
  }
}

// ---- profile picture -------------------------------------------------------------------------------------------

/** Uploads a ready profile picture (Pro only; the server refuses Free too) and shows it. */
export async function uploadAvatar(image: PickedImage, pro: boolean): Promise<UploadAnswer> {
  const server = liveProfile();
  if (server) {
    const result = await server.changeAvatar(pro, image);
    if (!result) return { ok: false, message: 'Not saved. Sign in first.', code: 'signed_out' };
    if (!result.ok) return { ok: false, message: `Not saved. ${result.message}`, code: result.code };
    setProfile({ hasPicture: true, avatarUrl: result.url });
    return { ok: true, message: 'Profile picture saved. Everyone sees it next to your name.' };
  }
  if (!pro) return { ok: false, message: 'Not saved. Uploading a profile picture needs Pro. Free shows your initial.', code: 'needs_pro' };
  const local = await localUpload(image);
  if (!local.ok) return { ok: false, message: `Not saved. ${local.message}`, code: local.code };
  setProfile({ hasPicture: true, avatarUrl: local.url });
  return { ok: true, message: 'Profile picture saved. (Test build: kept on this device only.)' };
}

// ---- progress photos -------------------------------------------------------------------------------------------

/** Uploads a ready photo as today's photo for the pose, replacing today's photo of that pose. */
export async function uploadProgressPhoto(image: PickedImage, pose: Pose): Promise<UploadAnswer> {
  const profile = getProfile();
  const day = today();
  const old = profile.photos.find((photo) => photo.pose === pose && photo.day === day) ?? null;
  const latest = profile.weighIns[profile.weighIns.length - 1];
  const weight = latest ? latest.weight : null;
  const saved = `Today's ${poseLabel(pose)} photo saved for ${dayText(day)}. Only you can see it.`;
  const server = liveProfile();
  if (server) {
    const result = await server.addPhoto(pose, weight, old, image);
    if (!result) return { ok: false, message: 'Not saved. Sign in first.', code: 'signed_out' };
    if (!result.ok) return { ok: false, message: `Not saved. ${result.message}`, code: result.code };
    const now = getProfile();
    setProfile({
      photos: [...now.photos.filter((photo) => photo.id !== old?.id), result.photo],
      posts: old ? now.posts.filter((post) => !post.photoIds.includes(old.id)) : now.posts,
    });
    return { ok: true, message: saved };
  }
  const local = await localUpload(image);
  if (!local.ok) return { ok: false, message: `Not saved. ${local.message}`, code: local.code };
  const now = getProfile();
  setProfile({
    photos: [...now.photos.filter((photo) => photo.id !== old?.id), { id: newId('p'), pose, day, weight, url: local.url }],
    posts: old ? now.posts.filter((post) => !post.photoIds.includes(old.id)) : now.posts,
  });
  return { ok: true, message: `${saved} (Test build: kept on this device only.)` };
}
