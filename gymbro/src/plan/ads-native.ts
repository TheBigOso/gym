/**
 * Phones: the AdMob service when react-native-google-mobile-ads is installed, else null (placeholders stay).
 * GYM_ADMOB_PACKAGE is set at build time by build-tools/inline-test-flag.js ('1' only when the package is in
 * node_modules). Written as a constant condition, the same shape as the test-only requires, so that without the
 * package the require below and ads-admob.tsx, admob-core.ts are dropped from the bundle.
 * The web uses ads-native.web.ts and never sees the ad module.
 */

import type { AdService, UnitIds } from './ads-core';

const makeAdmobAds: typeof import('./ads-admob').makeAdmobAds | null =
  process.env.GYM_ADMOB_PACKAGE === '1'
    ? // eslint-disable-next-line @typescript-eslint/no-require-imports
      require('./ads-admob').makeAdmobAds
    : null;

export function nativeAds(ids: UnitIds | null): AdService | null {
  return makeAdmobAds ? makeAdmobAds(ids) : null;
}
