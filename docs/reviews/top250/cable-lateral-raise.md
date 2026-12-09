# cable-lateral-raise: Cable Lateral Raise

**Verdict: FIX NEEDED (still view)**

## Name
OK; one arm cable lateral raise.

## Movement (frames: frames/cable-lateral-raise/side.png, front.png, threeQuarter.png, zoom-front-2.4.png)
- Right: standing side on to a low pulley, working (right) hand holds a D-handle with the cable crossing in front of the body from the far side, free hand on the hip. Arm rises out to the side with a soft elbow to about shoulder height (2.03 s to 2.70 s), then lowers under control. Hand closes on the handle.

## Muscles
- Main: Side shoulders. Helpers: Front shoulders, Rear shoulders, Upper traps, Serratus.
- Sources: Campos et al. 2020, J Hum Kinet 75:5-14: lateral raise variants give the highest middle deltoid activity. ACE deltoid research (2014, summarized in https://www.acefitness.org/resources/pros/expert-articles/9074/): lateral raise among the top medial deltoid exercises.
- Data matches.

## Group
Shoulders. Correct.

## Still picture
Wrong view: stillAt 2.4 threeQuarter looks at the body's left (non working) side, so the raised right arm is behind the body and foreshortened toward the camera. The top position is not readable.

## Framing
Front view shows the whole arc clearly; three quarter hides the working arm for the whole loop.

## Fix
Data: src/data/top250-next.json cable-lateral-raise "stillView": "threeQuarter" to "front" (keep stillAt 2.4). Optional: set the player's default camera to front, or mirror the three quarter yaw for this exercise.
