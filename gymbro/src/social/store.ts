/**
 * Social state (screen 8 and 8a): friends, friend requests, kudos, saved copies, what each way of
 * finding friends turned up, and the short message at the bottom of the screen.
 * Same pattern as src/state/today-workout.ts. Reset on reload. Nothing is sent anywhere:
 * the server (GYM-20.1, GYM-20.4, GYM-157, GYM-158, GYM-159, GYM-204, GYM-205) replaces it.
 */

import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

import { exerciseByName } from '@/pick/library';
import { addSaved } from '@/pick/saved/saved-store';
import { setProfile } from '@/profile/store';

import {
  contactMatches,
  contactsNotOnApp,
  facebookMatches,
  googleMatches,
  manyPeople,
  people,
  personById,
  standInFriends,
  standInInviteCode,
  standInPosts,
  standInRequests,
  type Person,
  type Post,
} from './stand-in';

export type ConsentKind = 'contacts' | 'facebook' | 'google';

/**
 * What a way of finding friends has done this session.
 * 'declined' is Not now: the app does not bring the screen up by itself again this session (GYM-163).
 */
export type FinderState = 'unasked' | 'declined' | 'matched' | 'none' | 'refused';

export type Suggestion = {
  /** A person on gymbro, or a contact who is not (key starts with "contact:"). */
  key: string;
  personId?: string;
  contactName?: string;
  from: ConsentKind;
};

export type Notice = { id: number; text: string; undo?: () => void };

export type SocialState = {
  friends: string[];
  /** Incoming friend requests, oldest first. */
  incoming: string[];
  /** Requests this person sent that are not answered yet. */
  sent: string[];
  blocked: string[];
  posts: Post[];
  /** Posts this person gave kudos to. A second tap takes it back (GYM-87). */
  kudos: string[];
  /** Shared posts saved as an editable copy (GYM-25). Saved workouts (stream 3) will list them. */
  saved: string[];
  finders: Record<ConsentKind, FinderState>;
  /** Contacts not on gymbro who were sent the invite. */
  invited: string[];
  inviteCode: string;
  notice: Notice | null;
  /** The Share with friends screen shows once, the first time a friend is added (GYM-20, GYM-163). */
  shareAsked: boolean;
};

/** What a test asked each finder to return, from the address. */
const outcomes: Record<ConsentKind, FinderState> = { contacts: 'matched', facebook: 'matched', google: 'matched' };

function startingState(): SocialState {
  const state: SocialState = {
    friends: [...standInFriends],
    incoming: [...standInRequests],
    sent: [],
    blocked: [],
    posts: [...standInPosts],
    kudos: [],
    saved: [],
    finders: { contacts: 'unasked', facebook: 'unasked', google: 'unasked' },
    invited: [],
    inviteCode: standInInviteCode,
    notice: null,
    shareAsked: true,
  };
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const query = new URLSearchParams(window.location.search);
    const mode = query.get('social');
    if (mode === 'new' || mode === 'first') {
      state.friends = [];
      state.incoming = mode === 'first' ? ['sky'] : [];
      state.posts = [];
      state.shareAsked = false;
    }
    if (mode === 'many') {
      state.friends = [...state.friends, ...manyPeople.slice(0, 12).map((person) => person.id)];
      state.incoming = [...state.incoming, ...manyPeople.slice(12).map((person) => person.id)];
    }
    for (const kind of ['contacts', 'facebook', 'google'] as const) {
      const value = query.get(kind);
      if (value === 'none') outcomes[kind] = 'none';
      if (value === 'refused' && kind === 'contacts') outcomes[kind] = 'refused';
    }
  }
  return state;
}

let current: SocialState = startingState();
const listeners = new Set<() => void>();

function set(change: Partial<SocialState>) {
  current = { ...current, ...change };
  listeners.forEach((listener) => listener());
}

export function getSocial(): SocialState {
  return current;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useSocial(): SocialState {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => current
  );
}

// ---- The short message at the bottom (GYM-87: no button is silent) ----

let noticeTimer: ReturnType<typeof setTimeout> | undefined;
let noticeCount = 0;

/** Shows a short message. With an undo it stays about 10 seconds (GYM-204), else about 4. */
export function say(text: string, undo?: () => void) {
  if (noticeTimer) clearTimeout(noticeTimer);
  noticeCount += 1;
  const id = noticeCount;
  set({ notice: { id, text, undo } });
  noticeTimer = setTimeout(() => {
    if (current.notice?.id === id) set({ notice: null });
  }, undo ? 10000 : 4000);
}

export function clearNotice() {
  if (noticeTimer) clearTimeout(noticeTimer);
  set({ notice: null });
}

