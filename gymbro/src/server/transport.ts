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

import { ruleFor } from '../sync/rules';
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
type Client = Pick<SupabaseClient, 'from'>;

export class SupabaseTransport implements Transport {
  constructor(private client: Client) {}

  async send(change: Change): Promise<SendResult> {
    try {
      const table = this.client.from(change.table);
      if (change.kind === 'delete') {
        return classify(await table.delete().eq('id', change.rowId));
      }
      const row = change.row as Row;
      const inserted = await table.upsert(row, { onConflict: 'id', ignoreDuplicates: true }).select('id');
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
      const { id, ...values } = row;
      let update = table.update(values).eq('id', id);
      if (row.updated_at) update = update.lt('updated_at', row.updated_at);
      return classify(await update);
    } catch (error) {
      return { ok: false, retry: true, error: String(error) };
    }
  }

  async pull(tableName: string, since: string) {
    try {
      let query = this.client.from(tableName).select('*');
      if (since) query = query.gt('updated_at', since);
      const answer = await query.order('updated_at', { ascending: true }).limit(1000);
      const result = classify(answer);
      if (!result.ok) return { ok: false as const, error: result.error };
      return { ok: true as const, rows: (answer.data ?? []) as Row[] };
    } catch (error) {
      return { ok: false as const, error: String(error) };
    }
  }
}
