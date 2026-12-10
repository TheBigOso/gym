/**
 * The Wi-Fi only downloads setting on phones (GYM-241 finish), kept in a small file in the document folder with
 * expo-file-system (approved 2026-12-09). It sits beside, not inside, the exercise-models folder, so Clear on
 * Profile does not reset it. The browser keeps it in localStorage instead (model-prefs.web.ts).
 */

import { File, Paths } from 'expo-file-system';

export type ModelPrefs = { wifiOnly: boolean };
const file = () => new File(Paths.document, 'exercise-model-prefs.json');

export async function loadModelPrefs(): Promise<ModelPrefs | null> {
  try {
    const saved = file();
    if (!saved.exists) return null;
    const value = JSON.parse(await saved.text()) as Partial<ModelPrefs>;
    return typeof value.wifiOnly === 'boolean' ? { wifiOnly: value.wifiOnly } : null;
  } catch {
    return null;
  }
}

export async function saveModelPrefs(prefs: ModelPrefs): Promise<void> {
  try {
    const saved = file();
    if (!saved.exists) saved.create({ intermediates: true });
    await saved.write(JSON.stringify(prefs));
  } catch {
    // A failed write only means the default (Wi-Fi only) comes back next time the app opens.
  }
}
