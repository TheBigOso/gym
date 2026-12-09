# Wave 2: joining pass

**Ticket:** GYM-213 (joining pass and final validation fixes of app wave 1; called wave 2 here because it was the second step). Added by the ticket audit GYM-211 on 2026-12-08. Pull request 833.

**Branch:** wave2-integrate · **Date:** 2026-12-07

## What changed
The screens built side by side in wave 1 now talk to each other: the frame shows the Resume bar and the top-bar search where the wire diagram puts them, Back goes to where the person came from, and every "Shared:" hookup in INTEGRATION.md is connected. Social (stream 7) was cherry-picked and its hookups made too. Two validation fix sets (GYM-88 Workout, GYM-90 Your workout) went in as their own commits.

## What was connected
**Frame**
- `<ResumeBar />` from `@/workout/resume-bar` sits between the page and the bottom bar, so it never covers a page's own bottom bar. It is hidden on Home, Workout, Sign in and the ad, and covered with the frame under a sheet or the Menu.
- Search box in the tablet and desktop top bar on 2a, 7, 8, 10 and 11 as well as 3 and 4.
- Back goes to the screen the person came from (`session.trail`, kept by `src/shell/trail.ts`), with the screen's fixed back place only on a fresh load. Sheets, the Menu, Sign in and the ad are never back places.
- `session.lastScreen` (last screen that is not the Menu or the Developer panel) feeds the Developer panel's "came from". check-developer now expects the real screen on desktop too.
- Side menu lines are 44 px tall. `?proEnds=0` works in test builds and reads "Pro ends today." on Home and Profile.

**Workout data**
- `FinishedWorkout.startedAt` is set at Finish, and Stats measures time training from it.
- today-workout.ts says renders must pass the workout from `useTodayWorkout()` (the React Compiler caches module reads).
- One gear panel: the Workout screen uses stream 2's Standard sets and reps panel; the Workout copy is deleted. "Set today's exercises to my standard" never changes or removes checked sets.
- After a swap, `reopenWorkout` keeps the swapped-out exercise out of today's picks; its checked sets wait and count again at the next Finish (`swappedOut` on the finished exercise).

**Cross-screen calls**
- Workout "Ask the coach" calls `openCoach({ about })`; the Leaderboard's "Ask the AI coach" after a workout calls `openCoach({ critique: true })`; Stats Done calls `openLeaderboardAfterWorkout()`.
- Coach "Use this next time", Change it and Undo keep the Saved workouts coach row in step (`setCoachWorkout`, tagged "From your AI coach").
- Stats "Save as a workout" adds to the saved workouts store (`addSaved`). Social's "Save a copy" adds the shared routine there too.
- The saved workouts store is the one owner of removed workouts; Profile's Recently removed lists and restores through it (`restoreSaved`).
- The Menu's Saved workouts line shows the count (coach row included), no number when none.
- Leaderboard privacy switches and opening sort read and write `@/profile/store`.
- The Menu plan line reads Go Pro's plan kind; the test purchase also sets `session.proPeriod`.
- Locked cards open Go Pro with `?from=<screen>`; a test-build buyer lands back there.
- Workout settings is opened with `?from=/` (Home Change), `?from=/menu` (Menu line) or `?from=<path>` (side menu). "Workout settings saved." shows on Profile or the Menu, whichever Save returns to.
- Social: Allow contacts turns the Profile Contacts switch on; Profile "Delete my contact matches" calls `deleteContactMatches()`; "Choose what to share" and the Menu's Privacy line open `/profile?part=privacy`, scrolled to "What friends can see".
- Focus goes back to the opener when a Modal sheet closes (Escape used to leave it on the page body): `src/hooks/use-restore-focus.ts`, used by the Social sheet, the Standard panel, the Leaderboard exercise picker and the coach video sheet.

**Coach lows**
- No "Add to today's workout" when every exercise is already picked with the same numbers; a short line says so instead.
- Talk and "About ...:" never push the draft past 2000 characters.

## Checks
- `npx tsc --noEmit` and `npx eslint . --max-warnings 0`: clean.
- New `scripts/check-joining.py`: Home -> Pick -> Your workout -> Start -> Workout -> Finish -> Stats (time from the start) -> Save as a workout (Menu count) -> Done -> Leaderboard after a workout -> critique -> Use this next time -> Saved workouts coach row; Resume bar on Profile clear of the bottom bar; Ask the coach About; Back to where you came from; privacy and opening sort from Profile; locked card -> Go Pro from= -> buy lands back; Workout settings from= and the saved note; Recently removed restore; Pro ends today; Social hookups; top-bar search and 44 px side menu lines on tablet and desktop.
- Added to existing scripts: check-workout (one panel, Resume bar wired and clear of the bottom bar, Ask the coach About, GYM-88 fixes), check-your-workout (GYM-90 lows, Start writes every set unchecked), check-coach (no duplicate Add, Talk limit), check-developer (came from on desktop), check-plan and check-shell (plan line wording and Saved workouts count).
- Results (1 rep, test build, all 0 failed): phone: home 177, pick 85, your-workout 125, saved-search 124, workout 173, stats 192, leaderboard 186, profile 262, coach 159, workout-settings 88, developer 94, plan 208, sign-in 105, social 169, shell 402, joining 59. check-shell tablet 396, desktop 321; check-joining tablet 64, desktop 63; check-developer desktop 94.

## Not done / follow-ups
- Profile's QR sheet was not swapped for Social's `QrSheet` (Social's close label says "go back to Social"; Profile's own sheet already passed validation).
- Removing the coach row from Saved workouts does not clear the coach screen's "Saved for next time" notice.
- The phone top-bar "Back to Stats" on the Leaderboard after a workout stays a link in the page.
- The Menu's Saved workouts line opens Pick exercises but not scrolled to the list.
