# GYM-249 Saved workout detail screen (branch flow-saved)

Asked for by Ryan on 2026-12-09 (flow and design batch, item 10 of the flow review).

## What changed

- Tapping a saved workout on Pick exercises now opens a detail screen (new screen 4b, `/saved-workout?id=...`) instead of loading it at once.
- The detail screen shows the name (or groups and date when unnamed), the muscle groups, the number of exercises, "Last done 5 Dec" or "Not done yet", the day it was saved, and each exercise in order with its sets, reps and weights in today's unit. The AI coach workout keeps its tag (outlined, not orange, since it cannot be tapped).
- Start loads it as today's workout with the same rules the row tap had (GYM-125, GYM-126): blocked during a workout in progress, asks "Replace today's picks?" when exercises are picked, else opens Your workout. Start also records today as the last done day.
- Edit opens screen 4c (`/saved-workout-edit`): rename, Up and Down to reorder, Remove, and Add from the library search. Save keeps the changes and returns to the detail screen; Cancel and Back drop them and return to it. Save with no exercises left is refused with a message. Muscle groups follow the exercises.
- Share sends the workout as text with no weights (GYM-25): share sheet on a phone or in a browser that has one, else copied. Uses React Native `Share` like Invite does; no package added.
- Back: the shell back button uses the trail, so 4b returns to where the person came from (Pick exercises when opened from its address), and 4c returns to 4b. The store remembers the workout last opened, so a back button without `?id=` still lands on it.
- Missing and empty: an id that is not in the list (removed, old address, nothing saved) shows "This workout is not in your saved workouts" with a button to the list. The server build shows "Loading your saved workout." until the list is read.
- The Saved workouts list row now also says when it was last done.
- Switch on: the detail and Edit read the server list through saved-store.ts. Edit writes the same row again through the sync engine (`writeSaved` to `saveSavedWorkout`), which keeps the order as positions and marks dropped exercises deleted. A new unit test in src/sync/domain-saved.test.ts covers rename, reorder, take out and add on the same row.

## Files changed

- gymbro/src/pick/saved/saved-detail.tsx (new): screen 4b, missing and loading states, `useViewingId`.
- gymbro/src/pick/saved/saved-edit.tsx (new): screen 4c, `groupsAfterEdit`.
- gymbro/src/pick/saved/detail-text.ts (new): sets line, last done line, share text.
- gymbro/src/pick/saved/share.ts (new): Share stand-in.
- gymbro/src/app/(main)/(workout)/saved-workout.tsx, saved-workout-edit.tsx (new): routes.
- gymbro/src/app/(main)/(workout)/_layout.tsx: the two routes in the Workout stack.
- gymbro/src/shell/routes.ts: `savedWorkout` (4b) and `savedWorkoutEdit` (4c) screen entries.
- gymbro/src/pick/saved/saved-store.ts: `lastDone`, `loaded`, `viewing` in the store; `setViewing`, `findSaved`, `markStarted`, `updateSaved`.
- gymbro/src/pick/saved/saved-workouts.tsx: row opens the detail screen; the Replace question moved to the detail screen; last done on the row; theme tokens instead of literals.
- gymbro/src/constants/theme.ts: tokens `accentText` and `accentLine`.
- gymbro/src/sync/domain-saved.test.ts: the Edit test.
- gymbro/scripts/check-saved-detail.py (new) and gymbro/scripts/check-saved-search.py (load checks now go row, detail, Start).
- frontend-tickets.md: new GYM-249 section.

## Needs Ryan's call

- GYM-125 said a row tap loads the workout. This item puts the load behind Start on the detail screen (same rules). Followed the 2026-12-09 pick; GYM-249 records the change.
- "Last done" is kept on the device only (stand-in). saved_workouts has no column for it; a column, or reading it from finished workouts, needs a migration and his go-ahead (GYM-249.3).
- Start records the day it was started, not finished. When GYM-253 (finish flow) lands, Finish can record it instead.
- Share is text until the GYM-25 share link and QR code exist.
- Screen numbers 4b and 4c are new; the wire diagram and mockups do not have these screens yet.

## What is left

- Wire diagram and mockup boards for 4b and 4c.
- GYM-249.3 last done on the server.

## Checks (stopped early on 2026-12-09: Ryan out of credits, project handed over)

- Passed: `npx tsc --noEmit` clean; `npx eslint . --max-warnings 0` clean; check-sync.py 3 --bundle on a fresh switch-off TEST export (713 checks, 0 failed); check-stats-server.py (30 checks, 0 failed, includes the new Edit test).
- check-saved-detail.py phone, first run: 59 checks, 2 fails, both fixed in the script since (the added exercise uses the standard sets, 4 x 10 here, not 3; a wait added before reading today-groups after Start). Not re-run.
- Not run (stopped while waiting for the shared lock): check-saved-detail.py at phone (re-run), tablet and desktop; check-saved-search.py (updated for the detail screen); check-home.py; check-shell.py; release-check.sh.

## Proof

- Before: docs/changes/GYM-249-saved/{phone,tablet,desktop}-before-1-list.png and -before-2-tap-loads-at-once.png (base build f03d88f).
- After: phone only, phone-1-detail.png to phone-5-missing.png. Tablet (820x1180) and desktop (1440x900) after shots are still to take: run check-saved-detail.py with SHOTS set.

## Left for the next builder

1. Export a switch-off TEST build, serve it, run check-saved-detail.py phone, tablet, desktop with SHOTS=docs/changes/GYM-249-saved, check-saved-search.py, check-home.py and check-shell.py at phone, then release-check.sh.
2. Fix anything those find; commit the tablet and desktop shots.
