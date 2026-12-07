# GYM-05.2 (second slice) and parts of GYM-13, GYM-96, GYM-120, GYM-123: Home search

**Ticket:** GYM-05 Home endless scroll, built in slices · **Skill lane:** `skill:expo-app` · **Branch / PR:** `gym-05-home-search`
**Date:** 2026-12-07

## What changed
The Home search box. Type and results show as you type: muscle groups first, then exercises.
- On a phone the box sits above the Today card. On a tablet or computer it sits in the top bar, and the results open under it.
- The box is called "Search muscle groups and exercises". A Clear button empties it.
- All nine muscle groups can be found. A group result adds that group to the groups already ticked (nothing is replaced) and opens Pick exercises. Today's picks and a workout in progress are kept.
- An exercise result opens the Workout screen for that exercise. The exercise names come from the 2,871 exercise animation files (names and other names).
- Up to 8 exercises are listed, with a line saying how many more there are. A search with no match says "Nothing found".
- While something is typed on a phone, the Next bar is hidden so the results have the space.

Not in this slice: the phone search box on Pick exercises (GYM-122), the banner ad, Favorites, Recent workouts, Last session, the Pro ends card and the Unfinished workout card.

## Why
Search finishes the top of Home and is how a person jumps straight to a muscle group or one exercise (wire diagram, Home, "Search and focus").

## Screenshots
| | Phone (390 px) | Tablet (1024 px) | Desktop (1440 px) |
|---|---|---|---|
| Home | ![](media/GYM-05-search/home-phone.png) | ![](media/GYM-05-search/home-tablet.png) | ![](media/GYM-05-search/home-desktop.png) |
| Muscle group and exercises | ![](media/GYM-05-search/search-group-phone.png) | ![](media/GYM-05-search/search-group-tablet.png) | ![](media/GYM-05-search/search-group-desktop.png) |
| Exercises only | ![](media/GYM-05-search/search-exercise-phone.png) | ![](media/GYM-05-search/search-exercise-tablet.png) | ![](media/GYM-05-search/search-exercise-desktop.png) |
| Nothing found | ![](media/GYM-05-search/search-none-phone.png) | ![](media/GYM-05-search/search-none-tablet.png) | ![](media/GYM-05-search/search-none-desktop.png) |

## Recording
[media/GYM-05-search/search-phone.webm](media/GYM-05-search/search-phone.webm): on a phone, type che, curl and a made-up word, then find Shoulders and open Pick exercises.

## How it was checked
- `scripts/check-home.py` at phone, narrow phone (360), tablet and computer: 331 checks at each size over 3 runs, 0 failed. New in this slice: the label, no results before typing, groups before exercises, nothing found, Clear, all nine groups findable, a group result adds and keeps the others, a workout in progress is kept, an exercise result opens Workout.
- `scripts/check-shell.py` (the app frame) at phone, tablet and computer: 0 failed (400, 394 and 320 checks). It is slow, about 5 minutes per size.
- Lint and the type check are clean.
- Separate validation: see `docs/validation/GYM-05-home-slice-2.md`.

## Stand-ins and things to know
- `gymbro/src/data/exercise-index.json` is a stand-in list of exercise names made from `src/exercises/*.json` (450 KB). The server catalog (GYM-18, GYM-54) replaces it.
- The exercise last opened from a result is kept in the session stand-in (`openedExercise`); the Workout screen (GYM-123) will read it. The Workout screen itself is still a placeholder.
- Muscle groups with the exercises in a group (for example searching "chest" finds exercises with Chest in the name) is by name only; matching by muscle comes with the catalog.
- Not fixed from slice 1: focus handling when a question opens or closes, Tab order on wide screens, missing button icons.
- Found by the separate validation (PASS) and not fixed in this slice, all low:
  - At window widths 600 to 609 the title "Home" wraps because the 420 wide box squeezes it.
  - In a window about 500 tall on tablet or computer, the last 26 px of the results list cannot be reached.
  - Text typed in the box stays when you leave Home and come back.
  - Escape and Enter do nothing in the box, clicking outside does not close the results, and focus does not return to the box after Clear.
  - The box is many Tab stops in on computer (already listed from slice 1).
  - A group matches inside a word ("hest" finds Chest) but exercises match only at the start of a word.
