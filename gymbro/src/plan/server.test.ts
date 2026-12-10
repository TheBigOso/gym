/// <reference types="node" />
/**
 * Node unit test for the plan adapter (server wave 2, s12): plan/server.ts against a fake Supabase, a fake store
 * purchase layer and a fake fetch behind the real fetchApi. Run with scripts/check-plan-server.py, which compiles
 * it to plain JavaScript and runs it with `node --test`. Nothing here talks to a real server or store.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Purchases, PurchaseOutcome, RestoreOutcome } from './purchases';
import { apiForTests, createPlanServer, factsFrom, isApiError, type DbLike } from './server';

const UID = '11111111-1111-4111-8111-111111111111';
const NOW = new Date(2027, 0, 5, 10, 0, 0);
const DAY = 24 * 60 * 60 * 1000;

type Row = Record<string, unknown> | null;

/** A fake Supabase: one entitlements row, and ad_status / record_ad_shown. Records every call. */
class FakeDb implements DbLike {
  row: Row = null;
  readFails = false;
  adRow: Record<string, unknown> | null = { show_video_ad: true, show_banners: true, is_pro: false, today: '2027-01-05' };
  calls: string[] = [];
  rpcArgs: (Record<string, unknown> | undefined)[] = [];

  from(table: string) {
    return {
      select: (columns: string) => ({
        eq: (column: string, value: string) => ({
          maybeSingle: async () => {
            this.calls.push(`select ${table} ${column}=${value} ${columns}`);
            if (this.readFails) return { data: null, error: { message: 'offline' } };
            return { data: this.row, error: null };
          },
        }),
      }),
    };
  }

  async rpc(name: string, args?: Record<string, unknown>) {
    this.calls.push(`rpc ${name}`);
    this.rpcArgs.push(args);
    if (name === 'ad_status') return this.adRow ? { data: [this.adRow], error: null } : { data: null, error: { message: 'boom' } };
    return { data: '2027-01-05', error: null };
  }
}

/** A fake store. `available` true, like it will be once react-native-purchases is installed. */
class FakeStore implements Purchases {
  available = true;
  configuredWith: string | null = null;
  purchaseCalls = 0;
  restoreCalls = 0;
  constructor(
    private purchaseOutcome: PurchaseOutcome = { status: 'purchased' },
    private restoreOutcome: RestoreOutcome = { status: 'found' },
  ) {}
  async configure(appUserId: string) {
    this.configuredWith = appUserId;
  }
  async purchase() {
    this.purchaseCalls++;
    return this.purchaseOutcome;
  }
  async restore() {
    this.restoreCalls++;
    return this.restoreOutcome;
  }
  async managementUrl() {
    return null;
  }
}

type Answer = { status: number; body: unknown } | 'offline';

/** The real fetchApi with a fake fetch: records every request and answers from a queue. */
function fakeApi(answers: Answer[]) {
  const requests: { url: string; method: string; headers: Record<string, string> }[] = [];
  const api = apiForTests({
    baseUrl: () => 'https://api.test',
    accessToken: async () => 'token-1',
    fetch: async (url, init) => {
      requests.push({ url, method: init.method, headers: init.headers });
      const answer = answers.shift() ?? { status: 500, body: { error: { code: 'internal', message: 'no answer queued' } } };
      if (answer === 'offline') throw new Error('network down');
      return { ok: answer.status < 400, status: answer.status, text: async () => JSON.stringify(answer.body) };
    },
  });
  return { api, requests };
}

const proEntitlement = {
  plan: 'pro',
  billing_period: 'yearly',
  store: 'app_store',
  will_renew: true,
  renews_at: new Date(NOW.getTime() + 365 * DAY).toISOString(),
  ends_at: null,
  payment_problem: false,
};
const freeEntitlement = { ...proEntitlement, plan: 'free', billing_period: null, will_renew: false, renews_at: null };

function setup(answers: Answer[] = [], userId: string | null = UID) {
  const db = new FakeDb();
  const { api, requests } = fakeApi(answers);
  const server = createPlanServer({ db: () => db, api, userId: () => userId, now: () => NOW });
  return { db, requests, server };
}

// ---- facts from the entitlements row --------------------------------------------------------------------------

test('no row and a free row are Free', () => {
  assert.equal(factsFrom(null, NOW).plan, 'free');
  assert.equal(factsFrom(freeEntitlement as never, NOW).plan, 'free');
  assert.equal(factsFrom(freeEntitlement as never, NOW).proEndsInDays, null);
});

test('renewing Pro has its period, store and renewal date, and no Pro ends card', () => {
  const facts = factsFrom(proEntitlement as never, NOW);
  assert.equal(facts.plan, 'pro');
  assert.equal(facts.period, 'yearly');
  assert.equal(facts.store, 'app_store');
  assert.equal(facts.renewsAt, Date.parse(proEntitlement.renews_at));
  assert.equal(facts.proEndsInDays, null);
});

