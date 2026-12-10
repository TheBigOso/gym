/**
 * Server adapter for the plan and ads (server wave 2, stream s12; GYM-42, GYM-74.1, GYM-75, GYM-111, GYM-114,
 * GYM-117, GYM-199). Loaded only by plan-store.ts, behind `process.env.EXPO_PUBLIC_USE_SERVER === '1' ? require('./server') : null`, so with the
 * switch off none of this is in the bundle.
 *
 * - The plan: the account's own entitlements row (plan, billing period, store, renews, ends). The app never
 *   writes it; RevenueCat tells the Rust api, which sets it.
 * - Buying, restoring, "Check again" and back from the store: the shared flow in flow.ts (the store purchase,
 *   then POST /v1/billing/refresh, then the entitlements row again; the receipt alone never makes the app Pro),
 *   run here over the real row and api. The plan facts rules are in facts.ts.
 * - The video ad: ad_status() says whether to play today's ad and show banners; record_ad_shown() counts today's
 *   ad as shown ('shown', or 'go_pro' when Go Pro was tapped). Both replace the stand-in's adShownOn day.
 *
 * Imports are relative and the Supabase client is loaded on first use, so node unit tests (server.test.ts, run by
 * scripts/check-plan-server.py) can load this file with fakes in place of the real client and fetch.
 */

import { createApi, fetchApi, type ApiError, type ApiParts } from '../server/api';
import { currentUserId } from '../server/auth';
import { API_PATHS, type Entitlement } from '../server/contracts';
import { isServerOn } from '../server/switch';

import { factsFrom, type PlanFacts } from './facts';
import { createPlanFlow } from './flow';

export { factsFrom, FREE_FACTS, type PlanFacts } from './facts';
export type { BuyResult, CheckResult, RestoreResult } from './flow';

export type AdStatus = { showVideoAd: boolean; showBanners: boolean; isPro: boolean; today: string };

/** The part of the Supabase client this file uses (a fake in the unit tests). */
export type DbLike = {
  from(table: string): {
    select(columns: string): {
      eq(column: string, value: string): {
        maybeSingle(): PromiseLike<{ data: unknown; error: { message: string } | null }>;
      };
    };
  };
  rpc(name: string, args?: Record<string, unknown>): PromiseLike<{ data: unknown; error: { message: string } | null }>;
};

export type PlanServerParts = {
  db: () => DbLike | null;
  api: <T>(path: string, init?: { method?: 'POST' }) => Promise<T>;
  userId: () => string | null;
  now?: () => Date;
};

const ENTITLEMENT_COLUMNS = 'plan, billing_period, store, will_renew, renews_at, ends_at, payment_problem';

export function createPlanServer(parts: PlanServerParts) {
  const now = () => (parts.now ? parts.now() : new Date());

  /** The account's own entitlements row. No row is Free. Throws when the read fails. */
  async function readPlan(): Promise<PlanFacts> {
    const db = parts.db();
    const uid = parts.userId();
    if (!db || !uid) return factsFrom(null);
    const { data, error } = await db.from('entitlements').select(ENTITLEMENT_COLUMNS).eq('user_id', uid).maybeSingle();
    if (error) throw new Error(error.message);
    return factsFrom(data as Partial<Entitlement> | null, now());
  }

  /** Asks the api to fetch the account from RevenueCat and save it. Throws ApiError on failure. */
  async function refresh(): Promise<PlanFacts> {
    const entitlement = await parts.api<Entitlement>(API_PATHS.billingRefresh, { method: 'POST' });
    return factsFrom(entitlement, now());
  }

  // Buy, restore, "Check again" and back from the store: the shared flow (flow.ts) over this row and the api.
  const flow = createPlanFlow({ userId: parts.userId, refresh, readPlan });

  /** Whether to play today's video ad and show banners (GYM-74.1, GYM-111). Throws when the call fails. */
  async function adStatus(): Promise<AdStatus> {
    const db = parts.db();
    if (!db || !parts.userId()) throw new Error('signed out');
    const { data, error } = await db.rpc('ad_status');
    if (error) throw new Error(error.message);
    const row = (Array.isArray(data) ? data[0] : data) as
      | { show_video_ad?: boolean; show_banners?: boolean; is_pro?: boolean; today?: string }
      | undefined;
    if (!row) throw new Error('ad_status gave no row');
    return {
      showVideoAd: Boolean(row.show_video_ad),
      showBanners: Boolean(row.show_banners),
      isPro: Boolean(row.is_pro),
      today: String(row.today ?? ''),
    };
  }

  /** Today's ad counts as shown on every device (GYM-74, GYM-112). Safe to call twice. */
  async function recordAdShown(how: 'shown' | 'go_pro'): Promise<void> {
    const db = parts.db();
    if (!db || !parts.userId()) return;
    const { error } = await db.rpc('record_ad_shown', { how });
    if (error) throw new Error(error.message);
  }

  return { readPlan, refresh, ...flow, adStatus, recordAdShown };
}

export type PlanServer = ReturnType<typeof createPlanServer>;

/** Builds the api function from fake parts, for the unit tests (they may not import src/server themselves). */
export function apiForTests(parts: ApiParts) {
  return createApi(parts);
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof Error && error.name === 'ApiError';
}

/** True when the server switch is on and set up, checked at run time. */
export function isOn(): boolean {
  return isServerOn();
}

/** The app's adapter: the real Supabase client, fetchApi and the signed-in user id. */
export const planServer: PlanServer = createPlanServer({
  db: () => {
    // Loaded on first use so this file stays loadable in node unit tests.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { getSupabase } = require('../server/client') as typeof import('../server/client');
    return getSupabase() as unknown as DbLike | null;
  },
  api: (path, init) => fetchApi(path, init),
  userId: () => currentUserId(),
});
