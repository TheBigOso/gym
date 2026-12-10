/// <reference types="node" />
/**
 * Node unit test for the RevenueCat purchase layer (purchases-revenuecat.ts) against a fake react-native-purchases
 * module, and for where the subscription buttons go (manage.ts). Run with scripts/check-plan-server.py.
 * react-native-purchases is not installed: the fake below has the same method names and error shape, so this is
 * the exact code a flagged build runs, minus the real store.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { manageTarget, storeHere, STORE_PAGES } from './manage';
import {
  createRevenueCatPurchases,
  mapError,
  type RcCustomerInfo,
  type RcModule,
  type RcOffering,
  type RcPackage,
  type RcPurchases,
} from './purchases-revenuecat';

const CODES: Record<string, string> = {
  UNKNOWN_ERROR: '0',
  PURCHASE_CANCELLED_ERROR: '1',
  STORE_PROBLEM_ERROR: '2',
  PURCHASE_NOT_ALLOWED_ERROR: '3',
  PRODUCT_NOT_AVAILABLE_FOR_PURCHASE_ERROR: '5',
  PRODUCT_ALREADY_PURCHASED_ERROR: '6',
  RECEIPT_ALREADY_IN_USE_ERROR: '7',
  NETWORK_ERROR: '10',
  PAYMENT_PENDING_ERROR: '20',
  OFFLINE_CONNECTION_ERROR: '35',
};

const monthly: RcPackage = { identifier: '$rc_monthly', packageType: 'MONTHLY' };
const annual: RcPackage = { identifier: '$rc_annual', packageType: 'ANNUAL' };
const offering: RcOffering = { identifier: 'default', monthly, annual, availablePackages: [monthly, annual] };

function info(pro: boolean, url: string | null = 'https://apps.apple.com/account/subscriptions'): RcCustomerInfo {
  return { entitlements: { active: pro ? { pro: { identifier: 'pro', isActive: true } } : {} }, managementURL: url };
}

/** A fake SDK: records every call, and throws or answers as told. */
class FakeSdk implements RcPurchases {
  calls: string[] = [];
  offering: RcOffering | null = offering;
  purchaseError: unknown = null;
  restoreError: unknown = null;
  offeringsError: unknown = null;
  restored: RcCustomerInfo = info(true);
  bought: RcPackage | null = null;

  configure(options: { apiKey: string; appUserID?: string | null }) {
    this.calls.push(`configure ${options.apiKey} ${options.appUserID}`);
  }
  async logIn(appUserID: string) {
    this.calls.push(`logIn ${appUserID}`);
    return { customerInfo: info(false), created: false };
  }
  async getAppUserID() {
    return 'x';
  }
  async getOfferings() {
    this.calls.push('getOfferings');
    if (this.offeringsError) throw this.offeringsError;
    return { current: this.offering };
  }
  async purchasePackage(pkg: RcPackage) {
    this.calls.push(`purchasePackage ${pkg.identifier}`);
    if (this.purchaseError) throw this.purchaseError;
    this.bought = pkg;
    return { customerInfo: info(true), productIdentifier: 'gymbro_pro_monthly' };
  }
  async restorePurchases() {
    this.calls.push('restorePurchases');
    if (this.restoreError) throw this.restoreError;
    return this.restored;
  }
  async getCustomerInfo() {
    this.calls.push('getCustomerInfo');
    return info(true);
  }
}

function make(platform = 'ios', keys = { ios: 'appl_test', android: 'goog_test' }) {
  const sdk = new FakeSdk();
  const mod: RcModule = { default: sdk, PURCHASES_ERROR_CODE: CODES };
  const layer = createRevenueCatPurchases({ sdk: mod, platform, iosKey: keys.ios, androidKey: keys.android, entitlement: 'pro' });
  return { sdk, layer };
}

const rcError = (name: string, extra: Record<string, unknown> = {}) => ({ code: CODES[name], message: name, userCancelled: false, ...extra });

// ---- available -------------------------------------------------------------------------------------------------

test('available on iPhone and Android with a key; off on the web, with no key, or without the package', () => {
  assert.equal(make('ios').layer.available, true);
  assert.equal(make('android').layer.available, true);
  assert.equal(make('web').layer.available, false);
  assert.equal(make('ios', { ios: '', android: 'goog' }).layer.available, false);
  assert.equal(make('android', { ios: 'appl', android: ' ' }).layer.available, false);
  const none = createRevenueCatPurchases({ sdk: null, platform: 'ios', iosKey: 'appl', androidKey: '', entitlement: 'pro' });
  assert.equal(none.available, false);
});

