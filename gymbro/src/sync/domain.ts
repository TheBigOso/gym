/**
 * The writes each ticket needs, on top of the sync engine. Screens call these once the server switch is on;
 * until then they keep their stand-in stores and nothing here runs.
 *
 * - GYM-08.3 / GYM-18.6: a set logged with no signal is queued and sent once.
 * - GYM-63.3: a comment written offline shows as "Sending" and posts once on reconnect.
 * - GYM-18.6: suggestions are queued the same way.
 * - GYM-44.2: today's groups and picks are kept on the device and synced (the person's planned session for the day).
 * - GYM-89.5: the standard sets and reps and the per-set results are saved offline and synced later.
 * - GYM-92.3: the workout in progress survives restarts, sign-ins and other devices; stopping it keeps the
 *   checked sets.
 *
 * Table and column names are the real ones (supabase/SHAPES.md, migrations 1060, 2010, 4030, 4050, 4060):
 * - workout_sessions: one row per workout. status 'planned' holds today's picks (one per person per day),
 *   'in_progress' the running workout, then 'finished' or 'stopped' with finished_at.
 * - session_exercises: the exercises of a session in order (key session_id and exercise_id, removed with deleted_at).
 *   A set row needs its exercise here first, so the screen picks the exercise before logging a set.
 * - set_logs: every set row, planned or checked off. weight is kept as typed with its unit; done and logged_at mark
 *   a checked set.
 */

import type { SyncEngine } from './engine';
import { PENDING } from './engine';
import { stableId } from './ids';
import { TABLES } from './rules';
import type { Row } from './types';

export { stableId } from './ids';

export type WeightUnit = 'lb' | 'kg';

export type SetLogInput = {
  sessionId: string;
  exerciseId: string;
  /** Set number within the exercise, 1 to 10 (a half set is the last number). */
  setNumber: number;
  /** Weight as typed, in `unit`. 0 is body weight. */
  weight: number;
  unit: WeightUnit;
  /** 1 to 999, one decimal allowed. */
  reps: number;
  half?: boolean;
  /** Checked off (default true). An unchecked row is a planned set. */
  done?: boolean;
  /** When the set was checked off (milliseconds). */
  doneAt?: number;
  /** Device-made id, when the screen already has one. Defaults to one made from session, exercise and set number. */
  id?: string;
};

/** The id of a set row: the same on every device for the same session, exercise and set number. */
export function setId(sessionId: string, exerciseId: string, setNumber: number) {
  return stableId(`${sessionId}/${exerciseId}/${setNumber}`);
}

/** The device id of a session_exercises row (see TableShape.key in rules.ts). */
export function sessionExerciseId(sessionId: string, exerciseId: string) {
  return stableId(`${sessionId}/${exerciseId}`);
}

/** GYM-08.3 / GYM-18.6. Logging the same set twice (same id) keeps one row. */
export function logSet(engine: SyncEngine, userId: string, set: SetLogInput) {
  const done = set.done ?? true;
  return engine.write(TABLES.setLogs, {
    id: set.id ?? setId(set.sessionId, set.exerciseId, set.setNumber),
    user_id: userId,
    session_id: set.sessionId,
    exercise_id: set.exerciseId,
    set_number: set.setNumber,
    weight: set.weight,
    unit: set.unit,
    reps: set.reps,
    half: set.half ?? false,
    done,
    logged_at: done ? new Date(set.doneAt ?? Date.now()).toISOString() : null,
  });
}

/** Adds (or moves) an exercise in a session, at `position` (0 is first). */
export function pickExercise(engine: SyncEngine, userId: string, sessionId: string, exerciseId: string, position: number) {
  return engine.write(TABLES.sessionExercises, {
    id: sessionExerciseId(sessionId, exerciseId),
    session_id: sessionId,
    exercise_id: exerciseId,
    user_id: userId,
    position,
    deleted_at: null,
  });
}

