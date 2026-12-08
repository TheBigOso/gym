/// <reference types="node" />
/**
 * Node unit test for the data layer (GYM-18.6, 08.3, 44.2, 89.5, 92.3, 63.3). Run with scripts/check-sync.py,
 * which compiles src/sync and src/server to plain JavaScript and runs this file with `node --test`.
 * A fake Supabase (FakeDb below) behaves like PostgREST for the calls src/server/transport.ts makes, and can
 * drop the signal, fail with a busy server, or save a row and then lose the answer (the classic duplicate maker).
 * Nothing here talks to a real server.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { SupabaseTransport, classify } from '../server/transport';
import { forceServerSwitch, isServerOn, serverConfig } from '../server/switch';

import { FIRST_WAIT_MS, LONGEST_WAIT_MS, waitAfter } from './backoff';
import {
  commentState,
  likeComment,
  logSet,
  plannedSessionId,
  postComment,
  saveStandard,
  saveTodayPicks,
  saveWorkoutInProgress,
  stableId,
  stopWorkout,
  todayPicks,
  unlikeComment,
  workoutInProgress,
} from './domain';
import { PENDING, SyncEngine } from './engine';
import { isId, newId } from './ids';
import { TABLES, forServer, merge } from './rules';
import { KeyValueStore } from './store/kv-store';
import { MemoryStore } from './store/memory-store';
import type { Row } from './types';

// ---- a fake Supabase ----------------------------------------------------------------------------------------

type Fault = 'none' | 'offline' | 'busy' | 'lost-answer' | 'forbidden';

class FakeDb {
  tables = new Map<string, Map<string, Row>>();
  faults: Fault[] = [];
  calls = 0;
  /** Seeded random faults: chance 0 to 1 that a call fails, and which way. */
  random: { chance: number; next: () => number } | null = null;

  table(name: string) {
    let t = this.tables.get(name);
    if (!t) this.tables.set(name, (t = new Map()));
    return t;
  }

  nextFault(): Fault {
    this.calls++;
    if (this.faults.length) return this.faults.shift() as Fault;
    if (this.random && this.random.next() < this.random.chance) {
      const r = this.random.next();
      return r < 0.4 ? 'offline' : r < 0.7 ? 'busy' : 'lost-answer';
    }
    return 'none';
  }

  from(name: string) {
    return new FakeQuery(this, name) as never;
  }
}

type Answer = { data: unknown; error: { code?: string; message?: string } | null; status: number };

class FakeQuery implements PromiseLike<Answer> {
  private op: 'select' | 'upsert' | 'update' | 'delete' = 'select';
  private values: Row | null = null;
  private filters: ((row: Row) => boolean)[] = [];
  private ignoreDuplicates = false;
  private conflict: string[] = ['id'];
  private wantRows = false;
  private max = Infinity;

  constructor(private db: FakeDb, private name: string) {}

  select() {
    if (this.op === 'select') this.op = 'select';
    else this.wantRows = true;
    return this;
  }
  upsert(row: Row, options: { onConflict?: string; ignoreDuplicates?: boolean }) {
    this.op = 'upsert';
    this.conflict = (options.onConflict ?? 'id').split(',');
    this.values = row;
    this.ignoreDuplicates = !!options.ignoreDuplicates;
    return this;
  }
  update(values: Row) {
    this.op = 'update';
    this.values = values;
    return this;
  }
  delete() {
    this.op = 'delete';
    return this;
  }
  eq(column: string, value: unknown) {
    this.filters.push((r) => r[column] === value);
    return this;
  }
  lt(column: string, value: string) {
    this.filters.push((r) => String(r[column] ?? '') < value);
    return this;
  }
  gt(column: string, value: string) {
    this.filters.push((r) => String(r[column] ?? '') > value);
    return this;
  }
  order() {
    return this;
  }
  limit(n: number) {
    this.max = n;
    return this;
  }

