/**
 * Push notifications for screens (GYM-244): the one call screens make, askForPush(moment), at the right moments
 * (after posting a comment; switching a notice on under Profile). See src/push/core.ts for the whole flow.
 *
 * Screens may import this file: it never statically imports the phone half. src/push/native.ts is required only when
 * expo-notifications is installed (EXPO_PUBLIC_PUSH_PACKAGE, written by build-tools/inline-test-flag.js) and the
 * server switch is on, both tested inline so the build drops the require otherwise. Until then askForPush does
 * nothing, and the switch-off app is exactly as before.
 */

import type { Moment } from './core';

const live: typeof import('./native') | null =
  process.env.EXPO_PUBLIC_PUSH_PACKAGE === '1'
    ? process.env.EXPO_PUBLIC_USE_SERVER === '1'
      ? // eslint-disable-next-line @typescript-eslint/no-require-imports
        require('./native')
      : null
    : null;

/** Asks the phone for permission to show notices, when this is a good moment (never at launch). Does nothing on the web. */
export function askForPush(moment: Moment): void {
  if (!live) return;
  void live.push().askAt(moment);
}
