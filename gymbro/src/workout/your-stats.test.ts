/// <reference types="node" />
/**
 * Node unit test for workout/your-stats.ts (GYM-84.2): the points of the Your stats chart on the Exercise page.
 * Run with scripts/check-stats-server.py.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { chartPoints, isBodyweight, sessionCount, topSet, type LoggedSet } from './your-stats';

const row = (weight: number, reps: number, done = true): LoggedSet => ({ weight, reps, done });

test('the top set is the heaviest, and of equal weights the one with more reps', () => {
  assert.deepEqual(topSet([row(155, 8), row(165, 6), row(160, 10), row(165, 7)]), row(165, 7));
  assert.equal(topSet([]), null);
});

test('1 day: one point per checked set, in set order, pounds and reps from that set', () => {
  const points = chartPoints(1, undefined, [row(135, 10), row(155, 8, false), row(165, 6), row(165, 5)]);
  assert.deepEqual(
    points.map((p) => [p.label, p.weight, p.reps]),
    [
      ['Set 1', 135, 10],
      ['Set 3', 165, 6],
      ['Set 4', 165, 5],
    ]
  );
});

test('1 day leaves out last time unless it was today', () => {
  assert.equal(chartPoints(1, { weight: 155, reps: 8, daysAgo: 1 }, [row(160, 8)]).length, 1);
  const withToday = chartPoints(1, { weight: 150, reps: 8, daysAgo: 0 }, [row(160, 8)]);
  assert.deepEqual(withToday.map((p) => p.label), ['Earlier today', 'Set 1']);
});

test('longer ranges: last time then today, each the top set with its own reps', () => {
  const points = chartPoints(90, { weight: 155, reps: 8, daysAgo: 1 }, [row(155, 10), row(165, 6), row(160, 9)]);
  assert.deepEqual(
    points.map((p) => [p.label, p.weight, p.reps]),
    [
      ['Yesterday', 155, 8],
      ['Today', 165, 6],
    ]
  );
});

test('last time outside the range is left out; nothing checked means no point for today', () => {
  assert.deepEqual(chartPoints(7, { weight: 200, reps: 5, daysAgo: 12 }, [row(210, 5)]).map((p) => p.label), ['Today']);
  assert.deepEqual(chartPoints(30, { weight: 200, reps: 5, daysAgo: 12 }, [row(210, 5, false)]).map((p) => p.label), ['12d ago']);
});

test('checking off a set moves today\'s point: bar and reps together', () => {
  const rows = [row(155, 8), row(175, 4, false)];
  assert.deepEqual(chartPoints(30, undefined, rows).map((p) => [p.weight, p.reps]), [[155, 8]]);
  rows[1] = row(175, 4);
  assert.deepEqual(chartPoints(30, undefined, rows).map((p) => [p.weight, p.reps]), [[175, 4]]);
});

test('sessions count last time in the range and today once a set is checked', () => {
  const last = { weight: 155, reps: 8, daysAgo: 5 };
  assert.equal(sessionCount(7, last, [row(160, 8)]), 2);
  assert.equal(sessionCount(1, last, [row(160, 8)]), 1);
  assert.equal(sessionCount(7, last, [row(160, 8, false)]), 1);
  assert.equal(sessionCount(1, undefined, []), 0);
});

test('bodyweight only when every point has no weight', () => {
  assert.equal(isBodyweight(chartPoints(30, { weight: 0, reps: 15, daysAgo: 1 }, [row(0, 12)])), true);
  assert.equal(isBodyweight(chartPoints(30, { weight: 0, reps: 15, daysAgo: 1 }, [row(20, 10)])), false);
  assert.equal(isBodyweight([]), false);
});
