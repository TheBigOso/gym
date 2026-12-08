/**
 * The app's door to the data layer (GYM-18.6). getSync() gives the one sync engine, or null while the server
 * switch is off (the default). Screens wired to the server must treat null as "keep using the stand-in store",
 * so nothing changes for the app until the integrator turns the switch on.
 *
 * Nothing here runs at import time: the local database, the network listener and the Supabase client are
 * made on the first getSync() call with the switch on.
 */

import { useSyncExternalStore } from 'react';

import { getSupabase } from '@/server/client';
import { isServerOn } from '@/server/switch';
import { SupabaseTransport } from '@/server/transport';

import { SyncEngine, type SyncStatus } from './engine';
import { currentlyOnline, watchNetwork } from './network';
import { makeLocalStore } from './store/local-store';

let engine: SyncEngine | null = null;

export function getSync(): SyncEngine | null {
  if (!isServerOn()) return null;
  if (engine) return engine;
  const supabase = getSupabase();
  if (!supabase) return null;
  const made = new SyncEngine({
    store: makeLocalStore(),
    transport: new SupabaseTransport(supabase),
    online: currentlyOnline(),
  });
  engine = made;
  watchNetwork((online) => void made.setOnline(online));
  void made.start();
  return made;
}

const OFF: SyncStatus = { online: true, pending: 0, stuck: 0, syncing: false };

/** Sync status for screens (pending count, online, last error). Stays at "nothing pending" while the switch is off. */
export function useSyncStatus(): SyncStatus {
  return useSyncExternalStore(
    (notify) => getSync()?.subscribe(notify) ?? (() => {}),
    () => getSync()?.getStatus() ?? OFF,
    () => OFF
  );
}

export { PENDING, SyncEngine, type SyncStatus } from './engine';
export * from './domain';
export { useOnline } from './network';
export { TABLES, ruleFor } from './rules';
