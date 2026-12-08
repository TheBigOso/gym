/**
 * The AI coach's own state (screen 10, GYM-19, GYM-78, GYM-79, GYM-133, GYM-177, GYM-178, GYM-196).
 * Same pattern as src/state/today-workout.ts. Reset on reload, like the rest of the stand-in.
 * The server replaces it: the conversation and the proposal live in `coach_messages` (GYM-178),
 * and the accepted coach workout in the saved workouts table (GYM-177).
 *
 * The accepted coach workout (`saved`) is kept here for now. The integrator hands it to the coach row at the
 * top of Saved workouts in Pick exercises (stream 3 store); `useCoachWorkout` is the read side for that.
 *
 * On the web a test can set the starting state in the address:
 * ?about=Gorilla%20Row (opened from Ask the coach), ?critique=1 (opened from Ask AI for a critique),
 * ?offline=1 (no connection), ?limit=1 (daily message limit reached), ?mic=denied (microphone refused).
 */

import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

import type { PlannedSet } from '@/state/today-workout';

import { proposalVersions, savedConversation, type CannedReply, type CoachExercise } from './stand-in';

export type CoachMessage = {
  id: number;
  from: 'me' | 'coach';
  text: string;
  suggestions?: CoachExercise[];
  /** Adds the not medical advice line. */
  advice: boolean;
  /** Ids this answer's Add to today's workout added, so Undo can take exactly those out. */
  added?: string[];
  /** Update today's sets: each exercise's sets before this answer changed them, so Undo can put them back. */
  updatedFrom?: Record<string, PlannedSet[]>;
  /** A sent video and its form check (GYM-47). */
  video?: { title: string; seconds: number; deleted: boolean };
  formCheck?: boolean;
};

export type CoachState = {
  messages: CoachMessage[];
  /** What is in the message box. Kept when the person leaves the page or has no connection. */
  draft: string;
  /** The prefix put in the box by Ask the coach, so a message holding only it counts as empty (GYM-133). */
  filledPrefix: string;
  /** Asks the box to take the cursor, with the cursor at the end. Counts up on every request. */
  focusRequest: number;
  /** Which version of the proposed next workout shows on the card (GYM-178). */
  proposalVersion: number;
  /** The accepted coach workout: one at most, replaced by a new accept (GYM-177). */
  saved: { exercises: CoachExercise[]; acceptedAt: number } | null;
  /** Opened with Ask AI for a critique: shows the critique card. */
  critique: boolean;
  /** The next message sent is a change request for the next workout (after Change it). */
  changing: boolean;
  listening: boolean;
  micAsked: boolean;
  micDenied: boolean;
  /** Add a video: the limits notice, then consent before the first upload (GYM-47). */
  videoStep: 'none' | 'limits' | 'consent';
  videoConsent: boolean;
  offline: boolean;
  limitReached: boolean;
  /** A short message at the composer, such as "Message not sent: no connection." */
  notice: string;
};

let nextId = 1;
function message(from: 'me' | 'coach', reply: CannedReply): CoachMessage {
  return { id: nextId++, from, text: reply.text, suggestions: reply.suggestions, advice: reply.advice };
}

function startingState(): CoachState {
  const state: CoachState = {
    messages: savedConversation.map((item) => message(item.from, item.reply)),
    draft: '',
    filledPrefix: '',
    focusRequest: 0,
    proposalVersion: 0,
    saved: null,
    critique: false,
    changing: false,
    listening: false,
    micAsked: false,
    micDenied: false,
    videoStep: 'none',
    videoConsent: false,
    offline: false,
    limitReached: false,
    notice: '',
  };
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const query = new URLSearchParams(window.location.search);
    const about = query.get('about');
    if (about) {
      state.filledPrefix = `About ${about}: `;
      state.draft = state.filledPrefix;
      state.focusRequest = 1;
    }
    if (query.get('critique') === '1') state.critique = true;
    if (query.get('offline') === '1') state.offline = true;
    if (query.get('limit') === '1') state.limitReached = true;
    if (query.get('mic') === 'denied') state.micDenied = true;
  }
  return state;
}

let current: CoachState = startingState();
const listeners = new Set<() => void>();

export function setCoach(change: Partial<CoachState>) {
  current = { ...current, ...change };
  listeners.forEach((listener) => listener());
}

export function getCoach(): CoachState {
  return current;
}

export function newMessage(from: 'me' | 'coach', reply: CannedReply): CoachMessage {
  return message(from, reply);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useCoach(): CoachState {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => current
  );
}

/** The proposed next workout on the card. */
export function proposal(state: CoachState = current): CoachExercise[] {
  return proposalVersions[state.proposalVersion % proposalVersions.length];
}

/**
 * The accepted coach workout, or null. For the coach row at the top of Saved workouts (GYM-177):
 * the integrator reads this (or moves `saved` into the stream 3 store) when the two are joined.
 */
export function useCoachWorkout() {
  return useCoach().saved;
}
