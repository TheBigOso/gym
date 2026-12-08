# GYM-75: Free plan ad and Go Pro (wave 1, stream 12)

**Tickets:** GYM-74, GYM-75, GYM-82, GYM-94, GYM-111, GYM-112, GYM-113, GYM-114, GYM-116, GYM-117 · **Skill lane:** `skill:expo-app` · **Branch:** wave1-plan
**Date:** 2026-12-07

## What changed
Screens 2 (Free plan ad) and 2a (Go Pro) are built in place of their placeholders.

- **2 Free plan ad:** an "Ad" tag, the "Home opens in 0:12" line, the "This would be an ad" stand-in box, a 12 second countdown number and a progress bar in step with it, the "Go Pro, no ads" button next to the countdown, and "Why am I seeing this?". At 0 Home opens by itself. "Skip (test only)" and its note sit in a dashed test box that is loaded only in test and developer builds (the file is never loaded in a release build).
- The ad is skipped, with no wait and no message, for Pro, on a new account's ad free first day (`noAdsToday`), when today's ad was already shown, during a workout, and when the ad cannot load. Today's ad counts as shown at 0, on Skip, and at the tap on "Go Pro, no ads" (GYM-112: the simpler choice, never shows the ad twice). The day changes at the person's own midnight.
- "Go Pro, no ads" stops the countdown (the ad screen is replaced, so nothing runs behind Go Pro and browser back never lands on a running countdown).
- **2a Go Pro, Free:** Free and Pro cards (side by side when the page is 760 px or wider, stacked below that), Free list and "Stay on Free", the six Pro features, the Monthly or Yearly choice (radio group, opens on Monthly every time, Space, Enter and arrow keys work), "Go Pro with this plan", a visible stand-in label under it, "Restore purchases" (busy state, cannot run twice), "Cancel anytime. Paid through the App Store, Google Play or the web.", and the sample locked card whose Go Pro button goes back to the top and never buys.
- **2a Go Pro, Pro:** "You are on Pro", the plan, "Renews on <date>" or, for a cancelled plan, "Pro ends on <date>. N days left." ("Pro ends today" on the last day), "Switch to Yearly" or "Switch to Monthly" (shows a note: billing not connected), and the Pro list. No buy button, plan choice, Stay on Free or Restore.
- The back button ("Home") and the frame come from the shell, unchanged.

## Fixes from validation (GYM-75: fixes from validation)
- The Monthly or Yearly choice is a radio group with a roving tab stop: only the chosen tile is in the Tab order, and the arrow keys (all four, both directions) move focus and the choice together. check-plan follows real focus (keys pressed, `document.activeElement` read) instead of focusing each tile.
- Test-only words ("Skip (test only)", its note, and the test build line under the buy button) moved out of `copy.ts` into the two test-only files, so a release build does not carry them.
- Restore purchases is its own button that is disabled and `aria-busy` while it works.
- The stand-in monthly renewal date no longer overflows: 31 January renews on 28 or 29 February, 31 March on 30 April, and a yearly plan bought on 29 February renews on 28 February.
- `?proEnds=0` ("Pro ends today") cannot be set without changing `src/state/session.ts` (it accepts 1 to 14), so it is listed for the integrator. The page already reads "Pro ends today" at 0.

## Ryan's answers (2026-12-07)
- Skip the ad when a workout is in progress at sign in: kept.
- Restore purchases shows on the web too: kept.
- The Pro view shows the plan without the Free and Pro comparison: kept.
- The placeholder wording below stays as it is; Ryan will rewrite it himself later.

## Stand-ins (no server, no payments, no ad service)
- `src/plan/plan-store.ts` keeps the day today's ad was shown, the Pro plan kind and the renewal date (GYM-74.1, GYM-75.1 replace it). Test addresses: `?adShown=1`, `?adFails=1`, `?proPlan=yearly`, plus the session ones (`?plan=pro`, `?noAds=1`, `?workout=1`, `?proEnds=9`).
- **Purchase:** "Go Pro with this plan" never asks for card details and never charges. In test builds it only sets `session.plan` to `'pro'` (and the plan kind) and opens Home. In a release build it shows "Purchases are not connected yet. Nothing was charged and your account is still on Free." The test-only file `src/plan/go-pro-test-tools.tsx` also has "Try a failed purchase (test only)" to show the cancelled or failed message.
- **Restore purchases:** waits under a second, then "No purchase was found. Your account is still on Free."
- **Switch plan:** shows a note that billing is not connected.
- Renewal date: one month or one year from today.

