# kneeling-back-rotation-stretch (Stretching, rank 1)

**Verdict: OK (small data change: muscles and still time)**

## Name check
"Kneeling Back Rotation Stretch" is the GymVisual name; the common names are quadruped thoracic rotation or T-spine rotation on all fours (meta aliases). Fine.

## Movement check (frames/kneeling-back-rotation-stretch/threeQuarter.png, side.png, front.png; bones every 0.5 s)
- Right: all fours, knees under hips, left hand planted and still the whole clip (hand_l 0.22, 0.03, 0.47 at every sample); pelvis does not move (0, 0.50, 0.01), so the turn comes from the upper back. The right hand lifts, sweeps out and up to a near vertical arm (hand at 1.39 m, 4.0 to 5.5 s), head follows, then returns. Matches ACE (Kovar): all fours, knees hip width, hands shoulder width, rotate away as the elbow reaches upward (https://www.acefitness.org/resources/pros/expert-articles/5203/top-exercises-to-gain-thoracic-mobility/).
- Small: the reaching hand first drifts 16 cm toward the midline at 9 cm height (1.5 s), then sweeps out low with the fingertips grazing the floor (2.0 s) before rising. Reads as a loose wind-up, not a thread-the-needle. Acceptable.
- Small: right fingertip bone sits 2 cm under the floor at rest (middle_03_r y -0.02). Not visible at normal size.

## Muscles
- Library: main Obliques, Lower back; helpers Upper back, Rear shoulders, Rotator cuff.
- ACE names the drill only as T-spine rotation (URL above). The lumbar spine should stay still in this drill (the pelvis is locked in the model too), so "Lower back" as a main is wrong; the work and stretch are in the obliques and thoracic spine, with the chest of the reaching side lengthened.
- Fix: main Obliques, Upper back; helpers Rear shoulders, Rotator cuff, Chest, Lower back.

## Group
Stretching. Correct.

## Still picture
stillAt 3.6 catches the arm on its way up (hand at about 45 degrees). The full open position is 4.0 to 5.5 s.

## Framing issues
None. Kneeling body fills the frame in all three views.

## Fix suggestion
Data change in gymbro/src/data/top250-next.json, kneeling-back-rotation-stretch: "main": ["Obliques", "Upper back"], "helpers": ["Rear shoulders", "Rotator cuff", "Chest", "Lower back"], "stillAt": 3.6 to 4.6.
