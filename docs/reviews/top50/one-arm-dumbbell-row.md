# one-arm-dumbbell-row: One-Arm Dumbbell Row

Verdict: fix needed (still picture only; movement OK)

## Name check
"One-Arm Dumbbell Row" is the standard name (also single-arm dumbbell row, bench dumbbell row). Correct.

## Movement check (frames: frames/one-arm-dumbbell-row/side.png, threeQuarter.png)
- Right: left knee and left hand on a flat bench, right foot on the floor, back flat and near parallel to the floor, neutral grip, arm hangs straight at the start, dumbbell pulled up beside the ribs to the hip with the elbow close to the body, then lowered to a full stretch. This matches the textbook setup: one knee and the same side hand on the bench, pull toward the hip until the upper arm lines up with the back (Wikipedia, Bent-over row).
- Wrong: nothing in the movement.

## Muscles
- Main in data: Lats, Upper back. Matches: an elbows-in row is lat dominant, with rhomboids and trapezius working (Wikipedia, Bent-over row, https://en.wikipedia.org/wiki/Bent-over_row).
- Helpers in data: Rear shoulders, Biceps, Forearms. Fine.
- ACSM had no page for this lift; ExRx blocks automated reading.

## Group
Back. Correct.

## Still picture
Not good enough. The three quarter still (stillAt 1.9) is taken from the bench side, so the rowing arm and the dumbbell are hidden behind the torso and bench; it reads as a person kneeling on a bench. The Side view at the same moment shows the dumbbell at the hip clearly (side.png, t=2.06).

## Framing
Good size in all three views; the bench does not hide the body except in the still angle above.

## Fix suggestion
Data change: add 'one-arm-dumbbell-row': 'side' to STILL_VIEW in gymbro/scripts/make-top50.py (gives "stillView": "side" in top50.json), keep stillAt 1.9, then rerun render-thumbs.py for this slug.
