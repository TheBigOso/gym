# lever-horizontal-leg-press: Lever Horizontal Leg Press

Verdict: Fix needed (framing only: Side view)

## Name
"Lever Horizontal Leg Press" is the GymVisual name (#16480) for a plate-loaded seated lever leg press. Keep.

## Movement vs frames (frames/lever-horizontal-leg-press/side.png, threeQuarter.png, front.png, alt.png)
- Right: seated with back on the reclined pad, hands on the side handles, feet hip width in the middle of the red footplate. Knees bend to about 90 degrees (t=2.5 to 3.12) with the lower back staying on the pad, then press back to nearly straight, knees soft. Feet stay on the plate as the lever swings; knees track over the toes (front.png). Matches the cues.
- Wrong: nothing in the model.

## Muscles
- Data: main Quads, Glutes; helpers Inner thighs, Hamstrings, Calves. Fine. A systematic review found vastus medialis and lateralis most active, rectus femoris close behind, peaking near 90 degrees of knee flexion; gluteus maximus was measured in only one study and rose with a high foot placement (Martin-Fuentes et al. 2020, IJERPH 17(13):4626, https://pmc.ncbi.nlm.nih.gov/articles/PMC7369968/). Quads first, Glutes second is right.

## Group
Legs. Correct.

## Framing
- Side (yaw -90): the near machine upright and weight plate stand over the feet and footplate, so the press contact is hidden for the whole clip (side.png).
- Three quarter (still at 3.52 s): the near plate and lever cover the knees near the bottom (t=2.5 to 3.12) but the still at 3.52 s reads fine.
- Front: OK.

## Fix
Data change in the frames entry for this slug (top 250 equivalent of gymbro/src/data/top50-frames.json): "side": {"yaw": -125, "pitch": 12}. From just behind the seat the knees, feet and plate are all clear at the bottom (alt.png, t=2.8). Same setting as lever-seated-calf-press (same machine).
