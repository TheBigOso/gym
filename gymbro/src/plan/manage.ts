/**
 * Where a subscription button goes (GYM-115 Manage subscription, GYM-116 Switch plan, GYM-199 Keep Pro,
 * GYM-117 "Your payment did not go through"). gymbro never cancels, switches or charges anything itself: each
 * button opens the store that billed the plan, or says where to go when that store cannot be opened from here.
 * Pure (no React Native import), so the node unit tests check every case.
 *
 * - The store is not known (switch off stand-in, or no row yet): today's note, "Billing is not connected yet".
 * - Billed on the web: web billing is not chosen yet (Ryan), so a note says so.
 * - On the web, Keep Pro and Switch plan keep today's note (Ryan has not chosen web billing). Manage subscription
 *   and the payment fix say where the plan was bought and how to change it there; Google Play's page also works
 *   in a browser, so it is offered as a link.
 * - On a phone or tablet, the store that billed the plan opens (RevenueCat's own management page first, when it
 *   gives one). A plan billed by the other store gets a note saying where it was bought, and opens nothing.
 */

import type { BillingStore } from './purchases';

/** The App Store and Google Play pages where a person manages a subscription. */
export const STORE_PAGES = {
  app_store: 'https://apps.apple.com/account/subscriptions',
  play_store: 'https://play.google.com/store/account/subscriptions',
} as const;

/** Which button asked. */
export type ManageAsk = 'manage' | 'switch' | 'keep' | 'fix';

export type NoteKey = 'not-connected' | 'web-billing' | 'bought-app-store' | 'bought-play-store';

export type ManageTarget =
  /** Open this page; after it the app refreshes the plan when it comes back to the front. */
  | { kind: 'open'; url: string }
  /** Show this note. `url` is a page that also works from here (Google Play in a browser), offered as a link. */
  | { kind: 'note'; note: NoteKey; url?: string };

/** The store that runs on this platform, or null (the web has none). */
export function storeHere(platform: string): BillingStore | null {
  if (platform === 'ios') return 'app_store';
  if (platform === 'android') return 'play_store';
  return null;
}

export function manageTarget(ask: ManageAsk, store: BillingStore | null, platform: string, managementUrl?: string | null): ManageTarget {
  const here = storeHere(platform);
  if (store === null) return { kind: 'note', note: 'not-connected' };
  if (here === null && (ask === 'keep' || ask === 'switch')) return { kind: 'note', note: 'not-connected' };
  if (store === 'web') return { kind: 'note', note: 'web-billing' };
  if (here === store) return { kind: 'open', url: managementUrl || STORE_PAGES[store] };
  if (store === 'play_store') return { kind: 'note', note: 'bought-play-store', url: here === null ? STORE_PAGES.play_store : undefined };
  return { kind: 'note', note: 'bought-app-store' };
}