/** The live exercises of a session on this device, in order. */
export async function sessionExercises(engine: SyncEngine, sessionId: string): Promise<Row[]> {
  return (await engine.rows(TABLES.sessionExercises))
    .filter((r) => r.session_id === sessionId && !r.deleted_at)
    .sort((a, b) => Number(a.position) - Number(b.position));
}

/** Writes the session's exercise list: new ones added in order, ones no longer picked marked removed. */
async function writePicks(engine: SyncEngine, userId: string, sessionId: string, exercises: string[]) {
  const keep = new Set(exercises);
  for (const row of await sessionExercises(engine, sessionId)) {
    if (!keep.has(String(row.exercise_id))) {
      await engine.write(TABLES.sessionExercises, { ...row, deleted_at: new Date().toISOString() });
    }
  }
  for (let i = 0; i < exercises.length; i++) {
    const current = await engine.row(TABLES.sessionExercises, sessionExerciseId(sessionId, exercises[i]));
    if (current && current.position === i && !current.deleted_at) continue;
    await pickExercise(engine, userId, sessionId, exercises[i], i);
  }
}

/** GYM-63.3. Empty comments are refused here too (the screen says "Type a comment first."). */
export async function postComment(
  engine: SyncEngine,
  userId: string,
  exerciseId: string,
  body: string,
  id?: string,
  replyTo?: string
) {
  const text = body.trim();
  if (!text) throw new Error('Type a comment first.');
  // user_id stays on the device for the screen; the server fills it from the sign-in.
  const row: Omit<Row, 'id'> & { id?: string } = { id, user_id: userId, exercise_id: exerciseId, body: text };
  if (replyTo) row.parent_comment_id = replyTo;
  return engine.write(TABLES.comments, row);
}

/** GYM-63.3: what the comment line shows under the text. */
export function commentState(row: Row): 'sending' | 'posted' {
  return row[PENDING] ? 'sending' : 'posted';
}

/** One like per person per comment, so the like's device id is the comment's id. */
export function likeComment(engine: SyncEngine, userId: string, commentId: string) {
  return engine.write(TABLES.commentLikes, { id: commentId, user_id: userId, comment_id: commentId });
}

export function unlikeComment(engine: SyncEngine, commentId: string) {
  return engine.remove(TABLES.commentLikes, commentId);
}

export type SuggestionCategory = 'wrong_name' | 'wrong_movement' | 'wrong_muscles' | 'animation_glitch' | 'other';

/** GYM-18.6, GYM-16.1. A suggestion ("Something wrong with this exercise?"), private to Ryan. */
export async function sendSuggestion(
  engine: SyncEngine,
  userId: string,
  exerciseId: string,
  category: SuggestionCategory,
  details: string,
  options: { id?: string; momentSeconds?: number } = {}
) {
  const text = details.trim();
  if (!text) throw new Error('Type a suggestion first.');
  const row: Omit<Row, 'id'> & { id?: string } = { id: options.id, user_id: userId, exercise_id: exerciseId, category, details: text };
  if (options.momentSeconds !== undefined) row.moment_seconds = options.momentSeconds;
  return engine.write(TABLES.suggestions, row);
}

/** The id of the person's planned session for a day: the same on every device, so every device edits one row. */
export function plannedSessionId(userId: string, day: string) {
  return stableId(`planned/${userId}/${day}`);
}

/**
 * GYM-44.2. Today's picks: the person's planned session for their day, with its groups, and the picked exercises
 * in order in session_exercises. Every device writes the same rows and the newest change wins.
 */
export async function saveTodayPicks(
  engine: SyncEngine,
  userId: string,
  picks: { groups: string[]; exercises: string[]; day: string }
) {
  const id = plannedSessionId(userId, picks.day);
  const session = await engine.write(TABLES.todayPicks, {
    id,
    user_id: userId,
    status: 'planned',
    day: picks.day,
    groups: picks.groups,
  });
  await writePicks(engine, userId, id, picks.exercises);
  return session;
}

