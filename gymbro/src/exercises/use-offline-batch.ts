/**
 * What Save for offline (today's picks) and Download all (a saved workout) show (GYM-241): which of the listed
 * exercises have a model, which still need a download, and this control's own progress, note and waiting state.
 * Both share one downloads state (model-source.ts), so only one batch runs at a time and each control shows only
 * its own progress and note.
 */

import { useEffect, useState } from 'react';

import { modelFor } from './top50';
import { sizeText } from './model-core';
import { models, useDownloads } from './model-source';

export function useOfflineBatch(ids: string[], forKey: string) {
  const downloads = useDownloads();
  const withModel = ids.filter((id) => modelFor(id));
  const [left, setLeft] = useState<{ key: string; ids: string[] } | null>(null);
  const key = `${withModel.join(',')}|${downloads.usage?.count ?? -1}|${downloads.saving ? 1 : 0}`;

  // Which of the exercises still need a download; checked again after each save or clear.
  useEffect(() => {
    if (!models.downloads) return;
    let live = true;
    models.notSaved(withModel).then((list) => live && setLeft({ key, ids: list }));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- key holds the list and the saved count
  }, [key]);

  const saving = downloads.saving?.for === forKey ? downloads.saving : null;
  const missing = left?.key === key ? left.ids : null;
  const percent = saving && saving.bytes > 0 ? Math.min(100, Math.floor((saving.received / saving.bytes) * 100)) : 0;
  const waiting = downloads.waiting?.for === forKey ? downloads.waiting : null;
  return {
    /** False in builds that bundle the models, or when none of the exercises has a model: show nothing. */
    shown: models.downloads && withModel.length > 0,
    withModel,
    missing,
    saving,
    /** "Saving 2 of 5, 40% of 1.4 MB" while this control's batch runs. */
    savingText: saving ? `Saving ${Math.min(saving.done + 1, saving.total)} of ${saving.total}, ${percent}% of ${sizeText(saving.bytes)}` : '',
    /** The progress bar's share, 0 to 1. */
    share: saving && saving.total > 0 ? (saving.done + percent / 100) / saving.total : 0,
    /** Another control's batch runs: this one waits its turn. */
    busy: Boolean(downloads.saving) && !saving,
    waiting,
    note: downloads.noteFor === forKey ? downloads.note : '',
    noteTone: downloads.noteTone,
  };
}