test('unavailable layer never calls the store and answers failed', async () => {
  const sdk = new FakeSdk();
  const layer = createRevenueCatPurchases({ sdk: { default: sdk }, platform: 'web', iosKey: 'a', androidKey: 'b', entitlement: 'pro' });
  await layer.configure('u1');
  assert.equal((await layer.purchase('monthly')).status, 'failed');
  assert.equal((await layer.restore()).status, 'failed');
  assert.equal(await layer.managementUrl(), null);
  assert.equal(sdk.calls.length, 0);
});

// ---- configure -------------------------------------------------------------------------------------------------

test('configure once with the account id and the platform key; a new account switches with logIn', async () => {
  const { sdk, layer } = make('android');
  await layer.configure('user-a');
  await layer.configure('user-a');
  assert.deepEqual(sdk.calls, ['configure goog_test user-a']);
  await layer.configure('user-b');
  assert.deepEqual(sdk.calls, ['configure goog_test user-a', 'logIn user-b']);
});

test('two quick configure calls set the SDK up once', async () => {
  const { sdk, layer } = make('ios');
  await Promise.all([layer.configure('u'), layer.configure('u')]);
  assert.equal(sdk.calls.filter((c) => c.startsWith('configure')).length, 1);
});

// ---- purchase --------------------------------------------------------------------------------------------------

test('purchase picks the monthly or annual package of the current offering', async () => {
  const { sdk, layer } = make();
  await layer.configure('u');
  assert.deepEqual(await layer.purchase('monthly'), { status: 'purchased' });
  assert.equal(sdk.bought?.identifier, '$rc_monthly');
  assert.deepEqual(await layer.purchase('yearly'), { status: 'purchased' });
  assert.equal(sdk.bought?.identifier, '$rc_annual');
});

test('purchase finds the package by type when the offering has no shortcut', async () => {
  const { sdk, layer } = make();
  sdk.offering = { identifier: 'x', monthly: null, annual: null, availablePackages: [annual] };
  assert.equal((await layer.purchase('yearly')).status, 'purchased');
  assert.deepEqual(await layer.purchase('monthly'), { status: 'failed', reason: 'not-found', detail: 'no monthly package in the current offering' });
});

test('no current offering: not-found, nothing bought', async () => {
  const { sdk, layer } = make();
  sdk.offering = null;
  assert.equal((await layer.purchase('monthly')).status, 'failed');
  assert.ok(!sdk.calls.some((c) => c.startsWith('purchasePackage')));
});

test('offerings failing offline: failed offline', async () => {
  const { sdk, layer } = make();
  sdk.offeringsError = rcError('NETWORK_ERROR');
  assert.deepEqual(await layer.purchase('monthly'), { status: 'failed', reason: 'offline', detail: 'NETWORK_ERROR' });
});

test('every purchase error maps to what the screen says', async () => {
  const cases: [unknown, string, string?][] = [
    [{ ...rcError('PURCHASE_CANCELLED_ERROR'), userCancelled: true }, 'cancelled'],
    [rcError('PURCHASE_CANCELLED_ERROR'), 'cancelled'],
    [rcError('PAYMENT_PENDING_ERROR'), 'pending'],
    [rcError('NETWORK_ERROR'), 'failed', 'offline'],
    [rcError('OFFLINE_CONNECTION_ERROR'), 'failed', 'offline'],
    [rcError('STORE_PROBLEM_ERROR'), 'failed', 'store-unavailable'],
    [rcError('PURCHASE_NOT_ALLOWED_ERROR'), 'failed', 'not-allowed'],
    [rcError('PRODUCT_ALREADY_PURCHASED_ERROR'), 'failed', 'already-owned'],
    [rcError('RECEIPT_ALREADY_IN_USE_ERROR'), 'failed', 'other-account'],
    [rcError('PRODUCT_NOT_AVAILABLE_FOR_PURCHASE_ERROR'), 'failed', 'not-found'],
    [rcError('UNKNOWN_ERROR'), 'failed', 'unknown'],
    [new Error('something odd'), 'failed', 'unknown'],
  ];
  for (const [error, status, reason] of cases) {
    const { sdk, layer } = make();
    sdk.purchaseError = error;
    const outcome = await layer.purchase('monthly');
    assert.equal(outcome.status, status, JSON.stringify(error));
    if (reason) assert.equal(outcome.status === 'failed' && outcome.reason, reason, JSON.stringify(error));
  }
});

test('errors named by readableErrorCode map too, in either spelling', () => {
  assert.deepEqual(mapError({ readableErrorCode: 'NETWORK_ERROR' }), { kind: 'failed', reason: 'offline', detail: 'NETWORK_ERROR' });
  assert.deepEqual(mapError({ readableErrorCode: 'PaymentPendingError' }), { kind: 'pending' });
  assert.deepEqual(mapError({ readableErrorCode: 'PURCHASE_CANCELLED' }), { kind: 'cancelled' });
  assert.equal(mapError(undefined).kind, 'failed');
});

