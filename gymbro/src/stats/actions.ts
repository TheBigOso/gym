/**
 * What the Stats buttons change (GYM-76, GYM-141, GYM-142, GYM-146, GYM-73).
 * Navigation itself is left to the caller (useGoTo), so these stay plain functions.
 */

import { setPicked } from '@/pick/picks';
import { setSession } from '@/state/session';
import { getTodayWorkout, setTodayWorkout, type FinishedWorkout } from '@/state/today-workout';
import { markSwappedOut } from '@/workout/store';

import { getStats, setStats } from './store';

/**
 * Back to the workout and Pick up where you left off (GYM-146, GYM-142): the finished workout becomes
 * the workout in progress again, the same one, with every set, weight, rep and check kept.
 * It leaves the list of finished workouts, so Finish pressed again adds it back once with the new numbers.
 */
export function reopenWorkout(workout: FinishedWorkout, picked: string[], exerciseId?: string) {
  const today = getTodayWorkout();
  const sets = { ...today.sets };
  for (const exercise of workout.exercises) sets[exercise.id] = exercise.sets;
  // A swapped-out exercise stays out of the picks; its checked sets wait in `sets` and count again at the next Finish.
  for (const exercise of workout.exercises) if (exercise.swappedOut) markSwappedOut(exercise.id);
  const started = workout.startedAt;
  setTodayWorkout({
    finished: today.finished.filter((item) => item !== workout),
    sets,
    name: workout.name,
    currentExercise: exerciseId ?? today.currentExercise,
    startedAt: today.startedAt || started || workout.finishedAt,
  });
  const ids = workout.exercises.filter((exercise) => !exercise.swappedOut).map((exercise) => exercise.id);
  setPicked([...ids, ...picked.filter((id) => !ids.includes(id))]);
  setSession({ workoutInProgress: true });
}

/** Save as a workout (GYM-141): saved once, and the button then reads Saved. Stand-in until Saved workouts is wired. */
export function saveAsWorkout(key: string, name: string) {
  const state = getStats();
  if (state.savedAs[key]) return;
  setStats({ savedAs: { ...state.savedAs, [key]: name } });
}

/** Done (GYM-73, GYM-76, GYM-139, GYM-140): keeps the note and the Share choice, and closes the finish-up. */
export function finishUp(key: string) {
  const state = getStats();
  const draft = state.draftFor === key ? { note: state.draftNote, share: state.draftShare } : { note: '', share: false };
  setStats({
    saved: { ...state.saved, [key]: draft },
    closed: state.closed.includes(key) ? state.closed : [...state.closed, key],
    draftFor: '',
    draftNote: '',
    draftShare: false,
  });
}
