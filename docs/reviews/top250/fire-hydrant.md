# fire-hydrant: Fire Hydrant (Glutes, rank 8)
Verdict: fix needed (still picture and view only)

## Name
"Fire Hydrant" is the common name (quadruped hip abduction; GymVisual calls it bent leg side kick, kneeling). Correct.

## Movement (frames: frames/fire-hydrant/back.png, front.png, threeQuarter.png)
- Right: all fours, hands under shoulders, knees under hips, back flat. The bent right knee lifts out to the side (about 60 degrees of abduction at t=2.6 in the back view), knee stays about 90 degrees with the foot behind the knee, short pause, slow lower. Trunk stays still.
- Wrong: nothing in the movement.

## Muscles
- Main: Side glutes. Helper: Glutes. Correct for a bent knee hip abduction.
- Macadam, Cronin and Contreras 2015 systematic review: side lying hip abduction and clam work the gluteus medius and gluteus maximus; abduction and external rotation are gluteus medius jobs (https://pmc.ncbi.nlm.nih.gov/articles/PMC4595911).
- No peer reviewed EMG found for the fire hydrant itself (search budget ran out); main muscle set from the movement (hip abduction with external rotation) and the review above.

## Group
Glutes. Correct.

## Still picture
Not good: stillView threeQuarter (yaw -50) looks from the left side, so the working right leg is behind the body and the lift hardly shows.

## Framing
Front and three quarter views hide the working leg; back view (yaw -180) shows it clearly.

## Fix suggestion
Data change in gymbro/src/data/top250-next.json, fire-hydrant: "stillView": "back", "stillAt": 2.3 (middle of the pause). Same "back" as the default view if top250 frames get a views block.
