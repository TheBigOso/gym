# plank-on-hands (Core, rank 21)

**Verdict: OK**

## Name check
"Plank on Hands" is the library name; the common names are high plank or straight arm plank (NASM "Straight-Arm Plank", https://www.nasm.org/resource-center/exercise-library/straight-arm-plank). Suggest adding "High plank" and "Straight-arm plank" to aliases if not there.

## Movement check (frames/plank-on-hands/side.png, front.png, threeQuarter.png; bones at 0, 1.25, 2.5, 3.75, 5 s)
- Right: static hold, arms straight, hands under the shoulders (wrist z 0.50, shoulder z 0.48), feet together on the balls of the feet, neck neutral to slightly down. Matches NASM setup: hands directly under the shoulders, arms fully extended.
- Small: hips sit about 7 cm above the straight shoulder to ankle line (a slight pike). Within normal; not worth a rebuild.
- Small: NASM puts the feet hip width; the model has them together. Both are coached.

## Muscles
- Main: Abs, Obliques. Helpers: Serratus, Front shoulders, Chest (library).
- NASM: primary rectus abdominis and transverse abdominis; secondary erector spinae, obliques, serratus anterior, shoulder stabilizers (URL above).
- Verdict: correct. Optional: move Obliques to helpers to match NASM, and add Lower back as a helper.

## Group
Core. Correct.

## Still picture
OK. Three quarter at 1.6 s; the hold looks the same at any time.

## Framing issues
Front view (pitch 22) shows mostly the head, shoulders and arms; the legs hide behind the trunk. Normal for planks; Side and three quarter carry it.

## Fix suggestion
None required. Optional data change in gymbro/src/data/top250-next.json: move "Obliques" from main to helpers.
