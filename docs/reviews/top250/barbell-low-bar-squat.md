# barbell-low-bar-squat: Barbell Low Bar Squat (Glutes, rank 13)

**Verdict: fix needed (still picture only)**

## Name
"Barbell Low Bar Squat" (low bar back squat, powerlifting squat; in aliases). Correct.

## Movement (frames/barbell-low-bar-squat: threeQuarter.png, front.png, side.png, ghost_side.png)
- Right: bar on the upper back, wide grip, feet about shoulder width with the toes out, in front of the rack. Squats 0.8 to 2.8 s to about parallel with clearly more forward lean and hip bend than the high bar full squat (trunk about 45 degrees at the bottom, ghost_side.png at 3.0 s), stands back up.
- Glassbrook et al. 2017 review, J Strength Cond Res (https://research.aston.ac.uk/en/publications/a-review-of-the-biomechanical-differences-between-the-high-bar-an/): low bar has greater hip flexion and so a greater forward lean; high bar is more upright with more knee bend. Matches.
- Hands closed on the bar throughout.

## Muscles
- Main: Glutes, Quads. Helpers: Inner thighs, Hamstrings, Lower back, Calves.
- Glassbrook 2017: low bar shows greater erector spinae, adductor and gluteal activity; high bar relies more on the quadriceps. Supports Glutes first. Matches.

## Group
Glutes. Defensible given the review above (the plain squat stays in Legs).

## Still picture
Not good. Three quarter at 3.6 s: the 2.2 m rack sets the frame so the body is small, and the near plate sits beside the head (frames/_g02_stills.png). Front at 3.0 s shows the bottom with nothing in front of the body (frames/_g02_stills_new.png, second panel), the same change made for barbell-full-squat in the top 50.

## Framing
Side view: near plate covers the head and upper back (seeThrough fixes it). Front clear.

## Fix
Data change in top250-next.json: "barbell-low-bar-squat" stillView "threeQuarter" to "front", stillAt 3.6 to 3.0.
