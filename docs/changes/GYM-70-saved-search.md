# GYM-70: Saved workouts and Search all exercises (wave 1, stream 3)

**Tickets:** GYM-70, GYM-81.4, GYM-125, GYM-126, GYM-127, GYM-128, GYM-129, GYM-130, GYM-131, GYM-177 · **Skill lane:** `skill:expo-app` · **Branch:** wave1-pick-saved
**Date:** 2026-12-07

## What changed
- **Screen 4 Pick exercises, Saved workouts list.** It sits above the muscle group tiles on every size (under the phone search box). Each row shows the workout's name, or its muscle groups and date when unnamed, with the number of exercises. Tapping a row loads it: at once when nothing is picked; with picks it asks first ("Replace today's picks?", naming the workout and how many picks are replaced, Replace and Cancel); while a workout is in progress it is blocked with "Finish or stop your workout first." Loading replaces today's picks, their sets and today's muscle groups with the saved ones, keeps the saved order and numbers, and opens Your workout. Every row has Remove, which asks first and never loads. An empty list keeps its heading and shows "No saved workouts yet. Finish a workout and tap Save as a workout to keep it here." The AI coach workout, when there is one, is the first row, tagged "From your AI coach", and loads and removes like the others.
- **Screen 4a Search all exercises sheet.** Replaces the placeholder. Header with Close; "Search all 2,871 exercises" label and search box (the number is the real library count); a Muscle groups drop-down of checkboxes (All muscle groups, today's groups first tagged "Picked for today", then the rest; all nine groups); one list: Starred, then Recent (last 30 days, newest first, a starred one only under Starred), then "All 2,871 exercises, A to Z" (50 at a time with Show more). Search matches names, nicknames and muscle words (pecs, lats, abs). Tapping a row picks or unpicks it (orange outline and round check mark in place of the arrow); the star has its own 44 px space and never covers the name. A bar shows "N picked for today. Tap an exercise to add or remove it." and "Done, back to my picks". Close and Done go back to the exercise step with the picks counted there.

## Files touched
- `gymbro/src/pick/saved/saved-store.ts` (new): stand-in store, `setCoachWorkout`, `removeSaved`, `loadSaved`.
- `gymbro/src/pick/saved/saved-workouts.tsx` (new): the list, questions and message.
- `gymbro/src/pick/pick-screen.tsx`: one import and one line, `<SavedWorkouts />` above the tiles.
- `gymbro/src/search-all/filter.ts`, `group-filter.tsx`, `search-sheet.tsx` (new): the sheet.
- `gymbro/src/app/(main)/(workout)/search-exercises.tsx`: renders the sheet.
- `gymbro/scripts/check-saved-search.py` (new).

## Stand-ins
- Two saved workouts: "Push day" (Chest, Shoulders, Arms, 4 exercises, saved 1 Dec) and an unnamed one (Back, Legs, Glutes, 3 exercises, saved 3 Dec). Weights in lb.
- AI coach row: empty by default. `setCoachWorkout(workout | null)` is for stream 9. `?coach=1` fills a stand-in, `?saved=0` empties the list.
- Removed workouts are kept in the store's `removed` list for Recently removed (GYM-201), which is not built.
- Recent reads `session.history` (the Home stand-in).

## Not in this stream
- Your workout (step 3) itself: stream 2. Loading sets `today-workout.sets` and `name`, and `session.pickStep = 'workout'`.
- The menu's Saved workouts count (GYM-189) and opening the menu line straight at the list.
- Recently removed workouts (GYM-201), the server tables (GYM-192).

## Checks
- `npx tsc --noEmit` and `npx eslint . --max-warnings 0`: clean.
- `scripts/check-saved-search.py`: phone 114 checks 0 failed, tablet 114/0, desktop 114/0 (1 rep each, test build). After Ryan's answers (coming soon line): phone 118/0, tablet 118/0, desktop 118/0.
- `scripts/check-home.py phone 1`: 177 checks, 0 failed. `scripts/check-shell.py phone 1`: 400 checks, 0 failed.
- One step of the check (reopening the sheet and unpicking) failed when the machine was busy and passed on a clean run. It now unpicks whatever the reopened sheet shows as picked, and still checks that both picks show.

## Proof
| | Phone (390) | Tablet (1024) | Desktop (1440) |
|---|---|---|---|
| Saved workouts (with coach row) | ![](media/GYM-70-saved-search/saved-phone.png) | ![](media/GYM-70-saved-search/saved-tablet.png) | ![](media/GYM-70-saved-search/saved-desktop.png) |
| Replace question | ![](media/GYM-70-saved-search/saved-replace-ask-phone.png) | ![](media/GYM-70-saved-search/saved-replace-ask-tablet.png) | ![](media/GYM-70-saved-search/saved-replace-ask-desktop.png) |
| Search all exercises | ![](media/GYM-70-saved-search/search-phone.png) | ![](media/GYM-70-saved-search/search-tablet.png) | ![](media/GYM-70-saved-search/search-desktop.png) |
| Drop-down open, one pick | ![](media/GYM-70-saved-search/search-groups-open-phone.png) | ![](media/GYM-70-saved-search/search-groups-open-tablet.png) | ![](media/GYM-70-saved-search/search-groups-open-desktop.png) |

Recording: [media/GYM-70-saved-search/demo-phone.mp4](media/GYM-70-saved-search/demo-phone.mp4): load a saved workout, the replace question, the sheet (uncheck a group, search, pick two), Done, Remove.

## For the integrator
- Stream 9 (AI coach, `useCoachWorkout()` in `@/coach`): connect it to `setCoachWorkout(workout | null)` in `src/pick/saved/saved-store.ts`. This store does not import it.
- Stats `saveAsWorkout`: should add to this store's `saved` list (no add function yet; add one or move the list to the shared store).
- Profile `removedWorkouts` / `restoredWorkouts`: this store keeps its own `removed` list; pick one owner.
- The menu's Saved workouts count (GYM-189) can read `useSaved().saved.length` (+1 when there is a coach row).

## Ryan's answers (2026-12-07, through the integrator)
- Confirm wording stays: "Replace today's picks?" (Replace, Cancel) and "Remove (name)?" (Remove, Cancel).
- The sheet opened with no muscle group picked starts with every group checked: keep.
- The AI coach row shows whenever a coach workout exists: keep.
- Cardio and Stretching checked in the sheet now show "Cardio is coming soon." / "Stretching is coming soon." (both: "Cardio and Stretching are coming soon."), the same line as the exercise list, instead of listing nothing. Checked by section 17b of the check script.

## Fixes from validation (2026-12-07)
- The Replace and Remove questions scroll into view when they open (web), and the floating Next bar on the muscle groups step hides while one is open (`asking` in the saved store, read in pick-screen.tsx). Checked at 320x640 (section 20).
- Escape closes the Search all exercises sheet on the web, like Close, keeping the picks (section 19).
- Saved workouts keep the unit their weights were saved in (`units`); loading converts them to today's unit (`today-workout.units`), to one decimal. The stand-in coach workout is saved in kg. Not visible in a check yet, because Your workout (stream 2) is still a placeholder in this branch.
- Checks after these fixes: check-saved-search phone 124/0, tablet 124/0, desktop 124/0; check-pick phone 85/0.

## Open questions for Ryan (answered above)
- Confirm box words (GYM-125 left them open): "Replace today's picks?" with Replace and Cancel; "Remove (name)?" with Remove and Cancel.
- The sheet opened with no muscle group picked starts with every group checked (the whole library). The tickets only cover today's groups starting checked.
- The AI coach row is marked Pro on the wire diagram; it shows whenever a coach workout is set, since only the coach (Pro) can set it.
- Cardio and Stretching checkboxes are in the drop-down (wire diagram: nine groups), but the library has no moves in them yet, so they list nothing.

## How to undo
Revert the commit. The placeholder for 4a comes back and the list leaves Pick exercises.
