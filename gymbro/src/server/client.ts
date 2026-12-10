/**
 * The one Supabase client (GYM-18.6), made on first use and only when the server switch is on.
 * It is built from EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY and nothing else.
 *
 * PKCE for email links and Apple, Google and Facebook (server wave 2, stream s6): the code verifier stays on the
 * device that asked, so a link must be opened on the same phone or browser.
 *
 * Sign-in session storage: AsyncStorage on phones; the browser's own storage on the web (supabase-js default),
 * with nothing kept during the static page render of the export, where there is no window.
 *
 * URL polyfill (GYM-246): react-native-url-polyfill is NOT approved yet, so it is not installed and not imported.
 * Supabase's React Native guide loads it before supabase-js on phones (the web has a full URL already). Once Ryan
 * approves it (`npx expo install react-native-url-polyfill` in gymbro), its one line goes first in this file, above
 * every other import:
 *   import 'react-native-url-polyfill/auto';
 * This file is only in server builds, so switch-off bundles stay without it. scripts/check-release-env.js stops a
 * server build on EAS until it is installed (or GYMBRO_ALLOW_NO_URL_POLYFILL=1 after a tested phone build).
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
      // Email links and OAuth come back to the web page with a one-time code in the address (PKCE), which the
      // client swaps for the session by itself. Phones swap it in src/auth/server.ts (exchangeCode).
      detectSessionInUrl: onWeb && !noWindow,
      flowType: 'pkce',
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

/**
 * The signed-in person's id, or null when signed out or the switch is off. For src/sync and src/server only:
 * stores and screens use currentUserId() from @/server/auth, which answers from the cached session.
 */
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
