/**
 * The plan facts the app shows, worked out from one entitlements row (GYM-42.7, GYM-116, GYM-117, GYM-199).
 * Pure: no server, store or React import, so the switch off bundle, the test build's fake store and the node
 * unit tests all use the same rules.
 *
 * - Pro whose end time has passed is Free, as private.is_pro() says, even before the worker turns the row to Free.
 * - A cancelled Pro stays Pro to the end of the paid period (GYM-117): `endsAt` is set and `willRenew` is false.
 *   Go Pro and Profile show the end line the whole time; the Home card only in the last 14 days (GYM-199).
 * - A failed renewal payment turns Pro off at once (Ryan, 2026-12-05): the row is Free with payment_problem,
 *   and the app says "Your payment did not go through" with a button to the store. So `paymentProblem` and
 *   `store` are kept on Free facts too.
 */

import type { BillingStore } from './purchases';

export type ProKind = 'monthly' | 'yearly';

/** The entitlements row (public.entitlements), the same shape as the api's Entitlement. */
export type EntitlementRow = {
  plan: 'free' | 'pro';
  billing_period: ProKind | null;
  store: BillingStore | null;
  will_renew: boolean;
  renews_at: string | null;
  ends_at: string | null;
  payment_problem: boolean;
};

export type PlanFacts = {
  plan: 'free' | 'pro';
  period: ProKind | null;
  store: BillingStore | null;
  willRenew: boolean;
  /** Date.getTime() of the next renewal, or 0. */
  renewsAt: number;
  /** Date.getTime() of the moment a cancelled Pro ends, or 0. */
  endsAt: number;
  /** A renewal payment failed: Pro is off until the store takes the payment. */
  paymentProblem: boolean;
  /** Days left of a cancelled Pro, only in its last 14 days (the Home card, GYM-199), else null. */
  proEndsInDays: number | null;
};

const DAY_MS = 24 * 60 * 60 * 1000;
/** The Pro ends card on Home shows only in the last 14 days of a cancelled Pro (GYM-199). */
export const PRO_ENDS_WINDOW_DAYS = 14;

export const FREE_FACTS: PlanFacts = {
  plan: 'free',
  period: null,
  store: null,
  willRenew: false,
  renewsAt: 0,
  endsAt: 0,
  paymentProblem: false,
  proEndsInDays: null,
};

function time(value: string | null | undefined): number {
  if (!value) return 0;
  const at = Date.parse(value);
  return Number.isFinite(at) ? at : 0;
}

function startOfDay(at: Date): number {
  return new Date(at.getFullYear(), at.getMonth(), at.getDate()).getTime();
}

/** Whole days from today to the day of `endsAt`, in the person's own time zone: 0 is "Pro ends today". */
export function daysUntil(endsAt: number, now = new Date()): number {
  return Math.round((startOfDay(new Date(endsAt)) - startOfDay(now)) / DAY_MS);
}

export function factsFrom(row: Partial<EntitlementRow> | null | undefined, now = new Date()): PlanFacts {
  const store = row?.store ?? null;
  const paymentProblem = Boolean(row?.payment_problem);
  if (!row || row.plan !== 'pro') return { ...FREE_FACTS, store, paymentProblem };
  const endsAt = time(row.ends_at);
  // Ended: Free. A payment problem on an ended row still shows (the worker sets both together).
  if (endsAt && endsAt <= now.getTime()) return { ...FREE_FACTS, store, paymentProblem };
  const willRenew = Boolean(row.will_renew);
  let proEndsInDays: number | null = null;
  if (!willRenew && endsAt) {
    const days = daysUntil(endsAt, now);
    if (days >= 0 && days <= PRO_ENDS_WINDOW_DAYS) proEndsInDays = days;
  }
  return {
    plan: 'pro',
    period: row.billing_period ?? null,
    store,
    willRenew,
    renewsAt: willRenew ? time(row.renews_at) : 0,
    endsAt: willRenew ? 0 : endsAt,
    // Pro and a payment problem do not go together: the worker turns Pro off when a payment fails.
    paymentProblem: false,
    proEndsInDays,
  };
}
