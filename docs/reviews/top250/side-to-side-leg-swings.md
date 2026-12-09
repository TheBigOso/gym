# side-to-side-leg-swings (Stretching, rank 5)

**Verdict: OK (still view change)**

## Name check
"Side To Side Leg Swings" (lateral leg swings, frontal plane pendulum). Correct.

## Movement check (frames/side-to-side-leg-swings/front.png, threeQuarter.png, s_front.png, s_3q.png; bones every 0.1 s)
- Right: hands on hips, left foot planted, pelvis level (0.98 m). Right leg swings out to the side and across in front of the support leg three times with growing range: out to x -0.54, -0.66, -0.74 m (about 40 degrees of abduction at the last), across to x +0.13, +0.21, +0.25 m, passing in front of the left leg (z 0.46 to 0.57 m), no collision. Smooth, about 1.7 s per cycle.
- Matches ACSM's pendulum leg swings in the frontal plane, small range first then larger (https://www.acsm.org/blog-detail/acsm-certified-blog/2020/04/17/dynamic-warmup-video-lower-body-series).
- Note: the 8 sample grid lands on the middle of the swing every time (0.85 s steps, half the 1.7 s period), so the grids look static. The extra stills at 3.92, 4.7 and 5.6 s show the real range.

## Muscles
- Library: main Side glutes, Inner thighs; helpers Hip flexors.
- Swing out uses the hip abductors and stretches the adductors; swing across uses the adductors and stretches the abductors. Verdict: correct.

## Group
Stretching. Correct.

## Still picture
stillAt 3.92 three quarter: the leg crosses in front and reads as a step. Front view at 4.7 s (leg wide out) shows the drill at a glance (frames/side-to-side-leg-swings/s_front.png, middle).

## Framing issues
None.

## Fix suggestion
Data change in gymbro/src/data/top250-next.json, side-to-side-leg-swings: "stillAt": 3.92 to 4.7, "stillView": "threeQuarter" to "front".
