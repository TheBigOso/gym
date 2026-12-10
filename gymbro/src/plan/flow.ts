/**
 * The buy, restore and refresh flow for Go Pro (GYM-42.7, GYM-114, GYM-115, GYM-117), with no server, store or
 * React import: server.ts runs it against the api and the entitlements row, the test build's fake store
 * (purchases-test.ts) runs it against an in-memory row, and the node unit tests run it against fakes.
 *
 * - Buying: the store purchase, then `refresh` (POST /v1/billing/refresh), then the row again. The receipt alone
 *   never makes the app Pro. A refresh that fails or has not seen the purchase yet answers 'checking'
 *   ("We are checking your purchase"), never Pro; checkAgain() asks once more.
 * - Restore: the store restore, then the same refresh and read.
 * - Back from the store (Manage subscription, Keep Pro, Switch plan, a payment fix): afterStore() refreshes and
 *   reads, so a cancel shows as "Pro ends on ..." and a fixed payment turns Pro back on, without a new sign in.
 */

import type { PlanFacts, ProKind } from './facts';
import type { PurchaseFailure, Purchases } from './purchases';

/** How a buy ended. 'pro' only when the server says so. */
export type BuyResult =
  | { status: 'pro'; facts: PlanFacts }
  | { status: 'cancelled' }
  | { status: 'pending' }
  | { status: 'failed'; reason: PurchaseFailure }
  | { status: 'checking'; facts: PlanFacts | null }
  | { status: 'not-set-up' }
  | { status: 'signed-out' };

/** How a restore ended: as a buy, or nothing found. */
export type RestoreResult = BuyResult | { status: 'none'; facts: PlanFacts | null };

/** How a "Check again" ended. */
export type CheckResult = { status: 'pro'; facts: PlanFacts } | { status: 'checking'; facts: PlanFacts | null };

export type FlowParts = {
  userId: () => string | null;
  /** Asks the api to fetch the account from RevenueCat and save it. Throws on failure. */
  refresh: () => Promise<PlanFacts>;
  /** The account's own entitlements row. Throws when the read fails. */
  readPlan: () => Promise<PlanFacts>;
};

export function createPlanFlow(parts: FlowParts) {
  /** Refresh, then the row itself decides. Facts are null only when the row could not be read. */
  async function confirm(): Promise<{ facts: PlanFacts | null }> {
    try {
      await parts.refresh();
    } catch {
      // The api is down or slow, rate limited, or RevenueCat has not seen the purchase yet: the row may still
      // say Pro (the webhook got there first), so read it anyway.
    }
    try {
      return { facts: await parts.readPlan() };
    } catch {
      return { facts: null };
    }
  }

  /** Sets the store up for the signed-in account. Null when it went fine, else the result to show. */
  async function ready(store: Purchases): Promise<BuyResult | null> {
    if (!store.available) return { status: 'not-set-up' };
    const uid = parts.userId();
    if (!uid) return { status: 'signed-out' };
    try {
      await store.configure(uid);
    } catch {
      return { status: 'failed', reason: 'store-unavailable' };
    }
    return null;
  }

  async function buy(kind: ProKind, store: Purchases): Promise<BuyResult> {
    const stop = await ready(store);
    if (stop) return stop;
    const outcome = await store.purchase(kind).catch(() => ({ status: 'failed' as const, reason: 'unknown' as const }));
    // Cancelled, pending or failed in the store: nothing is asked of the server and nothing changes.
    if (outcome.status === 'cancelled') return { status: 'cancelled' };
    if (outcome.status === 'pending') return { status: 'pending' };
    if (outcome.status === 'failed') return { status: 'failed', reason: outcome.reason };
    const { facts } = await confirm();
    if (facts?.plan === 'pro') return { status: 'pro', facts };
    return { status: 'checking', facts };
  }

  async function restore(store: Purchases): Promise<RestoreResult> {
    const stop = await ready(store);
    if (stop) return stop;
    const outcome = await store.restore().catch(() => ({ status: 'failed' as const, reason: 'unknown' as const }));
    if (outcome.status === 'failed') return { status: 'failed', reason: outcome.reason };
    const { facts } = await confirm();
    if (facts?.plan === 'pro') return { status: 'pro', facts };
    // The store found a purchase the server cannot confirm yet: keep checking. Nothing found: still Free.
    if (outcome.status === 'found') return { status: 'checking', facts };
    return { status: 'none', facts };
  }

  /** "Check again" after 'checking': the same refresh and read. */
  async function checkAgain(): Promise<CheckResult> {
    const { facts } = await confirm();
    if (facts?.plan === 'pro') return { status: 'pro', facts };
    return { status: 'checking', facts };
  }

  /** Back from the store's subscription page: the plan as the server now has it, or null when it cannot be read. */
  async function afterStore(): Promise<PlanFacts | null> {
    if (!parts.userId()) return null;
    return (await confirm()).facts;
  }

  return { confirm, buy, restore, checkAgain, afterStore };
}

export type PlanFlow = ReturnType<typeof createPlanFlow>;
