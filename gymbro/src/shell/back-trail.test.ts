/// <reference types="node" />
/**
 * Node unit test for shell/back-trail.ts (GYM-248): Back goes where you came from, everywhere, and names it.
 * Run with scripts/check-back-trail.py (compiles to plain JavaScript and runs `node --test`, 10 times by default).
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { backTargetFor, longest, nextTrail, pickStepNames, trailChange } from './back-trail';
import { screens, type ScreenInfo } from './routes';

const s = screens as Record<string, ScreenInfo>;
const P = {
  home: s.home.path,
  pick: s.pickExercises.path,
  workout: s.workout.path,
  stats: s.stats.path,
  leaderboard: s.leaderboard.path,
  profile: s.profile.path,
  social: s.social.path,
};
const state = (trail: string[], pickStep: 'groups' | 'exercises' | 'workout' = 'groups', pickStepLeft: 'groups' | 'exercises' | 'workout' = 'groups') => ({
  trail,
  pickStep,
  pickStepLeft,
  lastScreen: trail[trail.length - 1] ?? '',
});

/** Shows each screen in turn, the way the shell does, and returns the trail. */
function walk(steps: [string, ('forward' | 'back')?][], start: string[] = []): string[] {
  let trail = start;
  for (const [path, move] of steps) trail = nextTrail(trail, path, move);
  return trail;
}

test('going forward moves a screen to the end, so Back names the screen really came from', () => {
  const trail = walk([[P.leaderboard, 'forward'], [P.profile, 'forward'], [P.stats, 'forward'], [P.profile, 'forward']]);
  assert.deepEqual(trail, [P.leaderboard, P.stats, P.profile]);
  assert.deepEqual(backTargetFor(s.profile, trail, 'groups'), { label: 'Stats', path: P.stats });
});

test('going back cuts the trail, so Back never loops between two screens', () => {
  let trail = [P.leaderboard, P.stats, P.profile];
  trail = nextTrail(trail, P.stats, 'back');
  assert.deepEqual(trail, [P.leaderboard, P.stats]);
  assert.deepEqual(backTargetFor(s.stats, trail, 'groups'), { label: 'Leaderboard', path: P.leaderboard });
  trail = nextTrail(trail, P.leaderboard, 'back');
  assert.deepEqual(trail, [P.leaderboard]);
  assert.equal(backTargetFor(s.leaderboard, trail, 'groups'), undefined, 'a main place has no back button');
});

test('the browser or phone back (not told) to a screen on the trail is a step back; a new screen is forward', () => {
  assert.deepEqual(nextTrail([P.home, P.stats, P.profile], P.stats), [P.home, P.stats]);
  assert.deepEqual(nextTrail([P.home, P.stats], P.profile), [P.home, P.stats, P.profile]);
  const same = [P.home, P.stats];
  assert.equal(nextTrail(same, P.stats, 'forward'), same, 'showing the last screen again changes nothing');
});

test('each screen is on the trail once, and the trail keeps at most the longest number of screens', () => {
  let trail: string[] = [];
  for (let i = 0; i < longest + 5; i++) trail = nextTrail(trail, `/screen-${i}`, 'forward');
  assert.equal(trail.length, longest);
  assert.equal(trail[trail.length - 1], `/screen-${longest + 4}`);
  trail = nextTrail(trail, trail[0], 'forward');
  assert.equal(new Set(trail).size, trail.length);
});

test('Back from How to do it names the step Pick exercises was left on: "Exercises", and after Start workout "Your workout"', () => {
  const trail = [P.home, P.pick, P.workout];
  assert.deepEqual(backTargetFor(s.workout, trail, 'exercises'), { label: 'Exercises', path: P.pick });
  assert.deepEqual(backTargetFor(s.workout, trail, 'workout'), { label: 'Your workout', path: P.pick });
  assert.deepEqual(backTargetFor(s.workout, trail, 'groups'), { label: 'Muscle groups', path: P.pick });
  assert.equal(pickStepNames.exercises, 'Exercises', 'GYM-83 keeps the word Exercises');
});

test('going back into Pick exercises lands on the step it was left on; going forward opens step 1', () => {
  const left = state([P.home, P.pick, P.workout], 'groups', 'exercises');
  const back = trailChange(left, s.pickExercises, s.workout, 'back');
  assert.equal(back.pickStep, 'exercises');
  assert.deepEqual(back.trail, [P.home, P.pick]);
  const browser = trailChange(left, s.pickExercises, s.workout, undefined);
  assert.equal(browser.pickStep, 'exercises', 'the browser or phone back does the same as the back button');
  const forward = trailChange(left, s.pickExercises, s.workout, 'forward');
  assert.equal(forward.pickStep, undefined, 'the main button or a Menu line still opens Muscle groups');
  assert.deepEqual(forward.trail, [P.home, P.workout, P.pick]);
});