// ---- Friends ----

export function nameOf(id: string): string {
  return personById(id)?.profileName ?? 'Someone';
}

const without = (list: string[], id: string) => list.filter((item) => item !== id);

export function sendRequest(id: string) {
  if (current.sent.includes(id) || current.friends.includes(id)) return;
  // A request from someone who already asked this person simply makes them friends.
  if (current.incoming.includes(id)) return;
  set({ sent: [...current.sent, id] });
  say(`Request sent to ${nameOf(id)}. You are friends once they accept.`);
}

/** Accept a request. True when this was the first friend and Share with friends should show now. */
export function acceptRequest(id: string): boolean {
  if (!current.incoming.includes(id)) return false;
  const first = current.friends.length === 0 && !current.shareAsked;
  set({ incoming: without(current.incoming, id), friends: [...current.friends, id], shareAsked: current.shareAsked || first });
  say(`You and ${nameOf(id)} are now friends.`);
  return first;
}

/** Decline leaves the list at once, tells nobody, and can be undone for about 10 seconds (GYM-159, GYM-204). */
export function declineRequest(id: string) {
  const at = current.incoming.indexOf(id);
  if (at < 0) return;
  set({ incoming: without(current.incoming, id) });
  say('Request declined.', () => {
    if (current.incoming.includes(id) || current.friends.includes(id)) return;
    const incoming = [...current.incoming];
    incoming.splice(Math.min(at, incoming.length), 0, id);
    set({ incoming });
    say(`Request from ${nameOf(id)} is back.`);
  });
}

export function removeFriend(id: string) {
  if (!current.friends.includes(id)) return;
  set({ friends: without(current.friends, id) });
  say(`Removed ${nameOf(id)}. They no longer see anything you share.`);
}

export function blockPerson(id: string) {
  if (current.blocked.includes(id)) return;
  set({
    friends: without(current.friends, id),
    incoming: without(current.incoming, id),
    sent: without(current.sent, id),
    blocked: [...current.blocked, id],
  });
  say(`Blocked ${nameOf(id)}. They can no longer see you or find you.`);
}

export type SearchResult = { person: Person; isMe: false } | { isMe: true; text: string };

/**
 * Friend search (GYM-158): part of a profile name, the exact name and number, part of the private
 * name, or the exact email. People who turned off being found, and blocked people, never show.
 */
export function searchPeople(text: string, myProfileName: string, state: SocialState): SearchResult[] {
  const q = text.trim().toLowerCase();
  if (q.length < 2) return [];
  const mine = myProfileName.toLowerCase();
  if (q === mine) return [{ isMe: true, text: 'That is you.' }];
  // Your own name without the number also says so; others with the same name still show under it.
  const me: SearchResult[] = q === mine.split('#')[0] ? [{ isMe: true, text: 'That is you.' }] : [];
  return me.concat(people
    .filter((person) => person.findable && !state.blocked.includes(person.id))
    .filter((person) => {
      const profile = person.profileName.toLowerCase();
      const namePart = profile.split('#')[0];
      return profile === q || namePart.includes(q) || person.realName.toLowerCase().includes(q) || person.email.toLowerCase() === q;
    })
    .map((person) => ({ person, isMe: false as const })));
}

// ---- Activity ----

export function toggleKudos(postId: string) {
  const had = current.kudos.includes(postId);
  set({ kudos: had ? without(current.kudos, postId) : [...current.kudos, postId] });
  say(had ? 'Kudos taken back.' : 'Kudos given.');
}

/** Takes the state as an argument so a memoizing compiler sees the change (never read `current` in render). */
export function kudosCount(post: Post, state: SocialState): number {
  return post.kudos + (state.kudos.includes(post.id) ? 1 : 0);
}

export function saveCopy(postId: string) {
  if (current.saved.includes(postId)) return;
  set({ saved: [...current.saved, postId] });
  // The copy is listed in Saved workouts on Pick exercises (joining pass), with the friend's sets and reps.
  const post = current.posts.find((item) => item.id === postId);
  if (post?.kind === 'shared') {
    const exercises = post.exercises
      .map((item) => ({ found: exerciseByName(item.name), item }))
      .filter((entry): entry is { found: NonNullable<typeof entry.found>; item: typeof entry.item } => Boolean(entry.found));
    addSaved({
      name: post.title,
      groups: Array.from(new Set(exercises.map((entry) => entry.found.group))),
      units: 'lb',
      exercises: exercises.map(({ found, item }) => ({
        id: found.id,
        sets: Array.from({ length: Math.max(1, Math.round(item.sets)) }, () => ({
          weight: post.withWeights && item.weight ? Number.parseFloat(item.weight) || 0 : 0,
          reps: item.reps,
          done: false,
        })),
      })),
    });
  }
  say('Saved to your workouts. Find the copy in Saved workouts on Pick exercises.');
}

