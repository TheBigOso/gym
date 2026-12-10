# triceps-dip: Triceps Dip (Arms, rank 3)

Verdict: fix needed (model: hands not on top of the bars; still time)

## Name
"Triceps Dip" (aliases parallel bar dip, bar dip, upright dip). Fine; upright trunk and knees bent behind match the triceps version.

## Movement (frames/triceps-dip/side.png, front.png, threeQuarter.png, zoom-side.png, zoom-hands.png)
- Right: starts at arms locked on the parallel bars, lowers until the upper arms are about parallel to the floor (2.6 to 2.9 s), small forward lean, presses back up; feet stay clear of the floor; path smooth and even both sides.
- Wrong: the hands do not rest on the bars. In zoom-side.png the wrists sit at bar height on the outside of each bar and the fingers hang straight down below the bar, open. In a dip the palms press down on top of the bars with the fingers wrapped around (neutral grip). Same at every frame.

## Muscles
- Main: Triceps. Helpers: Chest, Front shoulders. Correct.
- ACE triceps study (Boehler 2011): dips were among the top triceps exercises, behind triangle push-ups (https://www.acefitness.org/about-ace/press-room/press-releases/2718/american-council-on-exercise-study-highlights-most).
- McKenzie 2022, IJERPH 19:13211: bar dip gave high triceps, pectoralis major and anterior deltoid peaks, all higher than the bench dip (https://pmc.ncbi.nlm.nih.gov/articles/PMC9603242/).

## Group
Arms. Correct.

## Still picture
Weak: stillAt 3.55 s is late in the press, arms nearly straight (frames/triceps-dip/stills.png, right panel). 2.75 s shows the bottom with upper arms parallel (left panel).

## Framing
Fine. Station does not hide the body.

## Fix
- Model fix prompt: "triceps-dip: put each palm flat on top of its dip bar with the fingers wrapped over and around the outer side of the bar and the thumb around the inner side (closed neutral grip), wrist stacked over the bar, for the whole clip; keep everything else." Change dipHands in build/families/gear-benches.js (base hand orientation is fingers down, palm medial; it should be palm down on the bar with fingers curled) and re-run build/author-triceps-dip.js. dipHands is also used by shrug-on-parallel-bars, vertical-leg-raise-on-parallel-bars, hanging-oblique-knee-raise-on-parallel-bars and the b7-22-dipsx, b8-60, g3-benches families, so re-check those.
- Data change in top250-next.json: "triceps-dip" stillAt 3.55 to 2.75.
