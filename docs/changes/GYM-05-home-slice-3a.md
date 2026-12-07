# GYM-05.3A (third slice, part A) and parts of GYM-86, GYM-14, GYM-87, GYM-143: Favorites and Recent workouts on Home

**Ticket:** GYM-05 Home endless scroll, built in slices · **Skill lane:** `skill:expo-app` · **Branch / PR:** `gym-05-home-lists`
**Date:** 2026-12-07

## What changed
Two lists under the muscle group tiles on Home, Favorites first, then Recent workouts.
- **Favorites:** one row per starred exercise. A tap opens that exercise on the Workout screen. The small line shows the last session ("Yesterday: 4 sets of 8 at 70 kg"), or "Not done in 9 days" when it was longer than 7 days ago, or "Not done yet" for a favorite never done. The star on the row removes it from Favorites and never opens anything.
- **Recent workouts:** one row per exercise done lately, with when it was done and the sets, reps and weight. A tap opens that exercise on the Workout screen. The star on a row stars or unstars it without opening it, so a starred exercise appears under Favorites at once. "All history" opens Stats.
- **A new person with no history** sees the tiles and a friendly message in place of each list. Recent workouts says "Your workouts show up here once you finish your first one. Pick a muscle group above to start."; Favorites says "Star an exercise and it stays here."
- On tablet and computer the lists sit in the left column under the tiles. On a phone they follow the tiles.

Not in this part (slice 3B): the banner ad, Last session (locked for Free), the Pro ends card and the Unfinished workout card. Not decided yet in the wire diagram: what the Last session place shows for a new person.

## Why
Favorites and Recent workouts are how a returning person jumps straight back to an exercise (wire diagram, Home, "Favorites" and "Recent workouts").

## Screenshots
| | Phone (390 px) | Tablet (1024 px) | Desktop (1440 px) |
|---|---|---|---|
| Favorites and Recent workouts | ![](media/GYM-05-lists/lists-phone.png) | ![](media/GYM-05-lists/lists-tablet.png) | ![](media/GYM-05-lists/lists-desktop.png) |
| New person, no history | ![](media/GYM-05-lists/new-phone.png) | ![](media/GYM-05-lists/new-tablet.png) | ![](media/GYM-05-lists/new-desktop.png) |

## Recording
[media/GYM-05-lists/lists-phone.webm](media/GYM-05-lists/lists-phone.webm): on a phone, unstar Pull-up in Favorites, star Push-up in Recent workouts, then open Push-up.

## How it was checked
- `scripts/check-home.py` at phone, narrow phone (360), tablet and computer, 3 runs each: 376 checks at each size over 3 runs, 0 failed. New in this part: the three favorite lines, the recent line, unstar and star do not open anything, star in Recent adds a favorite, both kinds of row open Workout, All history opens Stats, the empty messages for a new person, no sideways scroll.
- `scripts/check-shell.py` (the app frame) at phone, tablet and computer: 400, 394 and 320 checks, 0 failed.
- Lint and the type check are clean.
- Separate validation: see `docs/validation/GYM-05-home-slice-3a.md`.

## Stand-ins and things to know
- The history and the starred exercises live in the session stand-in (`history`, `starredExercises`) and a reload resets them. `gymbro/src/home/history.ts` holds six example exercises. A test makes a new person with `?history=0`. The server (GYM-18, GYM-54) replaces it.
- Weights show in kilograms for now. Pounds come with Workout settings.
- Tapping a row sets `openedExercise` and opens the Workout screen, which is still a placeholder (GYM-123).
- All history opens Stats, but Stats is a placeholder, so it does not yet land on Total workout with the slider on 1 day, and a Free person does not yet see the locked card.
- The list shows every exercise in the stand-in history. Where long lists get cut off or "see more" is not decided.
- Found by the separate validation (PASS): on tablet and computer the last Recent workouts row sat about 11 px behind the Next bar at the bottom. Fixed by more space at the bottom. Still open, low: long exercise names are cut at two lines with "..." on Home. "Not done in N days" starts at 8 days (day 7 still shows the last session); say if it should start at 7.
