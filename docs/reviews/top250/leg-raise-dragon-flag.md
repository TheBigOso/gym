# leg-raise-dragon-flag: Leg Raise Dragon Flag
Verdict: FIX NEEDED (model, hands)

## Name
"Leg Raise Dragon Flag" (a leg raise rolled up into a dragon flag, then a rigid lowering). OK as a library name; the everyday name is "Dragon Flag".

## Movement (frames: frames/leg-raise-dragon-flag/side.png, threeQuarter.png, zoom.png, zoom2.png)
- Right: face up on a flat bench, head at one end. Straight legs rise to vertical (t=1.6), hips and low back roll up onto the upper back (t=2.4, piked), body straightens from the shoulders (t=3.0 to 3.2), then lowers as one long line (t=4.0 to 4.8) back to the bench. The weight sits on the upper back and shoulders, as it should.
- Wrong: the hands lie flat, palms down on the bench top at the head end with the fingers spread and only draped over the end (zoom2.png). They do not close on anything, yet they are what holds the body up. Every coaching source has the hands gripping the bench (or an upright) behind the head.
- Minor: at t=2.4 the hips are still piked; the straight line only arrives at about t=3.0. Acceptable for the "leg raise" lead in.

## Muscles
- Main: Abs, Hip flexors. Helpers: Obliques, Glutes, Quads. OK.
- StrengthLog dragon flag: hold the edge of the bench behind your head; primary abs, secondary obliques and lats. https://www.strengthlog.com/dragon-flag/
- St Mary's review: double straight leg lowering about 85% MVIC rectus abdominis and very high external oblique, the closest measured pattern. https://www.stmarys.ac.uk/document-library/pdfs/emg-of-trunk-exercises-and-implications.pdf
- Optional data change: add "Lats" to helpers (meta lists lats as stabilizers; StrengthLog lists them as secondary).

## Group
Core. Correct.

## Still picture
stillAt 3.0, three quarter: body up on the shoulders, legs vertical. Good.

## Framing
No issues; the tall top pose sets the frame but the body stays large.

## Fix
Model fix prompt: "leg-raise-dragon-flag (build/author-leg-raise-dragon-flag.js, hand contacts HC near line 71): close both hands around the bench, either the two long edges just beside the head or the end edge, fingers wrapped under the bench top and the thumb on top, wrists neutral, so the hands visibly grip through the whole loop. Keep the arm targets (ARMG) and the 6.4 s timing." Then re-render the still and frames.
