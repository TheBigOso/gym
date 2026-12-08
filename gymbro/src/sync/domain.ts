/**
 * The writes each ticket needs, on top of the sync engine. Screens call these once the server switch is on;
 * until then they keep their stand-in stores and nothing here runs.
 *
 * - GYM-08.3 / GYM-18.6: a set logged with no signal is queued and sent once.
 * - GYM-63.3: a comment written offline shows as "Sending" and posts once on reconnect.
 * - GYM-18.6: suggestions are queued the same way.
 * - GYM-44.2: today's groups and picks are kept on the device and synced (one row per person, newest wins).
 * - GYM-89.5: the standard sets and reps and the per-set results are saved offline and synced later.
 * - GYM-92.3: the workout in progress survives restarts, sign-ins and other devices; stopping it saves the
 *   checked sets.
 *
 * Column names are provisional until supabase/SHAPES.md lands (streams 1, 2 and 4); they are kept to the
 * plain names the tickets use so the rename, if any, is small.
 */

import type { SyncEngine } from './engine';
import { PENDING } from './engine';
import { TABLES } from './rules';
import type { Row } from './types';

export type SetLogInput = {
  workoutId: string;
  exerciseId: string;
  /** Set number within the exercise, 1 to 10 (a half set is the last number). */
  setNumber: number;
  /** Weight in kilograms (the app converts from the person's unit). 0 is body weight. */
  kg: number;
  reps: number;
  half?: boolean;
  /** When the set was checked off (milliseconds). */
  doneAt: number;
  /** Device-made id, when the screen already has one (for example to show it before saving). */
  id?: string;
};

/** GYM-08.3 / GYM-18.6. Logging the same set twice (same id) keeps one row. */
export function logSet(engine: SyncEngine, userId: string, set: SetLogInput) {
  return engine.write(TABLES.setLogs, {
    id: set.id,
    user_id: userId,
    workout_id: set.workoutId,
    exercise_id: set.exerciseId,
    set_number: set.setNumber,
    kg: set.kg,
    reps: set.reps,
    half_set: set.half ?? false,
    done_at: new Date(set.doneAt).toISOString(),
  });
}

/** GYM-63.3. Empty comments are refused here too (the screen says "Type a comment first."). */
export async function postComment(engine: SyncEngine, userId: string, exerciseId: string, body: string, id?: string) {
  const text = body.trim();
  if (!text) throw new Error('Type a comment first.');
  return engine.write(TABLES.comments, { id, user_id: userId, exercise_id: exerciseId, body: text });
}

/** GYM-63.3: what the comment line shows under the text. */
export function commentState(row: Row): 'sending' | 'posted' {
  return row[PENDING] ? 'sending' : 'posted';
}

export function likeComment(engine: SyncEngine, userId: string, commentId: string, likeId?: string) {
  return engine.write(TABLES.commentLikes, { id: likeId, user_id: userId, comment_id: commentId });
}

export function unlikeComment(engine: SyncEngine, likeId: string) {
  return engine.remove(TABLES.commentLikes, likeId);
}

/** GYM-18.6. A suggestion ("Something wrong with this exercise?"), private to Ryan. */
export async function sendSuggestion(engine: SyncEngine, userId: string, exerciseId: string, body: string, id?: string) {
  const text = body.trim();
  if (!text) throw new Error('Type a suggestion first.');
  return engine.write(TABLES.suggestions, { id, user_id: userId, exercise_id: exerciseId, body: text });
}

/**
 * GYM-44.2. Today's picks are one row per person, keyed by the person's id, so every device writes the same
 * row and the newest change wins.
 */
export function saveTodayPicks(engine: SyncEngine, userId: string, picks: { groups: string[]; exercises: string[]; day: string }) {
  return engine.write(TABLES.todayPicks, {
    id: userId,
    user_id: userId,
    day: picks.day,
    groups: picks.groups,
    exercise_ids: picks.exercises,
  });
}

