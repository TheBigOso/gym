/**
 * Search on Home (GYM-13, GYM-96, GYM-120): muscle groups first, then exercises.
 * The exercise names come from a stand-in index made from the exercise animation files.
 * The server catalog (GYM-18, GYM-54) replaces it.
 */

import { muscleGroups } from './groups';

type Entry = [id: string, name: string, aliases: string[]];

export type ExerciseResult = { id: string; name: string };
export type SearchResults = { groups: string[]; exercises: ExerciseResult[]; moreExercises: number };

/** The most exercises listed under the box; the rest are counted, not listed. */
export const maxExerciseResults = 8;

let index: { entry: Entry; text: string }[] | null = null;

function words(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);
}

function load() {
  if (!index) {
    const entries = require('@/data/exercise-index.json') as Entry[];
    index = entries.map((entry) => ({ entry, text: ` ${words([entry[1], ...entry[2]].join(' ')).join(' ')}` }));
  }
  return index;
}

export function search(raw: string): SearchResults {
  const typed = words(raw);
  if (typed.length === 0) return { groups: [], exercises: [], moreExercises: 0 };
  const joined = typed.join(' ');

  const groups = muscleGroups.filter((group) => group.toLowerCase().includes(joined));

  // An exercise matches when every typed word starts a word of its name or an alias.
  const found = load().filter(({ text }) => typed.every((word) => text.includes(` ${word}`)));
  // Best first: the name starts with what was typed, then the name has every word,
  // then only an alias matches. Shorter names come before longer ones.
  const rank = ({ entry }: { entry: Entry }) => {
    const name = ` ${words(entry[1]).join(' ')}`;
    if (name.startsWith(` ${joined}`)) return 0;
    return typed.every((word) => name.includes(` ${word}`)) ? 1 : 2;
  };
  found.sort((a, b) => rank(a) - rank(b) || a.entry[1].length - b.entry[1].length);
  const exercises = found.slice(0, maxExerciseResults).map(({ entry }) => ({ id: entry[0], name: entry[1] }));
  return { groups, exercises, moreExercises: Math.max(0, found.length - exercises.length) };
}
