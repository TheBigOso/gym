/// <reference types="node" />
/**
 * Node unit test for workout/suggested.ts (GYM-282, #972): the suggested weight beside the suggested reps. Run with
 * scripts/check-stats-server.py. Each case runs 10 times (GYM-100).
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { suggestedLabel, suggestedRepsText, suggestedSets, suggestedWeightText } from './suggested';

const plan = [{ reps: 10 }, { reps: 10 }, { reps: 8 }];

test('with a last time, every set suggests last time\'s weight beside the plan\'s reps (lb and kg)', () => {
  for (let run = 0; run < 10; run++) {
    const lb = suggestedSets(plan, 3, { weight: 135 });
    assert.deepEqual(lb, [{ weight: 135, reps: 10 }, { weight: 135, reps: 10 }, { weight: 135, reps: 8 }]);
    assert.equal(suggestedWeightText(lb[0], 'lb'), '135 lb');
    assert.equal(suggestedRepsText(lb[2]), '8 reps');
    const kg = suggestedSets(plan, 3, { weight: 61.2 });
    assert.equal(suggestedWeightText(kg[0], 'kg'), '61.2 kg');
    assert.equal(suggestedLabel(kg[1], 'kg'), 'Suggested: 61.2 kg, 10 reps');
  }
});

test('with no last time the weight is a dash, never a made-up number', () => {
  for (let run = 0; run < 10; run++) {
    const none = suggestedSets(plan, 3, undefined);
    assert.ok(none.every((s) => s.weight === null));
    assert.equal(suggestedWeightText(none[0], 'lb'), '–');
    assert.equal(suggestedWeightText(none[0], 'kg'), '–');
    assert.equal(suggestedLabel(none[0], 'lb'), 'Suggested: no weight yet, 10 reps');
  }
});

test('last time at bodyweight suggests Bodyweight; one rep says rep', () => {
  for (let run = 0; run < 10; run++) {
    const body = suggestedSets([{ reps: 1 }], 1, { weight: 0 });
    assert.equal(suggestedWeightText(body[0], 'lb'), 'Bodyweight');
    assert.equal(suggestedRepsText(body[0]), '1 rep');
  }
});

test('a set added today takes the plan\'s last set; a big weight gets a comma', () => {
  for (let run = 0; run < 10; run++) {
    const more = suggestedSets(plan, 5, { weight: 1225.5 });
    assert.equal(more.length, 5);
    assert.equal(more[4].reps, 8);
    assert.equal(suggestedWeightText(more[4], 'lb'), '1,225.5 lb');
    assert.deepEqual(suggestedSets([], 2, undefined), [{ weight: null, reps: 0 }, { weight: null, reps: 0 }]);
  }
});