export async function todayPicks(engine: SyncEngine, userId: string) {
  return engine.row(TABLES.todayPicks, userId);
}

/** GYM-89.5. The standard sets and reps and the two check boxes, the same on every device (one row per person). */
export function saveStandard(
  engine: SyncEngine,
  userId: string,
  standard: { sets: number; reps: number; useLastTime: boolean; useStandard: boolean }
) {
  return engine.write(TABLES.workoutSettings, {
    id: userId,
    user_id: userId,
    standard_sets: standard.sets,
    standard_reps: standard.reps,
    use_last_time: standard.useLastTime,
    use_standard: standard.useStandard,
  });
}

export type PlannedSetInput = { weightKg: number; reps: number; done: boolean; half?: boolean };

/**
 * GYM-92.3 and GYM-89.5. The workout in progress, one row per workout (status in_progress until it is stopped
 * or finished). Every set's planned weight and reps and its done tick ride along, so per-set results are on
 * the device at once and on the server as soon as there is a signal, and another device can pick it up.
 */
export function saveWorkoutInProgress(
  engine: SyncEngine,
  userId: string,
  workout: {
    id: string;
    name: string;
    groups: string[];
    startedAt: number;
    currentExercise: string;
    sets: Record<string, PlannedSetInput[]>;
  }
) {
  return engine.write(TABLES.workoutInProgress, {
    id: workout.id,
    user_id: userId,
    name: workout.name,
    groups: workout.groups,
    started_at: new Date(workout.startedAt).toISOString(),
    current_exercise_id: workout.currentExercise,
    planned_sets: workout.sets,
    status: 'in_progress',
  });
}

/** GYM-92.3: the person's workout in progress on this device, if any (after a restart or a sign-in and pull). */
export async function workoutInProgress(engine: SyncEngine, userId: string): Promise<Row | undefined> {
  const all = await engine.rows(TABLES.workoutInProgress);
  return all
    .filter((w) => w.user_id === userId && w.status === 'in_progress')
    .sort((a, b) => String(b.updated_at ?? '').localeCompare(String(a.updated_at ?? '')))[0];
}

/**
 * GYM-92.3: Stop workout (or Finish). Every checked set becomes a set log (added only, so stopping twice, or on
 * two devices, never doubles a set: the set log id is made from the workout, exercise and set number), then
 * the workout is marked stopped.
 */
export async function stopWorkout(engine: SyncEngine, userId: string, workoutId: string, how: 'stopped' | 'finished', at: number) {
  const workout = await engine.row(TABLES.workoutInProgress, workoutId);
  if (!workout) return { saved: 0 };
  const sets = (workout.planned_sets ?? {}) as Record<string, PlannedSetInput[]>;
  let saved = 0;
  for (const [exerciseId, rows] of Object.entries(sets)) {
    for (let i = 0; i < rows.length; i++) {
      const set = rows[i];
      if (!set.done) continue;
      await logSet(engine, userId, {
        id: stableId(`${workoutId}/${exerciseId}/${i + 1}`),
        workoutId,
        exerciseId,
        setNumber: i + 1,
        kg: set.weightKg,
        reps: set.reps,
        half: set.half,
        doneAt: at,
      });
      saved++;
    }
  }
  await engine.write(TABLES.workoutInProgress, { id: workoutId, status: how, ended_at: new Date(at).toISOString() });
  return { saved };
}

/**
 * A uuid made from a text, always the same for the same text (FNV-1a based, shaped like a version 8 uuid).
 * Used where two devices must agree on one row's id without talking, like a set saved when a workout stops.
 */
export function stableId(text: string): string {
  const parts: string[] = [];
  for (let seed = 0; seed < 4; seed++) {
    let h = 0x811c9dc5 ^ seed;
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    parts.push(h.toString(16).padStart(8, '0'));
  }
  const hex = parts.join('');
  const variant = ((parseInt(hex[16], 16) & 0x3) | 0x8).toString(16);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-8${hex.slice(13, 16)}-${variant}${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}
