# barbell-lateral-lunge: Barbell Lateral Lunge (Legs, rank 8)

**Verdict: fix needed (still picture time only)**

## Name
"Barbell Lateral Lunge" (also "barbell side lunge", in the aliases). OK.

## Movement (frames/barbell-lateral-lunge: front.png, threeQuarter.png, side.png)
- Right: bar on the upper back, hands outside the shoulders, feet hip width. Steps out wide to one side (0.8 to 1.4 s), sits the hips back and bends the stepping knee (bottom about 2.6 to 3.0 s) with the other leg nearly straight and both feet flat and facing forward, then pushes back to the start (to 4.3 s).
- ACE side lunge (https://www.acefitness.org/resources/everyone/exercise-library/50/side-lunge/): step out with feet facing forward, bend the stepping knee over the second toe, other leg near full extension, hinge the hips back. Matches.
- Equipment lists "Squat rack" but the model has none; fine (only for unracking), same as other back loaded lunges.

## Muscles
- Main: Quads, Glutes, Inner thighs. Helpers: Hamstrings, Side glutes.
- ACE: butt/hips and thighs (URL above). Meta cites Riemann 2013 for lateral lunge kinematics. Adductors as main is standard for the side lunge. Matches.

## Group
Legs. Correct.

## Still picture
Not good. Three quarter at 3.6 s is in the return: the legs are apart but both knees are almost straight, so it looks like a wide stance stand (frames/_g02_stills.png, fifth panel). At 2.8 s the stepping knee is fully bent and the hips are back (frames/_g02_stills_new.png, third panel).

## Framing
All views clear; body is a good size (no rack).

## Fix
Data change in top250-next.json: "barbell-lateral-lunge" stillAt 3.6 to 2.8 (keep threeQuarter).
