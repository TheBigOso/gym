/**
 * The words and prices on screens 2 Free plan ad and 2a Go Pro, written once.
 * Prices and the Pro list are settled (GYM-94, Ryan 2026-12-04). Lines marked PLACEHOLDER are
 * wording the wire diagram does not give word for word; they are listed in docs/changes/GYM-75-plan.md.
 */

import type { ProKind } from './facts';
import type { NoteKey } from './manage';
import type { PurchaseFailure } from './purchases';

/** Seconds the stand-in ad counts down (GYM-82). */
export const adSeconds = 12;

export const adCopy = {
  tag: 'Ad',
  box: 'This would be an ad',
  // PLACEHOLDER: the box's second line.
  boxNote: 'A short video ad plays here once an ad service is connected.',
  goPro: 'Go Pro, no ads',
  whyTitle: 'Why am I seeing this?',
  // PLACEHOLDER: the wire diagram gives what it says, not the exact words.
  why: 'On the Free plan, one short video plays after you sign in, once a day. It never plays during a workout. Go Pro removes it.',
} as const;

/** "Home opens in 0:12" (GYM-98). */
export function homeOpensIn(seconds: number): string {
  return `Home opens in 0:${String(seconds).padStart(2, '0')}`;
}

export const freeCard = {
  name: 'Free',
  price: '$0, with ads',
  // From the wire diagram (GYM-94, GYM-42). PLACEHOLDER wording of each line.
  includes: [
    'Every muscle group and exercise, with 3D animations',
    'Build and save your own workouts',
    'Sets and reps for every exercise',
    'Log your sets',
    'Banner ads and one short video a day',
  ],
  stay: 'Stay on Free',
} as const;

export const proCard = {
  name: 'Pro',
  price: 'No ads',
  // The six Pro features (GYM-94).
  includes: [
    'Stats',
    'Leaderboards',
    'Progress photo comparison',
    'Upload a profile picture',
    'Pick your own username number',
    'The AI coach',
  ],
  buy: 'Go Pro with this plan',
  // Billing is not connected (GYM-42, GYM-75.2): the button is a stand-in and never asks for card details.
  standIn: 'Stand-in: payments are not connected yet. No card details are asked for and nothing is charged.',
  notConnected: 'Purchases are not connected yet. Nothing was charged and your account is still on Free.',
  failed: 'The purchase was cancelled or did not go through. Nothing was charged and your account is still on Free.',
  // Server builds (server wave 2): no purchase module is installed yet (react-native-purchases waits for Ryan).
  notSetUp: 'Purchases are not set up in this build. Nothing was charged and your account is still on Free.',
  buying: 'Checking with the store',
  // The store took the payment but the server has not confirmed it yet (never Pro on the receipt alone).
  checking: 'We are checking your purchase. Pro turns on here as soon as the store confirms it.',
  signedOut: 'Sign in first, then go Pro.',
  restore: 'Restore purchases',
  restoring: 'Looking for a purchase',
  // PLACEHOLDER: wording of both restore messages (GYM-114).
  restoreNone: 'No purchase was found. Your account is still on Free.',
  cancelAnytime: 'Cancel anytime. Paid through the App Store, Google Play or the web.',
  // GYM-42.7 (PLACEHOLDER wording): the store asked for approval, the server check, and a restore that worked.
  pending: 'Your purchase is waiting for approval in the store. Nothing was charged yet. Pro turns on here once it goes through.',
  checkAgain: 'Check again',
  checkingAgain: 'Checking',
  restored: 'Pro was restored. Ads are off and every Pro feature is open.',
} as const;

/** Why a purchase or a restore did not go through (GYM-42.7, GYM-114). PLACEHOLDER wording. */
export function failureText(reason: PurchaseFailure, restoring = false): string {
  switch (reason) {
    case 'offline':
      return restoring
        ? 'No connection, so the store could not be asked. Check your signal and try again.'
        : 'No connection. Nothing was charged. Check your signal and try again.';
    case 'store-unavailable':
      return 'The store is not answering right now. Nothing was charged. Try again in a few minutes.';
    case 'not-allowed':
      return 'Purchases are turned off on this device or store account (for example by Screen Time or family settings). Nothing was charged.';
    case 'already-owned':
      return 'This store account already has Pro. Tap Restore purchases to use it on this account.';
    case 'other-account':
      return 'This purchase belongs to another gymbro account. Sign in with that account to use Pro. Nothing was charged.';
    case 'not-found':
      return 'This plan is not available in the store right now. Nothing was charged. Try again later.';
    default:
      return restoring ? 'The store could not be asked. Nothing was charged. Try again.' : proCard.failed;
  }
}

