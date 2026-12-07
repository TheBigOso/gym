# Validation: GYM-05 slice 3A (Favorites and Recent workouts on Home)

**Verdict: PASS** (no blocking problems; 2 low and 3 informational findings below)

Branch `gym-05-home-lists`, commit 1951bfb. Independent copy built with `EXPO_PUBLIC_TEST_BUILD=1 npx expo export -p web --clear`, served on port 8085, driven with Playwright and Chrome. No app code was edited. A second copy on port 8086 had two long exercise names set in its own code.

Note for anyone repeating this: a first export without `--clear` reused a stale Metro cache and produced a bundle without the lists. Use `--clear` when building a copy.

## Problems

1. **Low. Last Recent workouts row is partly behind the Next bar at the bottom of the scroll on tablet and desktop.**
   Steps: open `/` at 1024x768 or 1440x900, scroll to the bottom. Last row (Barbell Full Squat) ends at y=617 and the bar starts at y=606 on tablet (11 px covered); 749 vs 738 on desktop (11 px). The row text and the star stay visible and tappable (hit test returned the star). Only the bottom border and padding are hidden. Cause: wide bottom padding is 150 px in `gymbro/src/app/(main)/(home)/index.tsx`, but the bar is about 138 px tall plus 24 px from the bottom. Phone (390 and 360) is clear (last row ends 524 and 420, bar starts 629 and 525). A taller list or a bar with the resume question open may hide more.
2. **Low. Long names are cut off with no way to read them.**
   With a 90 character name, rows keep two lines and end in "..." at phone, 360, tablet and desktop. No sideways scroll, star never pushed out of the row. An unbroken 70 character word wraps and is also cut at two lines. Probably fine for real library names; the full name shows only after opening the exercise.
3. **Informational. A favorite whose id is in neither the history nor `standInNames` shows its raw id** (for example `dumbbell-lateral-raise` would show as the slug). Cannot happen with the current stand-in, but will when the server gives favorites with no history.
4. **Informational. Boundary at exactly 7 days.** `favoriteLine` uses `daysAgo > 7`, so 7 days ago still shows the last session ("7 days ago: ...") and "Not done in N days" starts at 8. The wire diagram says "Not done in N days when not done in the last 7 days". Read as "last 7 days includes day 7", the code matches. It is ambiguous; if Ryan means "7 or more days is not done", change to `>= 7`. Checked by code reading only (the stand-in has no 7 day entry; the copy has 9 and 12).
5. **Informational. `openedExercise` cannot be seen from the page** (Workout is a placeholder), so "sets the opened exercise" is verified by code reading (`setSession({ openedExercise: id })` then `goTo('/workout')`) plus the navigation to `/workout`.

## What was checked (all at phone 390x844, narrow 360x740, tablet 1024x768, desktop 1440x900 unless stated; all passed except problem 1)

- Favorite lines: "Yesterday: 4 sets of 8 at 70 kg", "Not done in 9 days", "Not done yet". Recent first row "Yesterday: 3 sets of 15, bodyweight".
- Unstar in Favorites removes the row, never leaves `/`, recent star label flips to "Add ... to Favorites". Star in Recent adds a Favorites row (with correct line) and the star on both agrees. Unstar from Recent removes the Favorites row.
- Unstar all gives "Star an exercise and it stays here." Star all six gives six favorite rows, no empty message, no sideways scroll.
- Tap on a favorite row and a recent row opens `/workout`. All history opens `/stats`. Search result tap still opens `/workout`.
- `?history=0`: both empty messages exact, nine tiles, tile selection and Next bar still work, no sideways scroll.
- Long names (copy only): two line clamp, star stays inside the row, no sideways scroll (problem 2).
- Bottom of scroll: all rows reachable; no overlap on phone sizes (problem 1 for wide).
- Search: results panel is on top of the lists on every size (no covered points sampled), lists stay below, Next bar hides while typing, clear and tap work.
- Keyboard: Tab order is Favorites rows and stars, All history, Recent rows and stars, in reading order. Enter on a row opens `/workout`; Enter on an unstar star removes the row and stays on `/`; Space on a row works.
- Screen reader: every row and star is a button with a label ("Pull-up. Not done in 9 days", "Remove Pull-up from Favorites", "Add Push-up to Favorites", "All history"); section titles are headings.
- Widths 600, 700, 759, 760, 761, 800, 900, 1000, 1100 (height 800): no sideways scroll, lists always below the tiles. The window switches to two columns between 800 and 900 (content width has to reach 760 after the menu rail); from 900 up the lists sit in the left column, no overlap with the Today card. At 600 to 800 everything stacks.
- Muscle group tiles, Today card (Start workout), search, and `?workout=1` (Resume/Stop card, Next shows the resume or stop question, row taps still work) are unchanged.
- Console: no errors or warnings at any size.
- Wording: no section symbol, em dash or en dash in the files of the commit (md, ts, tsx, py).
