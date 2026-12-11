/**
 * The finish path's own sums (GYM-253): the records a finished workout set, how many planned sets were left
 * unchecked, and whether anything was logged at all. Plain functions with type-only imports, so the screen and the
 * cards stay small and scripts/check-stats-server.py can run src/stats/finish.test.ts with node.
 *
 * STAND-IN records: worked out on the device from the workouts it holds (today's finished ones and the
 * history). A server build already says which records a checked set beats (src/workout/records.ts, GYM-226);
 * when Stats reads set_records too, this list should come from there.
 */

import type { StatsSet, StatsWorkout } from './data';

export type FinishRecord = { id: string; name: string; now: string; before: string };

/** The heaviest set, more reps winning a tie (the same order as topSet in ./data). */
function heaviest(sets: StatsSet[]): StatsSet | null {
  return sets.reduce<StatsSet | null>((best, set) => (!best || set.weight > best.weight || (set.weight === best.weight && set.reps > best.reps) ? set : best), null);
}

/** True when `workout` was done before `shown`: an earlier day, or earlier today. */
function isEarlier(workout: StatsWorkout, shown: StatsWorkout): boolean {
  if (workout.key === shown.key) return false;
  if (workout.daysAgo !== shown.daysAgo) return workout.daysAgo > shown.daysAgo;
  return !!workout.today && !!shown.today && workout.today.finishedAt < shown.today.finishedAt;
}

/**
 * The exercises whose heaviest checked set beats every earlier workout's ("New best: Close-grip press, 60 lb × 10,
 * best before 55 lb × 10"). A first time is not a record; bodyweight-only sets are not records. `format` writes a
 * set the way Stats does (setText in ./data).
 */
export function recordsIn(shown: StatsWorkout, workouts: StatsWorkout[], format: (set: StatsSet) => string): FinishRecord[] {
  const earlier = workouts.filter((workout) => isEarlier(workout, shown));
  const records: FinishRecord[] = [];
  for (const exercise of shown.exercises) {
    const now = heaviest(exercise.sets.filter((set) => set.done));
    if (!now || now.weight <= 0) continue;
    const before = heaviest(earlier.flatMap((workout) => workout.exercises.filter((item) => item.id === exercise.id).flatMap((item) => item.sets.filter((set) => set.done))));
    if (!before) continue;
    if (now.weight > before.weight || (now.weight === before.weight && now.reps > before.reps)) {
      records.push({ id: exercise.id, name: exercise.name, now: format(now), before: format(before) });
    }
  }
  return records;
}

/** Planned sets that were never checked off (the last row of a half set counts as one row). */
export function unloggedSets(workout: StatsWorkout): number {
  return workout.exercises.reduce((sum, exercise) => sum + exercise.sets.filter((set) => !set.done).length, 0);
}

/** True when no set at all was checked off. */
export function nothingLogged(workout: StatsWorkout): boolean {
  return workout.exercises.every((exercise) => exercise.sets.every((set) => !set.done));
}

/** The Undo bar after Finish (GYM-72, GYM-253): no confirm step, so it names what was left out. */
export function finishedText(unlogged: number): string {
  if (unlogged <= 0) return 'Workout finished.';
  return `Workout finished. ${unlogged} ${unlogged === 1 ? 'set' : 'sets'} not checked off ${unlogged === 1 ? 'was' : 'were'} left out.`;
}
