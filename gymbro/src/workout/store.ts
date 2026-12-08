/**
 * The Workout screen's own state and actions (GYM-88, GYM-91, GYM-52, GYM-55).
 * The sets themselves live in src/state/today-workout.ts and the picks in the session; this file
 * only holds what belongs to this screen: removed sets waiting to come back, and the actions that
 * start and finish a workout. Reset on reload, like the rest of the stand-in.
 */

import { useSyncExternalStore } from 'react';

import { exerciseById } from '@/pick/library';
import { getTodayWorkout, setsFor, setTodayWorkout, type FinishedWorkout, type PlannedSet } from '@/state/today-workout';
import { setSession, type Session } from '@/state/session';

import { fromKg } from './sets';

type WorkoutScreenState = {
  /** Sets taken away with One fewer set, newest last, by exercise id (GYM-91). Plus brings the newest back. */
  removed: Record<string, PlannedSet[]>;
  /** Exercises swapped out of today's workout. Their checked sets still count when the workout is finished (Ryan, 2026-12-07). */
  swappedOut: string[];
};

let current: WorkoutScreenState = { removed: {}, swappedOut: [] };
const listeners = new Set<() => void>();

function set(change: Partial<WorkoutScreenState>) {
  current = { ...current, ...change };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useWorkoutScreenState(): WorkoutScreenState {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => current
  );
}

export function markSwappedOut(id: string) {
  if (!current.swappedOut.includes(id)) set({ swappedOut: [...current.swappedOut, id] });
}

export function pushRemoved(id: string, row: PlannedSet) {
  set({ removed: { ...current.removed, [id]: [...(current.removed[id] ?? []), row] } });
}

export function popRemoved(id: string): PlannedSet | undefined {
  const list = current.removed[id] ?? [];
  if (list.length === 0) return undefined;
  set({ removed: { ...current.removed, [id]: list.slice(0, -1) } });
  return list[list.length - 1];
}

/** Last time's numbers for an exercise, in the person's unit, from the stand-in history. */
export function lastTime(session: Session, id: string, units: 'lb' | 'kg') {
  const entry = session.history.find((item) => item.id === id);
  if (!entry) return undefined;
  return { sets: entry.sets, reps: entry.reps, weight: fromKg(entry.kg, units) };
}

export function exerciseName(id: string): string {
  return exerciseById(id)?.name ?? id.replace(/-/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
}

/** Saves one exercise's rows. */
export function saveRows(id: string, rows: PlannedSet[]) {
  const today = getTodayWorkout();
  setTodayWorkout({ sets: { ...today.sets, [id]: rows } });
}

/** Starts a workout in progress with every set unchecked (GYM-88). */
export function startWorkout() {
  const today = getTodayWorkout();
  const sets: Record<string, PlannedSet[]> = {};
  for (const [id, rows] of Object.entries(today.sets)) sets[id] = rows.map((row) => ({ ...row, done: false }));
  setTodayWorkout({ sets, startedAt: Date.now() });
  set({ removed: {}, swappedOut: [] });
  setSession({ workoutInProgress: true });
}

/**
 * Finish: the workout goes to the front of today's finished list for Stats, the flag goes off and the next
 * workout starts fresh (GYM-88). Removed sets are not counted (GYM-91). The caller opens /stats?from=finish.
 * This is the mirror of reopenWorkout (src/stats/actions.ts): every picked exercise is saved with all its
 * sets, in the order picked, so Stats can put them back.
 */
export function finishWorkout(session: Session): boolean {
  // Nothing to finish unless a workout is going: never saves an empty workout (validation, GYM-88).
  if (!session.workoutInProgress) return false;
  const today = getTodayWorkout();
  const exercises: FinishedWorkout['exercises'] = session.pickedExercises.map((id) => ({
    id,
    name: exerciseName(id),
    sets: setsFor(id, lastTime(session, id, today.units), today),
  }));
  // A swapped-out exercise adds only its checked sets, after today's picks.
  for (const id of current.swappedOut) {
    if (session.pickedExercises.includes(id)) continue;
    const done = (today.sets[id] ?? []).filter((row) => row.done);
    if (done.length > 0) exercises.push({ id, name: exerciseName(id), sets: done, swappedOut: true });
  }
  const groups = Array.from(new Set(exercises.map((item) => exerciseById(item.id)?.group).filter((g): g is string => Boolean(g))));
  setTodayWorkout({
    finished: [{ name: today.name, groups, finishedAt: Date.now(), ...(today.startedAt > 0 ? { startedAt: today.startedAt } : {}), exercises }, ...today.finished],
    sets: {},
    currentExercise: '',
    startedAt: 0,
  });
  set({ removed: {}, swappedOut: [] });
  setSession({ workoutInProgress: false });
  return true;
}

/** A typed set count forgets the sets waiting from One fewer set (Ryan, 2026-12-07). */
export function clearRemoved(id: string) {
  if (current.removed[id]?.length) set({ removed: { ...current.removed, [id]: [] } });
}
