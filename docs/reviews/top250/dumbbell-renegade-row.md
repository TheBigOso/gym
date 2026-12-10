# dumbbell-renegade-row: Dumbbell Renegade Row

**Verdict: Fix needed (still time only)**

## Name
"Dumbbell Renegade Row" (also plank row). Standard. OK.

## Movement (frames: frames/dumbbell-renegade-row/threeQuarter.png, side.png, front.png, z_side_hands.png, z_back.png, z_still_alt.png)
- Right: high plank on two hex dumbbells under the shoulders, feet wider than the hips (z_back.png), body in one line, hips level. Right arm rows (0.8 to 2.1 s), both down, then left arm rows (3.6 to 4.9 s). Elbow stays close, dumbbell comes to the lower ribs and hip. Hands close around the handles on the floor and during the row (z_side_hands.png). Matches ACE: hands under the shoulders, feet about shoulder width, pull one dumbbell toward the chest with the elbow close to the ribs, lower, then the other side.
- ACE adds a push-up between rows; the data lists that as a progression, which is fine.
- Wrong: the still at 1.95 s from three quarter shows the right arm rowing on the far side, hidden behind the body, so it reads as a plain plank (z_still.png). At 4.75 s the far dumbbell is visibly lifted beside the chest (z_still_alt.png left).

## Muscles
- Main in data: Lats, Upper back, Abs. Helpers: Rear shoulders, Biceps, Obliques.
- Sources: ACE exercise library, Renegade Row (https://www.acefitness.org/resources/everyone/exercise-library/355/renegade-row/), lists it as full body; Fenwick, Brown and McGill 2009 (J Strength Cond Res 23(2):350-358, https://pubmed.ncbi.nlm.nih.gov/19197209/): one-arm rows load the trunk in torsion; Lehman et al. 2004 (Dynamic Medicine 3:4): rows give high middle trapezius and rhomboid activity.
- Current data matches.

## Group
Back. Correct (core is a strong second role, covered by Abs as a main muscle).

## Framing
Good fill in all views; nothing cut off.

## Fix
Data change in gymbro/src/data/top250-next.json: `"stillAt": 1.95` to `"stillAt": 4.75` (keep stillView threeQuarter). No model change.
