/**
 * Push notifications, the two server calls (GYM-244) on the signed-in person's Supabase client: save this phone's
 * token (register_push_token, 1070_notifications.sql) and remove it at sign out ("remove own push tokens").
 * Loaded only by src/push/native.ts, which is compiled in only when expo-notifications is installed.
 */

import { getSupabase } from '../server/client';

import type { PushServer } from './core';

type Db = {
  rpc(fn: string, args: Record<string, unknown>): PromiseLike<{ error: unknown }>;
  from(table: string): { delete(): { eq(column: string, value: string): PromiseLike<{ error: unknown }> } };
};

function db(): Db | null {
  return getSupabase() as unknown as Db | null;
}

export const pushServer = (): PushServer | null => {
  const client = db();
  if (!client) return null;
  return {
    register: async (token, platform) => {
      const { error } = await client.rpc('register_push_token', { new_token: token, new_platform: platform });
      return !error;
    },
    remove: async (token) => {
      // "remove own push tokens" (1070_notifications.sql): only this person's row can go.
      await client.from('push_tokens').delete().eq('token', token);
    },
  };
};