  private run(): Answer {
    const fault = this.op === 'select' ? 'none' : this.db.nextFault();
    if (fault === 'offline') return { data: null, error: { message: 'TypeError: Network request failed' }, status: 0 };
    if (fault === 'busy') return { data: null, error: { message: 'busy' }, status: 503 };
    if (fault === 'forbidden') return { data: null, error: { code: '42501', message: 'row level security' }, status: 403 };
    const t = this.db.table(this.name);
    let answer: Answer;
    if (this.op === 'upsert') {
      const row = this.values as Row;
      // Rows are kept by their key columns, like the table's primary key (one column: its value; several: joined by '/').
      const key = this.conflict.map((c) => String(row[c])).join('/');
      if (t.has(key)) {
        if (!this.ignoreDuplicates) t.set(key, { ...t.get(key), ...row });
        answer = { data: this.wantRows ? [] : null, error: null, status: 201 };
      } else {
        t.set(key, { ...row });
        answer = { data: this.wantRows ? [{ [this.conflict[0]]: row[this.conflict[0]] }] : null, error: null, status: 201 };
      }
    } else if (this.op === 'update') {
      for (const [key, row] of t) if (this.filters.every((f) => f(row))) t.set(key, { ...row, ...this.values });
      answer = { data: null, error: null, status: 204 };
    } else if (this.op === 'delete') {
      for (const [key, row] of [...t]) if (this.filters.every((f) => f(row))) t.delete(key);
      answer = { data: null, error: null, status: 204 };
    } else {
      const rows = [...t.values()]
        .filter((r) => this.filters.every((f) => f(r)))
        .sort((a, b) => String(a.updated_at).localeCompare(String(b.updated_at)))
        .slice(0, this.max);
      answer = { data: rows, error: null, status: 200 };
    }
    // The server saved it, but the answer never reached the phone: the phone must send it again.
    if (fault === 'lost-answer') throw new Error('connection reset after the server saved');
    return answer;
  }

  then<A = Answer, B = never>(ok?: ((value: Answer) => A | PromiseLike<A>) | null, fail?: ((reason: unknown) => B | PromiseLike<B>) | null) {
    return new Promise<Answer>((resolve) => resolve(this.run())).then(ok, fail);
  }
}

// ---- helpers ------------------------------------------------------------------------------------------------

function seeded(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 1_000_000) / 1_000_000;
  };
}

class Clock {
  t = Date.parse('2026-12-08T10:00:00Z');
  now = () => this.t;
  advance(ms: number) {
    this.t += ms;
  }
}

const noTimers = { setTimeout: () => 0, clearTimeout: () => {} };

function setup(options: { store?: MemoryStore | KeyValueStore; db?: FakeDb; online?: boolean } = {}) {
  const db = options.db ?? new FakeDb();
  const clock = new Clock();
  const engine = new SyncEngine({
    store: options.store ?? new MemoryStore(),
    transport: new SupabaseTransport(db as never),
    now: clock.now,
    spread: () => 0.5,
    timers: noTimers,
    online: options.online ?? true,
  });
  return { db, clock, engine };
}

/** Keeps syncing (moving the clock past each retry wait) until the outbox is empty. */
async function drain(engine: SyncEngine, clock: Clock, maxRounds = 500) {
  for (let i = 0; i < maxRounds; i++) {
    const waiting = (await engine.outbox.all()).filter((c) => c.state === 'waiting');
    if (waiting.length === 0) return i;
    clock.advance(LONGEST_WAIT_MS);
    await engine.sync();
  }
  throw new Error('outbox never emptied');
}

const USER = '11111111-1111-4111-8111-111111111111';
const OTHER_DEVICE_TIME = '2030-01-01T00:00:00.000Z';

// ---- the switch -----------------------------------------------------------------------------------------------

