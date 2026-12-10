/// <reference types="node" />
/**
 * Node unit test for the ad layer (GYM-42.5, GYM-42.6, GYM-82): the rules in ads-core.ts and the AdMob service in
 * admob-core.ts, run against a FAKE ads module shaped like react-native-google-mobile-ads (which is not installed).
 * Run with scripts/check-ads.py, which compiles it to plain JavaScript and runs it with `node --test`.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createAdmobService, type AdmobInterstitial, type AdmobLib, type AdmobRequestConfiguration, type Timers } from './admob-core';
import {
  AD_REQUEST_OPTIONS,
  BANNER_SIZES,
  adRequestFor,
  adScreenMode,
  adSkippedAtOnce,
  bannerContent,
  bannerShows,
  bannerSizeFor,
  pickAdService,
  placeholderService,
  type AdRequest,
  type NativeBannerProps,
  type UnitIds,
} from './ads-core';
import { testUnitIds } from './ads-test-ids';

const ids: UnitIds = testUnitIds;
const FakeBanner = ((_p: NativeBannerProps) => null) as unknown as import('react').ComponentType<NativeBannerProps>;

/** A fake interstitial: the test decides when it loads, errors, opens and closes. */
class FakeInterstitial implements AdmobInterstitial {
  listeners = new Map<string, Set<(p?: unknown) => void>>();
  loads = 0;
  shows = 0;
  destroyed = 0;
  showThrows = false;
  constructor(
    public unitId: string,
    public options: unknown,
  ) {}
  load() {
    this.loads++;
  }
  destroy() {
    this.destroyed++;
  }
  show() {
    this.shows++;
    if (this.showThrows) return Promise.reject(new Error('cannot show'));
    return Promise.resolve();
  }
  addAdEventListener(type: string, listener: (p?: unknown) => void) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type)!.add(listener);
    return () => this.listeners.get(type)!.delete(listener);
  }
  emit(type: string) {
    for (const l of [...(this.listeners.get(type) ?? [])]) l();
  }
  get listening() {
    let n = 0;
    for (const s of this.listeners.values()) n += s.size;
    return n;
  }
}

/** A fake react-native-google-mobile-ads: records configuration, starts and every interstitial made. */
function fakeLib(opts: { initFails?: boolean; createThrows?: boolean; oldVersion?: boolean } = {}) {
  const made: FakeInterstitial[] = [];
  const configs: AdmobRequestConfiguration[] = [];
  let inits = 0;
  const lib: AdmobLib = {
    default: () => ({
      setRequestConfiguration: async (c) => {
        configs.push(c);
      },
      initialize: async () => {
        inits++;
        if (opts.initFails) throw new Error('no sdk');
        return [];
      },
    }),
    InterstitialAd: {
      createForAdRequest: (unitId, options) => {
        if (opts.createThrows) throw new Error('bad unit');
        const ad = new FakeInterstitial(unitId, options);
        // Versions before 17 have no destroy().
        if (opts.oldVersion) Object.defineProperty(ad, 'destroy', { value: undefined });
        made.push(ad);
        return ad;
      },
    },
    AdEventType: { LOADED: 'loaded', ERROR: 'error', OPENED: 'opened', CLOSED: 'closed' },
    MaxAdContentRating: { PG: 'PG' },
  };
  return { lib, made, configs, inits: () => inits };
}

/** Manual timers so the load timeout runs at once in tests. */
function fakeTimers() {
  const pending = new Map<number, () => void>();
  let next = 1;
  const timers: Timers = {
    setTimeout: (fn) => {
      const id = next++;
      pending.set(id, fn);
      return id;
    },
    clearTimeout: (h) => {
      pending.delete(h as number);
    },
  };
  return {
    timers,
    fire: () => {
      for (const [id, fn] of [...pending]) {
        pending.delete(id);
        fn();
      }
    },
    count: () => pending.size,
  };
}

const tick = () => new Promise((r) => setTimeout(r, 0));
async function settle() {
  for (let i = 0; i < 5; i++) await tick();
}

function service(lib: AdmobLib, timers?: Timers, os = 'android') {
  return createAdmobService(lib, { os, ids, Banner: FakeBanner, timers });
}

const videoReq = (os: 'android' | 'ios' = 'android'): AdRequest => adRequestFor('video', os, ids)!;

// Requests and unit ids

test('every request is non-personalized and uses the platform unit id', () => {
  for (const os of ['android', 'ios'] as const) {
    for (const placement of ['video', 'banner'] as const) {
      const r = adRequestFor(placement, os, ids);
      assert.ok(r);
      assert.equal(r.unitId, ids[os][placement]);
      assert.deepEqual(r.options, { requestNonPersonalizedAdsOnly: true });
      assert.equal(r.options, AD_REQUEST_OPTIONS);
    }
  }
});

test('the web and builds with no unit ids ask for nothing', () => {
  assert.equal(adRequestFor('banner', 'web', ids), null);
  assert.equal(adRequestFor('video', 'web', ids), null);
  assert.equal(adRequestFor('banner', 'android', null), null);
  assert.equal(adRequestFor('video', 'ios', null), null);
});

