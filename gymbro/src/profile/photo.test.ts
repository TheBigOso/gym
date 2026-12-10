/// <reference types="node" />
/**
 * Node unit tests for photo picking and upload (GYM-94.4, GYM-12), with the fake picker (picker-fake.ts) and a
 * fake encoder. Run with scripts/check-profile-server.py, which compiles this file to plain JavaScript and runs it
 * with `node --test`. Nothing here opens a camera, a file window or a server.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  AVATAR_MAX_BYTES,
  AVATAR_SIDE,
  changeSummary,
  createPhotoFlow,
  cropRect,
  fitImage,
  MIN_SIDE,
  outputSize,
  PHOTO_LONG_SIDE,
  PHOTO_MAX_BYTES,
  pickMessage,
  type PickedImage,
  type Rect,
  type UploadAnswer,
  type UploadState,
} from './photo-core';
import { FakePicker } from './picker-fake';
import * as core from './server-core';
import type { DbError, ProfileDb, ProfileDeps, Row } from './server-core';

// ---- getting a photo ready ----------------------------------------------------------------------------------

/** A JPEG is roughly this many bytes per pixel at quality q: big enough that a phone photo needs work. */
function fakeEncoder(bytesPerPixel = 1.2) {
  const calls: { crop: Rect; width: number; height: number; quality: number }[] = [];
  const encode = async (crop: Rect, width: number, height: number, quality: number) => {
    calls.push({ crop, width, height, quality });
    return { size: Math.round(width * height * bytesPerPixel * quality) };
  };
  return { calls, encode };
}

test('crop: a profile picture keeps the middle square, a progress photo keeps everything', () => {
  assert.deepEqual(cropRect(4000, 3000, 'avatar'), { x: 500, y: 0, width: 3000, height: 3000 });
  assert.deepEqual(cropRect(3000, 4000, 'avatar'), { x: 0, y: 500, width: 3000, height: 3000 });
  assert.deepEqual(cropRect(512, 512, 'avatar'), { x: 0, y: 0, width: 512, height: 512 });
  assert.deepEqual(cropRect(3000, 4000, 'progress'), { x: 0, y: 0, width: 3000, height: 4000 });
});

test('size: shrinks to the limit and never makes a picture larger', () => {
  assert.deepEqual(outputSize({ x: 0, y: 0, width: 3000, height: 3000 }, 'avatar'), { width: AVATAR_SIDE, height: AVATAR_SIDE });
  assert.deepEqual(outputSize({ x: 0, y: 0, width: 200, height: 200 }, 'avatar'), { width: 200, height: 200 });
  assert.deepEqual(outputSize({ x: 0, y: 0, width: 3000, height: 4000 }, 'progress'), { width: 1200, height: PHOTO_LONG_SIDE });
  assert.deepEqual(outputSize({ x: 0, y: 0, width: 800, height: 600 }, 'progress'), { width: 800, height: 600 });
});

test('fit: a 12 megapixel phone photo becomes a 512 square avatar under 2 MB on the first try', async () => {
  const { calls, encode } = fakeEncoder();
  const fit = await fitImage({ width: 4032, height: 3024 }, 'avatar', encode);
  assert.equal(fit.ok, true);
  assert.ok(fit.ok && fit.out.size <= AVATAR_MAX_BYTES);
  assert.ok(fit.ok && fit.width === 512 && fit.height === 512);
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0].crop, { x: 504, y: 0, width: 3024, height: 3024 });
});

test('fit: lowers the quality, then the size, until it is under the limit', async () => {
  // So heavy that every quality at 1600 is too big: it must shrink.
  const { calls, encode } = fakeEncoder(3);
  const fit = await fitImage({ width: 3000, height: 4000 }, 'progress', encode, 1_000_000);
  assert.equal(fit.ok, true);
  assert.ok(fit.ok && fit.out.size <= 1_000_000);
  const qualities = calls.slice(0, 5).map((c) => c.quality);
  assert.deepEqual(qualities, [...qualities].sort((a, b) => b - a), 'qualities go down');
  assert.ok(calls[5].width < calls[0].width, 'then the picture gets smaller');
  assert.ok(fit.ok && fit.width / fit.height === 0.75, 'the shape stays 3:4');
});