test('cancelled Pro shows the Pro ends card only in its last 14 days (GYM-199)', () => {
  const ending = (days: number) =>
    factsFrom({ ...proEntitlement, will_renew: false, renews_at: null, ends_at: new Date(NOW.getTime() + days * DAY).toISOString() } as never, NOW);
  assert.equal(ending(9).proEndsInDays, 9);
  assert.equal(ending(14).proEndsInDays, 14);
  assert.equal(ending(20).proEndsInDays, null);
  assert.equal(ending(20).plan, 'pro');
  assert.equal(ending(9).renewsAt, 0);
  // Later today: "Pro ends today".
  const later = new Date(NOW.getTime() + 3 * 60 * 60 * 1000).toISOString();
  assert.equal(factsFrom({ ...proEntitlement, will_renew: false, ends_at: later } as never, NOW).proEndsInDays, 0);
});

test('Pro whose end time has passed is Free, as private.is_pro says', () => {
  const ended = { ...proEntitlement, will_renew: false, ends_at: new Date(NOW.getTime() - 1000).toISOString() };
  assert.equal(factsFrom(ended as never, NOW).plan, 'free');
});

test('readPlan reads only the own row, and signed out is Free with no call', async () => {
  const { db, server } = setup();
  db.row = proEntitlement;
  assert.equal((await server.readPlan()).plan, 'pro');
  assert.match(db.calls[0], new RegExp(`^select entitlements user_id=${UID} `));
  const out = setup([], null);
  assert.equal((await out.server.readPlan()).plan, 'free');
  assert.equal(out.db.calls.length, 0);
});

// ---- buying ---------------------------------------------------------------------------------------------------

test('buy: store yes, refresh, row says Pro: Pro', async () => {
  const { db, requests, server } = setup([{ status: 200, body: proEntitlement }]);
  db.row = proEntitlement;
  const store = new FakeStore();
  const result = await server.buy('yearly', store);
  assert.equal(result.status, 'pro');
  assert.equal(store.configuredWith, UID, 'RevenueCat app_user_id is the Supabase user id');
  assert.equal(requests.length, 1);
  assert.equal(requests[0].url, 'https://api.test/v1/billing/refresh');
  assert.equal(requests[0].method, 'POST');
  assert.equal(requests[0].headers.Authorization, 'Bearer token-1');
  assert.ok(db.calls.some((c) => c.startsWith('select entitlements')), 'the row is read after the refresh');
});

test('buy cancelled in the store changes nothing and asks the server nothing', async () => {
  const { db, requests, server } = setup();
  const result = await server.buy('monthly', new FakeStore({ status: 'cancelled' }));
  assert.equal(result.status, 'cancelled');
  assert.equal(requests.length, 0);
  assert.equal(db.calls.length, 0);
});

test('buy failing in the store is failed, with no server call', async () => {
  const { db, requests, server } = setup();
  const result = await server.buy('monthly', new FakeStore({ status: 'failed', reason: 'offline', detail: 'NETWORK_ERROR' }));
  assert.deepEqual(result, { status: 'failed', reason: 'offline' });
  assert.equal(requests.length + db.calls.length, 0);
});

test('refresh failing (offline) and the row still Free: checking, never Pro', async () => {
  const { db, server } = setup(['offline']);
  db.row = freeEntitlement;
  const result = await server.buy('monthly', new FakeStore());
  assert.equal(result.status, 'checking');
});

test('refresh failing (503) and the row unreadable: checking with no facts', async () => {
  const { db, server } = setup([{ status: 503, body: { error: { code: 'not_configured', message: 'no key' } } }]);
  db.readFails = true;
  const result = await server.buy('monthly', new FakeStore());
  assert.deepEqual(result, { status: 'checking', facts: null });
});

test('refresh answers Free (RevenueCat not caught up): checking, the receipt alone is never trusted', async () => {
  const { db, server } = setup([{ status: 200, body: freeEntitlement }]);
  db.row = null;
  const result = await server.buy('monthly', new FakeStore());
  assert.equal(result.status, 'checking');
});

test('refresh fails but the webhook already made the row Pro: Pro', async () => {
  const { db, server } = setup(['offline']);
  db.row = proEntitlement;
  assert.equal((await server.buy('yearly', new FakeStore())).status, 'pro');
});

test('no purchase module: not set up, nothing asked of the store or server', async () => {
  const { db, requests, server } = setup();
  const store = new FakeStore();
  store.available = false;
  assert.equal((await server.buy('monthly', store)).status, 'not-set-up');
  assert.equal((await server.restore(store)).status, 'not-set-up');
  assert.equal(store.purchaseCalls + store.restoreCalls + requests.length + db.calls.length, 0);
});

