# GYM-90: Your workout and Standard sets and reps

**Ticket:** GYM-90 (Edit every set on "Your workout"), with GYM-89, GYM-137, GYM-138, GYM-183, GYM-192 · **Skill lane:** `skill:expo-app` · **Branch:** wave1-pick-your-workout (wave 1, stream 2)
**Date:** 2026-12-07

## What changed
Step 3 of Pick exercises, Your workout, is built. Every picked exercise is a card in the order picked. One card is open at a time and the first starts open; a closed card shows a one line summary such as "4 sets: 155 x 8, 160 x 8, 155 x 8, 155 x 8". An open card has One fewer set and One more set (1 to 10), a sets number you can type in (a half like 4.5 makes the last row a "Half set"), and one row per set with its weight, reps and Last time. Tapping a row opens its editor: Less and More weight (5 lb, or 2.5 kg on kilograms), Less and More reps, both numbers typed with one decimal, and Close set and Done with set. Above the cards: the optional Workout name (blank shows what it will be listed as, its muscle groups and the date), Back to Pick exercises, and the orange gear. The gear opens the Standard sets and reps panel: Use what I did last time, Use my standard (the last one on cannot be turned off and says why), standard sets (1 to 10, typed half allowed), standard reps (1 to 30), Set today's exercises to my standard, the "Change your style in Workout settings" line with its link, and Done. The bottom bar has Add more and Start workout.

## Why
GYM-90 acceptance: every set of every picked exercise can be seen and edited, one exercise open at a time. GYM-89: the gear and its panel. GYM-138: typed decimals and the half set row. GYM-92: Start workout starts a workout in progress.

## How it works
- Every number is read from and written to `src/state/today-workout.ts` (`sets`, `name`, `standardSets`, `standardReps`, `useLastTime`, `useStandard`, `units`). An exercise nobody has changed yet follows `setsFor` / `startingSets`, so a change in the panel shows at once on cards that were not edited.
- Only the screen's own view state (open card, open set editor, panel open, sets taken off with minus so they come back with their numbers) is in `src/pick/your-workout/store.ts`.
- Start workout writes every picked exercise's exact sets with every set unchecked, sets `startedAt` and `currentExercise` (the first pick), sets `session.workoutInProgress`, and opens `/workout`.
- Limits: weight 0 to 9,999 lb (4,500 kg), reps 1 to 999, sets 1 to 10. Plus from 9,995 lb goes to 9,999. Over the limit shows "The most is 9,999 lb." or "The most is 999 reps."; 4.3 sets shows "Sets can be a whole number or a half.". A lone point or an empty box keeps the old number; a second digit after the point is ignored; Escape puts the old number back.

## Note for every stream: the React Compiler
The app has `reactCompiler: true`. A render that reads `getTodayWorkout()` (or `setsFor` / `startingSets` with their default `workout`) gets a cached old answer, because the compiler cannot see a module value change. Pass the `workout` from `useTodayWorkout()` in explicitly. Your workout does this (`rowsFor(id, history, workout)`); the Workout screen should too.

## Stand-ins
- Last time comes from `session.history` (one weight in kg for every set). On pounds it is rounded to the nearest 5 lb. The server's per-set history (GYM-89.4) replaces it.
- Nothing is saved to an account; everything resets on reload like the rest of the stand-in.

## Screenshots
| Phone (390 px) | Tablet (1024 px) | Desktop (1440 px) |
|---|---|---|
| ![](media/GYM-90-your-workout/after-phone.png) | ![](media/GYM-90-your-workout/after-tablet.png) | ![](media/GYM-90-your-workout/after-desktop.png) |
| ![](media/GYM-90-your-workout/panel-phone.png) | ![](media/GYM-90-your-workout/panel-tablet.png) | ![](media/GYM-90-your-workout/panel-desktop.png) |

New screen, so no before or diff images (the step was a placeholder).

## Recording
[media/GYM-90-your-workout/demo-phone.mp4](media/GYM-90-your-workout/demo-phone.mp4): pick three exercises, edit a set, add a set, type 4.5 sets, open the panel, try to turn off both boxes, Start workout.

