# GYM-67: Leaderboard and Weight class (screens 7 and 7a)

**Ticket:** GYM-67 (with GYM-68, GYM-71, GYM-132, GYM-150, GYM-152, GYM-191, GYM-148, GYM-149, GYM-145, GYM-78) · **Skill lane:** `skill:expo-app` · **Branch:** `wave1-leaderboard` (wave 1, stream 6)
**Date:** 2026-12-07

## What changed
The Leaderboard and the Weight class sheet used to be placeholders. Now they are real screens that work on stand-in data.

- **Free plan:** you see only the locked card, "Unlock with Pro to see the Leaderboard", with Go Pro (opens 2a). After a finished workout it also has Done, which goes Home. You see no numbers at all.
- **Pro plan:**
  - Friends or World. World adds the Age group picker: All ages plus ten groups, under 20 up to 100 and over.
  - Compare on: All exercises, your starred exercises, and any exercise picked from the "Pick an exercise" sheet. Only one is selected at a time.
  - The picker is only a Close button, a "Search exercises" box and one list of the whole library. It is a sheet on phone and a centred pop-up on tablet and desktop, and it covers the frame while open. Picking a row closes the sheet, adds the exercise as a selected button and re-ranks. Close changes nothing.
  - Time range: an eleven-stop slider (1 day to 5 years, no All time). You can drag it, tap a stop, or use the arrow, Home and End keys. It opens on 90 days.
  - The ranked list is numbered from 1, and your own row is highlighted. Your own row shows "Pending review" when one of your lifts is held, and only you see it. Either column heading sorts the list, and tapping the heading in use flips the order (an arrow shows which way). Lifters who hide their ratio show a dash and go to the bottom when the list is sorted by ratio. On All exercises the ratio column is hidden and the list sorts by weight moved. When no one matches your choices, a message suggests a longer range or clearing the weight class.
  - Who sees you here: three switches, all off by default, plus an "All privacy settings" link.
  - Weight class: the box opens an inline chooser with every class from 100 to 500 lb and a Done button. Your own class is marked "yours". Under the box (and under the chooser when it is open), Clear weight class sits on one line with the "Open the full weight class list" link, which opens 7a. The weight class filter never removes your own row.
  - A plain-words sentence under the list says what is being compared.
  - After a finished workout (`?after=workout`, or `openLeaderboardAfterWorkout()`), the screen also shows Back to Stats, Finish (goes Home) and Ask the AI coach.
- **7a Weight class:**
  - One list of 41 classes that opens scrolled to your class, which is marked "(yours)". You can tick any number of classes.
  - Select all and Clear weight class.
  - Each class has a star. A star is saved straight away, does not tick the class or move it, and is not changed by Select all, Clear, Close or Confirm.
  - A bar pinned to the bottom always says what is ticked, for example "3 classes ticked: 190, 200, 210 lb". Its Confirm button says what it will do: "Confirm: show 3 classes", "show 1 class" or "show everyone".
  - Confirm carries the ticks back to the Leaderboard and re-ranks it. Close changes nothing.
  - On Free the sheet shows a locked card.

## Stand-ins (no server yet)
- `src/leaderboard/data.ts`:
  - 22 made-up lifters plus you. Their lifts come from a seeded random generator, so the numbers are the same on every run.
  - `rank()` stands in for the ranking call in GYM-68.1.
  - "All exercises" adds up a fixed pool of 8 exercises.
  - You are 196 lb (the 200 lb class), born 1990, and have one held bench press lift.
- `src/leaderboard/store.ts`: the choices, the three privacy switches, the starred classes and the opening sort ("weight moved", standing in for the Settings choice in GYM-191) are kept while the app is open. They reset on reload.

## Ryan's answers (2026-12-07)
- You always see your own row and your own ratio, whatever your own switches say. The weight class filter never removes your row.
- 7a on the Free plan shows the locked card.
- The Leaderboard opens on Friends, with all three privacy switches off.
- Picker order: the current pick, then starred, then recent, then A to Z, with no headings.

## Fixes from validation
- The time slider follows a drag on the whole window. Letting go outside the track ends the drag cleanly, so the next drag works. The check now lets go 150 px outside the track and drags again.
- The weight class filter keeps your own row.
- On All exercises the first Weight moved tap flips the order, because weight moved is the sort in use there.
- Dots on the filled part of the slider are white, so the track no longer looks dashed.

## Not in this stream
- These belong to the shell: the Workout in progress / Resume bar, the top-bar search on tablet and desktop, and on phone the Back to Stats button in place of the menu button in the top bar. For now Back to Stats is a link inside the page.
- Report and Add a video are later. Challenges are hidden in the first build.
- Keeping the privacy switches in step with Profile needs a shared home for them.

## How it was tested
- `npx tsc --noEmit` and `npx eslint . --max-warnings 0` are clean.
- `scripts/check-leaderboard.py` covers every control on 7 and 7a: the Free lock, scope, age group, Compare on, picker search, no match, pick and Close, every time stop, slide and keys, both sorts and flips, hidden-ratio order, weight class chooser, Clear, switches with Space, 7a ticks, Select all, Clear, stars, Close, Confirm, the after-workout links, touch targets of at least 44 px, and no sideways scroll from 320 to 1440 px. Results after the validation fixes (1 rep each): phone 186 checks, tablet 185, desktop 185, 0 failed.
- `check-home.py phone 1`: 177 checks, 0 failed. `check-shell.py phone 1`: 400 checks, 0 failed (rerun after the fixes).

## Proof
Screenshots are in `media/GYM-67-leaderboard/`, at phone (390x844), tablet (1024x768) and desktop (1440x900):
- `7-free-*`
- `7-pro-*`
- `7-pro-world-bench-ratio-*`
- `7-class-chooser-*`
- `7-picker-*`
- `7a-*`
- `7-after-workout-*`

Phone recording: [media/GYM-67-leaderboard/7-phone-flow.mp4](media/GYM-67-leaderboard/7-phone-flow.mp4). It shows Free, Pro, World, an exercise, the range, the picker, a sort flip, the weight class, 7a Confirm and a switch.

## Files touched
- `gymbro/src/leaderboard/` (new): `data.ts`, `store.ts`, `controls.tsx`, `time-range.tsx`, `exercise-picker.tsx`, `ranked-list.tsx`, `locked-card.tsx`, `leaderboard-screen.tsx`, `weight-class-screen.tsx`
- `gymbro/src/app/(main)/(leaderboard)/leaderboard.tsx`, `weight-class.tsx`: render the new screens
- `gymbro/scripts/check-leaderboard.py` (new)

## How to undo
Revert the commit. The two route files go back to the placeholders.
