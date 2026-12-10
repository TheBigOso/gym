/**
 * The AdMob ad service (GYM-42.5, GYM-42.6), written against the small part of react-native-google-mobile-ads it
 * uses (`AdmobLib` below) so it type checks and is tested today, before the package is installed.
 * Only src/plan/ads-admob.tsx imports the package and hands it here; that file is loaded only when the package
 * is present (see ads.ts). Nothing here imports React Native, so src/plan/ads.test.ts runs it on Node against a
 * fake ads module.
 *
 * Rules kept here:
 * - every request is non-personalized (AD_REQUEST_OPTIONS);
 * - ads are rated PG at most and not tagged as child-directed (a gym app for adults);
 * - the SDK starts once, on the first ad, not at app start;
 * - the video ad is an interstitial: it shows as soon as it loads; if it has not loaded in VIDEO_LOAD_MS, errors,
 *   or cannot show, the outcome is 'failed' and the app goes straight to Home (GYM-74);
 * - a cancelled video (Go Pro tapped, screen left) never shows, even if it loads later.
 */

import type { ComponentType } from 'react';

import { adRequestFor, type AdPlacement, type AdRequest, type AdService, type NativeBannerProps, type UnitIds, type VideoOutcome, type VideoPlay } from './ads-core';

/** How long the video ad may take to load before the app gives up and opens Home. */
export const VIDEO_LOAD_MS = 8000;

export type AdmobRequestConfiguration = {
  maxAdContentRating?: string;
  tagForChildDirectedTreatment?: boolean;
  tagForUnderAgeOfConsent?: boolean;
};

export interface AdmobInterstitial {
  load(): void;
  show(): Promise<void> | void;
  addAdEventListener(type: string, listener: (payload?: unknown) => void): () => void;
  /** v17 and later: frees the ad and ignores late events. Older versions do not have it. */
  destroy?(): void;
}

/** The part of react-native-google-mobile-ads this service uses (its default export and four named exports). */
export interface AdmobLib {
  default: () => { initialize(): Promise<unknown>; setRequestConfiguration(config: AdmobRequestConfiguration): Promise<unknown> };
  InterstitialAd: { createForAdRequest(unitId: string, options?: { requestNonPersonalizedAdsOnly?: boolean }): AdmobInterstitial };
  AdEventType: { LOADED: string; ERROR: string; OPENED: string; CLOSED: string };
  MaxAdContentRating: { PG: string };
}

export type Timers = {
  setTimeout(fn: () => void, ms: number): unknown;
  clearTimeout(handle: unknown): void;
};

const realTimers: Timers = {
  setTimeout: (fn, ms) => setTimeout(fn, ms),
  clearTimeout: (h) => clearTimeout(h as ReturnType<typeof setTimeout>),
};

export type AdmobOptions = {
  os: string;
  ids: UnitIds | null;
  /** The real banner view (ads-admob.tsx builds it from the package's BannerAd). */
  Banner: ComponentType<NativeBannerProps>;
  timers?: Timers;
  loadMs?: number;
};

export function createAdmobService(lib: AdmobLib, opts: AdmobOptions): AdService {
  const timers = opts.timers ?? realTimers;
  const loadMs = opts.loadMs ?? VIDEO_LOAD_MS;
  let started: Promise<boolean> | null = null;

  /** Starts the SDK once. Resolves false if it cannot start (then every ad fails and the placeholders do not show). */
  function start(): Promise<boolean> {
    if (!started) {
      started = (async () => {
        try {
          const sdk = lib.default();
          await sdk.setRequestConfiguration({
            maxAdContentRating: lib.MaxAdContentRating.PG,
            tagForChildDirectedTreatment: false,
            tagForUnderAgeOfConsent: false,
          });
          await sdk.initialize();
          return true;
        } catch {
          started = null; // try again on the next ad
          return false;
        }
      })();
    }
    return started;
  }

  function playVideo(request: AdRequest): VideoPlay {
    let cancelled = false;
    let finish: (o: VideoOutcome) => void = () => {};
    const unsubs: (() => void)[] = [];
    // Freed once settled, unless it is on screen right now (opened and not closed): then on close.
    let ad: AdmobInterstitial | null = null;
    let onScreen = false;
    const free = () => {
      try {
        ad?.destroy?.();
      } catch {
        // already gone
      }
      ad = null;
    };
    let timer: unknown = null;
    let settled = false;

    const result = new Promise<VideoOutcome>((resolve) => {
      finish = (o) => {
        if (settled) return;
        settled = true;
        if (timer !== null) timers.clearTimeout(timer);
        for (const u of unsubs.splice(0)) {
          try {
            u();
          } catch {
            // a listener that will not detach is harmless once settled
          }
        }
        if (!onScreen) free();
        resolve(o);
      };
    });

    void (async () => {
      timer = timers.setTimeout(() => finish('failed'), loadMs);
      if (!(await start()) || cancelled) return finish('failed');
      let made: AdmobInterstitial;
      try {
        made = lib.InterstitialAd.createForAdRequest(request.unitId, request.options);
      } catch {
        return finish('failed');
      }
      ad = made;
      let opened = false;
      unsubs.push(
        made.addAdEventListener(lib.AdEventType.LOADED, () => {
          if (settled || cancelled) return;
          // v17.2: show() rejects (older versions throw); both end as 'failed'.
          Promise.resolve()
            .then(() => made.show())
            .catch(() => finish('failed'));
        }),
        made.addAdEventListener(lib.AdEventType.OPENED, () => {
          opened = true;
          onScreen = true;
          // Playing: the load timer no longer applies.
          if (timer !== null) timers.clearTimeout(timer);
          timer = null;
        }),
        made.addAdEventListener(lib.AdEventType.CLOSED, () => {
          onScreen = false;
          if (settled) free();
          finish(opened ? 'shown' : 'failed');
        }),
        // v17: a failure to show also arrives here (phase 'show').
        made.addAdEventListener(lib.AdEventType.ERROR, () => {
          onScreen = false;
          finish('failed');
        }),
      );
      try {
        made.load();
      } catch {
        finish('failed');
      }
    })();

    return {
      result,
      cancel: () => {
        cancelled = true;
        finish('failed');
      },
    };
  }

  return {
    ready: true,
    request: (placement: AdPlacement) => adRequestFor(placement, opts.os, opts.ids),
    Banner: opts.Banner,
    playVideo,
  };
}
