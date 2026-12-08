/**
 * Profile and Progress photos (screens 9 and 9a, GYM-66, GYM-12 and the tickets they cite).
 * Everything here is a STAND-IN kept in memory on the device and reset on reload, like the rest of the app.
 * No server exists yet: nothing is sent anywhere, no photo is taken or uploaded, and no AI service is called.
 * The server (GYM-11, GYM-12, GYM-20, GYM-66, GYM-175, GYM-201) replaces it.
 * The profile name and goal are not kept here: they stay in the session (`profileName`, `goal`).
 * The weight unit is not kept here either: it is `units` in today's workout, so every screen shows the same one.
 * On the web a test can set the starting values in the address:
 *   ?facebookOnly=1  Facebook is the only sign in (GYM-167)
 *   ?photos=0        no progress photos yet
 *   ?removed=0       nothing in Recently removed workouts
 *   ?nameChanged=1   the name was changed less than 30 days ago (GYM-170)
 */

import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

import { dayNumber, type Height, type Weight } from './units';

export type Pose = 'front' | 'side' | 'back' | 'flexed';
export const poses: { key: Pose; label: string }[] = [
  { key: 'front', label: 'Front' },
  { key: 'side', label: 'Side' },
  { key: 'back', label: 'Back' },
  { key: 'flexed', label: 'Flexed' },
];

export type ProgressPhoto = {
  id: string;
  pose: Pose;
  /** Day number (see units.ts). Set when the photo is added and never changed (GYM-174). */
  day: number;
  /** The latest body weight when the photo was added, if any. */
  weight: Weight | null;
};

/** A comparison posted to friends for one pose (GYM-171, GYM-205). */
export type PostedComparison = { pose: Pose; photoIds: [string, string] };

export type RemovedWorkout = { id: string; name: string; daysLeft: number };

export type Suggestion = { id: string; exercise: string; text: string; status: 'New' | 'Fixed' | 'Dismissed'; reply: string };

export type SignInWay = 'email' | 'facebook';

export type FriendShare = 'workouts' | 'stats' | 'bodyWeight' | 'photos' | 'leaderboards';
export type WorldShare = 'world' | 'weightClass' | 'ratio' | 'ageGroup';
export type NoticeKind = 'friendRequest' | 'requestAccepted' | 'friendRecord' | 'commentReplies';

export type Profile = {
  /** Profile names and numbers already held by someone else, lower case (stand-in for the server check). */
  takenPairs: string[];
  /** Day of the last name or number change, or null. Sign-up does not count (GYM-170). */
  nameChangedDay: number | null;
  /** Pro only: a stand-in profile picture has been set (no camera yet). Free always shows the initial. */
  hasPicture: boolean;
  /** Each Make a new code stops the old one (GYM-160). */
  qrVersion: number;
  firstName: string;
  lastName: string;
  /** The confirmed sign-in email. */
  email: string;
  /** A new email waiting for its confirm link, or ''. */
  pendingEmail: string;
  phone: string;
  /** Four digits or ''. */
  birthYear: string;
  height: Height | null;
  weighIns: { day: number; weight: Weight }[];
  photos: ProgressPhoto[];
  posts: PostedComparison[];
  /** Photo comparison permission (GYM-175): never asked, allowed, or Not now. */
  photoPermission: 'unasked' | 'allowed' | 'notNow';
  friends: Record<FriendShare, boolean>;
  letPeopleFindMe: boolean;
  world: Record<WorldShare, boolean>;
  contacts: boolean;
  /** Which column the Leaderboard opens sorted by (GYM-191). */
  leaderboardSort: 'weight' | 'ratio';
  removedWorkouts: RemovedWorkout[];
  /** Workouts restored from Recently removed, for Saved workouts to pick up once it reads this store. */
  restoredWorkouts: RemovedWorkout[];
  notices: Record<NoticeKind, boolean>;
  signInWays: SignInWay[];
  suggestions: Suggestion[];
};

