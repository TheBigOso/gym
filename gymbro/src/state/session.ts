/**
 * Stand-in for the three facts the app frame needs (GYM-02):
 * the plan (GYM-75, GYM-94), developer status (GYM-77) and a workout in progress (GYM-92).
 * Each is replaced by its real source when that ticket is built.
 * On the web, a test can set the starting values in the address,
 * for example ?plan=pro&developer=0&workout=1&signedOut=1.
 */

import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

export type Session = {
  signedIn: boolean;
  plan: 'free' | 'pro';
  isDeveloper: boolean;
  workoutInProgress: boolean;
  profileName: string;
  goal: string;
  /** The first day of a new account has no ads at all (GYM-111). */
  noAdsToday: boolean;
};

function startingSession(): Session {
  const session: Session = {
    signedIn: true,
    plan: 'free',
    isDeveloper: true,
    workoutInProgress: false,
    profileName: 'TheBigOso#7777',
    goal: 'muscle size',
    noAdsToday: false,
  };
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const query = new URLSearchParams(window.location.search);
    if (query.get('plan') === 'pro') session.plan = 'pro';
    if (query.get('developer') === '0') session.isDeveloper = false;
    if (query.get('workout') === '1') session.workoutInProgress = true;
    if (query.get('signedOut') === '1') session.signedIn = false;
    const name = query.get('name');
    if (name) session.profileName = name;
  }
  return session;
}

let current: Session = startingSession();
const listeners = new Set<() => void>();

export function setSession(change: Partial<Session>) {
  current = { ...current, ...change };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useSession(): Session {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => current
  );
}