test('the server switch is off by default and with a half-filled .env', () => {
  delete process.env.EXPO_PUBLIC_USE_SERVER;
  delete process.env.EXPO_PUBLIC_SUPABASE_URL;
  delete process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  forceServerSwitch(undefined);
  assert.equal(isServerOn(), false, 'off with nothing set');
  forceServerSwitch(true);
  assert.equal(isServerOn(), false, 'forcing on without an address and key stays off');
  forceServerSwitch(undefined);
  process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://example.supabase.co';
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'anon';
  assert.equal(isServerOn(), false, 'address and key alone do not turn it on');
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = '';
  process.env.EXPO_PUBLIC_USE_SERVER = '1';
  assert.equal(isServerOn(), false, 'switch on but no key stays off');
  assert.equal(serverConfig(), null);
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'anon';
  assert.equal(isServerOn(), true, 'on only with the switch, the address and the key');
  delete process.env.EXPO_PUBLIC_USE_SERVER;
  delete process.env.EXPO_PUBLIC_SUPABASE_URL;
  delete process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
});

// ---- ids and waits --------------------------------------------------------------------------------------------

test('device-made ids are uuids and do not repeat', () => {
  const seen = new Set<string>();
  for (let i = 0; i < 5000; i++) {
    const id = newId();
    assert.ok(isId(id), id);
    seen.add(id);
  }
  assert.equal(seen.size, 5000);
  assert.equal(stableId('w/e/1'), stableId('w/e/1'));
  assert.notEqual(stableId('w/e/1'), stableId('w/e/2'));
  assert.ok(isId(stableId('w/e/1')), stableId('w/e/1'));
});

test('retry waits grow and stop at the longest wait', () => {
  let last = 0;
  for (let n = 1; n <= 8; n++) {
    const w = waitAfter(n, 0.5);
    assert.ok(w > last, `wait ${n} (${w}) grows past ${last}`);
    last = w;
  }
  assert.equal(waitAfter(1, 0.5), FIRST_WAIT_MS);
  for (let n = 1; n <= 40; n++) for (const s of [0, 0.5, 0.999]) assert.ok(waitAfter(n, s) <= LONGEST_WAIT_MS);
});

// ---- no duplicates on retry ----------------------------------------------------------------------------------

for (let run = 1; run <= 10; run++) {
  test(`run ${run}: 30 sets logged offline reach the server once each through a flaky signal`, async () => {
    const { db, clock, engine } = setup({ online: false });
    await engine.start();
    const workoutId = newId();
    const ids: string[] = [];
    for (let i = 0; i < 30; i++) {
      const row = await logSet(engine, USER, {
        sessionId: workoutId,
        exerciseId: `ex-${i % 5}`,
        setNumber: (i % 6) + 1,
        weight: 50 + i,
        unit: 'kg',
        reps: 10,
        doneAt: clock.now(),
      });
      ids.push(row.id);
    }
    assert.equal(db.table(TABLES.setLogs).size, 0, 'nothing sent while offline');
    assert.equal(engine.getStatus().pending, 30);
    // Signal back, but it drops, the server is busy, or answers get lost after saving, about half the time.
    db.random = { chance: 0.5, next: seeded(run * 7919) };
    await engine.setOnline(true);
    await drain(engine, clock);
    const server = db.table(TABLES.setLogs);
    assert.equal(server.size, 30, `exactly 30 rows on the server (calls made: ${db.calls})`);
    for (const id of ids) assert.ok(server.has(id), `set ${id} arrived`);
    assert.equal(engine.getStatus().pending, 0);
    for (const row of await engine.rows(TABLES.setLogs)) assert.ok(!row[PENDING], 'no row still marked as sending');
  });
}

test('a send whose answer was lost is sent again and still saved once', async () => {
  const { db, clock, engine } = setup();
  db.faults = ['lost-answer', 'lost-answer', 'none'];
  const row = await logSet(engine, USER, { sessionId: newId(), exerciseId: 'bench', setNumber: 1, weight: 60, unit: 'kg', reps: 8, doneAt: clock.now() });
  await engine.sync();
  assert.equal(db.table(TABLES.setLogs).size, 1, 'saved on the first try even though the phone did not hear back');
  await drain(engine, clock);
  assert.equal(db.table(TABLES.setLogs).size, 1);
  assert.equal(db.calls >= 3, true);
  assert.equal((await engine.outbox.all()).length, 0);
  assert.ok(db.table(TABLES.setLogs).has(row.id));
});

