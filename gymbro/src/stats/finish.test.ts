/// <reference types="node" />
/**
 * Node unit test for stats/finish.ts (GYM-253): the records on the summary, the sets left out named on the Undo bar,
 * and the empty workout. Run with scripts/check-stats-server.py.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { StatsSet, StatsWorkout } from './data';
import { finishedText, nothingLogged, recordsIn, unloggedSets } from './finish';

const set = (weight: number, reps: number, done = true): StatsSet => ({ weight, reps, done });
const fmt = (s: StatsSet) => (s.weight > 0 ? `${s.weight} lb × ${s.reps}` : `Bodyweight × ${s.reps}`);

function workout(key: string, daysAgo: number, exercises: { id: string; sets: StatsSet[] }[], finishedAt?: number): StatsWorkout {
  return {
    key,
    name: key,
    groups: ['Chest'],
    daysAgo,
    minutes: 40,
    exercises: exercises.map((e) => ({ id: e.id, name: e.id === 'cgp' ? 'Close-grip press' : e.id, sets: e.sets })),
    ...(finishedAt !== undefined ? { today: { name: '', groups: ['Chest'], finishedAt, exercises: [] } } : {}),
  } as unknown as StatsWorkout;
}

test('a heavier checked set than every earlier workout is a record, with the best before', () => {
  const now = workout('today-2', 0, [{ id: 'cgp', sets: [set(60, 10), set(65, 3, false)] }], 2);
  const old = workout('history-3', 3, [{ id: 'cgp', sets: [set(55, 10), set(50, 12)] }]);
  assert.deepEqual(recordsIn(now, [now, old], fmt), [{ id: 'cgp', name: 'Close-grip press', now: '60 lb × 10', before: '55 lb × 10' }]);
});

test('unchecked sets never count, and the same weight needs more reps', () => {
  const now = workout('today-2', 0, [{ id: 'cgp', sets: [set(55, 10), set(80, 10, false)] }], 2);
  const old = workout('history-1', 1, [{ id: 'cgp', sets: [set(55, 10)] }]);
  assert.deepEqual(recordsIn(now, [now, old], fmt), []);
  const more = workout('today-3', 0, [{ id: 'cgp', sets: [set(55, 11)] }], 3);
  assert.equal(recordsIn(more, [more, old], fmt).length, 1);
});

test('a first time, a bodyweight set or a later workout is not a record', () => {
  const first = workout('today-1', 0, [{ id: 'new', sets: [set(100, 5)] }], 1);
  assert.deepEqual(recordsIn(first, [first], fmt), []);
  const bw = workout('today-2', 0, [{ id: 'pushup', sets: [set(0, 30)] }], 2);
  const bwOld = workout('history-2', 2, [{ id: 'pushup', sets: [set(0, 20)] }]);
  assert.deepEqual(recordsIn(bw, [bw, bwOld], fmt), []);
  // Earlier today counts as before; a workout finished later today does not.
  const morning = workout('today-1', 0, [{ id: 'cgp', sets: [set(50, 10)] }], 1);
  const evening = workout('today-5', 0, [{ id: 'cgp', sets: [set(70, 10)] }], 5);
  const noon = workout('today-3', 0, [{ id: 'cgp', sets: [set(60, 10)] }], 3);
  assert.deepEqual(recordsIn(noon, [evening, noon, morning], fmt), [{ id: 'cgp', name: 'Close-grip press', now: '60 lb × 10', before: '50 lb × 10' }]);
});

test('the Undo bar names the sets not checked off, singular and plural', () => {
  const w = workout('today-1', 0, [
    { id: 'a', sets: [set(50, 10), set(50, 10, false), set(50, 10, false)] },
    { id: 'b', sets: [set(20, 10, false)] },
  ], 1);
  assert.equal(unloggedSets(w), 3);
  assert.equal(finishedText(3), 'Workout finished. 3 sets not checked off were left out.');
  assert.equal(finishedText(1), 'Workout finished. 1 set not checked off was left out.');
  assert.equal(finishedText(0), 'Workout finished.');
});

test('nothing logged only when no set at all was checked off', () => {
  assert.equal(nothingLogged(workout('today-1', 0, [{ id: 'a', sets: [set(50, 10, false)] }, { id: 'b', sets: [] }], 1)), true);
  assert.equal(nothingLogged(workout('today-1', 0, [{ id: 'a', sets: [set(50, 10, false), set(50, 10)] }], 1)), false);
});
