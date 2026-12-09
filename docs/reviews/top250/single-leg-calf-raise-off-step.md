# single-leg-calf-raise-off-step: Single Leg Calf Raise Off Step

Verdict: Fix needed (still view only)

## Name
"Single Leg Calf Raise Off Step" is the GymVisual name (#11782). Keep.

## Movement vs frames (frames/single-leg-calf-raise-off-step/side.png, threeQuarter.png, alt.png)
- Right: stands on one foot with the ball of the foot on the back edge of a low box, heel off, other knee bent behind, both palms on the wall. Heel sinks below the box for a stretch (t=1.6), pauses, rises high onto the ball of the foot (t=4.0), returns. Knee stays straight. Matches the cues.
- Wrong: nothing in the model.

## Muscles
- Data: main Calves, no helpers. Correct. Straight knee plantarflexion is gastrocnemius led; flexing the knee lowered medial gastrocnemius EMG about 35 percent (Kovacs et al. 2024, Biology Open, https://pmc.ncbi.nlm.nih.gov/articles/PMC11708772/).

## Group
Legs. Correct.

## Framing
- Side: excellent; box, heel drop and rise all clear. Body large.
- Three quarter (yaw -50, the default still view): the wall is between the camera and the body, so it cuts across the torso and darkens half of it in every frame (threeQuarter.png).
- A rear three quarter (yaw -130, pitch 15) shows the calf, box and hands on the wall cleanly (alt.png).

## Fix
Data change in top250-next.json: "stillView": "side" (stillAt 4.3 stays). Optionally set the frames entry "threeQuarter": {"yaw": -130, "pitch": 15} for this slug.