test('logging the same set twice (same id) keeps one row', async () => {
  const { db, engine } = setup();
  const id = newId();
  const set = { id, sessionId: newId(), exerciseId: 'squat', setNumber: 1, weight: 100, unit: 'kg' as const, reps: 5, doneAt: 0 };
  await logSet(engine, USER, set);
  await logSet(engine, USER, set);
  await engine.sync();
  await logSet(engine, USER, set);
  await engine.sync();
  assert.equal(db.table(TABLES.setLogs).size, 1);
  assert.equal((await engine.rows(TABLES.setLogs)).length, 1);
});

test('retries wait longer each time and send at once when the signal comes back', async () => {
  const { db, clock, engine } = setup();
  await engine.start();
  db.faults = ['offline', 'offline', 'offline'];
  await logSet(engine, USER, { sessionId: newId(), exerciseId: 'row', setNumber: 1, weight: 40, unit: 'lb', reps: 12, doneAt: 0 });
  await engine.sync();
  const waits: number[] = [];
  for (let i = 0; i < 2; i++) {
    const [change] = await engine.outbox.all();
    waits.push(change.nextTryAt - clock.now());
    await engine.sync(); // too early: nothing is sent
    assert.equal(db.table(TABLES.setLogs).size, 0);
    clock.advance(change.nextTryAt - clock.now());
    await engine.sync();
  }
  const [change] = await engine.outbox.all();
  waits.push(change.nextTryAt - clock.now());
  assert.ok(waits[0] < waits[1] && waits[1] < waits[2], `waits grow: ${waits.join(', ')}`);
  assert.equal(change.attempts, 3);
  // Going offline and back online does not wait for the retry time.
  await engine.setOnline(false);
  await engine.setOnline(true);
  assert.equal(db.table(TABLES.setLogs).size, 1);
  assert.equal((await engine.outbox.all()).length, 0);
});

test('a change the server refuses for good is kept as stuck and not retried', async () => {
  const { db, clock, engine } = setup();
  db.faults = ['forbidden'];
  await postComment(engine, USER, 'bench', 'hello');
  await engine.sync();
  clock.advance(LONGEST_WAIT_MS * 3);
  const before = db.calls;
  await engine.sync();
  assert.equal(db.calls, before, 'no further sends');
  assert.equal(engine.getStatus().stuck, 1);
  assert.equal(engine.getStatus().pending, 0);
  assert.equal(classify({ data: null, error: { code: '42501' }, status: 403 }).ok, false);
  assert.deepEqual(classify({ data: null, error: { message: 'x' }, status: 0 }), { ok: false, retry: true, error: '0  x' });
});

// ---- the conflict rules ---------------------------------------------------------------------------------------

test('newest change wins: an old edit sent late does not overwrite a newer one', async () => {
  const { db, clock, engine } = setup({ online: false });
  await engine.start();
  await saveTodayPicks(engine, USER, { day: '2026-12-08', groups: ['Chest'], exercises: ['bench'] });
  // Meanwhile another device saved a newer choice on the server.
  const planned = plannedSessionId(USER, '2026-12-08');
  db.table(TABLES.todayPicks).set(planned, { id: planned, user_id: USER, status: 'planned', day: '2026-12-08', groups: ['Legs'], updated_at: OTHER_DEVICE_TIME });
  await engine.setOnline(true);
  await drain(engine, clock);
  assert.deepEqual(db.table(TABLES.todayPicks).get(planned)?.groups, ['Legs'], 'the newer server row stays');
  await engine.pull(TABLES.todayPicks);
  assert.deepEqual((await todayPicks(engine, USER, '2026-12-08'))?.groups, ['Legs'], 'the device takes the newer row');
});

