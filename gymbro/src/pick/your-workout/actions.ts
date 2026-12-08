/**
 * What the buttons of Your workout do to today's workout (GYM-90, GYM-89, GYM-92).
 * Every number is written to src/state/today-workout.ts; nothing is copied.
 */

import type { HistoryEntry } from '@/home/history';
import { open } from '@/shell/navigate';
import { screens } from '@/shell/routes';
import { setSession } from '@/state/session';
import { getTodayWorkout, setTodayWorkout, setsFor, type PlannedSet, type TodayWorkout } from '@/state/today-workout';

import { lastTimeFor, resize, toStandard } from './numbers';
import { getView, setView } from './store';

/**
 * One exercise's sets as they show now: set already, or its starting sets. A screen passes the `workout` it got
 * from useTodayWorkout, so the React Compiler sees the record as an input and does not keep an old answer.
 */
export function rowsFor(id: string, history: HistoryEntry[], workout: TodayWorkout = getTodayWorkout()): PlannedSet[] {
  return setsFor(id, lastTimeFor(history, id, workout.units), workout);
}

function writeRows(id: string, rows: PlannedSet[]) {
  const workout = getTodayWorkout();
  setTodayWorkout({ sets: { ...workout.sets, [id]: rows } });
}

/** One fewer set, one more set, or a typed count. A removed set returns with its numbers. */
export function changeCount(id: string, count: number, history: HistoryEntry[]) {
  const view = getView();
  const result = resize(rowsFor(id, history), count, view.stash[id] ?? []);
  setView({
    stash: { ...view.stash, [id]: result.stash },
    // An editor on a row that is gone closes.
    openSet: view.openSet && view.openSet.id === id && view.openSet.index >= result.rows.length ? null : view.openSet,
  });
  writeRows(id, result.rows);
}

/** Changes one set only. */
export function changeSet(id: string, index: number, change: Partial<Pick<PlannedSet, 'weight' | 'reps'>>, history: HistoryEntry[]) {
  const rows = rowsFor(id, history).map((row, at) => (at === index ? { ...row, ...change } : row));
  writeRows(id, rows);
}

/** One exercise's rows set to the standard sets and reps, keeping every checked set as it is. */
export function standardKeepingChecked(rows: PlannedSet[], standardSets: number, reps: number): PlannedSet[] {
  const checked = rows.filter((row) => row.done);
  if (checked.length === 0) return toStandard(rows, standardSets, reps);
  const left = standardSets - checked.length;
  if (left <= 0) return checked;
  const unchecked = rows.filter((row) => !row.done);
  const base = unchecked.length > 0 ? unchecked : [{ ...checked[checked.length - 1], done: false, half: undefined }];
  return [...checked, ...toStandard(base, left, reps).map((row) => ({ ...row, done: false }))];
}

/** "Set today's exercises to my standard": sets and reps on every picked exercise, weights untouched. */
export function setTodayToStandard(picks: string[], history: HistoryEntry[]) {
  const workout = getTodayWorkout();
  const sets = { ...workout.sets };
  // Checked sets (from the Workout screen's gear) are never changed or removed (wire diagram): they stay first,
  // and only the unchecked ones follow the standard, so the total is the standard or the checked count if higher.
  for (const id of picks) sets[id] = standardKeepingChecked(rowsFor(id, history), workout.standardSets, workout.standardReps);
  setTodayWorkout({ sets });
  setView({ openSet: null, stash: {} });
}

/**
 * Start workout (GYM-92, GYM-88): a workout in progress with exactly these sets, every set unchecked,
 * open on the first exercise of the Workout screen.
 */
export function startWorkout(picks: string[], history: HistoryEntry[]) {
  if (picks.length === 0) return;
  const sets: Record<string, PlannedSet[]> = { ...getTodayWorkout().sets };
  for (const id of picks) sets[id] = rowsFor(id, history).map((row) => ({ ...row, done: false }));
  setTodayWorkout({ sets, startedAt: Date.now(), currentExercise: picks[0] });
  setSession({ workoutInProgress: true });
  setView({ openSet: null, panelOpen: false });
  open(screens.workout.path);
}
