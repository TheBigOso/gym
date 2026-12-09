# F-043 (and F-007): stray muscle glow on the wrists and forearms

**Ticket:** GYM-07.2 (muscle highlight materials driven by each exercise's muscle data). F-043 and F-007 are finding numbers, not tickets. Added by the ticket audit GYM-211 on 2026-12-08. Commit 20830fb, straight on main.

**Date:** 2026-12-02
**Files:** `src/athlete.js`, `player.html` (rebuilt)

## What was wrong
Red or yellow bands sat on the wrists and forearms in exercises whose modules have no forearm channel (Side Plank, Dead Bug,
Front Plank, Crunch, Russian Twist, V-Up, Lying Leg Raise, 3 Leg Chaturanga Pose, 3/4 Sit-up, Kneeling Back Rotation Stretch,
Quadruped Thoracic Rotation, Dumbbell Side Bend).

## Cause
The `lowerarm_twist_r/l` bones carry most of the wrist-end forearm skin weight, but `armSet` and `foreAll` did not list them.
The torso masks therefore claimed those vertices: the obliques mask held 107 forearm and wrist vertices per side, the lats mask 3.

## Change
`lowerarm_twist_r/l` added to `armSet` and to `foreAll`.

## Proof
Measured on the rendered athlete every 0.2 s through each clip (forearm-region vertices with glow above 0.15):

| Exercise | Before | After |
|---|---|---|
| side-plank | 196 | 0 |
| dead-bug | 194 | 0 |
| front-plank | 198 | 0 |
| crunch | 193 | 0 |
| russian-twist | 198 | 0 |
| v-up | 198 | 0 |
| lying-leg-raise | 191 | 0 |
| three-leg-chaturanga-pose | 198 | 0 |
| three-quarter-sit-up | not measured | 0 |
| kneeling-back-rotation-stretch | 202 | 0 |
| quadruped-thoracic-rotation | 202 | 0 |
| dumbbell-side-bend | 192 | 0 (its forearm_flexors_r is a stabilizer, hidden by default) |
| dumbbell-hammer-curl | 248 | 248 (forearms still glow) |
| dumbbell-farmers-carry | 124 | 124 (forearms still glow) |

After the change the only masks that touch the forearms are `forearm_flexors` and `forearm_extensors`.

- Picture: `docs/changes/F-043-forearm-glow-before-after.jpg`
- Clip of the 14 exercises after the fix: `reviews/forearm-glow-fix-check.mp4`
- `npm run verify`: 24,238 checks passed, 0 failed (run on a clone with this change).

## Not done
- `reviews/all-sample-videos.mp4` was not re-rendered: the script that made the reel is not in the repo. It still shows the old glow.
- The full `npm run build` was not run. Its author and model-export steps do not read the muscle masks, so only `player.html`
  and the library app were rebuilt.

Reference: NASM lists only trunk and hip muscles for side plank (https://www.nasm.org/resource-center/exercise-library/side-plank).