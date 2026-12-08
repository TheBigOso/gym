/**
 * Workout settings (screen 11): the saved goal and style, and the picks on the screen before they are saved
 * (GYM-180, GYM-181, GYM-182, GYM-183, GYM-195).
 *
 * Stand-in: there is no server yet, so "saving" writes this record and counts the writes.
 * The workout_settings update call (GYM-38.3) replaces `writeSettings`. Reset on reload, like the rest of the stand-in.
 * On the web a test build can make every write fail with ?settingsFail=1, to show the "not saved" path.
 */

import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

import { setSession } from '@/state/session';
import { getTodayWorkout, setTodayWorkout } from '@/state/today-workout';

import { defaultGoal, defaultStyle, goalFor, standardFor, styleFor, type GoalKey, type StyleKey } from './options';

export type WorkoutSettings = {
  /** What is saved. */
  goal: GoalKey;
  style: StyleKey;
  /** What is picked on the screen right now. Kept until it is saved, so no way of leaving drops it. */
  draftGoal: GoalKey;
  draftStyle: StyleKey;
  /** A write failed and the picks above are still waiting to be saved. */
  unsaved: boolean;
  /** How many writes reached the stand-in server. A test reads it to prove one write per save. */
  writes: number;
  /** The last short message, for the screen the person lands on (GYM-98, GYM-181, GYM-182). */
  note: string;
  /**
   * Where the "Workout settings saved." note shows after Save sends the person back (Profile or the Menu):
   * that screen's path, '*' for whichever of the two comes next, '' for none. Home shows it on its own card.
   */
  noteFor: string;
  /** Test only: every write fails, as with no signal. */
  failWrites: boolean;
};

const testBuild = __DEV__ || process.env.EXPO_PUBLIC_TEST_BUILD === '1';

function starting(): WorkoutSettings {
  const settings: WorkoutSettings = {
    goal: defaultGoal,
    style: defaultStyle,
    draftGoal: defaultGoal,
    draftStyle: defaultStyle,
    unsaved: false,
    writes: 0,
    note: '',
    noteFor: '',
    failWrites: false,
  };
  if (testBuild && Platform.OS === 'web' && typeof window !== 'undefined') {
    const query = new URLSearchParams(window.location.search);
    if (query.get('settingsFail') === '1') settings.failWrites = true;
  }
  return settings;
}

let current: WorkoutSettings = starting();
const listeners = new Set<() => void>();

function set(change: Partial<WorkoutSettings>) {
  current = { ...current, ...change };
  listeners.forEach((listener) => listener());
}

export function getWorkoutSettings(): WorkoutSettings {
  return current;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useWorkoutSettings(): WorkoutSettings {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => current
  );
}

/** Save sends the person back to `path`: the saved note waits for that screen (see `noteFor`). */
export function setNoteFor(path: string) {
  if (current.noteFor !== path) set({ noteFor: path });
}

export function pickGoal(goal: GoalKey) {
  set({ draftGoal: goal });
}

export function pickStyle(style: StyleKey) {
  set({ draftStyle: style });
}

/** The screen opens on what is saved, unless an earlier write failed and its picks are still waiting. */
export function startEditing() {
  if (current.unsaved) return;
  set({ draftGoal: current.goal, draftStyle: current.style });
}

export function hasChanges(settings: WorkoutSettings = current): boolean {
  return settings.unsaved || settings.draftGoal !== settings.goal || settings.draftStyle !== settings.style;
}

export const fromNowOn = 'Your workouts are set up this way from now on.';
export const savedMessage = 'Workout settings saved.';
export const notSavedMessage = 'Not saved: no connection. Your picks are kept. Tap Save to try again.';

/**
 * Saves the picked goal and style once (Save, Back or any other way of leaving, GYM-181).
 * Returns false when the write failed; the picks stay.
 * With nothing changed it writes nothing and returns true.
 */
export function saveWorkoutSettings(how: 'save' | 'leave'): boolean {
  if (!hasChanges()) {
    if (how === 'save') {
      set({ note: savedMessage });
      setSession({ todayMessage: savedMessage });
    }
    return true;
  }
  if (!writeSettings(current.draftGoal, current.draftStyle)) {
    set({ unsaved: true, note: notSavedMessage });
    return false;
  }
  const styleChanged = current.draftStyle !== current.style;
  const note = how === 'save' ? `${savedMessage} ${fromNowOn}` : fromNowOn;
  set({ goal: current.draftGoal, style: current.draftStyle, unsaved: false, writes: current.writes + 1, note });
  // The goal is the focus tag on Home, the account chip and the menu (GYM-195).
  // The short message shows on Home, the screen under every other one (GYM-181, GYM-182).
  setSession({ goal: goalFor(current.goal).inline, todayMessage: note });
  // A style with its own numbers fills the standard sets and reps (GYM-183). Saving the same style again
  // leaves a standard the person changed by hand alone.
  if (styleChanged) setTodayWorkout(standardFor(current.style));
  return true;
}

/** Stand-in for the workout_settings update call (GYM-38.3). */
function writeSettings(goal: GoalKey, style: StyleKey): boolean {
  if (current.failWrites) return false;
  // Checks the values are ones the server would accept: one goal of five, one style of six.
  return goalFor(goal).key === goal && styleFor(style).key === style;
}

// Test builds only: lets the check script read what was saved and how many writes were made.
if (testBuild && Platform.OS === 'web' && typeof window !== 'undefined') {
  (window as unknown as { __workoutSettings: () => object }).__workoutSettings = () => {
    const { standardSets, standardReps } = getTodayWorkout();
    return { ...current, standardSets, standardReps };
  };
}
