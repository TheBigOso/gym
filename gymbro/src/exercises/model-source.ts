/**
 * The exercise models for this build (GYM-241): bundled in test builds, downloaded from Supabase Storage and saved
 * on the device in server builds. The rules are in model-core.ts; the saving is model-store.ts (phones) and
 * model-store.web.ts (browsers).
 *
 * Which builds bundle the top 50 models (about 72 MB), decided at build time so a server build carries none of them:
 * - EXPO_PUBLIC_MODEL_SOURCE=bundle: always bundled. EXPO_PUBLIC_MODEL_SOURCE=storage: never bundled (the check
 *   scripts/check-model-storage.py builds a test build this way against a local stand-in for Storage).
 * - Otherwise bundled in test builds (EXPO_PUBLIC_TEST_BUILD=1, so the check scripts never need a network) and in
 *   builds with the server switch off (there is nothing to download from); downloaded in server builds.
 * build-tools/inline-test-flag.js writes these flags into every bundle as literals, so the minifier drops the
 * require below, and with it every .glb, from a server build. The test is written inline on purpose (see
 * src/server/gate.ts for why an imported constant is not enough).
 *
 * Downloads come from <EXPO_PUBLIC_SUPABASE_URL>/storage/v1/object/public/exercise-models/<path>, the public bucket
 * made by supabase/migrations/10700_exercise_models_bucket.sql; no key is needed to read it.
 *
 * GYM-241 finish: downloads use Wi-Fi only unless the person turns that off on Profile (setWifiOnly, kept on the
 * device by model-prefs.ts), the network comes from netinfo (model-network.ts), and Save for offline or Download all
 * that stopped for no connection or for Wi-Fi goes on by itself when downloads may start again.
 */

import { useSyncExternalStore } from 'react';

import manifestJson from '@/data/model-manifest.json';

import { createModelSource, type Manifest, type ModelError } from './model-core';
import { currentConnection, networkKnown, watchModelNetwork } from './model-network';
import { loadModelPrefs, saveModelPrefs } from './model-prefs';
import { modelStore } from './model-store';

const bundled: Record<string, number> | null =
  process.env.EXPO_PUBLIC_MODEL_SOURCE === 'bundle' ||
  (process.env.EXPO_PUBLIC_MODEL_SOURCE !== 'storage' &&
    (process.env.EXPO_PUBLIC_TEST_BUILD === '1' || process.env.EXPO_PUBLIC_USE_SERVER !== '1'))
    ? // eslint-disable-next-line @typescript-eslint/no-require-imports
      (require('./model-assets') as { models: Record<string, number> }).models
    : null;

/** The saved models line and the Save for offline progress, shared by the Workout screen and Profile. */
export type DownloadsState = {
  /** Saved models now: count and bytes; null until counted. `counted` is false where the browser cannot tell. */
  usage: { count: number; bytes: number; counted: boolean } | null;
  /**
   * Save for offline or Download all while it runs: models done of total, the current model's bytes, and which
   * control started it ('save' for today's picks, 'saved:<id>' for a saved workout).
   */
  saving: { done: number; total: number; received: number; bytes: number; for: string } | null;
  /** The last Save for offline, Download all or Clear result, in words. */
  note: string;
  noteTone: 'info' | 'warn';
  /** Which control the note answers, so it shows only next to that control: 'save', 'saved:<id>', 'clear' or ''. */
  noteFor: string;
  /** Downloads use Wi-Fi only (the default) unless the person turns this off on Profile. */
  wifiOnly: boolean;
  /** A Save for offline or Download all that stopped for the network and goes on by itself when it may. */
  waiting: { for: string; slugs: string[]; why: 'offline' | 'wifi-only' } | null;
};

let state: DownloadsState = { usage: null, saving: null, note: '', noteTone: 'info', noteFor: '', wifiOnly: true, waiting: null };
const listeners = new Set<() => void>();
function set(change: Partial<DownloadsState>) {
  state = { ...state, ...change };
  listeners.forEach((listen) => listen());
}

const serverUrl = (process.env.EXPO_PUBLIC_SUPABASE_URL ?? '').trim();
const downloading = bundled === null && serverUrl !== '';
/** Downloads were allowed again while a batch was still stopping, so it goes on as soon as it ends. */
let heardBack = false;

export const models = createModelSource({
  manifest: manifestJson as Manifest,
  bundled,
  serverUrl,
  store: modelStore,
  // Only builds that download models look at the network: test builds and switch-off builds stay as they were.
  network: downloading ? { connection: currentConnection, wifiOnly: () => state.wifiOnly, ready: () => ready } : undefined,
});

