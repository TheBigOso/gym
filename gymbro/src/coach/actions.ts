/**
 * What the buttons on screen 10 do (GYM-79, GYM-78, GYM-133, GYM-177, GYM-178, GYM-196).
 * Replies come from the stand-in (./stand-in.ts) until the coach service exists.
 */

import { exerciseById } from '@/pick/library';
import { setPicked } from '@/pick/picks';
import { open } from '@/shell/navigate';
import { screens } from '@/shell/routes';
import { getTodayWorkout, setTodayWorkout, type PlannedSet } from '@/state/today-workout';

import { formCheck, heardWords, proposalVersions, replyTo, type CoachExercise } from './stand-in';
import { getCoach, newMessage, proposal, setCoach } from './store';

export const changePrefix = 'Change my next workout: ';

/** A message holding nothing, or only the filled "About ...: " or "Change my next workout: " text, is empty. */
export function isEmptyMessage(text: string, filledPrefix: string): boolean {
  const trimmed = text.trim();
  if (trimmed === '') return true;
  return [filledPrefix, changePrefix].some((prefix) => prefix.trim() !== '' && trimmed === prefix.trim());
}

/** Sends a message: it shows in the chat, the answer follows, and the box clears. Returns false when not sent. */
export function send(text: string): boolean {
  const state = getCoach();
  if (isEmptyMessage(text, state.filledPrefix)) {
    setCoach({ notice: 'Type a message first.' });
    return false;
  }
  if (state.offline) {
    // No connection: nothing is sent and the draft stays in the box (GYM-19).
    setCoach({ draft: text, notice: 'No connection. Your message is kept. Send it when you are back online.' });
    return false;
  }
  if (state.limitReached) {
    setCoach({ draft: text, notice: 'You have used all of today\'s messages. The AI coach can answer again tomorrow.' });
    return false;
  }
  const mine = newMessage('me', { text: text.trim(), advice: false });
  const isChange = state.changing || text.trim().toLowerCase().startsWith(changePrefix.trim().toLowerCase());
  if (isChange) {
    // Change it: the card at the top updates in place, and so does an accepted copy (GYM-178).
    const version = (state.proposalVersion + 1) % proposalVersions.length;
    const changed = proposalVersions[version];
    const answer = newMessage('coach', {
      text: state.saved
        ? 'Done. Your next workout at the top is updated, and so is the copy in Saved workouts.'
        : 'Done. Your next workout at the top is updated.',
      advice: true,
    });
    setCoach({
      messages: [...state.messages, mine, answer],
      proposalVersion: version,
      saved: state.saved ? { exercises: changed, acceptedAt: Date.now() } : null,
      draft: '',
      filledPrefix: '',
      changing: false,
      notice: '',
    });
    return true;
  }
  const answer = newMessage('coach', replyTo(text.trim()));
  setCoach({ messages: [...state.messages, mine, answer], draft: '', filledPrefix: '', notice: '' });
  return true;
}

/** Use this next time: one coach workout at most, so a new accept replaces the old one (GYM-177). */
export function acceptProposal() {
  setCoach({ saved: { exercises: proposal(), acceptedAt: Date.now() } });
}

/** Undo on the Saved for next time notice: the workout is no longer offered anywhere. */
export function undoAccept() {
  setCoach({ saved: null });
}

/** Change it: fills the box and saves nothing (GYM-178). */
export function startChange() {
  const state = getCoach();
  setCoach({ draft: changePrefix, filledPrefix: '', changing: true, focusRequest: state.focusRequest + 1, notice: '' });
}

/** A weight in the person's unit: pounds as they are, kilograms rounded to a half. */
export function weightIn(weightLb: number, units: 'lb' | 'kg'): number {
  if (units === 'lb') return weightLb;
  return Math.round(weightLb * 0.45359237 * 2) / 2;
}

export function numbersText(exercise: CoachExercise, units: 'lb' | 'kg'): string {
  const sets = `${exercise.sets} x ${exercise.reps}`;
  return exercise.weightLb > 0 ? `${sets} at ${weightIn(exercise.weightLb, units)} ${units}` : `${sets}, bodyweight`;
}

/**
 * Add to today's workout (GYM-196): the suggested exercises go at the end of today's picks with the coach's
 * sets, reps and starting weight. Ones already picked are left alone, so checked sets are never touched.
 */
