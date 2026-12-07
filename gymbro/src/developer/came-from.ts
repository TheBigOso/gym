/**
 * The name of the screen the developer came from, for "Attach the screen I was on" (GYM-77 function 6).
 * It reads the screen under the Developer panel in the app's own history. Opened straight from
 * its address, there is none, and the panel itself is named.
 */

import { useFocusEffect, useNavigation } from 'expo-router';
import { useCallback, useState } from 'react';

import { screenForPath, screens } from '@/shell/routes';

type NavRoute = { name: string; key?: string; state?: NavState; params?: Record<string, unknown> };
type NavState = { index?: number; routes: NavRoute[] };

function leaf(route: NavRoute): NavRoute {
  let at = route;
  while (at.state && at.state.routes.length > 0) {
    at = at.state.routes[at.state.index ?? at.state.routes.length - 1];
  }
  return at;
}

function nameFor(route: NavRoute): string | undefined {
  const end = leaf(route).name.split('/').filter((part) => !part.startsWith('('));
  const last = end[end.length - 1] ?? 'index';
  const path = last === 'index' ? '/' : `/${last}`;
  const screen = screenForPath(path);
  if (!screen || screen.path === screens.menu.path || screen.path === screens.developer.path) {
    return undefined;
  }
  return `${screen.number} ${screen.name}`;
}

export function screenBelow(state: NavState | undefined): string {
  const fallback = `${screens.developer.number} ${screens.developer.name}`;
  if (!state) return fallback;
  const top = state.index ?? state.routes.length - 1;
  for (let at = top - 1; at >= 0; at -= 1) {
    const name = nameFor(state.routes[at]);
    if (name) return name;
  }
  return fallback;
}

/** Worked out each time the panel comes into view. */
export function useCameFrom(): string {
  const navigation = useNavigation();
  const [cameFrom, setCameFrom] = useState(() =>
    screenBelow(navigation.getState() as NavState | undefined)
  );
  useFocusEffect(
    useCallback(() => {
      setCameFrom(screenBelow(navigation.getState() as NavState | undefined));
    }, [navigation])
  );
  return cameFrom;
}
