/**
 * Where the person came from (joining pass, wave 2). The shell keeps two facts in the session as the screen changes:
 * - `trail`: the screens on the way to the one showing. Coming back to a screen already on it cuts it back there,
 *   so going back and forth never grows it. The back button goes to the one before the last.
 * - `lastScreen`: the last screen that is not the Menu or the Developer panel (the panel's "came from").
 * Sheets, the Menu, Sign in and the ad are never back places.
 */

import { usePathname } from 'expo-router';
import { useEffect } from 'react';

import { getSession, setSession, useSession } from '@/state/session';

import { screenForPath, screens, type ScreenInfo } from './routes';

const longest = 20;

function isBackPlace(screen: ScreenInfo): boolean {
  return screen.frame === 'full' && screen.path !== screens.menu.path;
}

/** The new trail after `path` is shown. */
export function nextTrail(trail: string[], path: string): string[] {
  const at = trail.indexOf(path);
  if (at !== -1) return at === trail.length - 1 ? trail : trail.slice(0, at + 1);
  return [...trail, path].slice(-longest);
}

/** Keeps `trail` and `lastScreen` in step with the screen showing. Used once, by the shell. */
export function useTrailKeeper() {
  const pathname = usePathname();
  useEffect(() => {
    const screen = screenForPath(pathname);
    if (!screen) return;
    const session = getSession();
    const change: { trail?: string[]; lastScreen?: string } = {};
    if (isBackPlace(screen)) {
      const trail = nextTrail(session.trail, screen.path);
      if (trail !== session.trail) change.trail = trail;
    } else if (screen.frame === 'none' && !screen.signedOut) {
      // Sign in and the ad start a new way through the app. The legal pages (GYM-247) do not: Back returns.
      if (session.trail.length > 0) change.trail = [];
    }
    if (screen.path !== screens.menu.path && screen.path !== screens.developer.path && screen.frame !== 'none' && session.lastScreen !== screen.path) {
      change.lastScreen = screen.path;
    }
    if (change.trail || change.lastScreen !== undefined) setSession(change);
  }, [pathname]);
}

/**
 * Where the back button of `screen` goes, and what it says: the screen the person came from,
 * or the screen's fixed back place when there is none (opened straight from its address).
 */
export function useBackTarget(screen: ScreenInfo | undefined): { label: string; path: string } | undefined {
  const { trail } = useSession();
  const fixed = screen?.back;
  if (!screen || !fixed) return undefined;
  const at = trail.lastIndexOf(screen.path);
  const before = at > 0 ? trail[at - 1] : at === -1 && trail.length > 0 ? trail[trail.length - 1] : undefined;
  const came = before ? screenForPath(before) : undefined;
  if (!came || came.path === screen.path || came.path === fixed.path) return fixed;
  return { label: came.name, path: came.path };
}
