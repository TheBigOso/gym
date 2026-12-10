# single-leg-hip-thrust: Single Leg Hip Thrust (Glutes, rank 2)
Verdict: fix needed (model: free leg goes back to the floor every rep)

## Name
"Single Leg Hip Thrust" is the standard name (also one leg or unilateral hip thrust). Correct.

## Movement (frames: frames/single-leg-hip-thrust/side.png, front.png, threeQuarter.png)
- Right: upper back on the long side of a bench, arms spread on it, right foot flat, hips drive up to a level trunk at 2.0 to 2.8 s with the right shin about vertical, then lower under control. Pelvis stays level in the front view.
- Wrong: the left (free) foot rests on the floor at the bottom (t=0 to 0.75 and t=4.5 to 6.0) and is only lifted while the hips rise. That makes every rep start as a two leg thrust. The library's own setup label says "Hips down, free knee up" and cue c1 says "left knee lifted", so the clip does not match its own text. Standard form keeps the free knee up for the whole set.

## Muscles
- Main: Glutes. Helpers: Hamstrings, Inner thighs. Correct.
- Neto et al. 2019 review: hip thrust gives the highest gluteus maximus activity of the common exercises (https://pmc.ncbi.nlm.nih.gov/articles/PMC6544005).
- Lehecka et al. 2017 (IJSPT 12(4)): single leg bridge with the knee at 90 degrees gives about 51% MVIC gluteus maximus, 58% gluteus medius and 75% biceps femoris (https://pmc.ncbi.nlm.nih.gov/articles/PMC5534144). (single leg bridge, same hip extension on one leg).
- Contreras et al. 2015: hip thrust gives more upper and lower gluteus maximus and biceps femoris activity than the back squat (https://pubmed.ncbi.nlm.nih.gov/26214739/).

## Group
Glutes. Correct.

## Still picture
OK: t=2.8 three quarter is the top of the thrust with the free knee up.

## Framing
No issues; bench does not hide the body.

## Fix suggestion
Model fix prompt (library source build/author-single-leg-hip-thrust.js): "single-leg-hip-thrust: keep the left hip flexed about 90 degrees and the left knee bent, foot off the floor, for the whole clip (setup and reset included), exactly as at t=2.0; only the right leg drives the hips. Keep timing, bench and arms unchanged; loop must still match at 0 and 6.0 s."