test('closing the Menu or Search all over Pick exercises lands on the same step', () => {
  const overMenu = trailChange(state([P.home, P.pick], 'groups', 'workout'), s.pickExercises, s.menu, undefined);
  assert.equal(overMenu.pickStep, 'workout');
  assert.equal(overMenu.trail, undefined, 'the trail is unchanged');
  const overSearch = trailChange(state([P.home, P.pick], 'groups', 'exercises'), s.pickExercises, s.searchExercises, 'back');
  assert.equal(overSearch.pickStep, 'exercises');
  const same = trailChange(state([P.home, P.pick], 'exercises', 'exercises'), s.pickExercises, s.menu, undefined);
  assert.equal(same.pickStep, undefined, 'nothing to change when it is already on that step');
});

test('a fresh load or a link with no history shows the screen’s own parent, named', () => {
  assert.deepEqual(backTargetFor(s.workout, [], 'groups'), { label: 'Exercises', path: P.pick });
  assert.deepEqual(backTargetFor(s.stats, [], 'groups'), { label: 'Home', path: P.home });
  assert.deepEqual(backTargetFor(s.profile, [], 'groups'), { label: 'Home', path: P.home });
  assert.deepEqual(backTargetFor(s.developer, [], 'groups'), { label: 'Home', path: P.home });
  assert.deepEqual(backTargetFor(s.goPro, [], 'groups'), { label: 'Home', path: P.home });
  assert.deepEqual(backTargetFor(s.progressPhotos, [], 'groups'), { label: 'Profile', path: P.profile });
  assert.deepEqual(backTargetFor(s.workoutSettings, [], 'groups'), { label: 'Profile', path: P.profile });
  // Opened straight from its address, the screen is the only one on the trail.
  assert.deepEqual(backTargetFor(s.stats, [P.stats], 'groups'), { label: 'Home', path: P.home });
});

test('main places have no back button', () => {
  for (const key of ['home', 'pickExercises', 'leaderboard', 'social', 'coach']) {
    assert.equal(backTargetFor(s[key], [P.home, P.stats, s[key].path], 'groups'), undefined, key);
  }
});

test('Go Pro always goes back Home, whichever way the person came in (GYM-113)', () => {
  assert.deepEqual(backTargetFor(s.goPro, [P.leaderboard, s.goPro.path], 'groups'), { label: 'Home', path: P.home });
  assert.deepEqual(backTargetFor(s.goPro, [P.profile], 'groups'), { label: 'Home', path: P.home });
});

test('sheets go back to where they were opened: consent to Profile or Social, Weight class to the Leaderboard', () => {
  assert.deepEqual(backTargetFor(s.consent, [P.home, P.profile], 'groups'), { label: 'Profile', path: P.profile });
  assert.deepEqual(backTargetFor(s.consent, [P.home, P.social], 'groups'), { label: 'Social', path: P.social });
  assert.deepEqual(backTargetFor(s.consent, [], 'groups'), { label: 'Social', path: P.social }, 'Social on a fresh load');
  assert.deepEqual(backTargetFor(s.weightClass, [P.leaderboard], 'groups'), { label: 'Leaderboard', path: P.leaderboard });
  assert.deepEqual(backTargetFor(s.searchExercises, [P.pick], 'exercises'), { label: 'Exercises', path: P.pick });
});

test('sheets and the Menu are never put on the trail; Sign in starts a new way through the app', () => {
  assert.equal(trailChange(state([P.home]), s.consent, s.home, 'forward').trail, undefined);
  assert.equal(trailChange(state([P.home]), s.menu, s.home, 'forward').trail, undefined);
  assert.deepEqual(trailChange(state([P.home, P.stats]), s.signIn, s.stats, 'forward').trail, []);
});

test('the Developer panel’s "came from" skips the Menu and the panel itself', () => {
  assert.equal(trailChange(state([P.social]), s.menu, s.social, 'forward').lastScreen, undefined);
  assert.equal(trailChange(state([P.social]), s.developer, s.menu, 'forward').lastScreen, undefined);
  assert.equal(trailChange(state([P.social]), s.stats, s.social, 'forward').lastScreen, P.stats);
});
