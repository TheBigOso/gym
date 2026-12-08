# GYM-88 Workout screen (screen 5), wave 1 stream 4

## What changed
- Screen 5 is built (was a placeholder): `src/workout/` and `src/app/(main)/(workout)/workout.tsx`. Root keeps `testID="screen-5"` and the test-only `open-6` button.
- Reads the picks from `session.pickedExercises` and each set from `src/state/today-workout.ts` (`setsFor`, `setTodayWorkout`, `currentExercise`, `startedAt`, `finished`). No copy of either.
- Four states:
  - Workout in progress: the full page for the exercise on screen.
  - Picks but no workout yet: a "Ready when you are" card with Start workout. Checking the first set also starts the workout.
  - An exercise opened from search or "How to do it" that is not picked: shown to view only, with "Add it to today's workout". An opened exercise that is picked becomes the one on screen.
  - Nothing picked: a short card with "Pick today's exercises" (and Finish workout if a workout is in progress).
- Workout strip: "Exercise 1 of 4" with dots. Previous and Next go round in a circle. Finish shows during a workout. The star on the exercise name turns the favorite on and off and opens nothing.
- Jump chips in the GYM-60 order scroll to their section. How to also opens the steps.
- Model panel: a clearly labelled stand-in box where the animation goes. Play and Pause, Front, Side, Back, 0.5x and 1x, and the progress bar all change state, and that state carries over to the next exercise (GYM-52). Below it are Working muscles and Change today's muscle groups.
- Picked for today tiles with a Now marker, Edit and + Add more exercises. How to do it starts closed, opens and closes, and its time stamps jump the stand-in clip.
- Sets and reps (GYM-88, GYM-91, GYM-138, GYM-55):
  - Every set starts unchecked and the first unchecked set is marked Up next.
  - Tap a set to open its editor, one at a time. The editor has weight and reps minus and plus (5 lb or 2.5 kg, 1 rep, typed decimals kept, 0 to 9,999 lb or 4,500 kg, 1 to 999 reps) and typed boxes. Over the limit shows "The most is 9,999 lb", and an empty box or a lone point keeps the old number.
  - Set N done checks the set, closes it and moves Up next. A checked set cannot be unchecked, only corrected.
  - One fewer set and One more set keep a typed half set. From 1.5, minus does nothing. A removed set comes back exactly as it was, and each change shows a message.
  - The count of sets box takes a whole number or a half: 4.5 shows 5 rows with the last marked half set, and 4.3 shows "Sets can be a whole number or a half." A smaller typed count forgets the removed sets, and a bigger one adds fresh sets copied from the last one (Ryan, 2026-12-07).
  - The button at the bottom reads "Next: (name)", or "Finish: see your stats" on the last exercise. Ask the coach about this exercise is below it.
- Gear: the Standard sets and reps panel:
  - Two switches (Use what I did last time, Use my standard). Both can be on, never both off.
  - Fewer or More standard sets (1 to 10, a typed half stays) and reps (1 to 30).
  - Set today's exercises to my standard leaves checked sets and all weights alone.
  - The Workout settings link and Done.
- Why it works, Your stats (Free: locked card with Go Pro; Pro: 11 range buttons, best set, estimated one-rep max, sessions, a small chart, All your stats), Easier, harder and similar (one selected at a time, Swap it in, Add it, All exercises adds the group and opens the exercise step), Watch it done with Add a YouTube link (empty, wrong, duplicate and the 5 waiting limit are refused) and the Free banner ad, the suggestion box (type chips, 1,000 characters, Mark the moment, empty refused), and Comments (Newest, Most liked, post, like and take back, Reply, Report, Edit and Delete on your own, Show more after 20).
- Swap it in puts the chosen exercise in the place of the one on screen. The swapped-out exercise's checked sets still count in the finished workout (Ryan, 2026-12-07).
- Finish (strip, floating button, last exercise) adds a FinishedWorkout to `today-workout.finished` (removed sets not counted), sets `workoutInProgress` false, clears the sets so the next workout starts unchecked, and opens Stats. The floating Finish workout sits above the bottom bar on a phone and bottom right on tablet and desktop.
- Phone shows the GYM-60 single column. Tablet and desktop show two columns, with Easier, harder, similar, the suggestion box and Comments full width at the bottom.
- `src/workout/resume-bar.tsx`: the "Workout in progress, Resume" bar.
  - It names the exercise and the next set ("Close-grip press, set 3 of 5"). Resume opens the Workout screen.
  - It shows only while a workout is in progress, and never on Home, Workout, Sign in or the ad.
  - Not wired: the frame slot is shared (see below).

