# GYM-06 Pick exercises, slice 2: the exercise list

## What changed
- Step 2 of Pick exercises lists the exercises of today's muscle groups, A to Z with starred first (GYM-44, GYM-51, GYM-83). Rows load 40 at a time with "Show more".
- Tap a row to pick it (orange outline and a "Picked for today" band), tap again to remove. Space and Enter work from the keyboard.
- The star favorites an exercise and moves it to the top; it never picks it. "How to do it" opens the exercise on the Workout screen without picking.
- Filters: Muscle group and Equipment drop-downs, Picked only (shows every pick across all groups), Starred only switch (starts off each time the step opens). "No exercises match these filters." and "Nothing picked yet." messages.
- Today bar names the groups and has Change. Back to Muscle groups keeps groups and picks.
- Cardio and Stretching show "coming soon" and no rows (GYM-123). Other groups chosen with them list as normal.
- Bottom bar: "N exercises picked", Clear (clears picks only) and "Let's go to the workout", which is off while nothing is picked and opens the Your workout step.
- Banner ad on Free only (no ads on a new account's first day).
- Picks are kept when leaving and coming back. Home's Today card counts now come from the real picks.
- Stand-in data: `src/data/exercise-groups.json`, made by `scripts/make-exercise-groups.py` from the animation files (2,871 exercises sorted into 7 groups and 6 equipment types, using the main body part and the first equipment type). The server catalog (GYM-18, GYM-54) replaces it. Cardio and Stretching get no exercises. Full-body, plyometric and weightlifting moves are sorted by the first muscle named, else Legs. Barbell, dumbbell, cable, machine and bodyweight are filters; kettlebell, band and the rest show under All equipment only.

## Not in this slice
Your workout (slice 3), the Search all exercises sheet and Saved workouts (slice 4). The "Search all exercises" button opens the existing placeholder sheet.

## Checks
check-pick 0 failed at phone, tablet and desktop (3 reps, 213 checks). check-home and check-shell 0 failed.

## Proof
`docs/changes/media/GYM-06-pick-list/`: screenshots at three sizes, the equipment drop-down open, and flow-phone.mp4.

## After validation
A separate checker passed the slice. Fixed from its findings: opening one drop-down no longer pushes the other down (filters align to the top); the Muscle group filter hides while Picked only is on; the list's memo now lists its real inputs. Known: about 1 in 10 exercises sits in a doubtful group in the stand-in sorting (planche moves in Core, some push-ups outside Chest); the server catalog (GYM-18, GYM-54) replaces it. check-pick 0 failed at phone and desktop after the fixes.
