/**
 * The Wi-Fi only downloads setting in the browser (GYM-241 finish), kept in localStorage. Phones keep it in a file
 * (model-prefs.ts).
 */

export type ModelPrefs = { wifiOnly: boolean };
const KEY = 'gymbro.exercise-model-prefs';

export async function loadModelPrefs(): Promise<ModelPrefs | null> {
  try {
    const value = JSON.parse(globalThis.localStorage?.getItem(KEY) ?? 'null') as Partial<ModelPrefs> | null;
    return value && typeof value.wifiOnly === 'boolean' ? { wifiOnly: value.wifiOnly } : null;
  } catch {
    return null;
  }
}

export async function saveModelPrefs(prefs: ModelPrefs): Promise<void> {
  try {
    globalThis.localStorage?.setItem(KEY, JSON.stringify(prefs));
  } catch {
    // Private mode without storage: the default (Wi-Fi only) comes back next visit.
  }
}
