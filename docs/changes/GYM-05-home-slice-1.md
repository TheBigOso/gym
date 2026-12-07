# GYM-05.1 (first slice) and parts of GYM-98, GYM-86, GYM-87, GYM-92, GYM-118, GYM-119, GYM-123: Home frame, Today card and muscle group tiles

**Ticket:** GYM-05 Home endless scroll, built in slices · **Skill lane:** `skill:expo-app` · **Branch / PR:** `gym-05-home-frame`
**Date:** 2026-12-06

## What changed
Screen 3, Home, is no longer a placeholder. Slice 1 has three parts:
- The Today card with the goal tag ("Your goal: muscle size") and Change, which opens Workout settings. With nothing picked it says "Build today's workout" with no Start workout. Once exercises are picked it says "Your workout today" with the groups and the exercise count, for example "Chest and Back: 3 exercises", and shows Start workout. With a workout going it says "Workout in progress" with Resume workout and Stop workout.
- Start workout with a selected muscle group that has no exercise picked (Cardio and Stretching are never asked about) asks "Add exercises first?" with Add exercises, Start now and Cancel.
- The nine muscle group tiles (Chest, Back, Shoulders, Arms, Legs, Glutes, Core, Cardio, Stretching): tap to select, tap again to unselect, a star on each moves it to the top, and a bar at the bottom shows how many are picked with Clear and "Next: pick your exercises". During a workout, Next asks to resume it or stop it first. With only Cardio or Stretching selected, Start workout skips the question, starts, and a short line says Cardio and Stretching are coming soon (this needs at least one exercise picked, see the open point).

On a phone the Today card sits above the tiles in one column, two tiles per row. On a tablet or computer window at least 760 wide the tiles take the left, up to three per row, and the Today card the right (320 and 360 wide), as on the mockup. Narrower than that, for example a tablet window of 600 to 750, the Today card goes above the tiles so the tiles keep room (no tile narrower than 120).

Not in this slice: the search bar (GYM-13), the banner ad, Favorites, Recent workouts, Last session, the Pro ends card and the Unfinished workout card. They come in later slices.

## Why
Home is the screen everything else is reached from. The old ticket text (seven tiles, recent workouts and a stats snapshot) was overtaken by the wire diagram, so the build follows the wire diagram's Home sections: Today card and Muscle groups. Ryan chose on 2026-12-06 to build Home in slices, starting with this one.

## Screenshots
| | Phone (390 px) | Tablet (1024 px) | Desktop (1440 px) |
|---|---|---|---|
| Home | ![](media/GYM-05/home-phone.png) | ![](media/GYM-05/home-tablet.png) | ![](media/GYM-05/home-desktop.png) |
| Add exercises first? | ![](media/GYM-05/home-phone-question.png) | ![](media/GYM-05/home-tablet-question.png) | ![](media/GYM-05/home-desktop-question.png) |
| Next during a workout | ![](media/GYM-05/home-phone-workout.png) | ![](media/GYM-05/home-tablet-workout.png) | ![](media/GYM-05/home-desktop-workout.png) |

There is no Before picture: Home was a placeholder with two buttons.

## Recording
[media/GYM-05/home-demo.mp4](media/GYM-05/home-demo.mp4): on a phone, pick Legs and Core, star Legs, press Start workout and see the question, Cancel, Clear, pick Chest, Start workout, back to Home, then Stop workout.

## How it was checked
- `scripts/check-home.py` at phone, narrow phone (360), tablet and computer: 262 checks at each of three sizes over 3 runs, 0 failed. It covers the tile order, tiles per row, select and unselect, Clear, the stars, Space on a tile, Next and coming back, Change, Start workout with and without picks, the question and its three buttons for one and two missing groups, Resume, Stop with its message, the resume-or-stop question, Enter and Space on tiles, the question following the selection and surviving a window resize, the Cardio-only case, the "Your workout today" card, and tile names at 13 widths from 600 to 1440.
- `scripts/check-shell.py` (the app frame) still passes at phone, tablet and computer. One line of it changed: it opened Pick exercises from the old Home placeholder button and now uses Next.
- Lint and the type check are clean.
- Separate validation: first run FAIL with 8 real problems, all fixed, then a second run. See `docs/validation/GYM-05-home-slice-1.md`.

## Stand-ins and things to know
- The exercises picked today (GYM-123) and the muscle groups ticked and starred live in the app's stand-in session, so a page reload resets them. A test can set them in the address, for example `?picked=Chest:2,Back:1&selected=Legs&workout=1`.
- Tiles show only the group name. The pictures come with the exercise catalog (GYM-18, GYM-54).
- Stop workout just ends the workout and says "Workout stopped." Saving checked sets is GYM-92, and the line will say so then.
- Start workout opens the Workout screen, which is still a placeholder.
- Starred groups start as Chest and Back, as on the mockup. Real stars are saved by GYM-87.
- The bottom bar with Clear and Next is always visible, as on the mockup, even with nothing picked.

## Open point for Ryan
- With only Cardio or Stretching selected and nothing picked, there is no Start workout button (it needs a pick), so the "plan starts with a coming soon line" decision from GYM-119 only happens when other exercises are already picked. Is that what you want?

## Small findings not fixed
- Focus drops to the page when a question opens or closes (it should move into the question and back).
- A keyboard-focused tile can sit behind the bottom bar until the page scrolls.
- On a tablet or computer the Today card controls come after all the tile and star stops in Tab order.
- The mockup's icons on the Start, Resume and Stop buttons are not drawn yet.
- Next with no group selected still opens Pick exercises, as the wire diagram says.

## Not checked
- A real phone, an iPhone, and a screen reader.

## How to undo
Revert the pull request. Nothing is stored and no data changes.
