# cable-standing-crossover: Cable Standing Crossover

**Verdict: FIX NEEDED (model)**

## Name
"Cable Standing Crossover" is understandable; the everyday name is "Cable Crossover" (high to low). OK as a library name.

## Movement (frames: frames/cable-standing-crossover/sheet-front.png, sheet-side.png, threeQuarter-0.png, threeQuarter-4.png)
- Right: two high pulleys, D-handles, neutral grip, soft elbows, wide arc from high and wide down to in front of the body.
- Wrong: the body stands exactly in line with the two pulleys, fully upright, feet together, no step forward and no forward lean (side view: body flat against the tower plane). So the arms move in the frontal plane, side to side like a reverse lateral raise: at the open position (2.14 s to 2.86 s) the arms are straight out to the sides, level with or behind the shoulders, and at the close they stop in front of the hips. That is mostly shoulder adduction (a lat pattern), not the chest's horizontal adduction.
- The library's own cues say "step forward between the high pulleys, lean in a little" and "hands meet in front of the lower belly"; the model does not do the step or the lean.
- NASM: slight forward lean, chest up, pull the handles forward in a wide arc to cross in front of the body (https://www.nasm.org/resource-center/exercise-library/cable-crossover).

## Muscles
- Main: Chest. Helpers: Front shoulders, Lats, Serratus.
- Sources: NASM cable crossover: primary pectoralis major and anterior deltoid; secondary pectoralis minor, serratus anterior, biceps (same link). Lats are reasonable for the high to low path.
- Data is acceptable. Optional: move "Front shoulders" up to main to match NASM.

## Group
Chest. Correct.

## Still picture
Shows the close position with hands at the hips; body is small because the two towers set the frame. Readable but weak.

## Framing
Model too small: the 2.33 m towers and the 2.3 m wide stance between them make the body about half the frame height in Front and three quarter.

## Fix
Model fix prompt: "cable-standing-crossover: place the body one stride in front of the pulley line in a split stance (one foot forward), hinge the torso forward about 15 to 20 degrees from the hips, chest up. Open with the hands high and wide, slightly behind the shoulders in line with the cables, elbows soft and fixed. Close by sweeping down and forward on a wide arc so the hands meet (or just cross) in front of the lower belly, about 30 cm in front of the body. Keep the 5.1 s loop." Then re-render the still (render-thumbs.py) and the frames entry.
