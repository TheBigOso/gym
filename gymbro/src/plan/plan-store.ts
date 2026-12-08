/**
 * Stand-in for the plan and ad facts the server keeps (GYM-74.1, GYM-75.1, GYM-117), for screens 2 and 2a.
 * Whether the account is Free or Pro stays in the shared session (`session.plan`); this store holds the rest:
 * the day today's video ad was shown, and which Pro plan the account has and when it renews.
 * Reset on reload, like the rest of the stand-in. The server replaces it.
 * On the web, a test can set the starting values in the address:
 * ?adShown=1 (today's ad already shown), ?adFails=1 (the ad cannot load), ?proPlan=yearly.
 */

import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

export type ProKind = 'monthly' | 'yearly';

export type PlanState = {
  /** The day (see `dayKey`) the video ad was last shown, or counted as shown. Empty means never. */
  adShownOn: string;
  /** Stand-in for "no ad is available or there is no connection" (GYM-98). */
  adFails: boolean;
  /** Which Pro plan the account is on. Only read while `session.plan` is 'pro'. */
  proKind: ProKind;
  /** When the Pro plan renews, as a Date.getTime() number. 0 means "work it out from today". */
  renewsAt: number;
};

/** The day in the person's own time zone, so the ad comes back at their midnight (GYM-74). */
export function dayKey(at = new Date()): string {
  return `${at.getFullYear()}-${at.getMonth() + 1}-${at.getDate()}`;
}

function startingState(): PlanState {
  const state: PlanState = { adShownOn: '', adFails: false, proKind: 'monthly', renewsAt: 0 };
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const query = new URLSearchParams(window.location.search);
    if (query.get('adShown') === '1') state.adShownOn = dayKey();
    if (query.get('adFails') === '1') state.adFails = true;
    if (query.get('proPlan') === 'yearly') state.proKind = 'yearly';
  }
  return state;
}

let current: PlanState = startingState();
const listeners = new Set<() => void>();

export function setPlanState(change: Partial<PlanState>) {
  current = { ...current, ...change };
  listeners.forEach((listener) => listener());
}

export function getPlanState(): PlanState {
  return current;
}

/** Today's ad counts as shown: at 0, on Skip (test only), and on the tap on Go Pro, no ads (GYM-112). */
export function markAdShown() {
  setPlanState({ adShownOn: dayKey() });
}

export function adShownToday(state: PlanState = current): boolean {
  return state.adShownOn === dayKey();
}

/** The renewal date: the stored one, or one billing period from today for the stand-in. */
export function renewalDate(state: PlanState = current, from = new Date()): Date {
  if (state.renewsAt > 0) return new Date(state.renewsAt);
  const years = state.proKind === 'yearly' ? 1 : 0;
  const months = state.proKind === 'yearly' ? 0 : 1;
  const year = from.getFullYear() + years;
  const month = from.getMonth() + months;
  // A day the target month does not have becomes its last day: 31 January renews on 28 or 29 February,
  // and 29 February renews a year later on 28 February.
  const lastDay = new Date(year, month + 1, 0).getDate();
  return new Date(year, month, Math.min(from.getDate(), lastDay));
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function usePlanState(): PlanState {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => current
  );
}