test('Google test ids are the published sample ids', () => {
  for (const os of ['android', 'ios'] as const) for (const p of ['video', 'banner'] as const) assert.match(ids[os][p], /^ca-app-pub-3940256099942544\/\d+$/);
});

// Picking the service

test('the web always gets the placeholder service, even with an ad module', () => {
  const ph = placeholderService(ids, 'web');
  const native = service(fakeLib().lib);
  assert.equal(pickAdService('web', native, ph), ph);
  assert.equal(pickAdService('web', null, ph), ph);
  assert.equal(ph.ready, false);
  assert.equal(ph.Banner, null);
});

test('phones get the ad module when it is there, the placeholder when not', () => {
  const ph = placeholderService(ids, 'android');
  const native = service(fakeLib().lib);
  assert.equal(pickAdService('android', native, ph), native);
  assert.equal(pickAdService('ios', native, ph), native);
  assert.equal(pickAdService('android', null, ph), ph);
  assert.equal(native.ready, true);
  assert.equal(native.Banner, FakeBanner);
});

test('the placeholder service never plays a video', async () => {
  const ph = placeholderService(ids, 'android');
  assert.equal(await ph.playVideo(videoReq()).result, 'failed');
});

// Banners

test('banner sizes: phone, tablet and desktop', () => {
  assert.equal(bannerSizeFor('phone', 390).key, 'BANNER');
  assert.equal(bannerSizeFor('phone', 320).key, 'BANNER');
  assert.equal(bannerSizeFor('phone', 599).key, 'BANNER');
  assert.equal(bannerSizeFor('tablet', 700).key, 'FULL_BANNER');
  assert.equal(bannerSizeFor('tablet', 740).key, 'LEADERBOARD');
  assert.equal(bannerSizeFor('tablet', 500).key, 'FULL_BANNER');
  assert.equal(bannerSizeFor('tablet', 400).key, 'BANNER');
  assert.equal(bannerSizeFor('desktop', 1100).key, 'LEADERBOARD');
  assert.equal(bannerSizeFor('desktop', 600).key, 'FULL_BANNER');
  assert.deepEqual(BANNER_SIZES.BANNER, { key: 'BANNER', width: 320, height: 50 });
  assert.deepEqual(BANNER_SIZES.FULL_BANNER, { key: 'FULL_BANNER', width: 468, height: 60 });
  assert.deepEqual(BANNER_SIZES.LEADERBOARD, { key: 'LEADERBOARD', width: 728, height: 90 });
  for (const w of [320, 400, 468, 600, 727, 728, 1000, 1440]) for (const s of ['phone', 'tablet', 'desktop'] as const) {
    const size = bannerSizeFor(s, w);
    assert.ok(s === 'phone' || size.width <= Math.max(w, 320), `${s} ${w} picked ${size.key}`);
  }
});

test('banners show on Free only, never for Pro, a first day or when the server says no', () => {
  assert.equal(bannerShows({ plan: 'free', noAdsToday: false, bannersOff: false }), true);
  assert.equal(bannerShows({ plan: 'pro', noAdsToday: false, bannersOff: false }), false);
  assert.equal(bannerShows({ plan: 'free', noAdsToday: true, bannersOff: false }), false);
  assert.equal(bannerShows({ plan: 'free', noAdsToday: false, bannersOff: true }), false);
});

test('banner content: placeholder without a module, real ad with one, gone when it fails', () => {
  const ph = placeholderService(ids, 'android');
  const native = service(fakeLib().lib);
  const req = adRequestFor('banner', 'android', ids);
  assert.equal(bannerContent(ph, req, false), 'placeholder');
  assert.equal(bannerContent(placeholderService(ids, 'web'), null, false), 'placeholder');
  assert.equal(bannerContent(native, req, false), 'native');
  assert.equal(bannerContent(native, req, true), 'none');
  // A module with no unit id (a release build before Ryan's ids): the placeholder stays.
  assert.equal(bannerContent(native, null, false), 'placeholder');
});

// Video ad screen decisions

test('the video ad is skipped at once for Pro, a first day, a workout, a failed ad or today already shown', () => {
  const free = { plan: 'free', noAdsToday: false, workoutInProgress: false, adFails: false, shownToday: false };
  assert.equal(adSkippedAtOnce(free), false);
  assert.equal(adSkippedAtOnce({ ...free, plan: 'pro' }), true);
  assert.equal(adSkippedAtOnce({ ...free, noAdsToday: true }), true);
  assert.equal(adSkippedAtOnce({ ...free, workoutInProgress: true }), true);
  assert.equal(adSkippedAtOnce({ ...free, adFails: true }), true);
  assert.equal(adSkippedAtOnce({ ...free, shownToday: true }), true);
});

test('screen 2 plays the real ad only with a ready module and a unit id', () => {
  const native = service(fakeLib().lib);
  assert.equal(adScreenMode(native, videoReq()), 'network');
  assert.equal(adScreenMode(native, null), 'placeholder');
  assert.equal(adScreenMode(placeholderService(ids, 'android'), videoReq()), 'placeholder');
  assert.equal(adScreenMode(placeholderService(ids, 'web'), null), 'placeholder');
});

