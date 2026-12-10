# weighted-crunch-bent-knee: Weighted Crunch (bent knee)
Verdict: FIX NEEDED (model, small: plate gap and missing mat)

## Name
"Weighted Crunch (bent knee)" (plate crunch). Correct.

## Movement (frames: frames/weighted-crunch-bent-knee/side.png, threeQuarter.png, zoom.png)
- Right: on the back, knees bent about 90 degrees, feet flat. Head, shoulders and shoulder blades curl up (peak about t=1.8 to 2.3), short squeeze, slow lower; the pelvis and low back stay down. Plate held with both hands on the rim.
- Wrong 1: the plate does not rest on the chest. In Side and zoom.png it hovers a few cm above the sternum, held flat like a tray, with a clear gap at t=0 and at the top. The cue and the author header both say "hugged flat to the chest".
- Wrong 2: no mat. Equipment lists "Exercise mat" and the cues say "off the mat", but the model has no mat prop; the body lies on the bare floor.

## Muscles
- Main: Abs. Helpers: Obliques. OK.
- Escamilla et al. 2006 (JOSPT 36(2)): crunch high for upper and lower rectus abdominis, low rectus femoris. https://pubmed.ncbi.nlm.nih.gov/16494072/
- St Mary's review: crunch 50 to 70% MVIC rectus abdominis, external oblique 16 to 58%. https://www.stmarys.ac.uk/document-library/pdfs/emg-of-trunk-exercises-and-implications.pdf

## Group
Core. Correct.

## Still picture
stillAt 1.4, three quarter: mid curl. Readable; 2.0 shows the top better.

## Framing
No issues.

## Fix
Model fix prompt: "weighted-crunch-bent-knee (build/author-weighted-crunch-bent-knee.js): move the plate down so its back face touches the sternum and it tilts with the chest through the whole curl (no gap), hands still on the rim at 3 and 9 o'clock. Add an exercise mat prop (about 180 x 60 x 1 cm) under the body and raise the body by the mat thickness. Keep the 4.6 s timing." Optional data change: stillAt 1.4 to 2.0. If no mat is wanted, remove "Exercise mat" from equipment instead.