// ---- restore ---------------------------------------------------------------------------------------------------

test('restore: found when the Pro entitlement is active, none otherwise', async () => {
  const { sdk, layer } = make();
  assert.deepEqual(await layer.restore(), { status: 'found' });
  sdk.restored = info(false);
  assert.deepEqual(await layer.restore(), { status: 'none' });
  // Another entitlement is not Pro.
  sdk.restored = { entitlements: { active: { other: { identifier: 'other', isActive: true } } }, managementURL: null };
  assert.deepEqual(await layer.restore(), { status: 'none' });
});

test('restore errors: offline and another account are failures the screen explains', async () => {
  const { sdk, layer } = make();
  sdk.restoreError = rcError('NETWORK_ERROR');
  assert.deepEqual(await layer.restore(), { status: 'failed', reason: 'offline', detail: 'NETWORK_ERROR' });
  sdk.restoreError = rcError('RECEIPT_ALREADY_IN_USE_ERROR');
  assert.equal((await layer.restore()).status === 'failed', true);
  sdk.restoreError = { ...rcError('PURCHASE_CANCELLED_ERROR'), userCancelled: true };
  assert.deepEqual(await layer.restore(), { status: 'none' });
});

// ---- management page -------------------------------------------------------------------------------------------

test('managementUrl comes from the customer info once configured', async () => {
  const { layer } = make();
  assert.equal(await layer.managementUrl(), null, 'not configured yet');
  await layer.configure('u');
  assert.equal(await layer.managementUrl(), 'https://apps.apple.com/account/subscriptions');
});

// ---- where the subscription buttons go (manage.ts) -------------------------------------------------------------

test('storeHere names the store of each platform', () => {
  assert.equal(storeHere('ios'), 'app_store');
  assert.equal(storeHere('android'), 'play_store');
  assert.equal(storeHere('web'), null);
});

test('store not known: the not connected note for every button, everywhere', () => {
  for (const platform of ['ios', 'android', 'web'])
    for (const ask of ['manage', 'switch', 'keep', 'fix'] as const) assert.deepEqual(manageTarget(ask, null, platform), { kind: 'note', note: 'not-connected' });
});

test('bought on iPhone, tapped on iPhone: the App Store page (or RevenueCat management page) opens', () => {
  for (const ask of ['manage', 'switch', 'keep', 'fix'] as const) {
    assert.deepEqual(manageTarget(ask, 'app_store', 'ios'), { kind: 'open', url: STORE_PAGES.app_store });
    assert.deepEqual(manageTarget(ask, 'app_store', 'ios', 'https://rc.example/manage'), { kind: 'open', url: 'https://rc.example/manage' });
  }
});

test('bought on Android, tapped on Android: the Google Play page opens', () => {
  for (const ask of ['manage', 'switch', 'keep', 'fix'] as const) assert.deepEqual(manageTarget(ask, 'play_store', 'android'), { kind: 'open', url: STORE_PAGES.play_store });
});

test('bought in one store, tapped on the other phone: a note saying where, nothing opens', () => {
  assert.deepEqual(manageTarget('manage', 'app_store', 'android'), { kind: 'note', note: 'bought-app-store' });
  assert.deepEqual(manageTarget('manage', 'play_store', 'ios'), { kind: 'note', note: 'bought-play-store', url: undefined });
  assert.deepEqual(manageTarget('fix', 'app_store', 'android'), { kind: 'note', note: 'bought-app-store' });
});

test('on the web: Manage and the payment fix say where; Google Play is a link; Keep Pro and Switch keep the note', () => {
  assert.deepEqual(manageTarget('manage', 'app_store', 'web'), { kind: 'note', note: 'bought-app-store' });
  assert.deepEqual(manageTarget('manage', 'play_store', 'web'), { kind: 'note', note: 'bought-play-store', url: STORE_PAGES.play_store });
  assert.deepEqual(manageTarget('fix', 'play_store', 'web'), { kind: 'note', note: 'bought-play-store', url: STORE_PAGES.play_store });
  for (const store of ['app_store', 'play_store', 'web'] as const) {
    assert.deepEqual(manageTarget('keep', store, 'web'), { kind: 'note', note: 'not-connected' });
    assert.deepEqual(manageTarget('switch', store, 'web'), { kind: 'note', note: 'not-connected' });
  }
});

test('billed on the web: the web billing note (no web billing page yet)', () => {
  assert.deepEqual(manageTarget('manage', 'web', 'ios'), { kind: 'note', note: 'web-billing' });
  assert.deepEqual(manageTarget('keep', 'web', 'android'), { kind: 'note', note: 'web-billing' });
  assert.deepEqual(manageTarget('manage', 'web', 'web'), { kind: 'note', note: 'web-billing' });
});