test('signed out: signed-out, the store is not asked', async () => {
  const { server } = setup([], null);
  const store = new FakeStore();
  assert.equal((await server.buy('monthly', store)).status, 'signed-out');
  assert.equal(store.purchaseCalls, 0);
});

// ---- restore --------------------------------------------------------------------------------------------------

test('restore found and confirmed: Pro', async () => {
  const { db, requests, server } = setup([{ status: 200, body: proEntitlement }]);
  db.row = proEntitlement;
  assert.equal((await server.restore(new FakeStore())).status, 'pro');
  assert.equal(requests[0].url, 'https://api.test/v1/billing/refresh');
});

test('restore found nothing: none, still Free', async () => {
  const { db, server } = setup([{ status: 200, body: freeEntitlement }]);
  db.row = freeEntitlement;
  assert.equal((await server.restore(new FakeStore(undefined, { status: 'none' }))).status, 'none');
});

test('restore found but the server cannot confirm yet: checking', async () => {
  const { db, server } = setup(['offline']);
  db.row = null;
  assert.equal((await server.restore(new FakeStore(undefined, { status: 'found' }))).status, 'checking');
});

test('restore failing in the store: failed, no server call', async () => {
  const { requests, server } = setup();
  const result = await server.restore(new FakeStore(undefined, { status: 'failed', reason: 'store-unavailable' }));
  assert.equal(result.status, 'failed');
  assert.equal(requests.length, 0);
});

// ---- GYM-42.7: payment problem, pending, store errors, check again, back from the store ------------------------

test('a failed renewal payment is Free with the payment problem and the store kept (GYM-117)', () => {
  const failed = { ...freeEntitlement, store: 'play_store', payment_problem: true, ends_at: new Date(NOW.getTime() - DAY).toISOString() };
  const facts = factsFrom(failed as never, NOW);
  assert.equal(facts.plan, 'free');
  assert.equal(facts.paymentProblem, true);
  assert.equal(facts.store, 'play_store');
  // An ended Pro row with the problem flag is Free with the problem too.
  const endedPro = { ...proEntitlement, will_renew: false, payment_problem: true, ends_at: new Date(NOW.getTime() - 1000).toISOString() };
  assert.equal(factsFrom(endedPro as never, NOW).paymentProblem, true);
  assert.equal(factsFrom(freeEntitlement as never, NOW).paymentProblem, false);
});

test('cancelled Pro keeps Pro to the end of the period and carries the end time (GYM-117)', () => {
  const ends = new Date(NOW.getTime() + 40 * DAY).toISOString();
  const facts = factsFrom({ ...proEntitlement, will_renew: false, renews_at: null, ends_at: ends } as never, NOW);
  assert.equal(facts.plan, 'pro');
  assert.equal(facts.willRenew, false);
  assert.equal(facts.endsAt, Date.parse(ends));
  assert.equal(facts.renewsAt, 0);
  assert.equal(facts.proEndsInDays, null, 'the Home card waits for the last 14 days');
  // Renewal turned back on: no end time, the renewal date again.
  const back = factsFrom(proEntitlement as never, NOW);
  assert.equal(back.endsAt, 0);
  assert.ok(back.renewsAt > 0);
});

test('buy pending (Ask to Buy): pending, nothing asked of the server', async () => {
  const { db, requests, server } = setup();
  assert.deepEqual(await server.buy('monthly', new FakeStore({ status: 'pending' })), { status: 'pending' });
  assert.equal(requests.length + db.calls.length, 0);
});

test('each store failure reason reaches the screen, with no server call', async () => {
  for (const reason of ['offline', 'store-unavailable', 'not-allowed', 'already-owned', 'other-account', 'not-found', 'unknown'] as const) {
    const { db, requests, server } = setup();
    assert.deepEqual(await server.buy('yearly', new FakeStore({ status: 'failed', reason })), { status: 'failed', reason });
    assert.equal(requests.length + db.calls.length, 0, reason);
  }
});

test('the store failing to set up, or throwing, is a failure and never Pro', async () => {
  const { requests, server } = setup();
  const broken = new FakeStore();
  broken.configure = async () => {
    throw new Error('no key');
  };
  assert.deepEqual(await server.buy('monthly', broken), { status: 'failed', reason: 'store-unavailable' });
  assert.equal(broken.purchaseCalls, 0);
  const throwing = new FakeStore();
  throwing.purchase = async () => {
    throw new Error('boom');
  };
  assert.deepEqual(await server.buy('monthly', throwing), { status: 'failed', reason: 'unknown' });
  assert.equal(requests.length, 0);
});

