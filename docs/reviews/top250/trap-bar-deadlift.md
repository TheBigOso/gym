# trap-bar-deadlift: Trap Bar Deadlift

Verdict: Fix needed (framing only: Side view)

## Name
"Trap Bar Deadlift" (hex bar deadlift) is correct. Keep.

## Movement vs frames (frames/trap-bar-deadlift/side.png, threeQuarter.png, front.png, close.png, hands.png)
- Right: stands inside the hex bar, feet about hip width, hips back and knees bent to a more upright torso than a straight bar pull, neutral grip on the side handles with hands closed (close.png), arms straight. Hips and shoulders rise together, bar travels straight up beside the legs, full lockout without leaning back (t=2.25 to 3.75), then lowers straight down. Matches the cues.
- Bar built right: hexagon around the lifter, handles on the sides, sleeves out to the sides.
- Wrong: nothing in the model.

## Muscles
- Data: main Glutes, Quads; helpers Hamstrings, Lower back, Inner thighs. Correct. Camara et al. 2016 (J Strength Cond Res 30(5):1183): vastus lateralis activity was higher with the hexagonal bar (concentric about 1.20 vs 0.97), biceps femoris higher with the straight bar (0.84 vs 0.72) and erector spinae higher with the straight bar on the way down; the authors call the hex bar more quadriceps dominant (https://hhd.fullerton.edu/knes/_resources/pdfs/research-lab/bmep/Camara-%20An%20examination%20of.pdf).

## Group
Legs. Fits (quads plus glutes; more knee dominant than the barbell deadlift).

## Framing
- Side (yaw -90): the near plate covers the hands, hips and knees for the whole clip (side.png), same problem the top 50 barbell-deadlift had.
- Front and three quarter: clear. Still at 2.4 s (lockout, three quarter) is fine.

## Fix
Data change in the frames entry for this slug (top 250 equivalent of gymbro/src/data/top50-frames.json): "side": {"yaw": -70, "pitch": 6}, so legs and hands show past the plate.
