/**
 * Sends outbox changes to Supabase and pulls rows back (GYM-18.6). The rules (src/sync/rules.ts):
 * - added only: insert with "ignore if this id is already there". A resend of a row the server already has is
 *   a quiet success, never a second copy.
 * - newest wins: insert if new; otherwise update only when the server's copy is older than this change
 *   (updated_at). A late resend of an old edit can therefore never overwrite a newer one.
 * - server facts: never sent (the outbox refuses them, and forServer() strips server-only columns).
 * - remove: delete by id. Removing a row that is already gone is a success.
 *
 * No React Native imports, so the node unit test can drive it with a fake client.
 */

import type { SupabaseClient } from '@supabase/supabase-js';

import { fromServer, ruleFor, shapeOf } from '../sync/rules';
import type { Change, Row, SendResult, Transport } from '../sync/types';

type PostgrestAnswer = { data: unknown; error: { code?: string; message?: string } | null; status?: number };

/** Decides whether a failed answer is worth trying again. */
export function classify(answer: PostgrestAnswer): SendResult {
  if (!answer.error) return { ok: true };
  const status = answer.status ?? 0;
  const code = answer.error.code ?? '';
  const error = `${status} ${code} ${answer.error.message ?? ''}`.trim();
  // No answer at all (no signal), server trouble, too many requests, or an expired sign-in being refreshed.
  if (status === 0 || status >= 500 || status === 408 || status === 429) return { ok: false, retry: true, error };
  if (status === 401 || code === 'PGRST301' || code === 'PGRST303') return { ok: false, retry: true, error };
  // Anything else (a privacy rule, a bad value, a missing table) will fail the same way next time.
  return { ok: false, retry: false, error };
}

/** Keeps the parts of a table this file uses, so tests can pass a small fake. */
type Client = Pick<SupabaseClient, 'from'> & { auth?: Pick<SupabaseClient['auth'], 'getSession'> };

/**
 * Tables whose pull brings down only the signed-in person's own rows. The privacy rules let friends read some of
 * these (set_logs for shared stats, progress photos, body weight), but those are for the friend screens, which read
 * them through their own functions; they must never land in this person's device copy, where the training screens
 * would count them as this person's sets.
 */
const OWN_ROWS_ONLY: ReadonlySet<string> = new Set([
  'set_logs',
  'session_exercises',
  'workout_sessions',
  'progress_photos',
  'body_weight_logs',
  'favorites',
  'saved_workouts',
  'saved_workout_exercises',
]);

export class SupabaseTransport implements Transport {
  /** whoAmI: the signed-in user id; by default read from the client's own session. */
  constructor(
    private client: Client,
    private whoAmI?: () => Promise<string | null> | string | null
  ) {}

  private async userId(): Promise<string | null> {
    if (this.whoAmI) return this.whoAmI();
    const auth = this.client.auth;
    if (!auth) return null;
    const { data } = await auth.getSession();
    return data.session?.user.id ?? null;
  }

  async send(change: Change): Promise<SendResult> {
    try {
      const table = this.client.from(change.table);
      const shape = shapeOf(change.table);
      if (change.kind === 'delete') {
        // Only tables named by one column can be removed by id; the others are removed with deleted_at.
        if (shape.key.length !== 1) return { ok: false, retry: false, error: `${change.table} rows are removed with deleted_at` };
        return classify(await table.delete().eq(shape.key[0], change.rowId));
      }
      const row = change.row as Row;
      // updated_at is compared, never written, where the app has no grant for it (the server stamps it).
      const writable = (values: Row) => {
        const out = { ...values };
        if (shape.columns && !shape.columns.includes('updated_at')) delete out.updated_at;
        return out;
      };
      const inserted = await table
        .upsert(writable(row), { onConflict: shape.key.join(','), ignoreDuplicates: true })
        .select(shape.key[0]);
      const first = classify(inserted);
      if (!first.ok) {
        // Another unique rule (not the id) says this row is already there: for added-only rows that is a success.
        if (ruleFor(change.table) === 'added-only' && inserted.error?.code === '23505') return { ok: true };
        return first;
      }
      if (ruleFor(change.table) === 'added-only') return { ok: true };
      const wasNew = Array.isArray(inserted.data) && inserted.data.length > 0;
      if (wasNew) return { ok: true };
      // The row was already there: change it only if the server's copy is older than this change.
      const values = writable(row);
      for (const k of shape.key) delete values[k];
      delete (values as { id?: string }).id;
      let update = table.update(values);
      for (const k of shape.key) update = update.eq(k, row[k] ?? row.id);
      if (row.updated_at && shape.stamp === 'updated_at') update = update.lt('updated_at', row.updated_at);
      return classify(await update);
    } catch (error) {
      return { ok: false, retry: true, error: String(error) };
    }
  }

  async pull(tableName: string, since: string) {
    try {
      const { stamp } = shapeOf(tableName);
      let query = this.client.from(tableName).select('*');
      // Signed out there is nothing private to read anyway (the privacy rules give no rows), so no filter is needed.
      if (OWN_ROWS_ONLY.has(tableName)) {
        const uid = await this.userId();
        if (uid) query = query.eq('user_id', uid);
      }
      if (since) query = query.gt(stamp, since);
      const answer = await query.order(stamp, { ascending: true }).limit(1000);
      const result = classify(answer);
      if (!result.ok) return { ok: false as const, error: result.error };
      return { ok: true as const, rows: ((answer.data ?? []) as Row[]).map((row) => fromServer(tableName, row)) };
    } catch (error) {
      return { ok: false as const, error: String(error) };
    }
  }
}
