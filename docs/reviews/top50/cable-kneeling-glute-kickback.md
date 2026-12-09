# cable-kneeling-glute-kickback: Cable Kneeling Glute Kickback
Verdict: fix needed (framing only; movement is right)

## Name
"Cable Kneeling Glute Kickback" (often just "cable kickback" or "quadruped cable kickback"). Correct.

## Movement (frames: frames/cable-kneeling-glute-kickback/side.png, threeQuarter.png)
- Right: on all fours, hands under shoulders, knees under hips, ankle strap to a low pulley behind. Right leg drives straight back until it is long and about level with the back (t=1.9 to 2.5), then returns slowly with the knee under the hip. Back stays flat, hips square. Matches the meta cues.
- Wrong: the mat in the meta props is not drawn (equipment lists "Mat"). The cable column is a plain tall post.

## Muscles
- Main: Glutes. Helpers: Hamstrings, Quads. OK.
- Boren et al. 2011: quadruped hip extension glute max about 60% MVIC, glute med about 47% MVIC. https://pmc.ncbi.nlm.nih.gov/articles/PMC3201064
- PureGym cable kickback: glute max, med and min work; hamstrings, quads and core help. https://www.puregym.com/exercises/glutes/glute-kickbacks/cable-kickbacks/
- Optional: add "Side glutes" to helpers.

## Group
Glutes. Correct.

## Still picture
Usable but small: the body sits in the bottom right, the column fills the left edge.

## Framing
Model too small: the movement box runs to y 2.33 m only because of the cable column; the body stays under about 0.95 m. In Side and Front views the body fills only the bottom third.

## Fix suggestion
- Data/framing: in top50-frames.json clamp this slug's box max y to about 1.1 (or exclude non Body meshes above 1.2 m when measuring in render-thumbs and the player), then rerender the still.
- Model fix prompt: "cable-kneeling-glute-kickback: shorten the cable column to about 1.2 m (keep the low pulley at its height) and add the 180 x 62 cm mat from props under the hands and knees."
