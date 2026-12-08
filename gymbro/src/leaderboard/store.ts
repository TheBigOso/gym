/**
 * What the Leaderboard and the Weight class sheet remember while the app is open (GYM-68, GYM-71, GYM-152, GYM-191).
 * Reset on reload, like the rest of the stand-in. The server replaces the saved parts:
 * the starred classes (GYM-71.1)
 * and the opening sort setting (GYM-191).
 */

import { useSyncExternalStore } from 'react';

import { getProfile, setProfile, useProfile, type Profile } from '@/profile/store';

import { openingRange, type Choices, type MyPrivacy, type SortColumn } from './data';

/** The Settings choice "Leaderboard opens sorted by" (GYM-191), kept on Profile (@/profile/store), as a column here. */
export function openingSortFrom(setting: Profile['leaderboardSort']): SortColumn {
  return setting === 'ratio' ? 'ratio' : 'moved';
}

/**
 * The three privacy switches have one home, Profile's "What the world can see" (@/profile/store), so a change
 * on either screen shows on the other (joining pass).
 */
export function privacyFrom(profile: Profile): MyPrivacy {
  return { world: profile.world.world, inClasses: profile.world.weightClass, showRatio: profile.world.ratio };
}

export function useMyPrivacy(): MyPrivacy {
  return privacyFrom(useProfile());
}

export function setMyPrivacy(change: Partial<MyPrivacy>) {
  const world = { ...getProfile().world };
  if (change.world !== undefined) world.world = change.world;
  if (change.inClasses !== undefined) world.weightClass = change.inClasses;
  if (change.showRatio !== undefined) world.ratio = change.showRatio;
  setProfile({ world });
}

export type LeaderboardState = Choices & {
    /** The opening sort setting last put in place, so a change on Profile takes effect the next time the Leaderboard opens. */
    appliedOpeningSort: SortColumn;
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
  sort: openingSortFrom(getProfile().leaderboardSort),
  appliedOpeningSort: openingSortFrom(getProfile().leaderboardSort),
  direction: 'desc',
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

/** When the Leaderboard opens: the opening sort from Profile, if it changed since it was last put in place. */
export function applyOpeningSort() {
  const wanted = openingSortFrom(getProfile().leaderboardSort);
  if (wanted !== current.appliedOpeningSort) setLeaderboard({ sort: wanted, direction: 'desc', appliedOpeningSort: wanted });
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
