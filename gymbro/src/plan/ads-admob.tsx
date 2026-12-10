/**
 * The ONLY file that imports react-native-google-mobile-ads (GYM-42.5, GYM-42.6).
 *
 * The package is not approved yet (Ryan, 2026-12-09). Until it is installed:
 * - ads-native.ts requires this file only when build-tools/inline-test-flag.js finds the package
 *   (GYM_ADMOB_PACKAGE), so release builds drop it and never contain it;
 * - metro.config.js resolves the missing package to an empty module, so a development bundle still builds, and
 *   `admobAds` below is null (the placeholders stay).
 * Once installed, see docs/changes/GYM-42.5-ads.md for the remaining steps (app.json plugin, unit ids).
 */

import { useState, type ComponentType } from 'react';
import { Platform } from 'react-native';
// The package is missing until Ryan approves it; after `npx expo install react-native-google-mobile-ads` both
// comment lines around it can go and tsc checks this import.
/* eslint-disable import/no-unresolved */
// @ts-ignore: react-native-google-mobile-ads is not installed yet
import * as GoogleMobileAds from 'react-native-google-mobile-ads';
/* eslint-enable import/no-unresolved */

import { createAdmobService, type AdmobLib } from './admob-core';
import type { AdService, NativeBannerProps, UnitIds } from './ads-core';

type BannerLib = {
  BannerAd: ComponentType<{
    unitId: string;
    size: string;
    requestOptions?: { requestNonPersonalizedAdsOnly?: boolean };
    onAdLoaded?: () => void;
    onAdFailedToLoad?: (error: unknown) => void;
  }>;
  BannerAdSize: Record<string, string>;
};

const lib = GoogleMobileAds as any;
const present = !!lib && typeof lib.InterstitialAd?.createForAdRequest === 'function' && !!lib.BannerAd;

function AdmobBanner({ request, size, onFailed }: NativeBannerProps) {
  const { BannerAd, BannerAdSize } = lib as BannerLib;
  const [gone, setGone] = useState(false);
  if (gone) return null;
  return (
    <BannerAd
      unitId={request.unitId}
      size={BannerAdSize[size.key] ?? size.key}
      requestOptions={request.options}
      onAdFailedToLoad={() => {
        setGone(true);
        onFailed();
      }}
    />
  );
}

/** The AdMob service, or null when the package is not really there (the empty module stand-in). */
export function makeAdmobAds(ids: UnitIds | null): AdService | null {
  if (!present) return null;
  return createAdmobService(lib as AdmobLib, { os: Platform.OS, ids, Banner: AdmobBanner });
}
