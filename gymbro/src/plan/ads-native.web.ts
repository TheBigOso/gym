/** The web: no ad module ever (Ryan: web banners stay placeholders). See ads-native.ts for phones. */

import type { AdService, UnitIds } from './ads-core';

export function nativeAds(_ids: UnitIds | null): AdService | null {
  return null;
}
