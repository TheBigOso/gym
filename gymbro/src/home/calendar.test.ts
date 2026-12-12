/// <reference types="node" />
/**
 * Node unit test for home/calendar.ts (GYM-272): weeks start on Monday, days are local dates, paging, titles, the
 * month grid and the lines under a day. Run with scripts/check-calendar.py, which runs it 10 times in several time
 * zones (GYM-100).
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  addDays,
  canPlan,
  weekOffsetOf,
  fullDay,
  lastTwoDays,
  recentDayName,
  togglePlanned,
  addMonths,
  byDay,
  countOn,
  dayKeyAt,
  daysFrom,
  earliestOffset,
  isDayKey,
  lastOfMonth,
  longDay,
  longestGap,
  monthGrid,
  monthTitle,
  movedBy,
  movedText,
  newestTrained,
  rangeText,
  setsLine,
  weekCountText,
  weekDays,
  weekdayHeads,
  weekStart,
  weekStartFor,
  weekTitle,
} from './calendar';

const today = '2026-12-11'; // a Friday

test('weeks start on Monday', () => {
  assert.deepEqual(weekdayHeads(), ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']);
  assert.equal(weekStart('2026-12-11'), '2026-12-07');
  assert.equal(weekStart('2026-12-07'), '2026-12-07'); // a Monday is its own week start
  assert.equal(weekStart('2026-12-13'), '2026-12-07'); // a Sunday belongs to the week before it
  assert.equal(weekStart('2026-12-14'), '2026-12-14');
  assert.deepEqual(weekDays('2026-12-07'), ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13']);
});

test('a week crossing a month and a year', () => {
  assert.equal(weekStart('2026-12-01'), '2026-11-30');
  assert.equal(weekStart('2027-01-01'), '2026-12-28');
  assert.deepEqual(weekDays('2026-12-28'), ['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03']);
  assert.equal(rangeText('2026-11-30', '2026-12-06'), 'Nov 30 to Dec 6');
  assert.equal(rangeText('2026-12-28', '2027-01-03'), 'Dec 28, 2026 to Jan 3, 2027');
  assert.equal(addDays('2024-02-28', 1), '2024-02-29'); // leap year
  assert.equal(addDays('2025-02-28', 1), '2025-03-01');
});

test('paging: one week at a time, and the title of each week', () => {
  assert.equal(weekStartFor(today, 0), '2026-12-07');
  assert.equal(weekStartFor(today, -1), '2026-11-30');
  assert.equal(weekStartFor(today, -2), '2026-11-23');
  assert.equal(weekTitle(today, 0), 'This week');
  assert.equal(weekTitle(today, -1), 'Last week');
  assert.equal(weekTitle(today, -2), 'Nov 23 to 29');
  assert.equal(weekTitle(today, -3), 'Nov 16 to 22');
  assert.equal(weekTitle('2027-01-12', -2), 'Dec 28, 2026 to Jan 3, 2027');
});

test('a workout just before and just after local midnight lands on its own local day', () => {
  // Built from the local clock of whatever zone this test runs in.
  const before = new Date(2026, 11, 9, 23, 59, 30).getTime();
  const after = new Date(2026, 11, 10, 0, 0, 30).getTime();
  assert.equal(dayKeyAt(before), '2026-12-09');
  assert.equal(dayKeyAt(after), '2026-12-10');
});

test('a time zone change: the same moment is the local date of where the person is', () => {
  const moment = Date.UTC(2026, 11, 10, 6, 30); // 06:30 UTC on Dec 10
  assert.equal(dayKeyAt(moment, -8 * 60), '2026-12-09'); // 22:30 in Los Angeles
  assert.equal(dayKeyAt(moment, 0), '2026-12-10');
  assert.equal(dayKeyAt(moment, 13 * 60), '2026-12-10'); // 19:30 in Auckland
  assert.equal(dayKeyAt(Date.UTC(2026, 11, 10, 11, 30), 13 * 60), '2026-12-11'); // past midnight in Auckland
});

test('days are counted on dates, so a daylight saving change never skips or repeats a day', () => {
  assert.equal(addDays('2026-03-07', 1), '2026-03-08');
  assert.equal(addDays('2026-03-08', 1), '2026-03-09');
  assert.equal(addDays('2026-11-01', 1), '2026-11-02');
  assert.equal(daysFrom('2026-03-01', '2026-04-01'), 31);
  assert.equal(daysFrom('2026-10-25', '2026-11-08'), 14);
  // Local noon on every day of a year walks one date at a time, through both changes, in any zone.
  let key = '2026-01-01';
  for (let day = 0; day < 365; day += 1) {
    const noon = new Date(2026, 0, 1 + day, 12).getTime();
    assert.equal(dayKeyAt(noon), key);
    key = addDays(key, 1);
  }
});

test('dots: only days with a finished workout, two on one day is one day with both listed, no duplicates after sync', () => {
  const items = [
    { key: 'a', day: '2026-12-09' },
    { key: 'b', day: '2026-12-09' },
    { key: 'c', day: '2026-12-07' },
    { key: 'a', day: '2026-12-09' }, // the same workout read again after sync
  ];
  const days = byDay(items);
  const week = weekDays('2026-12-07');
  assert.deepEqual(week.filter((key) => days.has(key)), ['2026-12-07', '2026-12-09']);
  assert.equal(days.get('2026-12-09')?.length, 2);
  assert.equal(countOn(days, week), 3);
  assert.equal(newestTrained(days, week, today), '2026-12-09');
});

test('a brand new person: no history, no marks, no error', () => {
  const days = byDay([]);
  const week = weekDays(weekStartFor(today, 0));
  assert.equal(countOn(days, week), 0);
  assert.equal(newestTrained(days, week, today), null);
  assert.equal(earliestOffset(days, today), -1);
  assert.equal(weekCountText(0, 0), 'No workouts this week');
  assert.equal(longestGap(days, week, today), 5);
});

test('paging back stops at the week of the oldest workout (at least last week)', () => {
  assert.equal(earliestOffset(byDay([{ day: '2026-12-08' }]), today), -1);
  assert.equal(earliestOffset(byDay([{ day: '2026-11-30' }]), today), -1);
  assert.equal(earliestOffset(byDay([{ day: '2026-11-29' }]), today), -2);
  assert.equal(earliestOffset(byDay([{ day: '2026-12-10' }, { day: '2025-12-31' }]), today), -49);
});

test('the line under the week', () => {
  assert.equal(weekCountText(1, 0), '1 workout this week');
  assert.equal(weekCountText(2, 0), '2 workouts this week');
  assert.equal(weekCountText(3, -1), '3 workouts last week');
  assert.equal(weekCountText(0, -4), 'No workouts that week');
});

test('the month grid starts on Monday and leaves other months blank', () => {
  const grid = monthGrid(2026, 11); // December 2026 starts on a Tuesday
  assert.equal(grid.length, 5);
  assert.deepEqual(grid[0], [null, '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']);
  assert.deepEqual(grid[4], ['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', null, null, null]);
  assert.equal(grid.flat().filter(Boolean).length, 31);
  assert.equal(monthGrid(2021, 1).length, 4); // February 2021 starts on a Monday and fills four rows exactly
  assert.equal(monthGrid(2026, 2).length, 6); // March 2026 starts on a Sunday and needs six rows
  assert.equal(lastOfMonth(2028, 1), '2028-02-29');
  assert.equal(monthTitle(2026, 11), 'December 2026');
  assert.deepEqual(addMonths(2026, 11, 1), { year: 2027, month: 0 });
  assert.deepEqual(addMonths(2026, 0, -1), { year: 2025, month: 11 });
  assert.deepEqual(addMonths(2026, 5, -18), { year: 2024, month: 11 });
});

test('the longest gap counts days in a row with no workout, up to today only', () => {
  const days = byDay(['2026-12-01', '2026-12-03', '2026-12-05', '2026-12-07', '2026-12-09'].map((day) => ({ day })));
  const month = Array.from({ length: 31 }, (_, index) => addDays('2026-12-01', index));
  assert.equal(longestGap(days, month, today), 2); // Dec 10 and 11; the days after today do not count
});

test('the heading of a day, with the year only when it is not this year', () => {
  assert.equal(longDay('2026-12-09', today), 'Wednesday, Dec 9');
  assert.equal(longDay('2025-12-31', today), 'Wednesday, Dec 31, 2025');
  assert.equal(isDayKey('2026-12-09'), true);
  assert.equal(isDayKey('2026-02-30'), false);
  assert.equal(isDayKey('next week'), false);
});

test('the line under each exercise and weight moved', () => {
  const row = (weight: number, reps: number, done = true, half = false) => ({ weight, reps, done, half });
  assert.equal(setsLine([row(245, 5), row(245, 5), row(245, 5)], 'lb'), '3 x 5 · 245 lb');
  assert.equal(setsLine([row(0, 8), row(0, 8), row(0, 8)], 'lb'), '3 x 8 · bodyweight');
  assert.equal(setsLine([row(155, 8), row(165, 6), row(160, 8), row(135, 10, false)], 'lb'), '3 sets · top 165 lb x 6');
  assert.equal(setsLine([row(100, 5), row(100, 5, true, true)], 'kg'), '1.5 x 5 · 100 kg');
  assert.equal(setsLine([row(100, 5, false)], 'kg'), 'No sets checked');
  assert.equal(movedBy([row(245, 5), row(245, 5), row(100, 10, false)]), 2450);
  assert.equal(movedText(8430, 'lb'), '8,430 lb moved');
});

test('the day title, the last two days and planning future days (GYM-280)', () => {
  assert.equal(fullDay('2026-12-11'), 'Friday, December 11');
  assert.equal(fullDay('2025-12-31', '2026-01-02'), 'Wednesday, December 31, 2025');
  assert.deepEqual(lastTwoDays('2026-12-11'), ['2026-12-10', '2026-12-09']);
  // Across a month, a year and a Monday (the week strip starts Monday, the last two days still show).
  assert.deepEqual(lastTwoDays('2026-03-01'), ['2026-02-28', '2026-02-27']);
  assert.deepEqual(lastTwoDays('2027-01-01'), ['2026-12-31', '2026-12-30']);
  assert.deepEqual(lastTwoDays('2026-12-14'), ['2026-12-13', '2026-12-12']);
  assert.equal(recentDayName('2026-12-10', '2026-12-11'), 'Yesterday');
  assert.equal(recentDayName('2026-12-09', '2026-12-11'), 'Wednesday');
  assert.equal(canPlan('2026-12-12', '2026-12-11'), true);
  assert.equal(canPlan('2026-12-13', '2026-12-11'), true);
  assert.equal(canPlan('2026-12-11', '2026-12-11'), true);
  assert.equal(canPlan('2026-12-10', '2026-12-11'), false);
  const order = ['Chest', 'Back', 'Shoulders', 'Arms', 'Legs', 'Glutes', 'Core'];
  assert.deepEqual(togglePlanned([], 'Shoulders', order), ['Shoulders']);
  assert.deepEqual(togglePlanned(['Shoulders'], 'Chest', order), ['Chest', 'Shoulders']);
  assert.deepEqual(togglePlanned(['Chest', 'Shoulders'], 'Chest', order), ['Shoulders']);
});

test('GYM-280: weeks ahead are named and counted from this week', () => {
  for (let run = 0; run < 10; run += 1) {
    assert.equal(weekOffsetOf('2026-12-11', '2026-12-11'), 0);
    assert.equal(weekOffsetOf('2026-12-13', '2026-12-11'), 0);
    assert.equal(weekOffsetOf('2026-12-14', '2026-12-11'), 1);
    assert.equal(weekOffsetOf('2026-12-06', '2026-12-11'), -1);
    assert.equal(weekOffsetOf('2026-12-09', '2026-12-11'), 0);
    assert.equal(weekOffsetOf('2027-01-01', '2026-12-31'), 0);
    assert.equal(weekTitle('2026-12-11', 1), 'Next week');
    assert.equal(weekCountText(0, 1), 'Tap a day to plan it');
    assert.equal(weekCountText(2, 0), '2 workouts this week');
  }
});