/** Today's picks on this device: the planned session and its exercise ids in order. */
export async function todayPicks(engine: SyncEngine, userId: string, day: string): Promise<(Row & { exercises: string[] }) | undefined> {
  const session = await engine.row(TABLES.todayPicks, plannedSessionId(userId, day));
  if (!session) return undefined;
  const exercises = (await sessionExercises(engine, session.id)).map((r) => String(r.exercise_id));
  return { ...session, exercises };
}

/**
 * GYM-89.5. The standard sets and reps, the same on every device (the person's one workout_settings row).
 * "Use last time" and "Use standard" have no server columns yet: they stay on this device (fields starting
 * with an underscore are never sent).
 */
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
    _use_last_time: standard.useLastTime,
    _use_standard: standard.useStandard,
  });
}

export type PlannedSetInput = { weight: number; unit: WeightUnit; reps: number; done: boolean; half?: boolean };

/**
 * GYM-92.3 and GYM-89.5. The workout in progress: the session row (status in_progress until it is stopped or
 * finished), its exercises in order, and every set row with its planned weight and reps and its done tick, so
 * per-set results are on the device at once and on the server as soon as there is a signal, and another device
 * can pick it up.
 */
export async function saveWorkoutInProgress(
  engine: SyncEngine,
  userId: string,
  workout: {
    id: string;
    day: string;
    name: string;
    groups: string[];
    startedAt: number;
    currentExercise: string;
    sets: Record<string, PlannedSetInput[]>;
  }
) {
  const session = await engine.write(TABLES.workoutInProgress, {
    id: workout.id,
    user_id: userId,
    status: 'in_progress',
    day: workout.day,
    name: workout.name,
    groups: workout.groups,
    started_at: new Date(workout.startedAt).toISOString(),
    current_exercise: workout.currentExercise,
  });
  const exercises = Object.keys(workout.sets);
  await writePicks(engine, userId, workout.id, exercises);
  for (const exerciseId of exercises) {
    const rows = workout.sets[exerciseId];
    for (let i = 0; i < rows.length; i++) {
      const set = rows[i];
      await logSet(engine, userId, {
        sessionId: workout.id,
        exerciseId,
        setNumber: i + 1,
        weight: set.weight,
        unit: set.unit,
        reps: set.reps,
        half: set.half,
        done: set.done,
        doneAt: set.done ? workout.startedAt : undefined,
      });
    }
  }
  return session;
}

/** GYM-92.3: the person's workout in progress on this device, if any (after a restart or a sign-in and pull). */
export async function workoutInProgress(engine: SyncEngine, userId: string): Promise<Row | undefined> {
  const all = await engine.rows(TABLES.workoutInProgress);
  return all
    .filter((w) => w.user_id === userId && w.status === 'in_progress' && !w.deleted_at)
    .sort((a, b) => String(b.updated_at ?? '').localeCompare(String(a.updated_at ?? '')))[0];
}

/** The live set rows of a session on this device. */
export async function sessionSets(engine: SyncEngine, sessionId: string): Promise<Row[]> {
  return (await engine.rows(TABLES.setLogs)).filter((r) => r.session_id === sessionId && !r.deleted_at);
}

/**
 * GYM-92.3: Stop workout (or Finish). Every set row is already its own set_logs row with a fixed id, so stopping
 * twice, or on two devices, never doubles a set: only the session is marked stopped or finished. Returns how
 * many checked sets the workout keeps (as this device knows them).
 */
export async function stopWorkout(engine: SyncEngine, userId: string, workoutId: string, how: 'stopped' | 'finished', at: number) {
  const workout = await engine.row(TABLES.workoutInProgress, workoutId);
  if (!workout) return { saved: 0 };
  const saved = (await sessionSets(engine, workoutId)).filter((s) => s.done).length;
  await engine.write(TABLES.workoutInProgress, { id: workoutId, user_id: userId, status: how, finished_at: new Date(at).toISOString() });
  return { saved };
}
