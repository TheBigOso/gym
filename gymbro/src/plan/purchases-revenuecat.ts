/**
 * The RevenueCat implementation of the purchase layer (GYM-42.7, GYM-114, GYM-115), over react-native-purchases.
 *
 * NOT IN ANY BUILD YET. purchases.ts loads this file only when EXPO_PUBLIC_PURCHASES is "revenuecat"; with the flag
 * unset the require() is folded away at build time. react-native-purchases is not installed (it waits for Ryan's
 * approval), so the types below are written here, and the package itself is loaded by loadSdk() inside a
 * try/catch: Metro treats a require() in a try block as optional, so even a flagged build without the package
 * bundles, and the layer then reports `available: false`. Install and config steps: docs/changes/GYM-42.7-purchases.md.
 *
 * createRevenueCatPurchases() takes the SDK as an argument, so the node unit test (purchases.test.ts) runs this
 * exact code against a fake SDK. This file imports nothing from React Native for the same reason.
 *
 * Rules:
 * - One RevenueCat customer per gymbro account: app_user_id = the Supabase user id. configure() sets the SDK up
 *   once with that id, and a later sign in as someone else switches with logIn() (never an anonymous id).
 * - Monthly and Yearly are the current offering's monthly and annual packages ($rc_monthly, $rc_annual).
 * - The SDK's answer only says what the store did. The app shows Pro only after the server confirms (flow.ts).
 */

import type { ProKind } from './facts';
import type { PurchaseFailure, PurchaseOutcome, Purchases, RestoreOutcome } from './purchases';

// ---- the part of react-native-purchases this file uses -------------------------------------------------------

export type RcCustomerInfo = {
  entitlements: { active: Record<string, { identifier: string; isActive: boolean } | undefined> };
  managementURL: string | null;
};

export type RcPackage = { identifier: string; packageType: string };

export type RcOffering = {
  identifier: string;
  monthly: RcPackage | null;
  annual: RcPackage | null;
  availablePackages: RcPackage[];
};

/** The default export of react-native-purchases (the Purchases class, all static methods). */
export type RcPurchases = {
  configure(options: { apiKey: string; appUserID?: string | null }): void;
  logIn(appUserID: string): Promise<{ customerInfo: RcCustomerInfo; created: boolean }>;
  getAppUserID(): Promise<string>;
  getOfferings(): Promise<{ current: RcOffering | null }>;
  purchasePackage(pkg: RcPackage): Promise<{ customerInfo: RcCustomerInfo; productIdentifier: string }>;
  restorePurchases(): Promise<RcCustomerInfo>;
  getCustomerInfo(): Promise<RcCustomerInfo>;
};

/** The module as require() gives it. PURCHASES_ERROR_CODE maps names to the codes errors carry. */
export type RcModule = { default: RcPurchases; PURCHASES_ERROR_CODE?: Record<string, string> };

/** A thrown SDK error. */
type RcError = { code?: string; readableErrorCode?: string; message?: string; userCancelled?: boolean | null };

// ---- loading the package ---------------------------------------------------------------------------------------

/**
 * The installed package, or null. The require() sits in a try block, so Metro bundles without the package
 * (an optional dependency) and the layer stays unavailable instead of crashing.
 */
export function loadSdk(): RcModule | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('react-native-purchases') as RcModule | RcPurchases;
    if (mod && 'default' in mod && mod.default) return mod as RcModule;
    return { default: mod as RcPurchases };
  } catch {
    return null;
  }
}

// ---- errors ----------------------------------------------------------------------------------------------------

const FAILURE_BY_NAME: Record<string, PurchaseFailure> = {
  NETWORK_ERROR: 'offline',
  OFFLINE_CONNECTION_ERROR: 'offline',
  STORE_PROBLEM_ERROR: 'store-unavailable',
  UNEXPECTED_BACKEND_RESPONSE_ERROR: 'store-unavailable',
  UNKNOWN_BACKEND_ERROR: 'store-unavailable',
  OPERATION_ALREADY_IN_PROGRESS_ERROR: 'store-unavailable',
  CONFIGURATION_ERROR: 'store-unavailable',
  INVALID_CREDENTIALS_ERROR: 'store-unavailable',
  PURCHASE_NOT_ALLOWED_ERROR: 'not-allowed',
  INSUFFICIENT_PERMISSIONS_ERROR: 'not-allowed',
  PRODUCT_ALREADY_PURCHASED_ERROR: 'already-owned',
  RECEIPT_ALREADY_IN_USE_ERROR: 'other-account',
  RECEIPT_IN_USE_BY_OTHER_SUBSCRIBER_ERROR: 'other-account',
  PRODUCT_NOT_AVAILABLE_FOR_PURCHASE_ERROR: 'not-found',
};

