/**
 * The one Supabase client (GYM-18.6), made on first use and only when the server switch is on.
 * It is built from EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY and nothing else.
 *
 * Sign-in session storage: AsyncStorage on phones; the browser's own storage on the web (supabase-js default),
 * with nothing kept during the static page render of the export, where there is no window.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, processLock, type SupabaseClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

import { isServerOn, serverConfig } from './switch';

let client: SupabaseClient | null = null;
let watchingAppState = false;

/** The client, or null while the switch is off (every caller must handle null and keep its stand-in). */
export function getSupabase(): SupabaseClient | null {
  if (!isServerOn()) return null;
  if (client) return client;
  const config = serverConfig();
  if (!config) return null;
  const onWeb = Platform.OS === 'web';
  const noWindow = typeof window === 'undefined';
  client = createClient(config.url, config.anonKey, {
    auth: {
      storage: onWeb ? undefined : AsyncStorage,
      autoRefreshToken: !noWindow,
      persistSession: !(onWeb && noWindow),
      // Magic links and OAuth come back to the web page with the session in the address.
      detectSessionInUrl: onWeb && !noWindow,
      lock: processLock,
    },
  });
  if (!onWeb && !watchingAppState) {
    // Refresh the sign-in only while the app is on screen (Supabase's advice for React Native).
    watchingAppState = true;
    AppState.addEventListener('change', (state) => {
      if (!client) return;
      if (state === 'active') void client.auth.startAutoRefresh();
      else void client.auth.stopAutoRefresh();
    });
  }
  return client;
}

/** The signed-in person's id, or null when signed out or the switch is off. */
export async function currentUserId(): Promise<string | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.user.id ?? null;
}

/** Tests only: forget the client so the next getSupabase() builds a new one. */
export function resetSupabaseForTests() {
  client = null;
}
