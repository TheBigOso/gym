# GYM-248 Back goes where you came from, everywhere

Branch `flow-back`, from origin/main (f03d88f). Ticket written at the end of frontend-tickets.md.

## What was wrong (audit of the PR 833 trail Back)

PR 833 built the trail (src/shell/trail.ts): the shell keeps the screens on the way to the one showing, and the frame's back button goes to the one before. Audited every screen and sheet against it at phone, tablet and desktop:

- **Back from "How to do it" landed on Muscle groups (the app tester's bug).** Pick exercises puts itself back on step 1 whenever it is left, so Back from the Workout screen came back to step 1, not the exercise list. Same for Back after Start workout (should be Your workout) and the browser back.
- **Back named the wrong screen after a loop.** The trail cut itself back whenever a screen already on it was shown again, so Leaderboard, Profile, Stats, then Profile said "Back to Leaderboard" instead of "Stats".
- **In-screen backs counted as going forward**, so after Leaderboard "Back to Stats" the Stats back button could name the Leaderboard.
- **Consent always went back to Social**, even when opened from Profile's Contacts switch.
- **Go Pro went back to the screen it came from**, but GYM-113 says Back on Go Pro always opens Home. The ticket wins.
- Fresh loads (no history) and main places were already right: each screen falls back to its parent, named, and the five main places have no back button.

## What changed

- **Trail moves forward, cuts back** (src/shell/trail.ts). Going forward to a screen moves it to the end, so Back always names the screen really came from. Going back (back button, sheet Close, in-screen Back, browser or phone back) cuts the trail, so Back never loops. The app's own navigation says which it is (`markMove` in navigate.ts); a change it did not make (browser back, phone back) counts as back when the screen is already on the trail.
- **Pick exercises remembers the step it was left on** (`pickStepLeft` in the session, set by pick-screen.tsx when it is left). Back to Pick exercises lands on that step and names it: "Exercises" from How to do it (GYM-83's word), "Your workout" after Start workout. Closing Search all exercises or the Menu lands on the same step. Any other way in (main button, Menu line) still opens step 1, as before.
- **`goBack` / `useGoBack`** in navigate.ts, used by the frame back button, the Search all, Weight class and consent sheets, Leaderboard "Back to Stats", Stats "Back to the workout" and Workout settings Save.
- **Consent** goes back to where it was opened (Profile or Social); Social on a fresh load.
- **Go Pro** has `fixedBack` in routes.ts: always "Home" (GYM-113).
- **scripts/check-back.py** (new): fresh load of every address with a back button, main places with none, every sheet's Close, How to do it (button and browser back), Start workout, Search all, came-from for Stats, Profile, Workout settings, Progress photos and Developer panel, the trail with a loop, Go Pro from a locked card, consent from Profile and Social, Weight class. Saves proof screenshots with `--shots`.

## Proof

docs/changes/GYM-248-back/before and after, at phone (390x844), tablet (820x1180) and desktop (1440x900). Before is origin/main (the same check run against it fails 19 of 84 at phone: the How to bug, the trail loop, Go Pro, consent). Key pairs:
- `how-to-back-*`: the Workout screen opened from How to do it, back button "Exercises".
- `how-to-landed-*`: where Back lands. Before: Muscle groups. After: the Chest exercise list.
- `consent-from-profile-*`, `profile-from-workout-*`, `stats-from-leaderboard-*`, `fresh-workout-*`, `fresh-progress-photos-*`.

## Checks

- tsc and eslint: clean.
- check-back.py: phone, tablet, desktop 81 checks each, 0 failed (origin/main: 19 failed at phone, 16 at tablet and desktop).
- check-sync.py 3 --bundle on a fresh switch-off export: 697 checks, 0 failed.
- release-check.sh: passed (61 files, 0 hits).
- Not run (stopped when the project was handed over): check-joining, check-pick, check-home, check-social, check-leaderboard, check-stats, check-workout-settings, check-saved-search, check-shell at phone. Run these next.

## Needs Ryan's call

- **"Chest" or "Exercises"?** The item names "Chest" as an example label. GYM-83 (Ryan, 2026-12-02) says the Workout back button reads "Exercises", so Back from How to do it says "Exercises" and lands on the exercise list (filtered to today's groups). If Ryan wants the group name ("Chest") instead, it is a one-line change in `pickStepNames` / `backTargetFor`.
- **Go Pro** keeps Back to Home (GYM-113) rather than where the person came from. Say if the new rule should win there.
- Consent from Profile now returns to Profile after Allow contacts or Not now (no ticket said Social for that case).

## Left

- The other screen checks listed under Checks, at phone.

- Android back button and iOS back swipe use the same trail logic but were only checked on the web (GYM-248.3).

## Files changed

- gymbro/src/shell/trail.ts
- gymbro/src/shell/navigate.ts
- gymbro/src/shell/routes.ts
- gymbro/src/shell/shell.tsx
- gymbro/src/state/session.ts (one field, `pickStepLeft`)
- gymbro/src/pick/pick-screen.tsx
- gymbro/src/search-all/search-sheet.tsx
- gymbro/src/social/consent-screen.tsx
- gymbro/src/leaderboard/leaderboard-screen.tsx
- gymbro/src/leaderboard/weight-class-screen.tsx
- gymbro/src/stats/stats-screen.tsx
- gymbro/src/workout-settings/came-from.ts
- gymbro/scripts/check-back.py (new)
- frontend-tickets.md (GYM-248 section)
- docs/changes/GYM-248-back.md, docs/changes/GYM-248-back/ (screenshots)
