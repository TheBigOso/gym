/**
 * What the Leaderboard and the Weight class sheet remember while the app is open (GYM-68, GYM-71, GYM-152, GYM-191).
 * Reset on reload, like the rest of the stand-in. The server replaces the saved parts:
 * the three privacy switches (GYM-46, GYM-66, shared with Profile), the starred classes (GYM-71.1)
 * and the opening sort setting (GYM-191).
 */

import { useSyncExternalStore } from 'react';

import { openingRange, type Choices, type MyPrivacy, type SortColumn } from './data';

/**
 * STAND-IN for the Settings choice "Leaderboard opens sorted by" (GYM-191). Weight moved until the person changes it.
 * Settings is not built yet, so nothing changes it.
 */
export const openingSort: SortColumn = 'moved';

export type LeaderboardState = Choices &
  MyPrivacy & {
    /** Exercises added from the Pick an exercise sheet, kept as Compare on buttons while the app is open. */
    added: string[];
    /** Weight classes starred on 7a. Only a saved marker; never changes the ranks (GYM-152). */
    starredClasses: number[];
    /** The class chooser under the weight class box is open. */
    chooserOpen: boolean;
    /** The person came from a finished workout (GYM-78, GYM-145): Back to Stats, Finish, Ask the AI coach, Done. */
    afterWorkout: boolean;
  };

let current: LeaderboardState = {
  scope: 'friends',
  ageGroup: 'all',
  exercise: 'all',
  rangeIndex: openingRange,
  classes: [],
  sort: openingSort,
  direction: 'desc',
  // Sharing is off until the person turns it on (privacy first).
  world: false,
  inClasses: false,
  showRatio: false,
  added: [],
  starredClasses: [],
  chooserOpen: false,
  afterWorkout: false,
};

const listeners = new Set<() => void>();

export function setLeaderboard(change: Partial<LeaderboardState>) {
  current = { ...current, ...change };
  listeners.forEach((listener) => listener());
}

export function getLeaderboard(): LeaderboardState {
  return current;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useLeaderboard(): LeaderboardState {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => current
  );
}

/** Tapping a column heading: sort by it, or flip the order when it is already in use (GYM-191). */
export function tapHeading(column: SortColumn) {
  // On All exercises the list is always sorted by weight moved (GYM-191), so that is the sort in use there.
  const inUse: SortColumn = current.exercise === 'all' ? 'moved' : current.sort;
  if (inUse === column) setLeaderboard({ sort: column, direction: current.direction === 'desc' ? 'asc' : 'desc' });
  else setLeaderboard({ sort: column, direction: 'desc' });
}

/** A picked exercise becomes a Compare on button and is selected (GYM-132). */
export function compareOn(id: string, starred: string[]) {
  const added = id === 'all' || starred.includes(id) || current.added.includes(id) ? current.added : [...current.added, id];
  setLeaderboard({ exercise: id, added });
}

export function toggledNumber(list: number[], value: number): number[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value].sort((a, b) => a - b);
}
