/**
 * What Stats (screen 6) remembers while the app is open (GYM-65, GYM-76, GYM-139, GYM-140, GYM-141):
 * the "Show stats for" choice, the time range stop, the note and Share switch being filled in,
 * what Done saved, and which workouts were saved with Save as a workout.
 * Reset on reload, like the rest of the stand-in. The server (GYM-73, GYM-139, GYM-140, GYM-141) replaces it.
 */

import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

import { getTodayWorkout, setTodayWorkout, type FinishedWorkout } from '@/state/today-workout';

export type FinishNote = { note: string; share: boolean };

export type StatsState = {
  /** "total" or an exercise id (GYM-65). Falls back to "total" when the workout shown has no such exercise. */
  view: string;
  /** Index into rangeStops. Opens on 1 day (GYM-65). */
  range: number;
  /** The note and Share switch being filled in, for the workout with this key (GYM-76). */
  draftFor: string;
  draftNote: string;
  draftShare: boolean;
  /** What Done saved, by workout key. Private: never sent to friends (GYM-140). */
  saved: Record<string, FinishNote>;
  /** Workouts saved with Save as a workout, by workout key, with the name they were saved as (GYM-141). */
  savedAs: Record<string, string>;
  /** Workouts whose finish-up was closed with Done. Coming back to Stats shows them without the finish-up card. */
  closed: string[];
};

let current: StatsState = {
  view: 'total',
  range: 0,
  draftFor: '',
  draftNote: '',
  draftShare: false,
  saved: {},
  savedAs: {},
  closed: [],
};

const listeners = new Set<() => void>();

export function setStats(change: Partial<StatsState>) {
  current = { ...current, ...change };
  listeners.forEach((listener) => listener());
}

export function getStats(): StatsState {
  return current;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useStats(): StatsState {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => current
  );
}

/**
 * Test-only stand-in: a test build can start with a workout finished today, without going through
 * the Workout screen. ?finished=some leaves two sets unchecked, ?finished=all has every set checked.
 * Add &from=finish to open Stats the way Finish does.
 */
const testBuild = __DEV__ || process.env.EXPO_PUBLIC_TEST_BUILD === '1';

function standInFinished(allDone: boolean): FinishedWorkout {
  const now = Date.now();
  const row = (weight: number, reps: number, done = true, half = false) => ({ weight, reps, done, ...(half ? { half: true } : {}) });
  return {
    name: '',
    groups: ['Chest', 'Arms'],
    finishedAt: now,
    exercises: [
      { id: 'barbell-bench-press', name: 'Barbell Bench Press', sets: [row(155, 8), row(160, 8), row(165, 6), row(165, 6), row(135, 10, true, true)] },
      { id: 'push-up', name: 'Push-up', sets: [row(0, 15), row(0, 15), row(0, 12)] },
      { id: 'dumbbell-bench-press', name: 'Dumbbell Bench Press', sets: [row(55, 10), row(55, 10, allDone), row(55, 10, allDone)] },
    ],
  };
}

if (testBuild && Platform.OS === 'web' && typeof window !== 'undefined') {
  const finished = new URLSearchParams(window.location.search).get('finished');
  if ((finished === 'some' || finished === 'all') && getTodayWorkout().finished.length === 0) {
    setTodayWorkout({ finished: [standInFinished(finished === 'all')] });
  }
}
