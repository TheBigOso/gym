/**
 * The store purchase layer for Go Pro (GYM-42.7, GYM-75, GYM-114, GYM-115), behind one small interface so the
 * screens and the plan flow (flow.ts, server.ts) never talk to a store library directly.
 *
 * Two implementations:
 * - `notInstalledPurchases` (today, every build): `available: false`. Go Pro keeps its stand-in flow in test
 *   builds and says "Purchases are not set up in this build" everywhere else.
 * - RevenueCat (purchases-revenuecat.ts): the full implementation over react-native-purchases. It is loaded only
 *   when the build flag EXPO_PUBLIC_PURCHASES is "revenuecat". build-tools/inline-test-flag.js writes the flag
 *   into every bundle as a literal, so with the flag unset the require() below is folded away and the file is not
 *   in the bundle at all. react-native-purchases waits for Ryan's approval: the install and config steps are in
 *   docs/changes/GYM-42.7-purchases.md.
 *
 * The receipt is never trusted on its own: after a purchase or a restore the flow asks the api
 * (POST /v1/billing/refresh) and reads the account's own entitlements row before the app shows Pro.
 */

import { Platform } from 'react-native';

import type { ProKind } from './facts';
import { STORE_PAGES } from './manage';

export { STORE_PAGES } from './manage';

/**
 * Why the store said no, in the words the app needs to pick a message.
 * - offline: no connection to the store.
 * - store-unavailable: the store or RevenueCat had a problem; try again later.
 * - not-allowed: purchases are turned off on this device (Screen Time, family settings) or this store account.
 * - already-owned: this store account already has the subscription (Restore purchases picks it up).
 * - other-account: the purchase belongs to another gymbro account (restore never makes two accounts Pro).
 * - not-found: the Monthly or Yearly plan is not in the store's offering (products not set up).
 * - unknown: anything else.
 */
export type PurchaseFailure = 'offline' | 'store-unavailable' | 'not-allowed' | 'already-owned' | 'other-account' | 'not-found' | 'unknown';

/** What the store said about a purchase. Only 'purchased' leads on to the server check. */
export type PurchaseOutcome =
  | { status: 'purchased' }
  | { status: 'cancelled' }
  /** Waiting for a parent's approval (Ask to Buy) or a slow payment method: not paid yet. */
  | { status: 'pending' }
  | { status: 'failed'; reason: PurchaseFailure; detail?: string };

/** What the store said about a restore. */
export type RestoreOutcome = { status: 'found' } | { status: 'none' } | { status: 'failed'; reason: PurchaseFailure; detail?: string };

/** Which store billed the account, as the entitlements row names it. */
export type BillingStore = 'app_store' | 'play_store' | 'web';

export interface Purchases {
  /** False while no purchase module is installed (or on the web): the flow must not call the store then. */
  readonly available: boolean;
  /** Ties purchases to the signed-in account (RevenueCat app_user_id = Supabase user id). */
  configure(appUserId: string): Promise<void>;
  purchase(kind: ProKind): Promise<PurchaseOutcome>;
  restore(): Promise<RestoreOutcome>;
  /** The store's own page for this person's subscription (RevenueCat's managementURL), or null when not known. */
  managementUrl(): Promise<string | null>;
}

const notSetUp = 'no purchase module in this build';

/** No purchase module: every store call answers "not set up". */
export const notInstalledPurchases: Purchases = {
  available: false,
  async configure() {},
  async purchase() {
    return { status: 'failed', reason: 'unknown', detail: notSetUp };
  },
  async restore() {
    return { status: 'failed', reason: 'unknown', detail: notSetUp };
  },
  async managementUrl() {
    return null;
  },
};

// The test must be on process.env itself (inlined as a literal by build-tools/inline-test-flag.js), so Metro and
// the minifier drop the require() and purchases-revenuecat.ts when the flag is not "revenuecat".
const revenueCat: typeof import('./purchases-revenuecat') | null =
  process.env.EXPO_PUBLIC_PURCHASES === 'revenuecat'
    ? // eslint-disable-next-line @typescript-eslint/no-require-imports
      require('./purchases-revenuecat')
    : null;

/** The purchase layer the app uses. */
export const purchases: Purchases = revenueCat
  ? revenueCat.createRevenueCatPurchases({
      sdk: revenueCat.loadSdk(),
      platform: Platform.OS,
      // Public SDK keys (appl_..., goog_...), made to ship inside apps. Never the secret REST key.
      iosKey: process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY ?? '',
      androidKey: process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY ?? '',
      entitlement: process.env.EXPO_PUBLIC_REVENUECAT_ENTITLEMENT || 'pro',
    })
  : notInstalledPurchases;

/**
 * Where a person manages or turns renewal back on (Keep Pro, GYM-199; Switch plan, GYM-116; Manage subscription,
 * GYM-115): the store that billed them. Null for web billing, which has no page yet, and when the store is not known.
 */
export function manageSubscriptionUrl(store: BillingStore | null): string | null {
  if (store === 'app_store') return STORE_PAGES.app_store;
  if (store === 'play_store') return STORE_PAGES.play_store;
  return null;
}