export function addToToday(messageId: number, picked: string[]) {
  const state = getCoach();
  const item = state.messages.find((entry) => entry.id === messageId);
  if (!item?.suggestions || item.added) return;
  const fresh = item.suggestions.filter((exercise) => !picked.includes(exercise.id) && exerciseById(exercise.id));
  const workout = getTodayWorkout();
  const sets = { ...workout.sets };
  for (const exercise of fresh) {
    const weight = weightIn(exercise.weightLb, workout.units);
    sets[exercise.id] = Array.from({ length: exercise.sets }, (): PlannedSet => ({ weight, reps: exercise.reps, done: false }));
  }
  setTodayWorkout({ sets });
  setPicked([...picked, ...fresh.map((exercise) => exercise.id)]);
  setCoach({ messages: state.messages.map((entry) => (entry.id === messageId ? { ...entry, added: fresh.map((exercise) => exercise.id) } : entry)) });
}

/** Undo: takes out only the exercises that answer added, with their sets. Earlier picks stay as they were. */
export function undoAdd(messageId: number, picked: string[]) {
  const state = getCoach();
  const item = state.messages.find((entry) => entry.id === messageId);
  if (!item?.added) return;
  const added = item.added;
  const workout = getTodayWorkout();
  const sets = { ...workout.sets };
  for (const id of added) delete sets[id];
  setTodayWorkout({ sets });
  setPicked(picked.filter((id) => !added.includes(id)));
  setCoach({ messages: state.messages.map((entry) => (entry.id === messageId ? { ...entry, added: undefined } : entry)) });
}

/**
 * Talk (GYM-79.3), STAND-IN: there is no speech service yet. The first tap stands in for the microphone
 * permission ask; tapping again stops listening and puts the stand-in words in the box to check before sending.
 */
export function toggleTalk() {
  const state = getCoach();
  if (state.micDenied) {
    setCoach({ notice: 'The microphone is off for gymbro. Turn it on in your device settings to use Talk.' });
    return;
  }
  if (state.listening) {
    const draft = state.draft.trim() === '' || state.draft === changePrefix || state.draft === state.filledPrefix ? state.draft + heardWords : `${state.draft} ${heardWords}`;
    setCoach({ listening: false, draft, focusRequest: state.focusRequest + 1, notice: '' });
    return;
  }
  setCoach({ listening: true, micAsked: true, notice: '' });
}

/** Add a video: the limits first, then consent before the first upload (GYM-47). */
export function startVideo() {
  setCoach({ videoStep: 'limits', notice: '' });
}

export function cancelVideo() {
  setCoach({ videoStep: 'none' });
}

/** After the limits: consent the first time, otherwise straight to the (stand-in) upload. */
export function continueVideo() {
  if (!getCoach().videoConsent) {
    setCoach({ videoStep: 'consent' });
    return;
  }
  sendVideo();
}

export function giveVideoConsent() {
  setCoach({ videoConsent: true });
  sendVideo();
}

/** STAND-IN for the picker and the upload: a 14 second front squat clip, then the form check reply. */
function sendVideo() {
  const state = getCoach();
  if (state.offline) {
    setCoach({ videoStep: 'none', notice: 'No connection. Add the video when you are back online.' });
    return;
  }
  const clip = newMessage('me', { text: formCheck.title, advice: false });
  clip.video = { title: formCheck.title, seconds: formCheck.seconds, deleted: false };
  const reply = newMessage('coach', { text: 'Form check of your front squat.', advice: true });
  reply.formCheck = true;
  setCoach({ messages: [...state.messages, clip, reply], videoStep: 'none' });
}

export function deleteVideo(messageId: number) {
  const state = getCoach();
  setCoach({
    messages: state.messages.map((entry) =>
      entry.id === messageId && entry.video ? { ...entry, video: { ...entry.video, deleted: true } } : entry
    ),
  });
}

/**
 * Opens the AI coach from another screen.
 * `about`: Ask the coach on the Workout screen (GYM-133) puts "About (exercise name): " in the box,
 * in front of any draft so nothing typed is lost.
 * `critique`: Ask AI for a critique on the Leaderboard (GYM-78) shows the critique card.
 */
export function openCoach(options: { about?: string; critique?: boolean } = {}) {
  const state = getCoach();
  const change: Partial<typeof state> = { critique: options.critique ?? false };
  if (options.about) {
    const prefix = `About ${options.about}: `;
    const rest = state.filledPrefix && state.draft.startsWith(state.filledPrefix) ? state.draft.slice(state.filledPrefix.length) : state.draft;
    change.filledPrefix = prefix;
    change.draft = prefix + rest;
    change.changing = false;
    change.focusRequest = state.focusRequest + 1;
  }
  setCoach(change);
  open(screens.coach.path);
}