// The AdMob video ad against the fake module

test('video: loads, shows, closes: shown, with a non-personalized request', async () => {
  const f = fakeLib();
  const t = fakeTimers();
  const play = service(f.lib, t.timers).playVideo(videoReq());
  await settle();
  assert.equal(f.made.length, 1);
  const ad = f.made[0];
  assert.equal(ad.unitId, ids.android.video);
  assert.deepEqual(ad.options, { requestNonPersonalizedAdsOnly: true });
  assert.equal(ad.loads, 1);
  ad.emit('loaded');
  await settle();
  assert.equal(ad.shows, 1);
  ad.emit('opened');
  assert.equal(t.count(), 0, 'the load timer stops once the ad plays');
  ad.emit('closed');
  assert.equal(await play.result, 'shown');
  assert.equal(ad.listening, 0, 'every listener is removed');
  assert.equal(ad.destroyed, 1, 'the ad is freed once closed');
});

test('video: works with an older package that has no destroy()', async () => {
  const f = fakeLib({ oldVersion: true });
  const play = service(f.lib, fakeTimers().timers).playVideo(videoReq());
  await settle();
  f.made[0].emit('loaded');
  await settle();
  f.made[0].emit('opened');
  f.made[0].emit('closed');
  assert.equal(await play.result, 'shown');
});

test('video: the SDK is set to PG, not child-directed, and starts once', async () => {
  const f = fakeLib();
  const s = service(f.lib, fakeTimers().timers);
  for (let i = 0; i < 2; i++) {
    const play = s.playVideo(videoReq());
    await settle();
    const ad = f.made[i];
    ad.emit('loaded');
    await settle();
    ad.emit('opened');
    ad.emit('closed');
    assert.equal(await play.result, 'shown');
  }
  assert.equal(f.inits(), 1);
  assert.deepEqual(f.configs, [{ maxAdContentRating: 'PG', tagForChildDirectedTreatment: false, tagForUnderAgeOfConsent: false }]);
});

test('video: a load error fails at once', async () => {
  const f = fakeLib();
  const play = service(f.lib, fakeTimers().timers).playVideo(videoReq());
  await settle();
  f.made[0].emit('error');
  assert.equal(await play.result, 'failed');
  assert.equal(f.made[0].shows, 0);
});

test('video: too slow to load fails, and a late load never shows', async () => {
  const f = fakeLib();
  const t = fakeTimers();
  const play = service(f.lib, t.timers).playVideo(videoReq());
  await settle();
  t.fire();
  assert.equal(await play.result, 'failed');
  f.made[0].emit('loaded');
  await settle();
  assert.equal(f.made[0].shows, 0);
  assert.equal(f.made[0].destroyed, 1, 'a timed out ad is freed');
});

test('video: cancelled while loading (Go Pro tapped) never shows', async () => {
  const f = fakeLib();
  const play = service(f.lib, fakeTimers().timers).playVideo(videoReq());
  await settle();
  play.cancel();
  assert.equal(await play.result, 'failed');
  f.made[0].emit('loaded');
  await settle();
  assert.equal(f.made[0].shows, 0);
});

test('video: cancelled before the SDK starts never makes an ad', async () => {
  const f = fakeLib();
  const play = service(f.lib, fakeTimers().timers).playVideo(videoReq());
  play.cancel();
  assert.equal(await play.result, 'failed');
  await settle();
  assert.equal(f.made.length, 0);
});

test('video: show() failing, the SDK not starting, or a bad unit id all fail', async () => {
  const a = fakeLib();
  const p1 = service(a.lib, fakeTimers().timers).playVideo(videoReq());
  await settle();
  a.made[0].showThrows = true;
  a.made[0].emit('loaded');
  assert.equal(await p1.result, 'failed');

  const b = fakeLib({ initFails: true });
  const sb = service(b.lib, fakeTimers().timers);
  assert.equal(await sb.playVideo(videoReq()).result, 'failed');
  assert.equal(b.made.length, 0);
  // The SDK is tried again on the next ad.
  await sb.playVideo(videoReq()).result;
  assert.equal(b.inits(), 2);

  const c = fakeLib({ createThrows: true });
  assert.equal(await service(c.lib, fakeTimers().timers).playVideo(videoReq()).result, 'failed');
});

test('video: closed without ever opening counts as failed (not shown)', async () => {
  const f = fakeLib();
  const play = service(f.lib, fakeTimers().timers).playVideo(videoReq('ios'));
  await settle();
  assert.equal(f.made[0].unitId, ids.ios.video);
  f.made[0].emit('closed');
  assert.equal(await play.result, 'failed');
});

test('video: the real timer path resolves too (short load time)', async () => {
  const f = fakeLib();
  const s = createAdmobService(f.lib, { os: 'android', ids, Banner: FakeBanner, loadMs: 20 });
  assert.equal(await s.playVideo(videoReq()).result, 'failed');
});