test('newest change wins: a newer device edit replaces an older server row', async () => {
  const { db, clock, engine } = setup();
  db.table(TABLES.workoutSettings).set(USER, { id: USER, user_id: USER, standard_sets: 4, standard_reps: 10, updated_at: '2020-01-01T00:00:00.000Z' });
  await saveStandard(engine, USER, { sets: 5, reps: 8, useLastTime: true, useStandard: true });
  await drain(engine, clock);
  const row = db.table(TABLES.workoutSettings).get(USER);
  assert.equal(row?.standard_sets, 5);
  assert.equal(row?.standard_reps, 8);
});

function pickedOnServer(db: FakeDb, sessionId: string) {
  return [...db.table(TABLES.sessionExercises).values()]
    .filter((r) => r.session_id === sessionId && !r.deleted_at)
    .sort((a, b) => Number(a.position) - Number(b.position))
    .map((r) => r.exercise_id);
}

test('five quick edits to today picks offline become one send per row with the last state', async () => {
  const { db, clock, engine } = setup({ online: false });
  await engine.start();
  for (let i = 1; i <= 5; i++) {
    clock.advance(1000);
    await saveTodayPicks(engine, USER, { day: '2026-12-08', groups: ['Chest'], exercises: Array.from({ length: i }, (_, k) => `ex-${k}`) });
  }
  // The session row edited five times is one change; each picked exercise is one row.
  assert.equal((await engine.outbox.all()).length, 6);
  await engine.setOnline(true);
  assert.equal(db.calls, 6, 'one insert per row');
  assert.equal(pickedOnServer(db, plannedSessionId(USER, '2026-12-08')).length, 5);
});

test('an edit made while a send is on its way is sent too', async () => {
  const db = new FakeDb();
  const clock = new Clock();
  const store = new MemoryStore();
  let editDuringSend: (() => Promise<void>) | null = null;
  const real = new SupabaseTransport(db as never);
  const engine = new SyncEngine({
    store,
    now: clock.now,
    timers: noTimers,
    transport: {
      async send(change) {
        if (editDuringSend) {
          const edit = editDuringSend;
          editDuringSend = null;
          await edit();
        }
        return real.send(change);
      },
      pull: (t, s) => real.pull(t, s),
    },
  });
  await saveTodayPicks(engine, USER, { day: 'd', groups: ['Chest'], exercises: ['a'] });
  editDuringSend = async () => {
    clock.advance(1000);
    await saveTodayPicks(engine, USER, { day: 'd', groups: ['Chest'], exercises: ['a', 'b'] });
  };
  await engine.sync();
  await drain(engine, clock);
  assert.deepEqual(pickedOnServer(db, plannedSessionId(USER, 'd')), ['a', 'b']);
});

test('server facts always win: the app never sends them and takes the server value', async () => {
  const { db, engine } = setup();
  await assert.rejects(engine.write(TABLES.entitlements, { user_id: USER, plan: 'pro' }));
  await assert.rejects(engine.write(TABLES.accountRoles, { user_id: USER, role: 'developer' }));
  // A profile edit never carries the plan or developer status to the server.
  assert.deepEqual(forServer({ id: 'p', name: 'Ryan', plan: 'pro', is_developer: true, _pending: true }), { id: 'p', name: 'Ryan' });
  await engine.write(TABLES.profiles, { id: USER, name: 'Big', plan: 'pro', is_developer: true });
  await engine.sync();
  const sent = db.table(TABLES.profiles).get(USER);
  assert.equal(sent?.plan, undefined);
  assert.equal(sent?.is_developer, undefined);
  // Even when the device copy is newer and still unsent, the server's plan replaces it.
  const local: Row = { id: USER, name: 'Newer', plan: 'pro', updated_at: OTHER_DEVICE_TIME };
  const kept = merge(TABLES.profiles, local, { id: USER, name: 'Old', plan: 'free', updated_at: '2026-01-01T00:00:00Z' }, true);
  assert.equal(kept.name, 'Newer');
  assert.equal(kept.plan, 'free');
  const fact = merge(TABLES.entitlements, { id: 'e', plan: 'pro', updated_at: OTHER_DEVICE_TIME }, { id: 'e', plan: 'free' }, false);
  assert.equal(fact.plan, 'free');
});

