# dumbbell-kickback: Dumbbell Kickback

**Verdict: fix needed (movement: upper arm not held along the trunk)**

## Name
"Dumbbell Kickback" (also "triceps kickback"). Standard. OK.

## Movement (frames: frames/dumbbell-kickback/side.png, threeQuarter.png, front.png, zoom.png)
- Right: left knee and left hand on a flat bench, back flat and close to level, right dumbbell in a neutral grip, arm finishes straight back in line with the trunk (t=1.72 to 2.30), hand closed on the handle.
- Wrong: at the start (t=0 and 4.02, zoom.png first panel) the upper arm hangs down about 60 to 70 degrees from the trunk with the dumbbell under the shoulder. The whole arm then swings back from the shoulder to reach the top, so most of the movement is shoulder extension, not elbow extension. The library's own cue says "right upper arm along the side, elbow bent, dumbbell hanging under the elbow" and "the upper arm stays still along the trunk".

## Muscles
- Main: Triceps. Helpers: none.
- Sources: ACE triceps EMG study (Boehler 2011; https://www.acefitness.org/about-ace/press-room/press-releases/2718/american-council-on-exercise-study-highlights-most): kickbacks were among the top three of eight triceps exercises, behind the triangle push-up. Rear shoulder and lats only hold the upper arm still (stabilizers in meta).
- Current data matches.

## Group
Arms. Correct.

## Still picture
threeQuarter at 2.1 s: arm straight back, body and bench clear. OK.

## Framing
Good. Front view (from the head end) shows the arm path clearly; side view is the best teaching view.

## Fix
Model fix prompt for build/author-dumbbell-kickback.js: "Set the right upper arm parallel to the trunk (elbow at the side of the ribs, upper arm roughly level with the floor) from the first frame and keep it fixed through the whole loop. At the start and end (t=0 and about 3.5 to 4.6 s) the elbow is bent about 90 degrees with the forearm hanging straight down and the dumbbell directly under the elbow. Only the elbow extends to reach the straight arm position at about 1.7 to 2.3 s, then flexes back. No shoulder swing."
