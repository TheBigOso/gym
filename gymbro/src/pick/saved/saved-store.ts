/**
 * Saved workouts on Pick exercises (GYM-81.4, GYM-125, GYM-126, GYM-127, GYM-128, GYM-177, GYM-192).
 * STAND-IN: two saved workouts and an empty AI coach row. The server (saved_workouts and
 * saved_workout_exercises, GYM-192) replaces this store; its shape follows what Save as a workout stores.
 * On the web a test can set the starting values in the address:
 * ?saved=0 is a person with nothing saved, ?coach=1 fills the AI coach row with a stand-in.
 */

import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

import { setPicked } from '@/pick/picks';
import { setSession, type Session } from '@/state/session';
import { getTodayWorkout, setTodayWorkout, type PlannedSet } from '@/state/today-workout';

export type SavedExercise = { id: string; sets: PlannedSet[] };

export type SavedWorkout = {
  id: string;
  /** Empty when the person gave no name: the row then shows its muscle groups and date. */
  name: string;
  groups: string[];
  /** The day it was saved, as YYYY-MM-DD. */
  savedOn: string;
  /** The unit its weights were saved in. Loading converts them to today's unit. */
  units: 'lb' | 'kg';
  exercises: SavedExercise[];
};

export type SavedStore = {
  saved: SavedWorkout[];
  /** The one workout accepted from the AI coach (GYM-177). Null when there is none. Stream 9 fills it. */
  coachWorkout: SavedWorkout | null;
  /** A Replace or Remove question is open on the list. Pick exercises hides its Next bar meanwhile. */
  asking: boolean;
  /** Removed workouts, newest first. Kept for Recently removed (GYM-201), which is not built yet. */
  removed: { workout: SavedWorkout; removedAt: number }[];
};

function sets(count: number, reps: number, weight: number): PlannedSet[] {
  return Array.from({ length: count }, () => ({ weight, reps, done: false }));
}

/** STAND-IN saved workouts. Each keeps the unit its weights were saved in. */
const standInSaved: SavedWorkout[] = [
  {
    id: 'saved-push-day',
    name: 'Push day',
    groups: ['Chest', 'Shoulders', 'Arms'],
    savedOn: '2026-12-01',
    units: 'lb',
    exercises: [
      { id: 'barbell-bench-press', sets: sets(4, 8, 155) },
      { id: 'dumbbell-bench-press', sets: sets(3, 10, 55) },
      { id: 'dumbbell-lateral-raise', sets: sets(3, 12, 20) },
      { id: 'dumbbell-hammer-curl', sets: sets(3, 10, 30) },
    ],
  },
  {
    id: 'saved-back-legs',
    name: '',
    groups: ['Back', 'Legs', 'Glutes'],
    savedOn: '2026-12-03',
    units: 'lb',
    exercises: [
      { id: 'pull-up', sets: sets(3, 8, 0) },
      { id: 'barbell-full-squat', sets: sets(4, 6, 200) },
      { id: 'barbell-deadlift', sets: sets(3, 5, 245) },
    ],
  },
];

/** STAND-IN AI coach workout, used only when a test asks for it with ?coach=1. */
export const standInCoachWorkout: SavedWorkout = {
  id: 'coach',
  name: 'Upper body from your coach',
  groups: ['Chest', 'Back', 'Core'],
  savedOn: '2026-12-06',
  units: 'kg',
  exercises: [
    { id: 'push-up', sets: sets(3, 15, 0) },
    { id: 'pull-up', sets: sets(3, 6, 0) },
    { id: 'front-plank', sets: sets(3, 1, 0) },
  ],
};

function starting(): SavedStore {
  const store: SavedStore = { saved: standInSaved, coachWorkout: null, asking: false, removed: [] };
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const query = new URLSearchParams(window.location.search);
    if (query.get('saved') === '0') store.saved = [];
    if (query.get('coach') === '1') store.coachWorkout = standInCoachWorkout;
  }
  return store;
}

let current: SavedStore = starting();
const listeners = new Set<() => void>();

function update(change: Partial<SavedStore>) {
  current = { ...current, ...change };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useSaved(): SavedStore {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => current
  );
}

export function getSaved(): SavedStore {
  return current;
}

export function setSavedAsking(asking: boolean) {
  if (current.asking !== asking) update({ asking });
}

const kgPerLb = 0.45359237;

/** A weight from one unit in another, to one decimal place. */
export function convertWeight(weight: number, from: 'lb' | 'kg', to: 'lb' | 'kg'): number {
  if (from === to || weight === 0) return weight;
  const value = from === 'lb' ? weight * kgPerLb : weight / kgPerLb;
  return Math.round(value * 10) / 10;
}

/** Accepting a coach workout replaces the one before it; null removes the row (GYM-177). */
export function setCoachWorkout(workout: SavedWorkout | null) {
  update({ coachWorkout: workout ? { ...workout, id: 'coach' } : null });
}

/** Removes a saved workout or the coach row. Never touches today's picks (GYM-127). */
export function removeSaved(id: string) {
  const workout = id === 'coach' ? current.coachWorkout : current.saved.find((item) => item.id === id);
  if (!workout) return;
  update({
    saved: current.saved.filter((item) => item.id !== id),
    coachWorkout: id === 'coach' ? null : current.coachWorkout,
    removed: [{ workout, removedAt: Date.now() }, ...current.removed],
  });
}

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "3 Dec", worked out from the text so the server and the browser always agree. */
export function dayText(savedOn: string): string {
  const [, month, day] = savedOn.split('-').map(Number);
  return `${day} ${months[month - 1] ?? ''}`.trim();
}

/** The row's title: the name, or its muscle groups and date when unnamed (GYM-51, GYM-192). */
export function savedTitle(workout: SavedWorkout): string {
  if (workout.name.trim()) return workout.name.trim();
  return `${workout.groups.join(', ')}, ${dayText(workout.savedOn)}`;
}

export type LoadResult = 'blocked' | 'ask' | 'loaded';

/**
 * Loads a saved workout as today's workout (GYM-125, GYM-126): blocked while a workout is in progress,
 * asks first when exercises are already picked (unless `replace`), else replaces today's picks, their sets
 * and today's muscle groups with the saved ones and opens Your workout. The saved workout is not changed.
 */
export function loadSaved(workout: SavedWorkout, session: Pick<Session, 'workoutInProgress' | 'pickedExercises'>, replace = false): LoadResult {
  if (session.workoutInProgress) return 'blocked';
  if (session.pickedExercises.length > 0 && !replace) return 'ask';
  const ids = workout.exercises.map((exercise) => exercise.id);
  const loaded: Record<string, PlannedSet[]> = {};
  const units = getTodayWorkout().units;
  for (const exercise of workout.exercises) {
    loaded[exercise.id] = exercise.sets.map((set) => ({ ...set, weight: convertWeight(set.weight, workout.units, units), done: false }));
  }
  setTodayWorkout({ name: workout.name.trim(), sets: loaded, currentExercise: '' });
  setPicked(ids);
  setSession({ selectedGroups: [...workout.groups], pickStep: 'workout', searchText: '' });
  return 'loaded';
}
