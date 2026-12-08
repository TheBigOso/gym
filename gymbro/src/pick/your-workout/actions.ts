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

/** "Set today's exercises to my standard": sets and reps on every picked exercise, weights untouched. */
export function setTodayToStandard(picks: string[], history: HistoryEntry[]) {
  const workout = getTodayWorkout();
  const sets = { ...workout.sets };
  // From the Workout screen's gear, sets already checked off keep their numbers.
  for (const id of picks) {
    sets[id] = toStandard(rowsFor(id, history), workout.standardSets, workout.standardReps).map((row, at) => {
      const before = workout.sets[id]?.[at];
      return before?.done ? before : row;
    });
  }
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
