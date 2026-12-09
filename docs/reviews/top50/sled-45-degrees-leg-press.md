# sled-45-degrees-leg-press (Legs, rank 2)

**Verdict: OK** (one optional muscle tweak)

## Name check
"Sled 45 degrees Leg Press" matches the ExRx name "Sled 45 Leg Press" (https://exrx.net/WeightExercises/Quadriceps/SL45LegPress). Everyday name: 45 degree leg press. Fine as the library name.

## Movement check (frames: frames/sled-45-degrees-leg-press/sheet_side.png, sheet_threeQuarter.png)
- Right: back and hips on the reclined pad, hands on the side handles, feet hip width in the middle of the plate. The plate and the loaded plates travel down and back along the 45 degree rails, knees bend to a little past 90 degrees, then press out to soft knees. Lower back stays on the pad. Breathing and phases (lower 0.8 to 2.8 s, press 3.1 to 4.3 s) match.
- Wrong: nothing in the movement. The sled carriage moving with the footplate looks right.

## Muscles
- Main: Quads. Helpers: Glutes, Inner thighs, Hamstrings (library).
- NASM: primary quadriceps and glutes; secondary hamstrings, hip adductors, core (https://www.nasm.org/resource-center/exercise-library/leg-press). ExRx files the plain sled press under Quadriceps.
- Verdict: correct. Glutes as main is also defensible (NASM), optional.

## Group
Legs: correct.

## Still picture
OK. Side view at 3.52 s (start of the press) shows the whole body, sled and rails. The body is about a third of the picture because the machine is big, but the leg bend reads clearly at row size.

## Framing issues
- Front and three quarter views: the large red footplate hides the knees and shins for most of the clip. Side view is clean.
- Model is small in the player frame because the frame covers the whole machine (box 1.4 x 1.6 x 2.3 m). Acceptable.

## Fix suggestion
None needed. Optional data change in gymbro/src/data/top50.json: "main": ["Quads", "Glutes"], "helpers": ["Inner thighs", "Hamstrings"].
