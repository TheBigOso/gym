# barbell-hip-thrust-inside-rack (Glutes, rank 2)

**Verdict: fix needed (framing and still picture)**

## Name check
"Barbell Hip Thrust inside Rack" is fine; everyday name "Barbell Hip Thrust". Correct.

## Movement check (frames: frames/barbell-hip-thrust-inside-rack/sheet_side.png, sheet_threeQuarter.png, sheet_front.png)
- Right: upper back on the side of a flat bench, bar across the hips held with both hands, feet flat and about hip width, knees bent. Drives the hips up to a tabletop (torso level, shins about vertical, knees about 90 degrees) at 2.0 to 2.8 s, squeezes, lowers the hips toward the floor. Matches the standard barbell hip thrust.
- Wrong: nothing in the movement.

## Muscles
- Main: Glutes. Helpers: Side glutes, Hamstrings, Quads (library).
- Contreras et al. 2015: hip thrust gives more upper and lower gluteus maximus and biceps femoris activity than the back squat, vastus lateralis similar (https://pubmed.ncbi.nlm.nih.gov/26214739/). Review of 12 studies: highest gluteus maximus activation, gluteus medius also measured (https://pmc.ncbi.nlm.nih.gov/articles/PMC6544005).
- Verdict: correct.

## Group
Glutes: correct.

## Still picture
Not good. Side view at 2.0 s: the near plate covers the hips (the working area), and the full height power rack (2.5 m) makes the body only about a quarter of the picture.

## Framing issues
- Model too small in every view: the frame box goes to the top of the rack uprights (max y 2.49 m) while the body stays under 1.2 m.
- Side view: plate hides the hips for the whole clip.

## Fix suggestion
1. Data change in gymbro/src/data/top50-frames.json, barbell-hip-thrust-inside-rack: "max": [1.1, 1.35, 1.19] (frame body, bench and bar, let the uprights run off the top) and "side": {"yaw": -70, "pitch": 14}.
2. Data change in gymbro/src/data/top50.json: "stillView": "threeQuarter", then rerun scripts/render-thumbs.py with the crop limited to the same box (it now crops to everything not background, which includes the rack).
3. Or model fix prompt: "Replace the full power rack in barbell-hip-thrust-inside-rack with a low rack: uprights 1.2 m tall with the safety pins at the same height, keep bench, bar and animation unchanged."