test('added-only rows are never overwritten by a resend', async () => {
  const { db, engine } = setup();
  const id = newId();
  db.table(TABLES.comments).set(id, { id, user_id: USER, body: 'original', held_for_review: false });
  await engine.write(TABLES.comments, { id, user_id: USER, exercise_id: 'bench', body: 'changed' });
  await engine.sync();
  assert.equal(db.table(TABLES.comments).get(id)?.body, 'original');
  assert.equal(db.table(TABLES.comments).size, 1);
});

// ---- ticket flows ----------------------------------------------------------------------------------------------

test('GYM-63.3: a comment written offline shows as Sending, then posted once', async () => {
  const { db, engine } = setup({ online: false });
  await engine.start();
  await assert.rejects(postComment(engine, USER, 'bench', '   '), /Type a comment first/);
  const row = await postComment(engine, USER, 'bench', '<b>keep elbows in</b>');
  assert.equal(commentState(row), 'sending');
  assert.equal(await engine.isPending(TABLES.comments, row.id), true);
  await engine.setOnline(true);
  const after = await engine.row(TABLES.comments, row.id);
  assert.ok(after);
  assert.equal(commentState(after), 'posted');
  assert.equal(db.table(TABLES.comments).size, 1);
  assert.equal(db.table(TABLES.comments).get(row.id)?.body, '<b>keep elbows in</b>', 'text kept exactly as typed');
});

test('GYM-92.3: the workout in progress survives a restart, and stopping twice never doubles a set', async () => {
  const storage = new Map<string, string>();
  const textStorage = {
    getItem: (k: string) => storage.get(k) ?? null,
    setItem: (k: string, v: string) => void storage.set(k, v),
    removeItem: (k: string) => void storage.delete(k),
  };
  const db = new FakeDb();
  const first = setup({ store: new KeyValueStore(textStorage), db, online: false });
  const workoutId = newId();
  await saveWorkoutInProgress(first.engine, USER, {
    id: workoutId,
    day: '2026-12-08',
    name: '',
    groups: ['Chest', 'Arms'],
    startedAt: first.clock.now(),
    currentExercise: 'bench',
    sets: {
      bench: [
        { weight: 60, unit: 'kg', reps: 10, done: true },
        { weight: 65, unit: 'kg', reps: 8, done: true },
        { weight: 70, unit: 'kg', reps: 6, done: false },
      ],
      curl: [{ weight: 15, unit: 'kg', reps: 12, done: true }],
    },
  });
  // The app is closed and opened again: a new engine over the same storage.
  const second = setup({ store: new KeyValueStore(textStorage), db, online: false });
  const resumed = await workoutInProgress(second.engine, USER);
  assert.equal(resumed?.id, workoutId);
  assert.deepEqual(resumed?.groups, ['Chest', 'Arms']);
  assert.equal((await second.engine.outbox.all()).length, 7, 'the unsent workout (session, 2 exercises, 4 set rows) is still in the outbox');
  const stopped = await stopWorkout(second.engine, USER, workoutId, 'stopped', second.clock.now());
  assert.equal(stopped.saved, 3, 'three checked sets saved');
  // Stopped again (a double tap, or on a second device) before anything was sent.
  await stopWorkout(second.engine, USER, workoutId, 'stopped', second.clock.now());
  await second.engine.start();
  await second.engine.setOnline(true);
  await drain(second.engine, second.clock);
  const checked = () => [...db.table(TABLES.setLogs).values()].filter((r) => r.done).length;
  assert.equal(db.table(TABLES.setLogs).size, 4, 'every set row once, the unchecked one too');
  assert.equal(checked(), 3);
  assert.equal(db.table(TABLES.workoutInProgress).get(workoutId)?.status, 'stopped');
  assert.equal(await workoutInProgress(second.engine, USER), undefined, 'no workout in progress after the stop');
  // A second device that stops the same workout sends the same set ids: still three rows.
  const third = setup({ db });
  await third.engine.store.putRow(TABLES.workoutInProgress, (await second.engine.row(TABLES.workoutInProgress, workoutId)) as Row);
  await stopWorkout(third.engine, USER, workoutId, 'stopped', third.clock.now());
  await drain(third.engine, third.clock);
  assert.equal(db.table(TABLES.setLogs).size, 4);
  assert.equal(checked(), 3);
});

