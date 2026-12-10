# wide-stance-thoracic-rotation (Stretching, rank 10)

**Verdict: fix needed (the chest turns the wrong way; the lower hand floats at mid thigh)**

## Name check
"Wide Stance Thoracic Rotation" (wide stance windmill reach, bent over T-spine rotation). Correct.

## Movement check (frames/wide-stance-thoracic-rotation/front.png, threeQuarter.png, side.png, z.png top view, z2.png back view; bones every 0.25 s)
- Right: feet wide (0.78 m) and planted, knees soft, hinged about 55 degrees, pelvis still all clip. Right arm opens up to the ceiling (hand 1.55 m), holds, returns; then the mirror to the left.
- Wrong: the rib cage turns away from the top arm. At the right peak (2.0 s) the left shoulder goes up and back (upper arm y 1.12 to 1.25, z 0.30 to 0.23) and the right shoulder goes down and forward (z 0.30 to 0.41), so the chest faces left while the right arm goes up beside the head; the head also turns left. Back view z2.png at 2.0 s shows it. The author comment says rot < 0 turns the chest right, but it turns it left.
- Wrong: the lower hand ends at the midline at mid thigh height (hand_l -0.04, 0.81, 0.14 m), touching nothing; the author meant it to reach toward the right ankle (-0.39, 0.07). It floats in the air.
- Small: transitions are quick between holds (top to centre in about 0.5 s). Fine for a stretch.

## Muscles
- Library: main Obliques; helpers Lower back, Upper back.
- ACE describes standing rotations felt through the oblique and side body (https://www.acefitness.org/resources/pros/expert-articles/5203/top-exercises-to-gain-thoracic-mobility/). Wide stance also lengthens the inner thighs and the hinge loads the hamstrings (meta lists both).
- Optional: add "Inner thighs" and "Hamstrings" to helpers.

## Group
Stretching. Correct.

## Still picture
stillAt 1.9 is the right peak; fine after the fix.

## Framing issues
None.

## Fix suggestion
Model fix prompt: in build/author-wide-stance-thoracic-rotation.js, key(): change rot = -48 * f to rot = +48 * f (neck and head follow the same sign) so at the right peak the right shoulder rises and moves back and the eyes follow the top hand. Then make the lower hand reach the opposite shin: deepen HINGE from 55 to about 65 to 70 and check the left wrist ends at or below knee height (y 0.50 m or lower) within 15 cm of the right shin. Rebuild exports/wide-stance-thoracic-rotation.glb and confirm with a back view at 2.0 s.
