# alternate-heel-touchers (Core, rank 19)

**Verdict: fix needed (reach falls short of the heel)**

## Name check
"Alternate Heel Touchers" is the GymVisual name (#8092); everyday names "heel touches", "heel taps" are in the aliases. Correct.

## Movement check (frames/alternate-heel-touchers/side.png, front.png, threeQuarter.png; bones sampled every 0.5 s)
- Right: supine, knees bent about 90 degrees, feet flat and still, head and shoulders curl up (head bone 0.14 to 0.37 m), side bend right then left twice, lower and rest. Pelvis and feet never move. Matches BarBend: lie with knees bent at 90 degrees, lift the upper back, reach one hand toward the same side heel (https://barbend.com/heel-touches).
- Wrong: the reach is short. At the peak (2.0 s and 3.0 s) the middle fingertip is still 0.18 m from the ankle bone (fingertip z 0.38, ankle z 0.52), about 13 cm short of the heel. The hand only travels about 17 cm toward the feet, so the side bend reads weakly in Side and three quarter.

## Muscles
- Main: Obliques. Helpers: Abs (library).
- BarBend: internal and external obliques are the main target; rectus abdominis assists the lift and the side bend (URL above). Konrad 2001 EMG: lateral flexion work gives the highest external oblique activity of the trunk exercises tested (https://pmc.ncbi.nlm.nih.gov/articles/PMC155519). No ACSM, NSCA, ACE or NASM page found for this move.
- Verdict: correct.

## Group
Core. Correct.

## Still picture
OK. Three quarter at 3.2 s, left reach near its peak, whole body visible.

## Framing issues
None in the app (camera is fixed). Note for reviewers: the review renderer re-aims Front at every frame from the hip bones, so the feet look like they slide in front.png; they do not (foot bones constant).

## Fix suggestion
Model fix prompt: in build/author-alternate-heel-touchers.js, key() and sideT(): aim the reaching hand at the heel itself, not 14 cm short of it (target z offset 14 to 0, so [A[0] - 6, handY, A[2]] for the reaching side), and raise the reach side bend (lat) about 30 percent so the middle fingertip ends within 5 cm of the heel at 2.0 s and 3.0 s; keep pelvis and feet planted. Rebuild exports/alternate-heel-touchers.glb and re-check the fingertip to ankle distance.