function start(): Profile {
  const day = dayNumber();
  const profile: Profile = {
    takenPairs: ['thebigoso#1234', 'thebigoso#1', 'thebigoso#42', 'lifter#7777', 'ryan#7777'],
    nameChangedDay: null,
    hasPicture: false,
    qrVersion: 1,
    firstName: 'Ryan',
    lastName: 'Oso',
    email: 'ryan@example.com',
    pendingEmail: '',
    phone: '',
    birthYear: '',
    height: { unit: 'in', value: 71 },
    weighIns: [
      { day: day - 42, weight: { unit: 'lb', value: 212 } },
      { day: day - 35, weight: { unit: 'lb', value: 210.5 } },
      { day: day - 28, weight: { unit: 'lb', value: 209 } },
      { day: day - 21, weight: { unit: 'lb', value: 209.4 } },
      { day: day - 14, weight: { unit: 'lb', value: 207.8 } },
      { day: day - 7, weight: { unit: 'lb', value: 206.2 } },
    ],
    photos: [
      { id: 'p-front-1', pose: 'front', day: day - 28, weight: { unit: 'lb', value: 209 } },
      { id: 'p-side-1', pose: 'side', day: day - 28, weight: { unit: 'lb', value: 209 } },
      { id: 'p-back-1', pose: 'back', day: day - 28, weight: { unit: 'lb', value: 209 } },
      { id: 'p-flexed-1', pose: 'flexed', day: day - 14, weight: { unit: 'lb', value: 207.8 } },
    ],
    posts: [],
    photoPermission: 'unasked',
    friends: { workouts: false, stats: false, bodyWeight: false, photos: false, leaderboards: false },
    letPeopleFindMe: false,
    world: { world: false, weightClass: false, ratio: false, ageGroup: false },
    contacts: false,
    leaderboardSort: 'weight',
    removedWorkouts: [
      { id: 'rw-1', name: 'Push day', daysLeft: 27 },
      { id: 'rw-2', name: 'Legs and core', daysLeft: 12 },
      { id: 'rw-3', name: 'Quick upper body', daysLeft: 1 },
    ],
    restoredWorkouts: [],
    notices: { friendRequest: true, requestAccepted: true, friendRecord: true, commentReplies: true },
    signInWays: ['email', 'facebook'],
    suggestions: [
      {
        id: 's-1',
        exercise: 'Barbell Bench Press',
        text: 'The bar path looks a little too far toward the neck.',
        status: 'Fixed',
        reply: 'Thanks, we moved the bar path lower. The new animation is live.',
      },
      { id: 's-2', exercise: 'Pull-up', text: 'Could the grip width be shown?', status: 'New', reply: '' },
    ],
  };
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const query = new URLSearchParams(window.location.search);
    if (query.get('facebookOnly') === '1') profile.signInWays = ['facebook'];
    if (query.get('photos') === '0') profile.photos = [];
    if (query.get('removed') === '0') profile.removedWorkouts = [];
    if (query.get('nameChanged') === '1') profile.nameChangedDay = day - 5;
  }
  return profile;
}

let current: Profile = start();
const listeners = new Set<() => void>();

export function setProfile(change: Partial<Profile>) {
  current = { ...current, ...change };
  listeners.forEach((listener) => listener());
}

export function getProfile(): Profile {
  return current;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useProfile(): Profile {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => current
  );
}

let nextId = 1;
export function newId(prefix: string): string {
  nextId += 1;
  return `${prefix}-${Date.now().toString(36)}-${nextId}`;
}

/** Deletes photos and takes down any posted comparison that uses one of them (GYM-171). */
export function deletePhotos(ids: string[]) {
  const gone = new Set(ids);
  setProfile({
    photos: current.photos.filter((photo) => !gone.has(photo.id)),
    posts: current.posts.filter((post) => !post.photoIds.some((id) => gone.has(id))),
  });
}

/** Splits "TheBigOso#7777" into the name and the number. */
export function splitProfileName(full: string): { name: string; tag: string } {
  const at = full.lastIndexOf('#');
  if (at < 0) return { name: full, tag: '' };
  return { name: full.slice(0, at), tag: full.slice(at + 1) };
}

export function pairTaken(name: string, tag: string, ownFull: string): boolean {
  const key = `${name.trim().toLowerCase()}#${Number(tag)}`;
  if (key === ownFull.toLowerCase().replace(/#0+(?=\d)/, '#')) return false;
  return current.takenPairs.includes(key);
}

/** A free number for a name, from 1 to 9999 (GYM-169). Null when every number is taken. */
export function freeNumber(name: string, ownFull: string): number | null {
  const lower = name.trim().toLowerCase();
  const held = new Set(current.takenPairs.filter((pair) => pair.startsWith(`${lower}#`)).map((pair) => Number(pair.split('#')[1])));
  if (held.size >= 9999) return null;
  for (let tries = 0; tries < 50; tries += 1) {
    const pick = 1 + Math.floor(Math.random() * 9999);
    if (!held.has(pick) && !pairTaken(name, String(pick), ownFull)) return pick;
  }
  for (let n = 1; n <= 9999; n += 1) if (!held.has(n)) return n;
  return null;
}