/** The first network answer and the saved Wi-Fi only setting, both known (see `ready` in model-core.ts). */
let ready: Promise<void> = Promise.resolve();
if (downloading) {
  watchModelNetwork(() => models.networkChanged());
  const prefsLoaded = loadModelPrefs().then((prefs) => {
    if (prefs && prefs.wifiOnly !== state.wifiOnly) {
      set({ wifiOnly: prefs.wifiOnly });
      models.networkChanged();
    }
  });
  ready = Promise.all([networkKnown(), prefsLoaded]).then(() => undefined);
  // A Save for offline or Download all that stopped for the network goes on by itself (already saved ones skip).
  models.onBack(() => {
    if (state.saving) heardBack = true;
    else if (state.waiting) void saveForOffline(state.waiting.slugs, state.waiting.for);
  });
}

export function useDownloads(): DownloadsState {
  return useSyncExternalStore(
    (listen) => {
      listeners.add(listen);
      return () => listeners.delete(listen);
    },
    () => state,
    () => state
  );
}

/** Counts the saved models again (after a download, Save for offline or Clear). */
export async function refreshUsage(): Promise<void> {
  try {
    set({ usage: await models.usage() });
  } catch {
    set({ usage: { count: 0, bytes: 0, counted: false } });
  }
}

/** The note after a Save for offline or Download all, in words. */
export function batchNote(result: { saved: number; total: number; error?: ModelError }, forKey: string): string {
  const error = result.error;
  if (error?.kind === 'offline') return `Saved ${result.saved} of ${result.total}. Paused: no connection. Saving goes on by itself when the connection is back.`;
  if (error?.kind === 'wifi-only')
    return `Saved ${result.saved} of ${result.total}. Waiting for Wi-Fi: this phone is on mobile data and downloads use Wi-Fi only. Saving goes on by itself on Wi-Fi, or turn off Wi-Fi only downloads in Profile, Settings.`;
  if (error) return `Saved ${result.saved} of ${result.total}. ${error.message}`;
  if (result.total === 0) return forKey === 'save' ? "Today's exercises are already saved for offline use." : "This workout's exercises are already saved for offline use.";
  return `Saved ${result.total} ${result.total === 1 ? 'exercise' : 'exercises'} for offline use. They play with no signal.`;
}

/**
 * Save for offline (today's picks, forKey 'save') and Download all (a saved workout, forKey 'saved:<id>'): downloads
 * every listed exercise's model that is not saved yet, one batch at a time. Stopped for no connection or for Wi-Fi,
 * it waits and goes on by itself when downloads may start again.
 */
export async function saveForOffline(slugs: string[], forKey = 'save'): Promise<void> {
  if (state.saving) return;
  const total = slugs.filter((slug) => models.has(slug)).length;
  heardBack = false;
  set({ saving: { done: 0, total, received: 0, bytes: 0, for: forKey }, note: '', noteFor: forKey, waiting: null });
  const result = await models.saveAll(slugs, ({ done, total, progress }) =>
    set({ saving: { done, total, received: progress?.received ?? 0, bytes: progress?.total ?? 0, for: forKey } })
  );
  const error: ModelError | undefined = result.error;
  const why = error?.kind === 'offline' || error?.kind === 'wifi-only' ? error.kind : null;
  set({
    saving: null,
    note: batchNote(result, forKey),
    noteTone: error ? 'warn' : 'info',
    noteFor: forKey,
    waiting: why ? { for: forKey, slugs, why } : null,
  });
  await refreshUsage();
  // The network came back while this batch was stopping: go on now, as no change is left to hear.
  if (why && heardBack && models.gate() === 'ok') void saveForOffline(slugs, forKey);
}

/** The Wi-Fi only downloads switch on Profile. Kept on this device; off lets downloads use mobile data. */
export function setWifiOnly(on: boolean): void {
  set({ wifiOnly: on });
  void saveModelPrefs({ wifiOnly: on });
  models.networkChanged();
}

/** Clear: removes every saved model. Each one downloads again the next time its exercise is opened. */
export async function clearDownloads(): Promise<void> {
  await models.clear();
  set({ waiting: null, note: 'Downloaded exercises cleared. Each one downloads again the next time you open it.', noteTone: 'info', noteFor: 'clear' });
  await refreshUsage();
}
