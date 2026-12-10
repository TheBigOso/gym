/// <reference types="node" />
/**
 * Node unit test for the push notification logic (GYM-244). Run with scripts/check-push.py, which compiles this file
 * to plain JavaScript and runs it with `node --test`. A fake phone and a fake server record every call; nothing here
 * talks to a real phone, Expo or Supabase.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ASKED_KEY, createPush, pathFor, targetFor, TOKEN_KEY, type Permission, type PushPhone, type PushServer, type Target } from './core';

const A = '11111111-2222-4333-8444-555555555555';
const B = '99999999-2222-4333-8444-555555555555';
const COMMENT = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';

function fakes(options: { platform?: 'ios' | 'android' | 'web'; isDevice?: boolean; permission?: Permission; answer?: Permission } = {}) {
  const store = new Map<string, string>();
  const opened: Target[] = [];
  const registered: [string, string][] = [];
  const removed: string[] = [];
  let permission: Permission = options.permission ?? { granted: false, canAskAgain: true };
  let asks = 0;
  let token = 'ExponentPushToken[one]';
  let tapListener: ((data: unknown) => void) | null = null;
  let tokenListener: ((t: string) => void) | null = null;
  let lastTap: unknown = null;
  let serverUp = true;
  const phone: PushPhone = {
    platform: options.platform ?? 'ios',
    isDevice: options.isDevice ?? true,
    prepare: async () => {},
    getPermission: async () => permission,
    requestPermission: async () => {
      asks++;
      permission = options.answer ?? { granted: true, canAskAgain: false };
      return permission;
    },
    getToken: async () => token,
    onTap: (l) => {
      tapListener = l;
    },
    lastTap: async () => lastTap,
    onTokenChange: (l) => {
      tokenListener = l;
    },
    storage: {
      get: async (k) => store.get(k) ?? null,
      set: async (k, v) => void store.set(k, v),
      remove: async (k) => void store.delete(k),
    },
    open: (t) => void opened.push(t),
  };
  const server: PushServer = {
    register: async (t, p) => {
      if (!serverUp) return false;
      registered.push([t, p]);
      return true;
    },
    remove: async (t) => void removed.push(t),
  };
  const push = createPush(phone, () => server);
  return {
    push,
    store,
    opened,
    registered,
    removed,
    asks: () => asks,
    tap: (data: unknown) => tapListener?.(data),
    newToken: (t: string) => {
      token = t;
      tokenListener?.(t);
    },
    setLastTap: (d: unknown) => {
      lastTap = d;
    },
    setServerUp: (up: boolean) => {
      serverUp = up;
    },
    setPermission: (p: Permission) => {
      permission = p;
    },
  };
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

test('a tap opens the right screen, and nothing for data the app does not know', () => {
  assert.deepEqual(targetFor({ kind: 'comment_reply', exercise_id: 'barbell-bench-press', comment_id: COMMENT }), {
    screen: 'workout',
    exerciseId: 'barbell-bench-press',
    commentId: COMMENT,
  });
  assert.deepEqual(targetFor({ kind: 'comment_reply', exercise_id: 'squat', comment_id: 'not a uuid' }), { screen: 'workout', exerciseId: 'squat', commentId: null });
  assert.deepEqual(targetFor({ kind: 'pro_ending', days_before: 14, keep_pro_url: null }), { screen: 'go-pro' });
  assert.equal(targetFor({ kind: 'comment_reply' }), null);
  assert.equal(targetFor({ kind: 'comment_reply', exercise_id: '../../etc' }), null);
  assert.equal(targetFor({ kind: 'something_new' }), null);
  assert.equal(targetFor(null), null);
  assert.equal(targetFor('comment_reply'), null);
  assert.equal(pathFor({ screen: 'go-pro' }), '/go-pro');
  assert.equal(pathFor({ screen: 'workout', exerciseId: 'squat', commentId: null }), '/workout?jump=comments');
});

test('sign in asks nothing; a phone that already allows notices registers once', async () => {
  const quiet = fakes();
  assert.equal(await quiet.push.ready(A), false);
  assert.equal(quiet.asks(), 0);
  assert.deepEqual(quiet.registered, []);

  const allowed = fakes({ permission: { granted: true, canAskAgain: true } });
  assert.equal(await allowed.push.ready(A), true);
  // Every account refresh calls ready again: no second save.
  await allowed.push.ready(A);
  await allowed.push.ready(A);
  assert.deepEqual(allowed.registered, [['ExponentPushToken[one]', 'ios']]);
  assert.equal(allowed.store.get(TOKEN_KEY), 'ExponentPushToken[one]');
});

test('the web and simulators do nothing', async () => {
  for (const f of [fakes({ platform: 'web', permission: { granted: true, canAskAgain: true } }), fakes({ isDevice: false, permission: { granted: true, canAskAgain: true } })]) {
    assert.equal(await f.push.ready(A), false);
    assert.equal(await f.push.askAt('notices'), 'skipped');
    assert.deepEqual(f.registered, []);
    assert.equal(f.asks(), 0);
  }
});

test('posting a comment asks once per phone; switching a notice on may ask again', async () => {
  const f = fakes({ answer: { granted: false, canAskAgain: true } });
  assert.equal(await f.push.askAt('comment'), 'skipped', 'signed out: nothing');
  await f.push.ready(A);
  assert.equal(await f.push.askAt('comment'), 'denied');
  assert.equal(f.store.get(ASKED_KEY), '1');
  assert.equal(await f.push.askAt('comment'), 'skipped', 'a second comment does not ask again');
  assert.equal(f.asks(), 1);
  assert.equal(await f.push.askAt('notices'), 'denied', 'the person switched a notice on: ask');
  assert.equal(f.asks(), 2);
  // The phone said no for good: never asked again.
  f.setPermission({ granted: false, canAskAgain: false });
  assert.equal(await f.push.askAt('notices'), 'denied');
  assert.equal(f.asks(), 2);
});

test('saying yes saves the token for the signed-in person', async () => {
  const f = fakes();
  await f.push.ready(A);
  assert.equal(await f.push.askAt('comment'), 'granted');
  assert.deepEqual(f.registered, [['ExponentPushToken[one]', 'ios']]);
  // Already allowed: a later moment only makes sure the token is saved, with no prompt.
  assert.equal(await f.push.askAt('notices'), 'granted');
  assert.equal(f.asks(), 1);
  assert.equal(f.registered.length, 1);
});

test('sign out removes this phone token; the next person on the phone registers it again', async () => {
  const f = fakes({ permission: { granted: true, canAskAgain: true } });
  await f.push.ready(A);
  await f.push.beforeSignOut();
  assert.deepEqual(f.removed, ['ExponentPushToken[one]']);
  assert.equal(f.store.has(TOKEN_KEY), false);
  await f.push.ready(B);
  assert.equal(f.registered.length, 2);
  // Signed out, a comment moment does nothing.
  await f.push.beforeSignOut();
  assert.equal(await f.push.askAt('comment'), 'skipped');
});

test('a token saved in an earlier app run is still removed at sign out', async () => {
  const f = fakes();
  f.store.set(TOKEN_KEY, 'ExponentPushToken[old]');
  await f.push.ready(A);
  await f.push.beforeSignOut();
  assert.deepEqual(f.removed, ['ExponentPushToken[old]']);
});

test('a server that does not answer leaves the token unsaved, and the next refresh tries again', async () => {
  const f = fakes({ permission: { granted: true, canAskAgain: true } });
  f.setServerUp(false);
  assert.equal(await f.push.ready(A), false);
  assert.equal(f.store.has(TOKEN_KEY), false);
  f.setServerUp(true);
  assert.equal(await f.push.ready(A), true);
  assert.equal(f.registered.length, 1);
});

test('a new token from the phone is saved again', async () => {
  const f = fakes({ permission: { granted: true, canAskAgain: true } });
  await f.push.ready(A);
  f.newToken('ExponentPushToken[two]');
  await settle();
  await f.push.ready(A);
  assert.deepEqual(f.registered.map((r) => r[0]), ['ExponentPushToken[one]', 'ExponentPushToken[two]']);
});

test('taps open screens; a tap that opened the app waits for sign in', async () => {
  const f = fakes();
  f.setLastTap({ kind: 'pro_ending' });
  await f.push.ready(A);
  assert.deepEqual(f.opened, [{ screen: 'go-pro' }]);
  f.tap({ kind: 'comment_reply', exercise_id: 'squat', comment_id: COMMENT });
  f.tap({ kind: 'unknown' });
  assert.deepEqual(f.opened[1], { screen: 'workout', exerciseId: 'squat', commentId: COMMENT });
  assert.equal(f.opened.length, 2);
  // Signed out: the tap waits and opens after the next sign in.
  await f.push.beforeSignOut();
  f.tap({ kind: 'pro_ending' });
  assert.equal(f.opened.length, 2);
  await f.push.ready(A);
  assert.equal(f.opened.length, 3);
});
