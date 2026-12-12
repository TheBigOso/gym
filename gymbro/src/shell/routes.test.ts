/// <reference types="node" />
/**
 * Node unit test for the one menu list and the one lit-row rule (GYM-252) in shell/routes.ts. Compile with tsc
 * (noCheck, nodenext) into a temporary folder and run with `node --test`, the same way scripts/check-social-server.py does.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { activeNavKey, menuLines, partOf, screens, type ScreenInfo } from './routes';

const all = menuLines;
const noDeveloper = menuLines.filter((line) => !line.developerOnly);

test('the one menu list keeps the decided order (GYM-188, GYM-190, GYM-95, GYM-02)', () => {
  assert.deepEqual(
    menuLines.map((line) => line.label),
    ['Go Pro', 'Exercises', 'Profile', 'Workout settings', 'Saved workouts', 'AI coach', 'Friends', 'Stats',
      'Settings', 'Privacy', 'Developer panel', 'Sign out']
  );
});

test('Settings and Privacy open their own parts of Profile; Stats opens Stats', () => {
  const byKey = Object.fromEntries(menuLines.map((line) => [line.key, line.path]));
  assert.equal(byKey.settings, '/profile?part=settings');
  assert.equal(byKey.privacy, '/profile?part=privacy');
  assert.equal(byKey.profile, '/profile');
  assert.equal(byKey.stats, screens.stats.path);
});

test('partOf reads the part of an address', () => {
  assert.equal(partOf('/profile?part=privacy'), 'privacy');
  assert.equal(partOf('/profile?part=settings&x=1'), 'settings');
  assert.equal(partOf('/profile'), undefined);
  assert.equal(partOf('/workout-settings?from=/menu'), undefined);
});

const cases: [ScreenInfo, string | undefined, { desktop: object; menu: object }][] = [
  [screens.home, undefined, { desktop: { main: 'home' }, menu: {} }],
  [screens.social, undefined, { desktop: { main: 'social' }, menu: { line: 'friends' } }],
  [screens.pickExercises, undefined, { desktop: { main: 'workout' }, menu: { line: 'exercises' } }],
  [screens.workout, undefined, { desktop: { main: 'workout' }, menu: {} }],
  [screens.leaderboard, undefined, { desktop: { main: 'leaderboard' }, menu: {} }],
  [screens.coach, undefined, { desktop: { main: 'coach' }, menu: { line: 'coach' } }],
  [screens.stats, undefined, { desktop: { line: 'stats' }, menu: { line: 'stats' } }],
  [screens.profile, undefined, { desktop: { line: 'profile' }, menu: { line: 'profile' } }],
  [screens.profile, 'settings', { desktop: { line: 'settings' }, menu: { line: 'settings' } }],
  [screens.profile, 'privacy', { desktop: { line: 'privacy' }, menu: { line: 'privacy' } }],
  [screens.workoutSettings, undefined, { desktop: { line: 'workout-settings' }, menu: { line: 'workout-settings' } }],
  [screens.goPro, undefined, { desktop: { line: 'plan' }, menu: { line: 'plan' } }],
  [screens.developer, undefined, { desktop: { line: 'developer' }, menu: { line: 'developer' } }],
];

test('exactly one control is lit: the main button on the computer for the five places, else the line', () => {
  for (const [screen, part, want] of cases) {
    assert.deepEqual(activeNavKey(screen, part, all, true), want.desktop, `computer ${screen.path} ${part ?? ''}`);
    assert.deepEqual(activeNavKey(screen, part, all, false), want.menu, `menu ${screen.path} ${part ?? ''}`);
  }
});

test('never more than one key, and Sign out is never lit', () => {
  for (const screen of Object.values(screens) as ScreenInfo[]) {
    for (const part of [undefined, 'settings', 'privacy']) {
      for (const withMain of [true, false]) {
        const lit = activeNavKey(screen, part, all, withMain);
        assert.ok(Object.keys(lit).length <= 1, `${screen.path} lit ${JSON.stringify(lit)}`);
        assert.notEqual(lit.line, 'sign-out');
      }
    }
  }
});

test('the Developer panel line is not lit for an account that does not see it', () => {
  assert.deepEqual(activeNavKey(screens.developer, undefined, noDeveloper, false), {});
});

test('an unknown screen and Sign in light nothing', () => {
  assert.deepEqual(activeNavKey(undefined, undefined, all, true), {});
  assert.deepEqual(activeNavKey(screens.signIn, undefined, all, true), {});
});