/** A renewal payment failed (GYM-117, Ryan 2026-12-05): Pro is off until the store takes the payment. */
export const paymentProblem = {
  title: 'Your payment did not go through',
  body: 'Pro is off until the store takes the payment. Nothing was deleted, and Pro comes back as soon as the payment goes through.',
  fix: (store: string | null) =>
    store === 'app_store' ? 'Fix payment in the App Store' : store === 'play_store' ? 'Fix payment in Google Play' : 'Fix payment',
} as const;

/** The notes a subscription button shows when it cannot open the store from here (GYM-115, GYM-116, GYM-199). */
export function manageNote(note: NoteKey | 'cannot-open', what: 'cancel' | 'change' | 'fix'): string {
  const doIt = what === 'cancel' ? 'cancel or change it' : what === 'change' ? 'change it' : 'update the payment';
  switch (note) {
    case 'bought-app-store':
      return `You bought Pro in the App Store. To ${doIt}, use your iPhone or iPad: Settings, your name, Subscriptions.`;
    case 'bought-play-store':
      return `You bought Pro in Google Play. To ${doIt}, open Google Play on your Android phone: your profile, Payments and subscriptions, Subscriptions.`;
    case 'web-billing':
      return 'You bought Pro on the web. The web billing page is not ready yet. Nothing changes until you use it.';
    case 'cannot-open':
      return 'The store page did not open. Open the App Store or Google Play and look for Subscriptions.';
    default:
      return 'This opens the App Store, Google Play or web billing page where you bought Pro. Billing is not connected yet.';
  }
}

export const manageCopy = {
  openPlay: 'Open Google Play subscriptions',
} as const;

export type PlanOption = { kind: ProKind; name: string; price: string; billed: string; badge?: string };

/** Monthly first: the page opens with Monthly chosen (Ryan, 2026-12-05). */
export const planOptions: PlanOption[] = [
  { kind: 'monthly', name: 'Monthly', price: '$10 a month', billed: 'Billed every month' },
  { kind: 'yearly', name: 'Yearly', price: '$100 a year', billed: 'Billed once a year', badge: '2 months free' },
];

export const lockedSample = {
  // The sample locked card (GYM-94, GYM-145). PLACEHOLDER wording of the body.
  title: 'Unlock with Pro to see the Leaderboard',
  body: 'See where you rank against friends and the world, by total weight moved and strength for your body weight.',
  goPro: 'Go Pro',
  label: 'What a locked screen looks like on Free',
} as const;

export const proView = {
  title: 'You are on Pro',
  // PLACEHOLDER: GYM-116 gives the content, not the words.
  planLine: (kind: ProKind) => `Plan: ${kind === 'yearly' ? 'Yearly, $100 a year' : 'Monthly, $10 a month'}`,
  renews: (date: string) => `Renews on ${date}`,
  switchTo: (kind: ProKind) => (kind === 'yearly' ? 'Switch to Monthly' : 'Switch to Yearly'),
  switchNote: 'This will open the App Store, Google Play or web billing, where the change is made. Billing is not connected yet.',
} as const;

/** "Pro ends on 14 January. 9 days left." or "Pro ends today" (GYM-117). */
export function proEndsText(daysLeft: number, from = new Date()): string {
  if (daysLeft <= 0) return 'Pro ends today';
  const end = new Date(from.getFullYear(), from.getMonth(), from.getDate() + daysLeft);
  return `Pro ends on ${dayMonth(end)}. ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left.`;
}

const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function dayMonth(date: Date): string {
  return `${date.getDate()} ${months[date.getMonth()]}`;
}

export function dayMonthYear(date: Date): string {
  return `${dayMonth(date)} ${date.getFullYear()}`;
}