test('restore of a purchase owned by another gymbro account: failed other-account, still Free', async () => {
  const { requests, server } = setup();
  const result = await server.restore(new FakeStore(undefined, { status: 'failed', reason: 'other-account' }));
  assert.deepEqual(result, { status: 'failed', reason: 'other-account' });
  assert.equal(requests.length, 0);
});

test('restore of a plan that has already run out: none, still Free', async () => {
  const { db, server } = setup([{ status: 200, body: freeEntitlement }]);
  db.row = { ...proEntitlement, will_renew: false, ends_at: new Date(NOW.getTime() - DAY).toISOString() };
  const result = await server.restore(new FakeStore(undefined, { status: 'none' }));
  assert.equal(result.status, 'none');
});

test('check again: still checking while the row is Free, Pro once the row says Pro', async () => {
  const { db, requests, server } = setup([{ status: 200, body: freeEntitlement }, { status: 200, body: proEntitlement }]);
  db.row = freeEntitlement;
  assert.equal((await server.checkAgain()).status, 'checking');
  db.row = proEntitlement;
  const second = await server.checkAgain();
  assert.equal(second.status, 'pro');
  assert.equal(requests.length, 2, 'each check refreshes first');
});

test('check again while rate limited (429) still reads the row', async () => {
  const { db, server } = setup([{ status: 429, body: { error: { code: 'rate_limited', message: 'wait' } } }]);
  db.row = proEntitlement;
  assert.equal((await server.checkAgain()).status, 'pro');
});

test('back from the store after a cancel: Pro with the end date, no new sign in (GYM-115, GYM-117)', async () => {
  const cancelled = { ...proEntitlement, will_renew: false, renews_at: null, ends_at: new Date(NOW.getTime() + 9 * DAY).toISOString() };
  const { db, requests, server } = setup([{ status: 200, body: cancelled }]);
  db.row = cancelled;
  const facts = await server.afterStore();
  assert.equal(facts?.plan, 'pro');
  assert.equal(facts?.willRenew, false);
  assert.equal(facts?.proEndsInDays, 9);
  assert.equal(requests[0].url, 'https://api.test/v1/billing/refresh');
});

test('back from the store after fixing the payment: Pro again, the problem gone', async () => {
  const { db, server } = setup([{ status: 200, body: proEntitlement }]);
  db.row = proEntitlement;
  const facts = await server.afterStore();
  assert.equal(facts?.plan, 'pro');
  assert.equal(facts?.paymentProblem, false);
});

test('back from the store without changing anything: the same plan', async () => {
  const { db, server } = setup(['offline']);
  db.row = proEntitlement;
  const facts = await server.afterStore();
  assert.equal(facts?.plan, 'pro');
  assert.equal(facts?.willRenew, true);
});

test('back from the store, offline and the row unreadable: null (the screen keeps what it shows)', async () => {
  const { db, server } = setup(['offline']);
  db.readFails = true;
  assert.equal(await server.afterStore(), null);
});

test('back from the store signed out: nothing is asked', async () => {
  const { db, requests, server } = setup([], null);
  assert.equal(await server.afterStore(), null);
  assert.equal(requests.length + db.calls.length, 0);
});

// ---- ads ------------------------------------------------------------------------------------------------------

test('ad_status maps to the video ad and banner rules', async () => {
  const { db, server } = setup();
  assert.deepEqual(await server.adStatus(), { showVideoAd: true, showBanners: true, isPro: false, today: '2027-01-05' });
  db.adRow = { show_video_ad: false, show_banners: false, is_pro: true, today: '2027-01-05' };
  const pro = await server.adStatus();
  assert.equal(pro.showVideoAd, false);
  assert.equal(pro.isPro, true);
});

test('ad_status failing throws (the ad screen then skips the ad)', async () => {
  const { db, server } = setup();
  db.adRow = null;
  await assert.rejects(server.adStatus());
  const out = setup([], null);
  await assert.rejects(out.server.adStatus());
});

test('record_ad_shown sends how, and does nothing signed out', async () => {
  const { db, server } = setup();
  await server.recordAdShown('go_pro');
  assert.deepEqual(db.rpcArgs.at(-1), { how: 'go_pro' });
  assert.equal(db.calls.at(-1), 'rpc record_ad_shown');
  const out = setup([], null);
  await out.server.recordAdShown('shown');
  assert.equal(out.db.calls.length, 0);
});

test('refresh errors surface as ApiError with the server code', async () => {
  const { server } = setup([{ status: 503, body: { error: { code: 'not_configured', message: 'no key' } } }]);
  await assert.rejects(server.refresh(), (error: unknown) => isApiError(error) && (error as { code: string }).code === 'not_configured');
});
