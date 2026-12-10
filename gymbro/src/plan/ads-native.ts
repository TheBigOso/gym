/**
 * Phones: the AdMob service when react-native-google-mobile-ads is installed, else null (placeholders stay).
 * GYM_ADMOB_PACKAGE is set at build time by build-tools/inline-test-flag.js ('1' only when the package is in
 * node_modules), so without the package the minifier drops this require and ads-admob.tsx is not in the bundle.
 * The web uses ads-native.web.ts and never sees the ad module.
 */

import type { AdService, UnitIds } from './ads-core';

export function nativeAds(ids: UnitIds | null): AdService | null {
  if (process.env.GYM_ADMOB_PACKAGE !== '1') return null;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { makeAdmobAds } = require('./ads-admob') as typeof import('./ads-admob');
  return makeAdmobAds(ids);
}