## How it was tested
- `npx tsc --noEmit` and `npx eslint . --max-warnings 0`: clean.
- `scripts/check-your-workout.py` (new) at phone, tablet and desktop, 1 rep each: phone 122 checks 0 failed, tablet 122 checks 0 failed, desktop 122 checks 0 failed. (Phone ran before the last panel style fix, which changes only the tablet and desktop layout of the panel.)
- `scripts/check-home.py phone 1`, `scripts/check-pick.py phone 1`, `scripts/check-shell.py phone 1`: home 177 checks 0 failed, pick 85 checks 0 failed, shell 400 checks 0 failed (run on the build with the new step; later fixes touched only files in src/pick/your-workout).
- Bugs found and fixed while checking: the React Compiler kept old set numbers on screen (see the note above), and the panel was squashed on tablet and desktop because `flex: 0` becomes a zero flex basis on the web.

## Files touched
- `gymbro/src/pick/your-workout/your-workout-step.tsx` (new): the step and its bottom bar.
- `gymbro/src/pick/your-workout/exercise-card.tsx` (new): a card with its set rows and set editor.
- `gymbro/src/pick/your-workout/standard-panel.tsx` (new): the Standard sets and reps panel.
- `gymbro/src/pick/your-workout/controls.tsx` (new): number box, minus and plus, switch.
- `gymbro/src/pick/your-workout/numbers.ts` (new): limits, steps, typing rules, half sets, summary.
- `gymbro/src/pick/your-workout/actions.ts` (new): writes to today's workout, Start workout.
- `gymbro/src/pick/your-workout/store.ts` (new): open card, open editor, panel, removed sets.
- `gymbro/src/pick/pick-screen.tsx`: the placeholder panel is replaced by the step, plus its bottom bar. The test-only Open 5 Workout button is now gated to test builds.
- `gymbro/scripts/check-your-workout.py` (new).

## Not done / follow-ups
- GYM-89 "with only last time on, an exercise never done before starts empty": `startingSets` in the shared `today-workout.ts` gives the standard instead, and a card always has at least 1 set. Left as the shared function does it.
- No Resume bar yet (the shell's slot is empty); the Workout screen reads the sets written here.

## Ryan's answers (2026-12-08)
- Standard reps (Standard sets and reps panel, `standard-panel.tsx`, used here and on the Workout screen) can be typed: whole numbers 1 to 100 (`checkStandardReps` in `numbers.ts`). Plus and minus stay and now also reach 100. A decimal says "Standard reps are a whole number.", over 100 "The most is 100 standard reps.", 0 or a minus "The least is 1 standard rep."; the old number stays.
- Start workout while a workout is going asks, in the bottom bar, "You have a workout going. Add these to it, or start a new one?" with Add to my workout, Start new and Cancel. Add to my workout (`addToWorkout`) merges the picks and the sets on their cards into the running workout, keeps checked sets, the start time and the open exercise, and opens /workout. Start new (`startNewWorkout`) first finishes and saves the running workout to `today-workout.finished` (with the exercises that have a checked set, or every pick when nothing is checked, so the exercises just added are not counted in the old one), then starts a new workout with every pick, every set unchecked. Cancel closes the ask.
- Kept as built: 9,999 lb (4,500 kg) and 999 rep limits here; max 10 sets; the half set stays last on plus and minus; a never-done exercise with only "last time" on starts with the standard.
- Checks: `check-your-workout.py` types 98, 101, 7.5, 0 and 2 into standard reps and steps to 100 and 1; it checks a set on the Workout screen, adds an exercise, and walks Cancel, Add to my workout (checked set kept, new pick in the strip count, nothing finished) and Start new (old workout saved with its checked set, new one unchecked with every pick).

## Fixes from validation (2026-12-08)
- A minus typed in a number box stays in the box until it is deleted, so "-3" typed key by key keeps the old number and "The least is 1 standard rep." (it was read as 3). On the web the number is selected a moment after focus only if typing has not begun, so a fast first key is never swallowed.
- Plus, minus, or the number already shown typed again clear an old message (standard sets, standard reps, and the set rows).
- Escape closes the "add to it or start new" question like Cancel; after Cancel or Escape keyboard focus goes back to Start workout.
- After Undo on Stats keyboard focus goes to the reopened workout's first set (else its sets card).
- Checks added: `check-your-workout.py` (minus key by key and fast, minus deleted then 5, plus, minus and retyping clear the message, Escape and focus on the question), `check-workout.py` (focus after Undo).

## How to undo
Revert the commit; the step goes back to the placeholder.
