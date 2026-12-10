/**
 * Where the person came from (joining pass, wave 2; GYM-248). The shell keeps two facts in the session as the screen changes:
 * - `trail`: the screens on the way to the one showing, oldest first, each once. Going forward to a screen moves it to
 *   the end, so the back button always names the screen the person was really on just before. Going back (the back
 *   button, an in-screen Back, the browser or phone back) cuts the trail back to the screen landed on, so going back
 *   never loops between two screens.
 * - `lastScreen`: the last screen that is not the Menu or the Developer panel (the panel's "came from").
 * Sheets, the Menu, Sign in and the ad are never back places.
 *
 * Pick exercises has three steps on one screen. It goes back to its first step when it is left (pick-screen.tsx), and
 * remembers in `pickStepLeft` the step it was left on, so Back returns to that step and names it (GYM-248: Back from
 * "How to do it" used to land on Muscle groups).
 */

import { usePathname } from 'expo-router';
import { useEffect, useRef } from 'react';

import { getSession, setSession, useSession, type Session } from '@/state/session';

import { screenForPath, screens, type ScreenInfo } from './routes';

const longest = 20;

export type Move = 'forward' | 'back';

/** How the next screen change was asked for. Set just before navigating; read once by the trail keeper. */
let pending: { move: Move; at: number } | null = null;

/** Called by the app's own navigation (navigate.ts) just before it changes the screen. */
export function markMove(move: Move) {
  pending = { move, at: Date.now() };
}

function takeMove(): Move | undefined {
  const move = pending && Date.now() - pending.at < 3000 ? pending.move : undefined;
  pending = null;
  return move;
}

function isBackPlace(screen: ScreenInfo): boolean {
  return screen.frame === 'full' && screen.path !== screens.menu.path;
}

/** What each step of Pick exercises is called on a back button (the names on its step switch). */
export const pickStepNames: Record<Session['pickStep'], string> = {
  groups: 'Muscle groups',
  exercises: 'Exercises',
  workout: 'Your workout',
};

/**
 * The new trail after `path` is shown.
 * Forward: `path` moves to the end. Back: the trail is cut back to `path`.
 * Not told (the browser or phone back, or an address): a screen already on the trail is a step back, a new one is forward.
 */
export function nextTrail(trail: string[], path: string, move?: Move): string[] {
  const at = trail.indexOf(path);
  if (at === trail.length - 1 && at !== -1) return trail;
  if (at !== -1 && move !== 'forward') return trail.slice(0, at + 1);
  return [...trail.filter((entry) => entry !== path), path].slice(-longest);
}

/** Keeps `trail` and `lastScreen` in step with the screen showing. Used once, by the shell. */
export function useTrailKeeper() {
  const pathname = usePathname();
  // The screen shown before this one: closing the Menu or a sheet back onto Pick exercises is a step back too.
  const previous = useRef<ScreenInfo | undefined>(undefined);
  useEffect(() => {
    const move = takeMove();
    const screen = screenForPath(pathname);
    const before = previous.current;
    previous.current = screen;
    if (!screen) return;
    const session = getSession();
    const change: Partial<Session> = {};
    if (isBackPlace(screen)) {
      const onTrail = session.trail.includes(screen.path);
      const closedOver = before !== undefined && !isBackPlace(before) && session.trail[session.trail.length - 1] === screen.path;
      const wentBack = move === 'back' || (move === undefined && onTrail && (closedOver || session.trail[session.trail.length - 1] !== screen.path));
      const trail = nextTrail(session.trail, screen.path, move);
      if (trail !== session.trail) change.trail = trail;
      // The browser or phone back, or closing the Menu, into Pick exercises lands on the step it was left on, as Back does.
      if (wentBack && screen.path === screens.pickExercises.path && session.pickStep !== session.pickStepLeft) {
        change.pickStep = session.pickStepLeft;
      }
    } else if (screen.frame === 'none') {
      // Sign in and the ad start a new way through the app.
      if (session.trail.length > 0) change.trail = [];
    }
    if (screen.path !== screens.menu.path && screen.path !== screens.developer.path && screen.frame !== 'none' && session.lastScreen !== screen.path) {
      change.lastScreen = screen.path;
    }
    if (Object.keys(change).length > 0) setSession(change);
  }, [pathname]);
}

export type BackTarget = { label: string; path: string };

/**
 * Where the back button of `screen` goes, and what it says: the screen the person came from, or the screen's
 * fixed back place when there is none (opened straight from its address, or a screen whose ticket fixes it).
 * Pure, so the check and the hook agree.
 */
export function backTargetFor(screen: ScreenInfo | undefined, trail: string[], pickStepLeft: Session['pickStep']): BackTarget | undefined {
  const fixed = screen?.back;
  if (!screen || !fixed) return undefined;
  if (screen.fixedBack) return fixed;
  const at = trail.lastIndexOf(screen.path);
  // On the trail: the screen before it. Not on it (a sheet, or before the keeper has run): the last screen shown.
  const before = at > 0 ? trail[at - 1] : at === -1 && trail.length > 0 ? trail[trail.length - 1] : undefined;
  const came = before ? screenForPath(before) : undefined;
  if (!came || came.path === screen.path) return fixed;
  if (came.path === screens.pickExercises.path) return { label: pickStepNames[pickStepLeft], path: came.path };
  return { label: came.name, path: came.path };
}

export function useBackTarget(screen: ScreenInfo | undefined): BackTarget | undefined {
  const { trail, pickStepLeft } = useSession();
  return backTargetFor(screen, trail, pickStepLeft);
}
