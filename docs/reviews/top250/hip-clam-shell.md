# hip-clam-shell: Hip Clam Shell (Glutes, rank 10)
Verdict: fix needed (still picture and view only)

## Name
"Hip Clam Shell" is fine; everyday name "Clamshell" or "Clam". Correct.

## Movement (frames: frames/hip-clam-shell/top.png, fronthigh.png, front.png, threeQuarter.png)
- Right: lying on the left side, head on the left arm, hips bent about 45 degrees and knees about 90 to 100 degrees (top view), feet together. The top knee opens with the feet staying together, pause at 2.0 to 2.6 s, closes slowly. Pelvis does not roll back.
- Wrong: nothing in the movement.

## Muscles
- Main: Side glutes. Helper: Glutes. Correct.
- Boren et al. 2011 (IJSPT): single limb bridge about 54% MVIC gluteus maximus and 55% gluteus medius; quadruped hip extension (dominant leg) about 60% gluteus maximus; clam progressions 47 to 77% gluteus medius (https://pmc.ncbi.nlm.nih.gov/articles/PMC3201064/).
- Bishop et al. 2018 (IJSPT 13(4)): clam about 36% MVIC gluteus maximus and 25% gluteus medius with low TFL; quadruped hip extension about 21% gluteus maximus and 24% gluteus medius (https://pmc.ncbi.nlm.nih.gov/articles/PMC6088126).
- McBeth et al. 2012 (J Athl Train 47(1)): clam about 33% gluteus medius and 34% gluteus maximus (https://pmc.ncbi.nlm.nih.gov/articles/PMC3418110). Both glutes listed, so the library set is fine.

## Group
Glutes. Correct.

## Still picture
Not good: threeQuarter (yaw -41, pitch 18) looks from behind and low, so the knee opening is hidden by the top thigh; only a small change between t=0 and 2.6.

## Framing
Front view (yaw -91, pitch 8) is low but shows the opening; a higher front view (yaw -91, pitch 40) shows it clearly (frames/hip-clam-shell/fronthigh.png).

## Fix suggestion
Data change in gymbro/src/data/top250-next.json, hip-clam-shell: "stillView": {"yaw": -91, "pitch": 40}, "stillAt": 2.3. If stillView must be a name, use "front" and raise the front pitch for this slug to 40 in the top250 frames data.