## Placeholder wording (not given word for word in the wire diagram)
All in `src/plan/copy.ts`, marked PLACEHOLDER: the ad box's second line, the "Why am I seeing this?" text, the five Free lines, the stand-in note, both restore messages, the sample locked card body, the Pro view plan line ("Plan: Monthly, $10 a month"), "Your Pro plan includes", and the intro line "Compare Free and Pro. Pick a plan if you want Pro." Prices ($10 a month, $100 a year, 2 months free) and the six Pro features are settled (GYM-94).

## Not in this stream
- The search box in the Go Pro top bar on tablet and computer (wire diagram) is drawn by the shell, which shows it only on Home and Pick exercises: shell change.
- Landing back on the locked thing after buying from a locked card (GYM-75, 2026-12-05): no screen tells Go Pro where it was opened from yet, so every purchase lands on Home.
- "Your payment did not go through" (GYM-117): which screens show it is not written down; not built.
- Pro ending email and notifications (GYM-200): server work.
- The real ad network and its real skip button (later), real purchases and restore (GYM-42, GYM-75.2).

## Checks
`scripts/check-plan.py` (new) covers every control of both screens: the countdown and progress bar in step, Home at 0, once a day across a sign out and sign in, Skip, Go Pro from the ad then Stay on Free, the back button and browser back, every skip rule, the Free page text and prices, Monthly first, the radio group by mouse and keyboard, failed purchase, restore (busy, single run), the locked sample, reopening resets to Monthly, the stand-in purchase for Monthly and Yearly (Home, no banner, menu line reads Pro, Pro view), the Pro view for monthly, yearly and a cancelled plan, layout (no sideways scroll at 320 to 1440, no cut text, touch targets 44 px, names on every control, no forbidden characters) and console errors.

Results (test build, 1 rep each, all 0 failed): after the validation fixes check-plan phone 208 checks, tablet 194, desktop 194, check-sign-in phone 105; first run check-plan phone 183, tablet 169, desktop 169; check-home phone 177; check-shell phone 400. `npx tsc --noEmit` and `npx eslint . --max-warnings 0` clean.

## Proof
Screenshots in `docs/changes/media/GYM-75-plan/`:

| | Phone (390x844) | Tablet (1024x768) | Desktop (1440x900) |
|---|---|---|---|
| 2 Free plan ad | ![](media/GYM-75-plan/ad-phone.png) | ![](media/GYM-75-plan/ad-tablet.png) | ![](media/GYM-75-plan/ad-desktop.png) |
| 2a Go Pro (Free, top) | ![](media/GYM-75-plan/go-pro-phone.png) | ![](media/GYM-75-plan/go-pro-tablet.png) | ![](media/GYM-75-plan/go-pro-desktop.png) |
| 2a Go Pro (Free, lower) | ![](media/GYM-75-plan/go-pro-phone-lower.png) | ![](media/GYM-75-plan/go-pro-tablet-lower.png) | ![](media/GYM-75-plan/go-pro-desktop-lower.png) |
| 2a Go Pro (cancelled Pro) | ![](media/GYM-75-plan/go-pro-pro-phone.png) | ![](media/GYM-75-plan/go-pro-pro-tablet.png) | ![](media/GYM-75-plan/go-pro-pro-desktop.png) |

Recording: [media/GYM-75-plan/flow-phone.mp4](media/GYM-75-plan/flow-phone.mp4): sign in as Free, the ad counts down, Go Pro, no ads, choose Yearly then Monthly, a failed purchase, the stand-in purchase, the menu Pro line opens the Pro view, then a fresh ad running to 0 and opening Home.

## Files touched
- `gymbro/src/plan/` (new): `plan-store.ts`, `copy.ts`, `ad-screen.tsx`, `ad-test-skip.tsx`, `go-pro-screen.tsx`, `plan-choice.tsx`, `go-pro-test-tools.tsx`
- `gymbro/src/app/ad.tsx`, `gymbro/src/app/go-pro.tsx`: now render the built screens
- `gymbro/scripts/check-plan.py` (new)

## How to undo
Revert the commit; the two route files go back to their placeholders and `src/plan/` goes away.