test('GYM-44.2 and GYM-89.5: picks and the standard pulled on a new device', async () => {
  const db = new FakeDb();
  const phone = setup({ db });
  await saveTodayPicks(phone.engine, USER, { day: '2026-12-08', groups: ['Back'], exercises: ['row', 'pulldown'] });
  await saveStandard(phone.engine, USER, { sets: 4, reps: 10, useLastTime: true, useStandard: false });
  await drain(phone.engine, phone.clock);
  const tablet = setup({ db });
  await tablet.engine.pull(TABLES.todayPicks);
  await tablet.engine.pull(TABLES.sessionExercises);
  await tablet.engine.pull(TABLES.workoutSettings);
  assert.deepEqual((await todayPicks(tablet.engine, USER, '2026-12-08'))?.exercises, ['row', 'pulldown']);
  const standard = await tablet.engine.row(TABLES.workoutSettings, USER);
  assert.equal(standard?.standard_sets, 4);
  // The two check boxes have no server columns yet, so they stay on the phone (see domain.ts saveStandard).
  assert.equal(standard?._use_standard, undefined);
  assert.equal(db.table(TABLES.workoutSettings).get(USER)?.id, undefined, 'workout_settings is keyed by user_id, no id sent');
  // A second pull with nothing new changes nothing.
  assert.equal((await tablet.engine.pull(TABLES.todayPicks)).merged, 0);
});

test('a removal sent twice is harmless', async () => {
  const { db, clock, engine } = setup();
  await likeComment(engine, USER, 'c1');
  await engine.sync();
  assert.equal(db.table(TABLES.commentLikes).size, 1);
  assert.deepEqual(db.table(TABLES.commentLikes).get('c1'), { comment_id: 'c1' }, 'only the comment id is sent');
  db.faults = ['lost-answer'];
  await unlikeComment(engine, 'c1');
  await drain(engine, clock);
  assert.equal(db.table(TABLES.commentLikes).size, 0);
  assert.equal((await engine.outbox.all()).length, 0);
});

test('rows reach the server with the real table and column names (supabase/SHAPES.md, migrations)', async () => {
  const { db, engine } = setup();
  const session = newId();
  await logSet(engine, USER, { sessionId: session, exerciseId: 'bench', setNumber: 2, weight: 135, unit: 'lb', reps: 8, doneAt: 0 });
  await postComment(engine, USER, 'bench', 'nice', undefined, 'parent-1');
  await engine.sync();
  const [set] = [...db.table('set_logs').values()];
  assert.deepEqual(
    Object.keys(set).sort(),
    ['done', 'exercise_id', 'half', 'id', 'logged_at', 'reps', 'session_id', 'set_number', 'unit', 'updated_at', 'user_id', 'weight']
  );
  assert.equal(set.logged_at, '1970-01-01T00:00:00.000Z');
  const [comment] = [...db.table('exercise_comments').values()];
  // Only the columns the app is granted: the server fills user_id from the sign-in.
  assert.deepEqual(Object.keys(comment).sort(), ['body', 'exercise_id', 'id', 'parent_comment_id']);
  // A planned set is not done and has no logged_at.
  const planned = forServer({ id: 'x', session_id: session, done: false, logged_at: null, _pending: true }, 'set_logs');
  assert.deepEqual(planned, { id: 'x', session_id: session, done: false, logged_at: null });
  // Picked exercises have no id column: the key is session and exercise.
  assert.deepEqual(
    forServer({ id: 'device', session_id: session, exercise_id: 'bench', position: 0, user_id: USER }, 'session_exercises'),
    { session_id: session, exercise_id: 'bench', position: 0, user_id: USER }
  );
});
