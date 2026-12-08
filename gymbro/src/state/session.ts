/**
 * Stand-in for the three facts the app frame needs (GYM-02):
 * the plan (GYM-75, GYM-94), developer status (GYM-77) and a workout in progress (GYM-92).
 * Each is replaced by its real source when that ticket is built.
 * On the web, a test can set the starting values in the address,
 * for example ?plan=pro&developer=0&workout=1&signedOut=1.
 */

import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

import { standInFavorites, standInHistory, type HistoryEntry } from '@/home/history';

export type Session = {
  signedIn: boolean;
  plan: 'free' | 'pro';
  /** Which Pro plan: the Menu's plan line names it. Go Pro (GYM-75) sets it when buying. A test sets ?proPlan=yearly. */
  proPeriod: 'monthly' | 'yearly';
  isDeveloper: boolean;
  workoutInProgress: boolean;
  profileName: string;
  goal: string;
  /** The first day of a new account has no ads at all (GYM-111). */
  noAdsToday: boolean;
  /** Muscle groups ticked on Home today (GYM-86). Kept while the person moves between screens. */
  selectedGroups: string[];
  /** Muscle groups starred on Home (GYM-87). Starred groups come first. */
  starredGroups: string[];
  /**
   * Stand-in for the exercises picked today (GYM-123): how many are picked in each muscle group.
   * Pick exercises (GYM-06) replaces it. A test can set it in the address, for example ?picked=Chest:2,Back:1.
   */
  pickedToday: Record<string, number>;
  /** The exercises picked today, in the order picked (GYM-44, GYM-83). `pickedToday` is kept in step with it. */
  pickedExercises: string[];
  /** Home's two questions and its short message live here so a resized window does not lose them. */
  addExercisesAsk: boolean;
  resumeOrStopAsk: boolean;
  todayMessage: string;
  /** What is typed in the Home search box. Shared by the box on a phone and the box in the top bar. */
  searchText: string;
  /** The exercise last opened from a search result. The Workout screen (GYM-123) reads it. */
  openedExercise: string;
  /** Stand-in workout history, most recent first (GYM-86). */
  history: HistoryEntry[];
  /** Starred exercises, by id (GYM-14, GYM-87). They show under Favorites on Home. */
  starredExercises: string[];
  /** A workout from an earlier day was left unfinished (GYM-93). A test sets it with ?unfinished=1. */
  unfinishedEarlier: boolean;
  /** Which of the three steps Pick exercises shows (GYM-51): muscle groups, the exercise list, or Your workout. */
  pickStep: 'groups' | 'exercises' | 'workout';
  /** Days left of a cancelled Pro, only in its last 14 days (GYM-199). A test sets it with ?proEnds=9. */
  proEndsInDays: number | null;
  /**
   * The last screen shown that is not the Menu or the Developer panel, by path (empty before the first one).
   * The shell keeps it; the Developer panel reads it for "Attach the screen I was on" (GYM-77).
   */
  lastScreen: string;
  /**
   * The screens the person went through to reach the one showing, oldest first, by path (Menu, sheets,
   * Sign in and the ad left out). The shell keeps it; the back button goes to the one before the last,
   * and to the screen's fixed back place only when there is none (a fresh load).
   */
  trail: string[];
};

/** Test and development builds only: the address switches below and the stand-in developer status never reach a release build. */
const testBuild = __DEV__ || process.env.EXPO_PUBLIC_TEST_BUILD === '1';

function startingSession(): Session {
  const session: Session = {
    signedIn: true,
    plan: 'free',
    proPeriod: 'monthly',
    // Developer status comes from the server (GYM-77.1). Until then only test builds have it.
    isDeveloper: testBuild,
    workoutInProgress: false,
    profileName: 'TheBigOso#7777',
    goal: 'muscle size',
    noAdsToday: false,
    selectedGroups: [],
    starredGroups: ['Chest', 'Back'],
    pickedToday: {},
    pickedExercises: [],
    addExercisesAsk: false,
    resumeOrStopAsk: false,
    todayMessage: '',
    searchText: '',
    openedExercise: '',
    history: standInHistory,
    starredExercises: standInFavorites,
    unfinishedEarlier: false,
    pickStep: 'groups',
    proEndsInDays: null,
    lastScreen: '',
    trail: [],
  };
  if (testBuild && Platform.OS === 'web' && typeof window !== 'undefined') {
    const query = new URLSearchParams(window.location.search);
    if (query.get('plan') === 'pro') session.plan = 'pro';
    if (query.get('proPlan') === 'yearly') session.proPeriod = 'yearly';
    if (query.get('developer') === '0') session.isDeveloper = false;
    if (query.get('workout') === '1') session.workoutInProgress = true;
    if (query.get('signedOut') === '1') session.signedIn = false;
    const name = query.get('name');
    if (name) session.profileName = name;
    const picked = query.get('picked');
    if (picked) {
      for (const part of picked.split(',')) {
        const [group, count] = part.split(':');
        if (group && Number(count) > 0) session.pickedToday[group] = Number(count);
      }
    }
    if (query.get('history') === '0') {
      session.history = [];
      session.starredExercises = [];
    }
    if (query.get('unfinished') === '1') session.unfinishedEarlier = true;
    if (query.get('noAds') === '1') session.noAdsToday = true;
    // Test builds also take 0, the last day ("Pro ends today").
    const proEndsText = query.get('proEnds');
    const proEnds = Number(proEndsText);
    const lowest = process.env.EXPO_PUBLIC_TEST_BUILD === '1' || __DEV__ ? 0 : 1;
    if (proEndsText !== null && proEndsText !== '' && Number.isInteger(proEnds) && proEnds >= lowest && proEnds <= 14) {
      session.plan = 'pro';
      session.proEndsInDays = proEnds;
    }
    const step = query.get('step');
    if (step === 'groups' || step === 'exercises' || step === 'workout') session.pickStep = step;
    const selected = query.get('selected');
    if (selected) session.selectedGroups = selected.split(',').filter(Boolean);
  }
  return session;
}

let current: Session = startingSession();
const listeners = new Set<() => void>();

export function setSession(change: Partial<Session>) {
  current = { ...current, ...change };
  listeners.forEach((listener) => listener());
}

/** The session now, for code outside a render (an effect or a press). */
export function getSession(): Session {
  return current;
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
