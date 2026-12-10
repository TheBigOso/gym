/**
 * Test and developer builds only (loaded from plan-store.ts behind the test flag, so a release build does not
 * contain this file): a fake store and a fake entitlements row, so every Go Pro path can be clicked through in a
 * browser with the server switch off. It runs the real flow (flow.ts) and the real facts rules (facts.ts); only
 * the store and the server row are fake. No payment is taken and no card details are asked for.
 *
 * Address switches (web):
 *   ?store=app_store | play_store | web   the store that billed the plan (Manage subscription, Keep Pro, Switch plan)
 *   ?paymentProblem=1                     a renewal payment failed: Free, with "Your payment did not go through"
 *   ?endsIn=N                             with ?plan=pro: Pro is cancelled and ends in N days (0 to 400)
 *   ?buy=ok | checking | cancel | pending | offline | store | not-allowed | owned | not-found | unknown
 *                                         what the fake store answers to "Go Pro with this plan"
 *   ?restore=found | none | offline | other-account | checking
 *                                         what the fake store answers to Restore purchases
 * The fake store is used only when ?buy= or ?restore= is given; without them Go Pro keeps its stand-in.
 * 'checking' means the store said yes but the server has not seen it yet: the first check stays Free and
 * "Check again" then finds Pro.
 */

import { Platform } from 'react-native';

import { factsFrom, type EntitlementRow, type PlanFacts, type ProKind } from './facts';
import { createPlanFlow, type PlanFlow } from './flow';
import type { BillingStore, PurchaseFailure, PurchaseOutcome, Purchases, RestoreOutcome } from './purchases';

const DAY_MS = 24 * 60 * 60 * 1000;
/** How long the fake store takes, so the busy labels show. */
const STORE_DELAY_MS = 600;

function query(): URLSearchParams | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  return new URLSearchParams(window.location.search);
}

function billingStore(value: string | null): BillingStore | null {
  return value === 'app_store' || value === 'play_store' || value === 'web' ? value : null;
}

/** The starting plan facts the address asks for (merged into the plan store's starting state). */
export function startingPlan(now = new Date()): { store?: BillingStore; paymentProblem?: boolean; endsAt?: number } {
  const q = query();
  if (!q) return {};
  const out: { store?: BillingStore; paymentProblem?: boolean; endsAt?: number } = {};
  const store = billingStore(q.get('store'));
  if (store) out.store = store;
  if (q.get('paymentProblem') === '1') out.paymentProblem = true;
  const endsIn = Number(q.get('endsIn'));
  if (q.get('endsIn') && Number.isInteger(endsIn) && endsIn >= 0 && endsIn <= 400) {
    // Late in the end day, so "N days left" counts N whole days in the person's time zone.
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + endsIn, 23, 0, 0);
    out.endsAt = end.getTime();
  }
  return out;
}

const FAILURES: Record<string, PurchaseFailure> = {
  offline: 'offline',
  store: 'store-unavailable',
  'not-allowed': 'not-allowed',
  owned: 'already-owned',
  'other-account': 'other-account',
  'not-found': 'not-found',
  unknown: 'unknown',
};

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export type FakeParts = { buy: string; restore: string; store: BillingStore; startRow?: EntitlementRow | null; delayMs?: number; now?: () => Date };

/** The fake store and the fake row behind the real flow. */
export function createFakeStore(parts: FakeParts): { flow: PlanFlow; store: Purchases; row: () => EntitlementRow | null; refreshes: () => number } {
  const now = () => (parts.now ? parts.now() : new Date());
  const delay = parts.delayMs ?? STORE_DELAY_MS;
  let row: EntitlementRow | null = parts.startRow ?? null;
  // A purchase the server has not seen yet, and how many refreshes still miss it.
  let unseen: EntitlementRow | null = null;
  let misses = 0;
  let refreshes = 0;

  const proRow = (kind: ProKind): EntitlementRow => {
    const at = now();
    const renews = kind === 'yearly' ? new Date(at.getFullYear() + 1, at.getMonth(), at.getDate()) : new Date(at.getTime() + 30 * DAY_MS);
    return {
      plan: 'pro',
      billing_period: kind,
      store: parts.store,
      will_renew: true,
      renews_at: renews.toISOString(),
      ends_at: null,
      payment_problem: false,
    };
  };

  const store: Purchases = {
    available: true,
    async configure() {},
    async purchase(kind): Promise<PurchaseOutcome> {
      await wait(delay);
      const mode = parts.buy;
      if (mode === 'ok') {
        row = proRow(kind);
        return { status: 'purchased' };
      }
      if (mode === 'checking') {
        unseen = proRow(kind);
        misses = 1;
        return { status: 'purchased' };
      }
      if (mode === 'cancel') return { status: 'cancelled' };
      if (mode === 'pending') return { status: 'pending' };
      return { status: 'failed', reason: FAILURES[mode] ?? 'unknown' };
    },
    async restore(): Promise<RestoreOutcome> {
      await wait(delay);
      const mode = parts.restore;
      if (mode === 'found') {
        row = proRow('yearly');
        return { status: 'found' };
      }
      if (mode === 'checking') {
        unseen = proRow('yearly');
        misses = 1;
        return { status: 'found' };
      }
      if (mode === 'none') return { status: 'none' };
      return { status: 'failed', reason: FAILURES[mode] ?? 'unknown' };
    },
    async managementUrl() {
      return null;
    },
  };

  const flow = createPlanFlow({
    userId: () => 'test-user',
    refresh: async (): Promise<PlanFacts> => {
      await wait(delay / 3);
      refreshes += 1;
      if (unseen) {
        if (misses > 0) misses -= 1;
        else {
          row = unseen;
          unseen = null;
        }
      }
      return factsFrom(row, now());
    },
    readPlan: async () => factsFrom(row, now()),
  });

  return { flow, store, row: () => row, refreshes: () => refreshes };
}

let made: ReturnType<typeof createFakeStore> | null | undefined;

/** The fake store the address asks for (?buy= or ?restore=), made once per page load; null without them. */
export function fakeStore(): { flow: PlanFlow; store: Purchases } | null {
  if (made !== undefined) return made;
  const q = query();
  const buy = q?.get('buy') ?? '';
  const restore = q?.get('restore') ?? '';
  if (!buy && !restore) {
    made = null;
    return made;
  }
  const start = startingPlan();
  const startRow: EntitlementRow | null = start.paymentProblem
    ? { plan: 'free', billing_period: null, store: start.store ?? 'app_store', will_renew: false, renews_at: null, ends_at: null, payment_problem: true }
    : null;
  made = createFakeStore({ buy: buy || 'cancel', restore: restore || 'none', store: start.store ?? 'app_store', startRow });
  return made;
}
