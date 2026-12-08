# GYM-194 Workout settings (screen 11)

Wave 1, stream 10. Tickets: GYM-194, GYM-195, GYM-180, GYM-181, GYM-182, GYM-183 (and the screen 11 lines of GYM-87 and GYM-98).

## What changed
- Screen 11 is built (it was a placeholder). Title "Workout settings" and "Back to Profile" stay in the frame's top bar. Root keeps `testID="screen-11"`. The old placeholder had no `open-<n>` buttons, so none were needed.
- Intro: "Change these anytime. Your goal shows on Home, with a Change link that opens this screen."
- "What are you looking for?": five goal cards (Strength, Endurance, HIIT, One-rep max, Muscle size). One pick, default Muscle size. Radio buttons with names; Space and Enter pick from the keyboard.
- "Style": six chips (Straight sets, Pyramid 10-8-6-4-2, Reverse pyramid, 5x5, Drop sets, Supersets). One pick, default Straight sets. Under them, every style with its numbers in plain words (the picked one in orange), then "Your style sets your standard sets and reps. You can still change any exercise."
- "What this changes" card on tablet and computer only (beside the picks). It follows the picks, for example "With muscle size and straight sets, every picked exercise starts at 4 sets of 10, with 60 to 90 seconds rest between sets." and "The app does not plan your days. You pick the muscle groups each time." Nothing happens when pressed.
- Save (orange) with "Saved when you tap Save or leave this screen." under it.
- Saving (GYM-181): a tap alone only changes the pick on screen. Save writes once. Back, a main button, the menu or the browser leaving the screen also write once. Nothing changed means no write. Changed and changed back means no write. Save tapped twice writes once.
- After a write: the goal goes to `session.goal` (Home tag "Your goal: ...", the account chip and the menu "Focus: ..."). Home's short message shows "Workout settings saved. Your workouts are set up this way from now on." after Save, or "Your workouts are set up this way from now on." after leaving any other way.
- The style fills the standard (GYM-183): when the saved style changed, `standardSets` and `standardReps` are written through `setTodayWorkout`. Saving the same style again leaves a hand-changed standard alone.
- Where Save lands (GYM-182): `?from=<path>` in the address if a way in gives one, else the screen underneath (Profile), else Home. It never opens Pick exercises unless `from` says so.
- A failed write (test build: `/workout-settings?settingsFail=1`; the screen's code loads when it first opens, so the switch must be in its own address) keeps the person on the screen with "Not saved: no connection. Your picks are kept. Tap Save to try again." The picks are kept after leaving, and the message shows again when the screen is opened.

## Files
- `gymbro/src/workout-settings/options.ts` (goals, styles and their numbers, in one place)
- `gymbro/src/workout-settings/store.ts` (saved and picked goal and style, the stand-in write)
- `gymbro/src/workout-settings/came-from.ts` (where Save goes)
- `gymbro/src/workout-settings/workout-settings-screen.tsx` (the screen)
- `gymbro/src/app/workout-settings.tsx` (route, now the screen)
- `gymbro/scripts/check-workout-settings.py` (new check)

## Not in this stream
- The search box in the top bar on tablet and computer: the frame shows it only on Home and Pick exercises (shared `src/shell/shell.tsx`).
- The Resume bar and the frame's buttons belong to the shell.
- "Workout settings saved." on Profile or the Menu: those screens are not mine. The note is kept in this stream's store (`note`) for them.

## Stand-ins
- No server: `writeSettings` in `store.ts` stands in for the workout_settings update call (GYM-38.3) and counts writes. Reset on reload.
- Today's standard holds one reps number, so pyramids put their first set's reps in it (Pyramid 5 x 10, Reverse pyramid 5 x 2). The reps for each set are in `options.ts` ready for when the standard can hold them.
- Goal card notes ("Lift heavier" and so on) are short plain lines picked here, not from a ticket.

## Checks
- `npx tsc --noEmit` and `npx eslint . --max-warnings 0`: clean.
- check-workout-settings, 1 rep each: phone 87 checks, tablet 87, desktop 88, 0 failed (phone also checks 320 wide).
- check-home phone 1: 177 checks, 0 failed. check-shell phone 1: 400 checks, 0 failed.

## Proof
`docs/changes/media/GYM-194-workout-settings/`: phone-390x844.png, tablet-1024x768.png, desktop-1440x900.png (first open), *-picked.png (Strength and Pyramid picked), phone-not-saved.png (failed write), flow-phone.mp4 (Home Change, pick, Save back to Home with the new tag; Profile, pick, Back saves, Home shows it).

## Undo
Revert the commit. The route goes back to the placeholder.
