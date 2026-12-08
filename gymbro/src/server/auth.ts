/**
 * Who is signed in, for stores and screens (server wave 2). Stores read the user id only through this file.
 *
 * Phase 0 stub: always signed out. Stream s6 fills it from Supabase auth (onAuthStateChange keeps a cached
 * session, so currentUserId() can answer without waiting).
 *
 * Screens and stores may import this file (check-sync.py step 2), so it must never statically import the
 * Supabase client, the sync layer or anything that pulls them in: load them with
 *   serverBuild ? require('../auth/server') : null
 * so that with the switch off none of it is in the bundle (check-sync.py step 4).
 */

export type AuthState =
  | { status: 'signed-out' }
  | { status: 'signed-in'; userId: string; email: string | null; aal: 'aal1' | 'aal2' };

const SIGNED_OUT: AuthState = { status: 'signed-out' };

/** The current sign-in state; re-renders when it changes. Stub: signed out. */
export function useAuth(): AuthState {
  return SIGNED_OUT;
}

/** The signed-in person's Supabase user id, or null (signed out, or the switch is off). Stub: null. */
export function currentUserId(): string | null {
  return null;
}

/** Signs out on this device and clears the local sync store. Stub: does nothing. */
export async function signOut(): Promise<void> {}