test('fit: gives up at the smallest size with too_big', async () => {
  const encode = async () => ({ size: 10 * 1024 * 1024 });
  const fit = await fitImage({ width: 4000, height: 4000 }, 'avatar', encode);
  assert.equal(fit.ok, false);
  assert.ok(!fit.ok && fit.reason === 'too_big');
  // 512 -> 384 -> 288 -> 256 sizes, five qualities each.
  assert.ok(fit.tries >= 15 && fit.tries <= 25, `tries ${fit.tries}`);
});

test('fit: the smallest size it tries is MIN_SIDE', async () => {
  const sizes: number[] = [];
  const encode = async (_c: Rect, w: number, h: number) => {
    sizes.push(Math.max(w, h));
    return { size: Number.POSITIVE_INFINITY };
  };
  await fitImage({ width: 4000, height: 3000 }, 'progress', encode);
  assert.equal(Math.min(...sizes), MIN_SIDE);
});

// ---- plain words --------------------------------------------------------------------------------------------

test('words: every way a pick can fail has its own plain line', () => {
  const both = ['camera', 'library'] as const;
  assert.match(pickMessage({ ok: false, reason: 'canceled' }, 'avatar'), /No profile picture chosen\. Nothing changed\./);
  assert.match(pickMessage({ ok: false, reason: 'denied', source: 'camera', canAsk: true }, 'progress', both), /cannot use the camera\. Allow the camera when gymbro asks\. Or choose one from your library\./);
  assert.match(pickMessage({ ok: false, reason: 'denied', source: 'camera', canAsk: false }, 'progress', both), /Turn on Camera for gymbro in your phone's settings/);
  assert.match(pickMessage({ ok: false, reason: 'denied', source: 'library', canAsk: false }, 'progress', both), /Turn on Photos .* Or take one with the camera\./);
  assert.doesNotMatch(pickMessage({ ok: false, reason: 'denied', source: 'camera', canAsk: false }, 'progress', ['camera']), /library/);
  assert.match(pickMessage({ ok: false, reason: 'unavailable', source: 'library' }, 'avatar'), /not set up in this build yet/);
  assert.match(pickMessage({ ok: false, reason: 'unavailable', source: 'camera' }, 'avatar'), /no camera/);
  assert.match(pickMessage({ ok: false, reason: 'bad_type' }, 'avatar'), /JPEG, PNG or WebP/);
  assert.match(pickMessage({ ok: false, reason: 'too_big' }, 'avatar'), /over 2 MB/);
  assert.match(pickMessage({ ok: false, reason: 'too_big' }, 'progress'), /over 4 MB/);
  assert.match(pickMessage({ ok: false, reason: 'failed' }, 'progress'), /Try again/);
  for (const text of [pickMessage({ ok: false, reason: 'failed' }, 'avatar'), pickMessage({ ok: false, reason: 'denied', source: 'camera' }, 'avatar', both)]) {
    assert.doesNotMatch(text, /[–—§]/, 'no dashes or section signs');
  }
});

// ---- the flow with the fake picker --------------------------------------------------------------------------

const READY: PickedImage = { uri: 'blob:ready-1', mimeType: 'image/jpeg', width: 512, height: 512, size: 90_000 };

function flowWith(picker: FakePicker, answers: UploadAnswer[], review = false) {
  const states: UploadState[] = [];
  const uploads: PickedImage[] = [];
  const released: string[] = [];
  const flow = createPhotoFlow({
    picker,
    purpose: review ? 'avatar' : 'progress',
    review,
    upload: async (image) => {
      uploads.push(image);
      return answers.shift() ?? { ok: true, message: 'Saved.' };
    },
    onState: (s) => states.push(s),
    release: (image) => released.push(image.uri),
  });
  return { flow, states, uploads, released, phases: () => states.map((s) => s.phase) };
}

test('flow: pick, get ready, upload, saved; the ready file is freed once', async () => {
  const picker = new FakePicker([{ image: READY }]);
  const { flow, phases, uploads, released } = flowWith(picker, [{ ok: true, message: "Today's Front photo saved." }]);
  const end = await flow.start('library');
  assert.deepEqual(phases(), ['choosing', 'preparing', 'uploading', 'saved']);
  assert.equal(end.message, "Today's Front photo saved.");
  assert.deepEqual(uploads, [READY]);
  assert.deepEqual(released, ['blob:ready-1']);
  assert.deepEqual(picker.calls, [{ source: 'library', purpose: 'progress' }]);
});

test('flow: a profile picture stops at Review, and Save picture uploads it', async () => {
  const picker = new FakePicker([{ image: READY }]);
  const { flow, phases, uploads } = flowWith(picker, [], true);
  const review = await flow.start('camera');
  assert.equal(review.phase, 'review');
  assert.equal(review.image, READY);
  assert.equal(uploads.length, 0, 'nothing sent before Save picture');
  await flow.confirm();
  assert.deepEqual(phases(), ['choosing', 'preparing', 'review', 'uploading', 'saved']);
  assert.equal(uploads.length, 1);
});

test('flow: canceled goes back to idle with "Nothing changed" and sends nothing', async () => {
  const { flow, uploads } = flowWith(new FakePicker([{ fail: 'canceled' }]), []);
  const end = await flow.start('library');
  assert.equal(end.phase, 'idle');
  assert.match(end.message, /Nothing changed/);
  assert.equal(uploads.length, 0);
});

test('flow: camera denied offers the library, and the library then works', async () => {
  const picker = new FakePicker([{ fail: 'denied', canAsk: false }, { image: READY }]);
  const { flow, uploads } = flowWith(picker, []);
  const denied = await flow.start('camera');
  assert.equal(denied.phase, 'failed');
  assert.equal(denied.otherSource, 'library');
  assert.equal(denied.canRetry, false);
  assert.match(denied.message, /settings/);
  const saved = await flow.start(denied.otherSource!);
  assert.equal(saved.phase, 'saved');
  assert.equal(uploads.length, 1);
});

test('flow: no camera on this device offers the library; a picker with only one source offers nothing', async () => {
  const both = flowWith(new FakePicker([{ fail: 'unavailable' }]), []);
  assert.equal((await both.flow.start('camera')).otherSource, 'library');
  const one = flowWith(new FakePicker([{ fail: 'denied' }], ['library']), []);
  assert.equal((await one.flow.start('library')).otherSource, null);
});

test('flow: a failed upload keeps the photo, and Try again sends the same file without picking again', async () => {
  const picker = new FakePicker([{ image: READY }]);
  const { flow, uploads, released } = flowWith(picker, [{ ok: false, message: 'Not saved. No connection. Try again when you are online.' }]);
  const failed = await flow.start('library');
  assert.equal(failed.phase, 'failed');
  assert.equal(failed.canRetry, true);
  assert.deepEqual(released, [], 'kept for Try again');
  const saved = await flow.retry();
  assert.equal(saved.phase, 'saved');
  assert.deepEqual(uploads, [READY, READY]);
  assert.equal(picker.calls.length, 1, 'picked once');
  assert.deepEqual(released, ['blob:ready-1']);
});

test('flow: needs_pro, bad_image and too_big are final: no Try again, the file is freed', async () => {
  for (const code of ['needs_pro', 'bad_image', 'too_big']) {
    const { flow, released } = flowWith(new FakePicker([{ image: READY }]), [{ ok: false, message: 'Not saved.', code }]);
    const end = await flow.start('library');
    assert.equal(end.phase, 'failed', code);
    assert.equal(end.canRetry, false, code);
    assert.equal(end.image, null, code);
    assert.deepEqual(released, ['blob:ready-1'], code);
    assert.equal((await flow.retry()).phase, 'failed', 'retry does nothing');
  }
});

test('flow: a second start while busy is ignored, and reset drops a late answer', async () => {
  let finish: (a: UploadAnswer) => void = () => undefined;
  const picker = new FakePicker([{ image: READY }, { image: READY }]);
  const states: UploadState[] = [];
  const released: string[] = [];
  const flow = createPhotoFlow({
    picker,
    purpose: 'progress',
    upload: () => new Promise<UploadAnswer>((resolve) => (finish = resolve)),
    onState: (s) => states.push(s),
    release: (i) => released.push(i.uri),
  });
  const first = flow.start('library');
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(flow.state.phase, 'uploading');
  await flow.start('library');
  assert.equal(picker.calls.length, 1, 'no second pick while uploading');
  flow.reset();
  finish({ ok: true, message: 'Saved.' });
  await first;
  assert.equal(flow.state.phase, 'idle', 'the late answer is dropped');
  assert.deepEqual(released, ['blob:ready-1']);
});

test('flow: a picker that throws, or an upload that throws, ends in plain words', async () => {
  const throwing = new FakePicker([], ['library'], () => Promise.reject(new Error('boom')));
  const a = flowWith(throwing, []);
  const end = await a.flow.start('library');
  assert.equal(end.phase, 'failed');
  assert.match(end.message, /Something went wrong choosing the photo/);
  const states: UploadState[] = [];
  const flow = createPhotoFlow({
    picker: new FakePicker([{ image: READY }]),
    purpose: 'progress',
    upload: () => Promise.reject(new Error('net')),
    onState: (s) => states.push(s),
  });
  const failed = await flow.start('library');
  assert.equal(failed.phase, 'failed');
  assert.equal(failed.canRetry, true);
});

// ---- compare ------------------------------------------------------------------------------------------------

test('compare: days apart and the body weight change in the person units', () => {
  const lb = (value: number) => ({ unit: 'lb' as const, value });
  assert.deepEqual(changeSummary({ day: 100, weight: lb(209) }, { day: 128, weight: lb(206.2) }, 'lb'), {
    days: 28,
    daysText: '28 days apart',
    weightText: 'Body weight change: -2.8 lb',
  });
  assert.equal(changeSummary({ day: 100, weight: lb(200) }, { day: 101, weight: lb(200) }, 'lb').daysText, '1 day apart');
  assert.equal(changeSummary({ day: 100, weight: lb(200) }, { day: 101, weight: lb(200) }, 'lb').weightText, 'Body weight change: no change');
  assert.equal(changeSummary({ day: 1, weight: lb(200) }, { day: 9, weight: { unit: 'kg', value: 92 } }, 'kg').weightText, 'Body weight change: +1.3 kg');
  assert.match(changeSummary({ day: 1, weight: null }, { day: 9, weight: lb(200) }, 'lb').weightText, /not known/);
});

// ---- the server adapter refuses files over the bucket limit ---------------------------------------------------

class TinyDb implements Partial<ProfileDb> {
  uploads = 0;
  async upload() {
    this.uploads += 1;
    return { error: null as DbError };
  }
  async rpc() {
    return { data: null, error: null as DbError };
  }
  async insert() {
    return { error: null as DbError };
  }
  async removeFiles() {
    return { error: null as DbError };
  }
  async signedUrls(_b: string, paths: string[]) {
    return Object.fromEntries(paths.map((p) => [p, `https://files.test/${p}`]));
  }
  async remove(_t: string, _f: Row) {
    return { error: null as DbError };
  }
}

function tinyDeps(db: TinyDb, bytes: number): ProfileDeps {
  return {
    db: db as unknown as ProfileDb,
    userId: '11111111-2222-4333-8444-555555555555',
    api: async () => {
      throw new Error('not used');
    },
    readFile: async () => new ArrayBuffer(bytes),
    newUuid: () => 'aaaaaaaa-0000-4000-8000-000000000001',
    signOut: async () => undefined,
    today: () => 20430,
  };
}

test('server: a picture over 2 MB is refused before anything is sent; 2 MB exactly is sent', async () => {
  const db = new TinyDb();
  const big = await core.uploadAvatar(tinyDeps(db, AVATAR_MAX_BYTES + 1), { uri: 'blob:x', mimeType: 'image/jpeg' }, true);
  assert.equal(big.ok, false);
  assert.ok(!big.ok && big.code === 'too_big' && /over 2 MB/.test(big.message));
  assert.equal(db.uploads, 0);
  const fits = await core.uploadAvatar(tinyDeps(db, AVATAR_MAX_BYTES), { uri: 'blob:x', mimeType: 'image/jpeg' }, true);
  assert.equal(fits.ok, true);
  assert.equal(db.uploads, 1);
});

test('server: a progress photo over 4 MB is refused before anything is sent', async () => {
  const db = new TinyDb();
  const big = await core.addPhoto(tinyDeps(db, PHOTO_MAX_BYTES + 1), 'front', { uri: 'blob:x', mimeType: 'image/jpeg' }, null, null);
  assert.ok(!big.ok && big.code === 'too_big');
  assert.equal(db.uploads, 0);
  const fits = await core.addPhoto(tinyDeps(db, 300_000), 'front', { uri: 'blob:x', mimeType: 'image/jpeg' }, null, null);
  assert.equal(fits.ok, true);
});

test('server: a file that is not a picture says so with the bad_image code (no Try again)', async () => {
  const db = new TinyDb();
  const bad = await core.uploadAvatar(tinyDeps(db, 10), { uri: 'blob:x', mimeType: 'text/plain' }, true);
  assert.ok(!bad.ok && bad.code === 'bad_image');
});
