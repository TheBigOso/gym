# inchworm (Stretching, rank 6)

**Verdict: fix needed (hips snap down into the plank and snap back up; add Hamstrings)**

## Name check
"Inchworm" (walkout). Correct.

## Movement check (frames/inchworm/side.png, threeQuarter.png; bones every 0.2 s, hips every 0.05 s)
- Right: stand, hinge with soft knees, palms to the floor, hands walk out one at a time (4 steps each, hand lifts about 5 cm, planted hand still) into a high plank with the body straight, hold, walk the hands back, rise. Feet planted, heels lift as the body lengthens.
- Matches ACE steps 1 to 3: hinge, hands to the floor, walk the hands forward with the feet still into a plank (https://www.acefitness.org/exercise-library-details/9/254/).
- Wrong: the hips drop 21 cm in 0.15 s on the last hand step (pelvis 0.66 to 0.45 m from 4.05 to 4.20 s) and rise 21 cm in 0.15 s at 5.00 to 5.15 s. Every other change in the clip is gradual; this reads as a collapse into the plank. Cause: the last plant (h8) is solved with "over" (shoulders over hands) and lands on the same 0.15 s key step as the others.
- Variant note: ACE returns by walking the feet up to the hands (and adds a push up); the model walks the hands back. The plan calls it the walkout version, which is common. OK.

## Muscles
- Library: main Abs, Front shoulders; helpers Serratus, Chest, Triceps.
- ACE target body parts: abs, arms, back, chest, full body, shoulders (URL above). As a stretch the standing fold is the main lengthening of the hamstrings, which the list leaves out.
- Fix: add "Hamstrings" to main (main Abs, Front shoulders, Hamstrings).

## Group
Stretching. Correct.

## Still picture
stillAt 4.2 is the plank, which looks like plank-on-hands. 3.4 s (hips high, hands walking) is the unique shape.

## Framing issues
None.

## Fix suggestion
- Model fix prompt: in build/author-inchworm.js keep the hips high on the last hand plant (solve h8 like h7, without over: true), then add a lowering phase: h8 at 4.05 s, plankHold at 4.6 s (about 0.5 s to lower the hips), hold to 5.0 s, and mirror on the way back (a hips high copy of h8 at 5.45 s before the back sequence). Shorten DT a little so the clip stays 9.2 s. Rebuild exports/inchworm.glb and check pelvis y changes under 0.6 m/s.
- Data change in gymbro/src/data/top250-next.json, inchworm: "main": ["Abs", "Front shoulders", "Hamstrings"], "stillAt": 4.2 to 3.4.
