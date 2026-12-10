/**
 * The ad rules with no React Native in them (GYM-42.5, GYM-42.6, GYM-74, GYM-82), so a plain Node test
 * (src/plan/ads.test.ts, run by scripts/check-ads.py) can check every rule against a fake ads module.
 * src/plan/ads.ts wires these to the app; src/plan/admob-core.ts uses them for the AdMob service.
 *
 * Ryan's answer (2026-12-08): AdMob on phones, non-personalized only; web banners stay placeholders.
 */

import type { ComponentType } from 'react';

export type AdPlacement = 'video' | 'banner';

/** The three banner spots (GYM-42): Home after the muscle groups, the exercise list, low on the Exercise page. */
export type BannerSpot = 'home' | 'exercise-list' | 'exercise-page';

/** Every request asks for non-personalized ads only (Ryan's answer; no consent flow is needed for it). */
export const AD_REQUEST_OPTIONS = { requestNonPersonalizedAdsOnly: true } as const;

export type AdRequest = { placement: AdPlacement; unitId: string; options: typeof AD_REQUEST_OPTIONS };

/** Unit ids per phone system and placement (Google's test ids in test builds, Ryan's own later). */
export type UnitIds = Record<'ios' | 'android', Record<AdPlacement, string>>;

/** How a video ad ended: played and closed, or it could not load or show (the app goes on to Home). */
export type VideoOutcome = 'shown' | 'failed';

/** A video ad on its way. cancel() stops it before it shows (the person tapped Go Pro or left). */
export type VideoPlay = { result: Promise<VideoOutcome>; cancel(): void };

/** What a banner frame is given: the request, the size to fill, and a way to say the ad failed. */
export type NativeBannerProps = { request: AdRequest; size: BannerSize; onFailed: () => void };

export interface AdService {
  /** False while no ad module is installed, and always on the web: the screens show their placeholder boxes. */
  readonly ready: boolean;
  /** What to ask the ad module for, or null when there is nothing to ask (no unit id in this build). */
  request(placement: AdPlacement): AdRequest | null;
  /** The real banner view, or null: the placeholder box shows in its frame. */
  readonly Banner: ComponentType<NativeBannerProps> | null;
  /** Loads and plays the once-a-day video ad. Never called while ready is false. */
  playVideo(request: AdRequest): VideoPlay;
}

export function adRequestFor(placement: AdPlacement, os: string, ids: UnitIds | null): AdRequest | null {
  if (os !== 'ios' && os !== 'android') return null;
  const unitId = ids?.[os][placement];
  return unitId ? { placement, unitId, options: AD_REQUEST_OPTIONS } : null;
}

/** The placeholder service: the stand-in boxes stay (the web, and phones with no ad module installed). */
export function placeholderService(ids: UnitIds | null, os: string): AdService {
  return {
    ready: false,
    request: (placement) => adRequestFor(placement, os, ids),
    Banner: null,
    playVideo: () => ({ result: Promise.resolve('failed'), cancel: () => {} }),
  };
}

/** The web never gets the ad module, whatever is installed (Ryan: web banners stay placeholders). */
export function pickAdService(os: string, native: AdService | null, placeholder: AdService): AdService {
  if (os === 'web' || !native) return placeholder;
  return native;
}

// Banner sizes. Standard AdMob sizes so the same frame fits the real ad and the placeholder box.
export type BannerSizeKey = 'BANNER' | 'FULL_BANNER' | 'LEADERBOARD';
export type BannerSize = { key: BannerSizeKey; width: number; height: number };
export const BANNER_SIZES: Record<BannerSizeKey, BannerSize> = {
  BANNER: { key: 'BANNER', width: 320, height: 50 },
  FULL_BANNER: { key: 'FULL_BANNER', width: 468, height: 60 },
  LEADERBOARD: { key: 'LEADERBOARD', width: 728, height: 90 },
};

/**
 * The banner size for a screen size and the width the spot really has.
 * Phone: always the small 320 by 50 banner. Tablet and desktop: the widest standard size that fits the spot
 * (728 by 90, then 468 by 60, then 320 by 50), so a narrow column on a wide screen still fits.
 */
export function bannerSizeFor(screen: 'phone' | 'tablet' | 'desktop', width: number): BannerSize {
  if (screen === 'phone') return BANNER_SIZES.BANNER;
  if (width >= BANNER_SIZES.LEADERBOARD.width) return BANNER_SIZES.LEADERBOARD;
  if (width >= BANNER_SIZES.FULL_BANNER.width) return BANNER_SIZES.FULL_BANNER;
  return BANNER_SIZES.BANNER;
}

/** Banners show on the Free plan only, never on a new account's first day, never when the server says no. */
export function bannerShows(facts: { plan: string; noAdsToday: boolean; bannersOff: boolean }): boolean {
  return facts.plan !== 'pro' && !facts.noAdsToday && !facts.bannersOff;
}

/** What a banner spot draws: nothing, the placeholder box, or the real ad (which collapses if it fails). */
export function bannerContent(service: Pick<AdService, 'ready' | 'Banner'>, request: AdRequest | null, failed: boolean): 'none' | 'placeholder' | 'native' {
  if (service.ready && service.Banner && request) return failed ? 'none' : 'native';
  return 'placeholder';
}

/**
 * Whether screen 2 skips the video ad at once (GYM-74, GYM-98): Pro, a new account's first day, a workout in
 * progress, the stand-in "ad cannot load", or today's ad already shown.
 */
export function adSkippedAtOnce(facts: { plan: string; noAdsToday: boolean; workoutInProgress: boolean; adFails: boolean; shownToday: boolean }): boolean {
  return facts.plan === 'pro' || facts.noAdsToday || facts.workoutInProgress || facts.adFails || facts.shownToday;
}

/** Screen 2 plays the real video ad when the service is ready and has a unit id, else the 12 second stand-in. */
export function adScreenMode(service: Pick<AdService, 'ready'>, request: AdRequest | null): 'network' | 'placeholder' {
  return service.ready && request ? 'network' : 'placeholder';
}
