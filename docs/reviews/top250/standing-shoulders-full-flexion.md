# standing-shoulders-full-flexion (Stretching, rank 12)

**Verdict: fix needed (wrists cross into each other at the top)**

## Name check
"Standing Shoulders Full Flexion" (standing arm raise to overhead). Correct.

## Movement check (frames/standing-shoulders-full-flexion/side.png, threeQuarter.png, z.png zoom at 2.9 s; bones every 0.25 s)
- Right: stands tall, straight arms rise forward, past shoulder height to full overhead flexion (side view 2.75 s: arm vertical, hand above the head), short hold, lower the same path. Trunk does not lean back. Even and symmetric.
- Wrong: the arms converge as they go up and meet at the top: hand bones 6 cm apart (x plus and minus 0.03 at 2.75 to 3.0 s) and the finger bones cross the midline (middle_03_l x -0.04, middle_03_r x +0.04). In z.png the wrists overlap in an X and the fists press into each other. Full flexion has the arms by the ears, about shoulder width apart, as the author's own header says.
- Small: the hands curl into loose fists overhead; open hands with thumbs back read better.

## Muscles
- Library: main Front shoulders; helpers Serratus, Upper traps, Chest, Side shoulders.
- Ekstrom 2003 (JOSPT, PMID 12774999): serratus anterior activity is maximal in elevation above 120 degrees because it drives scapular upward rotation; the front deltoid is the prime mover of flexion. Verdict: correct. Optional: add "Rotator cuff".

## Group
Stretching (active mobility). Correct.

## Still picture
stillAt 3.1 is the top hold; good after the fix.

## Framing issues
None. Tall arms fit; the body is not shrunk much (box top 2.12 m).

## Fix suggestion
Model fix prompt: in build/author-standing-shoulders-full-flexion.js set the top pose so the arms stay parallel by the ears: hand bones at about x plus and minus 0.15 m at the top (no adduction past the shoulder line), fingers extended with thumbs pointing back; check the two hand meshes keep at least 5 cm apart through the hold. Rebuild exports/standing-shoulders-full-flexion.glb.
