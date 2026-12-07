# GYM-06 Pick exercises, slice 1: the frame, the step switch and the muscle groups step

## What changed
- Screen 4 (Pick exercises) is built as one flow with a three-step switch: Muscle groups, Exercises, Your workout (GYM-51, GYM-83, GYM-81). Moving between steps loses no groups.
- Step 1 reuses the Home muscle group tiles (9 tiles, star on each, Clear, count) and the Next bar. Phone shows the search box at the top of the step (GYM-122). Tablet and desktop show it in the top bar.
- Next with no group picked shows "Pick a muscle group first." Next with groups opens the Exercises step.
- Coming from Home with groups chosen (Next, Add exercises, Stop-it-and-pick, a group search result) opens the Exercises step. With none chosen it opens Muscle groups. Leaving the screen resets it to step 1.
- Exercises and Your workout are placeholders for the next slices. Test-only buttons keep the `open-4a` and `open-5` ids.
- The "Pick a muscle group first." message clears when the picks change. A ?step= link opens that step on the first visit only, because leaving resets to step 1.
- New session field `pickStep` (query option `?step=groups|exercises|workout`).

## Not in this slice
Exercise list (slice 2), Your workout (slice 3), Saved workouts and Search all exercises (slice 4).

## Checks
- check-pick: 0 failed at phone, tablet and desktop (3 reps).
- check-home: 0 failed (451 at narrow; 177 to 182 at one rep elsewhere). check-shell: 0 failed (400, 394, 320). check-shell flow lines now pass through the Your workout step.
- Test note: Home stays mounted under Pick exercises, so check-pick scopes to screen-4.

## Proof
`docs/changes/media/GYM-06-pick-frame/`: screenshots at phone, tablet and desktop (groups step and exercise step) and flow-phone.mp4.
