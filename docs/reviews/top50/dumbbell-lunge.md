# dumbbell-lunge (Legs, rank 4)

**Verdict: OK** (optional still time tweak)

## Name check
"Dumbbell Lunge" is the common name; the clip is a forward lunge (library alias "Dumbbell forward lunge"). Correct.

## Movement check (frames: frames/dumbbell-lunge/sheet_side.png)
- Right: stands tall with a dumbbell at each side (neutral grip). Steps forward with one leg (the back foot stays where it started), drops the hips straight down until the front thigh is about parallel and the back knee is just off the floor, torso upright, front shin near vertical, then pushes off the front foot back to standing. Matches ACE's forward lunge steps (https://acefitness.org/resources/everyone/exercise-library/94/forward-lunge/).
- Wrong: nothing.

## Muscles
- Main: Quads, Glutes. Helpers: Inner thighs, Hamstrings, Calves (library).
- ACE: body parts butt/hips and thighs, push off "using the quads and glutes" (URL above). NASM lists quads and glutes as primary for split stance squats, hamstrings and adductors as secondary (https://www.nasm.org/resource-center/exercise-library/bulgarian-split-squat).
- Verdict: correct.

## Group
Legs: correct.

## Still picture
OK but not the best moment: at 3.75 s the front foot is landing back and knees are only half bent. The deepest point is about 2.8 s.

## Framing issues
None.

## Fix suggestion
Optional data change in gymbro/src/data/top50.json: "stillAt": 2.8, then rerun scripts/render-thumbs.py dumbbell-lunge.
