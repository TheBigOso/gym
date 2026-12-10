/**
 * The finish path's own sums (GYM-253): the records a finished workout set, how many planned sets were left
 * unchecked, and whether anything was logged at all. Plain functions, so the screen and the cards stay small.
 *
 * STAND-IN records: worked out on the device from the workouts it holds (today's finished ones and the
 * history). A server build already says which records a checked set beats (src/workout/records.ts, GYM-226);
 * when Stats reads set_records too, this list should come from there.
 */

import { setText, topSet, weightText, type StatsWorkout, type Units } from './data';

export type FinishRecord = { id: string; name: string; now: string; before: string };

/** The exercises whose heaviest checked set beats every earlier workout's. A first time is not a record. */
export function recordsIn(shown: StatsWorkout, workouts: StatsWorkout[], units: Units): FinishRecord[] {
  const earlier = workouts.filter(
    (workout) =>
      workout.key !== shown.key &&
      (workout.daysAgo > shown.daysAgo || (workout.daysAgo === shown.daysAgo && !!workout.today && !!shown.today && workout.today.finishedAt < shown.today.finishedAt))
  );
  const records: FinishRecord[] = [];
  for (const exercise of shown.exercises) {
    const now = topSet(exercise.sets.filter((set) => set.done));
    if (!now || now.weight <= 0) continue;
    const before = topSet(earlier.flatMap((workout) => workout.exercises.filter((item) => item.id === exercise.id).flatMap((item) => item.sets.filter((set) => set.done))));
    if (!before) continue;
    if (now.weight > before.weight || (now.weight === before.weight && now.reps > before.reps)) {
      records.push({ id: exercise.id, name: exercise.name, now: setText(now, units), before: before.weight > 0 ? setText(before, units) : weightText(0, units) });
    }
  }
  return records;
}

/** Planned sets that were never checked off (half sets count as one row). */
export function unloggedSets(workout: StatsWorkout): number {
  return workout.exercises.reduce((sum, exercise) => sum + exercise.sets.filter((set) => !set.done).length, 0);
}

/** True when no set at all was checked off. */
export function nothingLogged(workout: StatsWorkout): boolean {
  return workout.exercises.every((exercise) => exercise.sets.every((set) => !set.done));
}
