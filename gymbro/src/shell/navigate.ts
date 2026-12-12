import { router, usePathname } from 'expo-router';
import { useCallback } from 'react';

import { signOut } from '@/server/auth';
import { getSession, setSession } from '@/state/session';

import { goProPath, href, screenForPath, screens, type MenuLine } from './routes';
import { useSheetLeave } from './sheet-leave';
import { markMove } from './trail';

/** Opens a screen on top of the one showing, for example a sheet or the Menu. */
export function open(path: string) {
  markMove('forward');
  router.navigate(href(path));
}

/**
 * Goes to a screen from anywhere: a main button, a menu line or a back button.
 * Each of the five main places keeps its own history, so moving between two of them
 * switches place, and anything else closes what is on top until the screen is reached.
 */
export function goTo(path: string, fromPath: string) {
  markMove('forward');
  move(path, fromPath);
}

function move(path: string, fromPath: string) {
  const from = screenForPath(fromPath)?.place;
  const to = screenForPath(path)?.place;
  if (from && to && from !== to) {
    router.navigate(href(path));
    return;
  }
  router.dismissTo(href(path));
}

/**
 * Goes back to `path`, the screen the person came from (a back button, a sheet's Close, an in-screen Back), GYM-248.
 * The trail is cut back to it, and Pick exercises opens on the step it was left on.
 */
export function goBack(path: string, fromPath: string) {
  markMove('back');
  const session = getSession();
  if (screenForPath(path)?.path === screens.pickExercises.path && session.pickStep !== session.pickStepLeft) {
    setSession({ pickStep: session.pickStepLeft });
  }
  move(path, fromPath);
}

export function openMenuLine(line: MenuLine, fromPath: string) {
  if (line.signsOut) {
    // Sign out asks nothing and loses nothing (GYM-95): a workout in progress is kept.
    // Server build: signs out of Supabase and clears this person's rows on the device; it marks the session signed
    // out at once, so the setSession below then has nothing more to do. With the switch off signOut() does nothing.
    void signOut();
    setSession({ signedIn: false });
    router.replace(href(line.path));
    return;
  }
  goTo(line.path, fromPath);
}

/** goTo for components: it reads the screen showing now by itself. */
export function useGoTo() {
  const pathname = usePathname();
  // Inside a sheet over a workout, the sheet closes first (GYM-251).
  const leaveSheet = useSheetLeave();
  return useCallback(
    (path: string) => {
      leaveSheet?.();
      goTo(path, pathname);
    },
    [pathname, leaveSheet],
  );
}

/** goBack for components: it reads the screen showing now by itself. */
export function useGoBack() {
  const pathname = usePathname();
  return useCallback((path: string) => goBack(path, pathname), [pathname]);
}

export function useOpenMenuLine() {
  const pathname = usePathname();
  return useCallback((line: MenuLine) => openMenuLine(line, pathname), [pathname]);
}

/** For locked cards: opens Go Pro with ?from= the screen showing, so a buyer lands back on it (GYM-75). */
export function useOpenGoPro() {
  const pathname = usePathname();
  const leaveSheet = useSheetLeave();
  return useCallback(() => {
    leaveSheet?.();
    goTo(goProPath(pathname), pathname);
  }, [pathname, leaveSheet]);
}