## Ryan's answers (2026-12-07, through the integrator)
- Typing a smaller set count forgets the removed sets. Typing a bigger count adds fresh sets copied from the last one. Changed.
- Swap it in: the swapped-out exercise's checked sets count in the finished workout. Changed.
- Kept as built: the eleven ranges (1d, 7d, 14d, 30d, 60d, 90d, 180d, 275d, 1y, 2y, 5y), checking the first set starts the workout, and an unpicked exercise opened from search is view-only with Add it to today's workout.

## Ryan's answers (2026-12-08)
- Finish undo: every Finish on this screen (floating Finish, the strip's Finish, "Finish: see your stats", and Finish workout on the empty page) calls `finishWorkout(session, { undo: true })` in `src/workout/store.ts`, which keeps what Undo needs: the finished workout, the open exercise and the sets waiting from One fewer set. Stats then shows "Workout finished. Undo" (see GYM-144-stats.md). Undo reopens the workout exactly as it was, with the same start time, checked sets and swapped-out exercises, and opens /workout. Free and Pro.
- The Standard sets and reps panel (the gear here and on Your workout) takes typed standard reps, whole numbers 1 to 100; see GYM-90-your-workout.md.
- Kept as built: max 10 sets; the half set stays the last row on plus and minus.
- Checks: `check-workout.py` presses "Finish: see your stats" and the floating Finish, Undo on Stats each time, and compares the checked sets, the strip count and the rows before and after; it also types standard reps 12, 12.5 and 101 in the gear panel. `check-joining.py` walks Undo across screens (Pro floating Finish, Free strip Finish, the 8 second end, and leaving Stats).

## Not in this stream (needs the integrator or other tickets)
- Wire the Resume bar. In `src/shell/shell.tsx` replace `<ResumeBarSlot />` with `<ResumeBar />` and add `import { ResumeBar } from '@/workout/resume-bar';` (then the empty `ResumeBarSlot` function can go).
- Ask the coach opens the AI coach. TODO in workout-screen.tsx: call `openCoach({ about: name })` from `@/coach/actions` (not in this worktree) so the message starts as "About (exercise name)".
- Record messages after a set, the drop set mark and the world record Go Pro line need the records and styles data (GYM-18, GYM-09).
- The stats slider is not built. The 11 range buttons do the same job.
- The rest timer and the notes per exercise are not built.
- The gear panel duplicates what stream 2 builds on Your workout. Both read and write the same `today-workout` fields. Swap in stream 2's panel once it is merged.

## Stand-ins
- `src/workout/stand-in.ts` holds stand-ins for:
  - working muscles by muscle group
  - three sample steps with time stamps
  - easier, harder and similar exercises (neighbours in the same group)
  - two video cards
  - three sample comments
  - the 11 stats ranges
- `src/workout/community.ts`: comments, likes and waiting links, for this session only.
- Last time numbers come from the stand-in history (`session.history`), converted from kg to lb.
- Why it works shows only a note and the ACSM link. No study is invented.

## Checks
- `npx tsc --noEmit` and `npx eslint . --max-warnings 0`: clean.
- All on the final build (1 rep each):
  - check-workout (new, `scripts/check-workout.py`): phone 162 checks 0 failed, tablet 162 checks 0 failed, desktop 162 checks 0 failed. It covers both of Ryan's answers. A test-build-only line shows what the last Finish saved. The Resume bar part is skipped until the bar is wired (the script notes "resume bar not wired").
  - check-home phone: 177 checks, 0 failed.
  - check-shell phone: 400 checks, 0 failed. This ran on the build before Ryan's two changes; neither touches what check-shell tests.

## Proof
`docs/changes/media/GYM-88-workout/`: screenshots at 390x844, 1024x768 and 1440x900 (top, sets, lower sections, gear panel) and `flow-phone.mp4`.

## Undo
Revert the commit. The route file goes back to the Placeholder.
