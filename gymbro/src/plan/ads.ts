/**
 * The ad layer (GYM-42.5, GYM-42.6, GYM-74, GYM-111), behind one small interface (AdService, ads-core.ts) so the
 * ad screen and the banners never talk to an ad library directly.
 *
 * Ryan's answer: AdMob, non-personalized, on phones; web banners stay placeholders.
 * - Phones with react-native-google-mobile-ads installed: the AdMob service (admob-core.ts, ads-admob.tsx).
 * - The web, and phones without the package (today: it waits for Ryan's approval): the placeholder service,
 *   whose stand-in boxes keep their place at the real banner sizes.
 * Unit ids: test and developer builds use Google's published test ids (ads-test-ids.ts, loaded only in those
 * builds). Production unit ids come from Ryan; until then a release build has no unit id, so even with the package
 * installed it asks for nothing and keeps the placeholders. Steps: docs/changes/GYM-42.5-ads.md.
 */

import { Platform } from 'react-native';

import { adRequestFor, pickAdService, placeholderService, type AdPlacement, type AdRequest, type AdService, type UnitIds } from './ads-core';
import { nativeAds } from './ads-native';

export { AD_REQUEST_OPTIONS } from './ads-core';
export type { AdPlacement, AdRequest, AdService, BannerSpot } from './ads-core';

// Test and developer builds only: Google's sample unit ids. A release build never contains them.
const testIds: UnitIds | null =
  __DEV__ || process.env.EXPO_PUBLIC_TEST_BUILD === '1'
    ? // eslint-disable-next-line @typescript-eslint/no-require-imports
      (require('./ads-test-ids') as typeof import('./ads-test-ids')).testUnitIds
    : null;

/** The unit id for a placement on this platform. Null on the web and in builds with no ids. */
export function unitIdFor(placement: AdPlacement, os: string = Platform.OS): string | null {
  return adRequestFor(placement, os, testIds)?.unitId ?? null;
}

export function adRequest(placement: AdPlacement, os: string = Platform.OS): AdRequest | null {
  return adRequestFor(placement, os, testIds);
}

/** The placeholder service: the stand-in boxes stay. */
export const placeholderAds: AdService = placeholderService(testIds, Platform.OS);

/** The ad service the app uses. */
export const ads: AdService = pickAdService(Platform.OS, Platform.OS === 'web' ? null : nativeAds(testIds), placeholderAds);
