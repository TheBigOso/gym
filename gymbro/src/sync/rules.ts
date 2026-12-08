/**
 * Which rule decides when the device and the server disagree (GYM-18.6, Ryan's rule set for wave 1):
 * - "added only": set logs, comments, photos (and the other rows a person only ever adds). The server keeps
 *   every row once. A resend with the same id is ignored, never a second copy, and nothing overwrites a row.
 * - "newest wins": every other row the person edits (today's picks, the standard, the workout in progress...).
 *   The change made last, by its updated_at time, is kept, on the device and on the server.
 * - "server facts": the plan, developer status and other things only the server decides. The device never
 *   sends them, and whatever the server says replaces the device's copy.
 *
 * Table names follow supabase/SHAPES.md (stream 1). They are in this one file so a rename is one edit.
 */

import type { Row } from './types';

export type Rule = 'added-only' | 'newest-wins' | 'server-facts';

/** Table names the app writes or reads. Provisional until supabase/SHAPES.md lands; rename here only. */
export const TABLES = {
  setLogs: 'set_logs',
  comments: 'comments',
  commentLikes: 'comment_likes',
  suggestions: 'suggestions',
  progressPhotos: 'progress_photos',
  todayPicks: 'today_picks',
  workoutSettings: 'workout_settings',
  workoutInProgress: 'workouts',
  profiles: 'profiles',
  entitlements: 'entitlements',
  proPeriods: 'pro_periods',
  accountRoles: 'account_roles',
} as const;

const RULES: Record<string, Rule> = {
  [TABLES.setLogs]: 'added-only',
  [TABLES.comments]: 'added-only',
  [TABLES.commentLikes]: 'added-only',
  [TABLES.suggestions]: 'added-only',
  [TABLES.progressPhotos]: 'added-only',
  [TABLES.todayPicks]: 'newest-wins',
  [TABLES.workoutSettings]: 'newest-wins',
  [TABLES.workoutInProgress]: 'newest-wins',
  [TABLES.profiles]: 'newest-wins',
  [TABLES.entitlements]: 'server-facts',
  [TABLES.proPeriods]: 'server-facts',
  [TABLES.accountRoles]: 'server-facts',
};

/**
 * Columns only the server decides, in any table. The device strips them before sending and always takes the
 * server's value when it pulls, even when its own copy of the row is newer.
 */
export const SERVER_COLUMNS = new Set([
  'plan',
  'is_developer',
  'is_owner',
  'role',
  'pro_until',
  'pro_ends_at',
  'logged_on_pro',
  'held_for_review',
  'created_at',
]);

export function ruleFor(table: string): Rule {
  return RULES[table] ?? 'newest-wins';
}

/** True when the device may queue changes to this table. */
export function canSend(table: string): boolean {
  return ruleFor(table) !== 'server-facts';
}

/** The row as it goes to the server: without the columns only the server decides, and without local-only fields. */
export function forServer(row: Row): Row {
  const out: Row = { id: row.id };
  for (const [key, value] of Object.entries(row)) {
    if (SERVER_COLUMNS.has(key) || key.startsWith('_')) continue;
    out[key] = value;
  }
  return out;
}

function time(row: Row | undefined): number {
  const t = row?.updated_at ? Date.parse(row.updated_at) : NaN;
  return Number.isNaN(t) ? 0 : t;
}

/**
 * Merges what the server sent with the device's copy. Returns the row the device should keep.
 * `pendingHere` is true when the device still has an unsent change for this row.
 */
export function merge(table: string, local: Row | undefined, server: Row, pendingHere: boolean): Row {
  const rule = ruleFor(table);
  if (!local || rule === 'server-facts') return { ...server };
  if (rule === 'added-only') {
    // The row is the same everywhere once added. Keep the server's copy (it may carry server columns),
    // plus any local-only fields such as the "Sending" mark until the outbox clears it.
    return { ...localOnly(local), ...server };
  }
  // Newest wins, but server columns always come from the server.
  const keepLocal = pendingHere && time(local) > time(server);
  if (!keepLocal) return { ...localOnly(local), ...server };
  const out: Row = { ...local };
  for (const key of SERVER_COLUMNS) if (key in server) out[key] = server[key];
  return out;
}

function localOnly(row: Row): Row {
  const out: Row = { id: row.id };
  for (const [key, value] of Object.entries(row)) if (key.startsWith('_')) out[key] = value;
  return out;
}
