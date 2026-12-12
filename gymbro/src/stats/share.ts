/**
 * Share a finished workout (GYM-253). No share package is approved, so this uses React Native's own Share:
 * the share sheet on a phone, the browser's share sheet where it has one, else the browser's clipboard.
 * The text names the exercises and set counts only, never weights (the same rule as the Share to friends'
 * activity switch, GYM-25 "Include my numbers" is not built yet). Replace with GYM-25's link once it exists.
 */

import { Platform, Share } from 'react-native';

import { doneCount, minutesText, numberText, type StatsWorkout } from './data';

/** "Chest and Back, Tue Dec 8: 3 exercises, 8 sets in 45 min." plus one line per exercise. */
export function shareText(workout: StatsWorkout): string {
  const done = workout.exercises.filter((exercise) => doneCount(exercise) > 0);
  const sets = done.reduce((sum, exercise) => sum + doneCount(exercise), 0);
  const head = `Workout done on gymbro: ${workout.name}. ${numberText(done.length)} ${done.length === 1 ? 'exercise' : 'exercises'}, ${numberText(sets)} ${sets === 1 ? 'set' : 'sets'} in ${minutesText(workout.minutes)}.`;
  const lines = done.map((exercise) => `${exercise.name}: ${numberText(doneCount(exercise))} ${doneCount(exercise) === 1 ? 'set' : 'sets'}`);
  return [head, ...lines].join('\n');
}

/** Opens the share sheet. Resolves to what to tell the person, or '' when the sheet handled it. */
export async function shareWorkout(workout: StatsWorkout): Promise<string> {
  const message = shareText(workout);
  const canShare = Platform.OS !== 'web' || (typeof navigator !== 'undefined' && typeof navigator.share === 'function');
  if (canShare) {
    try {
      await Share.share({ message });
      return Platform.OS === 'web' ? 'Shared.' : '';
    } catch {
      // The person closed the sheet, or the browser refused: fall through to copying on the web.
      if (Platform.OS !== 'web') return '';
    }
  }
  if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(message);
      return 'Workout copied. Paste it anywhere to share it.';
    } catch {
      // No clipboard either.
    }
  }
  return 'Sharing is not available here.';
}