/** Remove on the person's own posted comparison: no question first, photos stay private (GYM-205). */
export function removePost(postId: string) {
  set({ posts: current.posts.filter((post) => post.id !== postId) });
  say('Post removed');
}

/**
 * The posts this person may see: their own and their friends' (GYM-20). Posting a photo comparison
 * is Pro only (GYM-171), so a Free person has no posted comparison of their own to see or remove.
 */
export function visiblePosts(state: SocialState, plan: 'free' | 'pro'): Post[] {
  return state.posts.filter((post) =>
    post.author === 'me' ? plan === 'pro' || post.kind !== 'photos' : state.friends.includes(post.author)
  );
}

// ---- Finding friends (GYM-20, GYM-157, GYM-162, GYM-163) ----

const matchesFor: Record<ConsentKind, string[]> = {
  contacts: contactMatches,
  facebook: facebookMatches,
  google: googleMatches,
};

/**
 * The allow button of a consent screen. Stand-in: no contacts, Facebook or Google are read and
 * nothing is sent. The phone build reads contacts, scrambles them on the phone and sends only
 * the scrambled values (GYM-20.3, GYM-20.4); the Facebook and Google links come with GYM-157 and GYM-162.
 */
export function allowFinder(kind: ConsentKind) {
  const outcome = outcomes[kind];
  // The phone's own prompt was refused: the Profile Contacts switch stays off.
  if (kind === 'contacts' && outcome !== 'refused') {
    // The Profile Contacts switch turns on only after Allow contacts here (GYM-164).
    setProfile({ contacts: true });
    contactsAllowedHooks.forEach((hook) => hook());
  }
  set({ finders: { ...current.finders, [kind]: outcome } });
  if (outcome === 'matched') {
    const found = matchesFor[kind].filter(
      (id) => personById(id)?.findable && !current.friends.includes(id) && !current.blocked.includes(id)
    ).length;
    say(found === 1 ? 'Found 1 person you may know.' : `Found ${found} people you may know.`);
  } else if (outcome === 'refused') {
    say('Contacts were not used. Nothing was sent.');
  } else {
    say(kind === 'facebook' ? 'None of your Facebook friends use gymbro yet.' : kind === 'google' ? 'None of your Google contacts use gymbro yet.' : 'None of your contacts use gymbro yet.');
  }
}

/**
 * Extra listeners for a successful Allow contacts (GYM-164). Profile's Contacts switch is set directly in allowFinder.
 */
const contactsAllowedHooks = new Set<() => void>();
export function onContactsAllowed(hook: () => void) {
  contactsAllowedHooks.add(hook);
  return () => {
    contactsAllowedHooks.delete(hook);
  };
}

/** Not now: nothing is touched and the screen is not brought up by itself again this session. */
export function declineFinder(kind: ConsentKind) {
  if (current.finders[kind] === 'matched') return;
  set({ finders: { ...current.finders, [kind]: 'declined' } });
}

/** "Delete my contact matches" for the Profile Contacts card (GYM-164). Friends stay friends. */
export function deleteContactMatches() {
  set({ finders: { ...current.finders, contacts: 'unasked' }, invited: [] });
}

/** People you may know: matches who use the app and are not friends yet, then contacts to invite. */
export function suggestions(state: SocialState): Suggestion[] {
  const list: Suggestion[] = [];
  const seen = new Set<string>();
  for (const kind of ['contacts', 'facebook', 'google'] as const) {
    if (state.finders[kind] !== 'matched') continue;
    for (const id of matchesFor[kind]) {
      const person = personById(id);
      if (!person || !person.findable || seen.has(id)) continue;
      if (state.friends.includes(id) || state.blocked.includes(id)) continue;
      seen.add(id);
      list.push({ key: id, personId: id, from: kind });
    }
  }
  if (state.finders.contacts === 'matched') {
    for (const name of contactsNotOnApp) list.push({ key: `contact:${name}`, contactName: name, from: 'contacts' });
  }
  return list;
}

export function markInvited(key: string) {
  if (!current.invited.includes(key)) set({ invited: [...current.invited, key] });
}

/** Make a new code (GYM-160): the old code and link stop working. */
export function newInviteCode() {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 8; i += 1) {
    code += letters[Math.floor(Math.random() * letters.length)];
    if (i === 3) code += '-';
  }
  set({ inviteCode: code });
  say('New code made. The old code no longer works.');
}
