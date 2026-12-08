# GYM-144 stats: Stats screen (screen 6), wave 1 stream 5

## What changed
The Stats placeholder is replaced by the real screen, built from the wire diagram (board "Stats") and tickets GYM-10, GYM-65, GYM-76, GYM-94, GYM-139 to GYM-146 and GYM-202.

- **Which workout:** the first workout in `today-workout.finished`; when there is none today, the newest finished workout in the stand-in history (`session.history`). For an older workout a line at the top reads "Your last workout, Tuesday Dec 1" (GYM-144).
- **Pro:** "Show stats for" drop-down (Total workout, then each exercise of the workout shown), the eleven-stop time slider (1d to 5y; drag, tap the track, tap a stop, arrow keys, Home and End; opens on 1d; the word beside it says the range), four summary tiles, the chart (bars for weight moved per exercise with a reps line; for one exercise, top weight per session), the exercises table (sets, top set, vs last time) or for one exercise the sets against last time, and the Overall weight score (weight moved, best lift divided by body weight). The drop-down and slider are remembered while the app is open.
- **Opened from Finish** (address `/stats?from=finish`): the Finish up card (private note, Share to friends' activity switch, off each time, Back to the workout, Save as a workout) and the floating "Done: see how you compare", which keeps the note and Share choice and opens the Leaderboard. Opened any other way: neither, but Save as a workout is still there.
- **Save as a workout:** saves once, stays on Stats, shows "Saved as [name]", the button then reads Saved and is disabled.
- **Where you left off:** shown only while the workout on screen has an unchecked set; Pick up where you left off reopens that workout on the first exercise with an unchecked set.
- **Back to the workout:** the finished workout becomes the workout in progress again with every set, weight, rep and check kept (it leaves the finished list, so Finish again adds it back once).
- **Never finished a workout (Free and Pro):** "No workouts yet. Finish your first workout to see your stats here." with Start workout (goes Home, as on the mockup).
- **Free:** from the menu, once there is any finished workout, only the locked card "Stats are part of Pro" with Go Pro. After Finish: the short summary (weight moved, sets done, time; Save as a workout, Back to the workout, Done to the Leaderboard) and the two locked cards (stats, and "Unlock with Pro to see the Leaderboard").
- **Desktop:** the Favorites panel on the right (Home's own Favorites component, so the GYM-143 line is the same everywhere).
- Weights show in `today-workout.units`; stand-in history kilograms are converted to one decimal (GYM-202). Half sets count 0.5 set and add what is typed (GYM-138).
- Kept: `testID="screen-6"`, the test-only `open-7` button (test builds only), the frame's back button to Home.

Files: `gymbro/src/app/stats.tsx`, `gymbro/src/stats/` (stats-screen.tsx, data.ts, store.ts, actions.ts, cards.tsx, controls.tsx, range-slider.tsx, bar-chart.tsx), `gymbro/scripts/check-stats.py`.

## Ryan's answers (2026-12-07)
- A Free user who has never done a workout sees "No workouts yet" with Start workout, not the locked card. Once there is any workout, Free sees the locked card. Done in this change.
- The time slider for an older workout counts back from that day, and its first stop reads "That day". As built.
- Estimated one-rep max uses the Epley formula; body weight comes from Profile later (stand-in 90 kg until then). As built.
- Stats opened during a workout shows today's finished workout, or the last finished one. As built.
- Free Done (on the short summary after Finish) reads "Done". As built.
- Where you left off shows for today's workout only. As built.

## Ryan's answers (2026-12-08)
- Finish undo: after any Finish on the Workout screen, Stats shows "Workout finished. Undo" (`stats-undo-bar`, `stats-undo`) under the title, for Free and Pro, for about 8 seconds (`undoMs` in `src/workout/store.ts`) and until the person leaves Stats (useFocusEffect clears it on leaving). Undo (`undoFinish` in `src/stats/actions.ts`) uses `reopenWorkout`, the mirror of Finish, plus the open exercise and the removed sets Finish cleared, then goes back to /workout. A Stats address with ?finished=&from=finish alone never offers Undo.
- Checks: `check-stats.py` checks that no Undo shows without a real Finish; `check-joining.py` walks the cross-screen Undo: Pro (floating Finish, Undo, the checked set still checked, Finish again, time still measured from the start) and Free (strip Finish, still shown at 5 seconds, gone after 8.6, Undo after Back to the workout, gone after leaving Stats and coming back through All history).

## Validation lows fixed (2026-12-07)
- The reps line now has its own band above the bars, with the reps value over each dot and the legend "Line: reps" (bars: "Bars: weight moved (lb)"), so a dot or line never sits on a bar's value label.
- The bar value label uses the same one decimal formatting as the Weight moved tile (the unit is in the legend).
- For a bodyweight exercise the chart shows reps in the top set as the bars, titled "Reps in the top set, Push-up (bodyweight)", with no line.

## Not in this stream
Top bar, menu, search, bottom bar, rail, side menu and resume bar are the shell's. Finish itself is the Workout stream's. Saving into the real Saved workouts list is stream 3's (see stand-ins).

## Stand-ins (clearly commented in code)
- Body weight 90 kg (`standInBodyWeightKg`) until Profile logs it.
- Time training: measured when a finished workout carries `startedAt`, else 2.5 minutes a checked set.
- Estimated one-rep max: Epley formula.
- Save as a workout stores the name in the Stats store only (`savedAs`) until the Saved workouts store exists.
- Note and Share are kept in the Stats store (`saved`) until the server.
- Test builds only: `?finished=some` or `?finished=all` seeds a workout finished today; add `&from=finish`.

## Checks
- `npx tsc --noEmit` and `npx eslint . --max-warnings 0`: clean.
- `scripts/check-stats.py` at phone, tablet and desktop, `check-home.py phone 1`, `check-shell.py phone 1`: phone 176, tablet 161, desktop 165 checks, 0 failed; check-home phone 177 checks, 0 failed; check-shell phone 400 checks, 0 failed.
- After Ryan's answer and the validation lows (2026-12-07): new checks for the Free empty screen, the reps line clear of the bar labels with its own labels and legend, bar labels formatted like the tile, and the bodyweight chart (reps as bars, label says so, text inside the card). `check-stats.py`: phone 192, tablet 177, desktop 181 checks, 0 failed; `check-shell.py phone 1`: 400 checks, 0 failed.

## Proof
Screenshots in `media/GYM-144-stats/` at 390x844, 1024x768 and 1440x900 for pro-finish, pro-menu, pro-empty, free-finish, free-menu and free-empty (new; pro-menu and pro-finish refreshed for the chart), `pro-bodyweight-phone.png` (bodyweight chart) (plus `-full` tall captures of the long pages), and `stats-phone.mp4`, a phone recording of the Pro finish flow and the Free summary.

## How to undo
Revert the commit; `src/app/stats.tsx` goes back to the Placeholder.