/** The error's name (PAYMENT_PENDING_ERROR and so on), from readableErrorCode or the module's code table. */
function errorName(error: RcError, codes: Record<string, string> | undefined): string {
  if (error.readableErrorCode) {
    // "NETWORK_ERROR", "NetworkError" and "PURCHASE_CANCELLED" all become the enum's names.
    const snake = error.readableErrorCode.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toUpperCase();
    return snake.endsWith('_ERROR') ? snake : `${snake}_ERROR`;
  }
  if (codes && error.code !== undefined) {
    const found = Object.entries(codes).find(([, value]) => String(value) === String(error.code));
    if (found) return found[0];
  }
  return '';
}

type Mapped = { kind: 'cancelled' } | { kind: 'pending' } | { kind: 'failed'; reason: PurchaseFailure; detail: string };

export function mapError(thrown: unknown, codes?: Record<string, string>): Mapped {
  const error = (thrown ?? {}) as RcError;
  const name = errorName(error, codes);
  if (error.userCancelled || name === 'PURCHASE_CANCELLED_ERROR') return { kind: 'cancelled' };
  if (name === 'PAYMENT_PENDING_ERROR') return { kind: 'pending' };
  return { kind: 'failed', reason: FAILURE_BY_NAME[name] ?? 'unknown', detail: name || String(error.message ?? 'error') };
}

// ---- the implementation ----------------------------------------------------------------------------------------

export type RevenueCatOptions = {
  sdk: RcModule | null;
  platform: string;
  iosKey: string;
  androidKey: string;
  /** The RevenueCat entitlement id for Pro, the same as the server's REVENUECAT_ENTITLEMENT (default "pro"). */
  entitlement: string;
};

export function createRevenueCatPurchases(options: RevenueCatOptions): Purchases {
  const apiKey = options.platform === 'ios' ? options.iosKey : options.platform === 'android' ? options.androidKey : '';
  const sdk = options.sdk?.default ?? null;
  const codes = options.sdk?.PURCHASES_ERROR_CODE;
  // The web has no store here: web billing is not chosen yet (Ryan), so the layer is off there.
  const available = Boolean(sdk && apiKey.trim());
  let configuredFor: string | null = null;
  let configuring: Promise<void> | null = null;

  const isPro = (info: RcCustomerInfo | null | undefined) => Boolean(info?.entitlements?.active?.[options.entitlement]);

  async function setUp(appUserId: string) {
    if (!sdk) return;
    if (configuredFor === null) {
      sdk.configure({ apiKey, appUserID: appUserId });
      configuredFor = appUserId;
      return;
    }
    if (configuredFor !== appUserId) {
      // Signed in as someone else: switch the customer. Their purchases stay with their own account.
      await sdk.logIn(appUserId);
      configuredFor = appUserId;
    }
  }

  return {
    available,

    async configure(appUserId: string) {
      if (!available) return;
      // Two quick calls share one set up.
      while (configuring) await configuring;
      configuring = setUp(appUserId).finally(() => {
        configuring = null;
      });
      await configuring;
    },

    async purchase(kind: ProKind): Promise<PurchaseOutcome> {
      if (!sdk || !available) return { status: 'failed', reason: 'unknown', detail: 'not available' };
      let pkg: RcPackage | null = null;
      try {
        const offerings = await sdk.getOfferings();
        const offering = offerings.current;
        const wanted = kind === 'yearly' ? 'ANNUAL' : 'MONTHLY';
        pkg =
          (kind === 'yearly' ? offering?.annual : offering?.monthly) ??
          offering?.availablePackages.find((p) => p.packageType === wanted) ??
          null;
      } catch (thrown) {
        const mapped = mapError(thrown, codes);
        return mapped.kind === 'failed' ? { status: 'failed', reason: mapped.reason, detail: mapped.detail } : { status: 'failed', reason: 'unknown' };
      }
      if (!pkg) return { status: 'failed', reason: 'not-found', detail: `no ${kind} package in the current offering` };
      try {
        await sdk.purchasePackage(pkg);
        return { status: 'purchased' };
      } catch (thrown) {
        const mapped = mapError(thrown, codes);
        if (mapped.kind === 'cancelled') return { status: 'cancelled' };
        if (mapped.kind === 'pending') return { status: 'pending' };
        return { status: 'failed', reason: mapped.reason, detail: mapped.detail };
      }
    },

    async restore(): Promise<RestoreOutcome> {
      if (!sdk || !available) return { status: 'failed', reason: 'unknown', detail: 'not available' };
      try {
        const info = await sdk.restorePurchases();
        return isPro(info) ? { status: 'found' } : { status: 'none' };
      } catch (thrown) {
        const mapped = mapError(thrown, codes);
        // A restore has no cancel or pending of its own; treat those as nothing found.
        if (mapped.kind !== 'failed') return { status: 'none' };
        return { status: 'failed', reason: mapped.reason, detail: mapped.detail };
      }
    },

    async managementUrl(): Promise<string | null> {
      if (!sdk || !available || configuredFor === null) return null;
      try {
        const info = await sdk.getCustomerInfo();
        return info.managementURL ?? null;
      } catch {
        return null;
      }
    },
  };
}
