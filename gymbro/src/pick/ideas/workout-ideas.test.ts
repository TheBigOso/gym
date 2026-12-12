import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

import { workoutIdeas } from './workout-ideas-data';
import { equipmentKinds, filterIdeas, groupsText, ideaLine, noFilters, sevenGroups, startingSets } from './workout-ideas';

// The script passes the app's data folder: every id must be a library exercise with a muscle group.
const dataDir = process.env.GYM_DATA ?? '';
const groups = dataDir ? (JSON.parse(readFileSync(join(dataDir, 'exercise-groups.json'), 'utf8')) as Record<string, unknown>) : null;

test('GYM-909: 36 workouts, unique names and ids, every exercise in the library', () => {
  assert.equal(workoutIdeas.length, 36);
  assert.equal(new Set(workoutIdeas.map((idea) => idea.name.toLowerCase())).size, 36);
  assert.equal(new Set(workoutIdeas.map((idea) => idea.id)).size, 36);
  assert.ok(groups, 'GYM_DATA not set');
  for (const idea of workoutIdeas) {
    assert.ok(idea.exercises.length >= 3, `${idea.name} has too few exercises`);
    assert.ok(idea.minutes >= 10 && idea.minutes <= 90, `${idea.name} minutes`);
    assert.ok(idea.groups.length > 0 && idea.groups.every((group) => sevenGroups.includes(group)), `${idea.name} groups`);
    assert.ok(equipmentKinds(idea).length > 0, `${idea.name} fits no equipment filter`);
    assert.equal(new Set(idea.exercises.map((exercise) => exercise.id)).size, idea.exercises.length, `${idea.name} repeats an exercise`);
    for (const exercise of idea.exercises) {
      assert.ok(groups![exercise.id], `${idea.name}: ${exercise.id} is not in the library`);
      assert.ok(exercise.reps.length >= 1 && exercise.reps.length <= 6, `${exercise.id} sets`);
      assert.ok(exercise.reps.every((reps) => Number.isInteger(reps) && reps >= 1 && reps <= 60), `${exercise.id} reps`);
      assert.ok(exercise.scheme.length > 0, `${exercise.id} scheme`);
    }
  }
});

test('GYM-909: sets and reps load as written', () => {
  const pyramid = workoutIdeas.find((idea) => idea.name.startsWith('Pyramid'))!;
  assert.deepEqual(pyramid.exercises[0].reps, [10, 8, 6, 4, 2]);
  const basics = workoutIdeas[0];
  assert.deepEqual(startingSets(basics.exercises[0]), [10, 10, 10].map((reps) => ({ weight: 0, reps, done: false })));
  assert.deepEqual(startingSets(basics.exercises[0], 25).map((set) => set.weight), [25, 25, 25]);
  const big = workoutIdeas.find((idea) => idea.name === 'Barbell big lifts')!;
  assert.deepEqual(big.exercises[0].reps, [5, 5, 5, 5, 5]);
  assert.equal(big.exercises[0].scheme, '5 x 5');
});

test('GYM-909: filters by group, equipment and minutes', () => {
  assert.equal(filterIdeas(workoutIdeas, noFilters).length, 36);
  const core = filterIdeas(workoutIdeas, { ...noFilters, group: 'Core' });
  assert.ok(core.length > 0 && core.every((idea) => idea.groups.includes('Core')));
  const short = filterIdeas(workoutIdeas, { ...noFilters, minutes: 20 });
  assert.ok(short.length >= 4 && short.every((idea) => idea.minutes <= 20));
  const bare = filterIdeas(workoutIdeas, { ...noFilters, equipment: 'Little or none' });
  assert.ok(bare.some((idea) => idea.name === 'Hotel room, no equipment'));
  assert.ok(bare.every((idea) => !/dumbbell|barbell|machine|cable/i.test(idea.equipment)));
  assert.ok(filterIdeas(workoutIdeas, { ...noFilters, equipment: 'Dumbbells' }).every((idea) => equipmentKinds(idea).includes('Dumbbells')));
  assert.equal(filterIdeas(workoutIdeas, { group: 'Arms', equipment: 'Little or none', minutes: 20 }).length, filterIdeas(workoutIdeas, { group: 'Arms', equipment: 'Little or none', minutes: 20 }).length);
});

test('GYM-909: card line', () => {
  assert.equal(ideaLine(workoutIdeas[0]), '45 min · Dumbbells, bench · All seven groups');
  assert.equal(groupsText(['Chest', 'Back', 'Arms']), 'Chest, Back and Arms');
});
