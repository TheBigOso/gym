# lever-seated-calf-press: Lever Seated Calf Press

Verdict: Fix needed (framing only; the model and data are OK)

## Name
"Lever Seated Calf Press" is the GymVisual name (#7442) and a common gym name for a calf press on a plate-loaded seated lever leg press. Keep.

## Movement vs frames (frames/lever-seated-calf-press/side.png, threeQuarter.png, close.png, close2.png, top.png, alt.png)
- Right: seated with back and hips on the pads, hands on the side handles, legs nearly straight and still, balls of the feet on the bottom edge of the red footplate, heels off. The lever swings as the ankles point and return; knees do not move. Matches the cues (press out, slide feet down, move only at the ankle).
- Range is modest but real (toes clearly further pointed at 1.65 s and 3.85 s than at 0 s). Hands close on the handles.
- Wrong: nothing in the model.

## Muscles
- Data: main Calves, no helpers. Correct. With the knee extended the gastrocnemius works most; flexing the knee to 90 degrees cut medial gastrocnemius EMG by about 35 percent and torque by about 31 percent (Kovacs et al. 2024, Biology Open, https://pmc.ncbi.nlm.nih.gov/articles/PMC11708772/). So a straight knee calf press is a gastrocnemius plus soleus movement, filed as Calves.
- ACSM and NSCA have no page for this machine; ExRx blocks fetches.

## Group
Legs. Correct.

## Framing
- Side (yaw -90): the near upright of the machine stands exactly over the ankles and the plate contact for the whole clip (close.png), so the one joint that moves is hidden.
- Three quarter (yaw -50, still at 3.8 s): OK, feet and plate edge visible though partly behind the plate.
- Front: the footplate covers the feet; acceptable for a front view.

## Fix
Data change in the frames entry for this slug (top 250 equivalent of gymbro/src/data/top50-frames.json): "side": {"yaw": -125, "pitch": 12}. This views from just behind the seat, past the upright; feet, ankles and plate edge are all clear (alt.png). No change to top250-next.json.
