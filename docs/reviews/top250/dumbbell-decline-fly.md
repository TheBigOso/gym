# dumbbell-decline-fly: Dumbbell Decline Fly

Verdict: fix needed (still view only; movement OK)

## Name
"Dumbbell Decline Fly" (also decline dumbbell flye). Correct.

## Movement (frames: frames/dumbbell-decline-fly/side.png, front.png, threeQuarter.png, z_hands.png)
- Right: decline bench, head low, knees hooked under the leg rollers. Dumbbells start over the chest with palms facing, open in a wide arc to about shoulder level (side and front t=2.50 to 3.12), and close back up the same arc. Hands closed on the handles (z_hands.png). The bench is built right: long pad, leg rollers, post and floor feet.
- Wrong: nothing material. Elbows are nearly straight at the bottom, as in the flat and incline flies.

## Muscles
- Main in data: Chest. Helper: Front shoulders.
- Sources: Glass and Armstrong 1997, J Strength Cond Res: decline bench press gave higher lower (sternal) pectoralis activity than incline (summary in The Sport Journal, https://thesportjournal.org/article/optimizing-development-of-the-pectoralis-major/). Christian et al. 2023, J Strength Cond Res 37(2): anterior deltoid lower in decline presses than incline (https://pubmed.ncbi.nlm.nih.gov/36026487/). No decline fly EMG study found.
- Current data fits. Optional: add Biceps to helpers to match the flat and incline flies.

## Group
Chest. Correct.

## Still picture
Not good enough. stillAt 3.68 from three quarter looks from the raised feet: the knees, shins and rollers sit in front of the chest and the body is small (threeQuarter t=3.75). Front is worse; it looks up the legs and shows only knees and arms (front.png). The Side view shows the decline, the chest and the full arc clearly (side t=3.75).

## Framing
The body is small in Front and three quarter (bench post and floor feet make the box tall, and the legs block the chest). Side is good.

## Fix
Data change: in gymbro/scripts/make-top250.py add 'dumbbell-decline-fly': 'side' to STILL_VIEW (keep stillAt 3.68), rerun make-top250.py and render-thumbs.py for this slug. Optional data: add "Biceps" to helpers.
