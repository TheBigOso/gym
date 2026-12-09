# barbell-stiff-leg-good-morning: Barbell Stiff Leg Good Morning (Glutes, rank 17)

**Verdict: fix needed (equipment built wrong: a safety squat bar is left in the model next to the barbell)**

## Name
"Barbell Stiff Leg Good Morning" (straight leg good morning). Correct.

## Movement (frames/barbell-stiff-leg-good-morning: threeQuarter.png, side.png, bar.png, bar2.png, bottom.png)
- Right: bar on the upper back, feet hip width, knees nearly straight. Pushes the hips back and tips the trunk to about level by 2.8 s with a flat back, short pause, drives the hips forward to stand.
- Vigotsky et al. 2015, PeerJ 3:e708 (https://peerj.com/articles/708): hamstring and erector activity rises with load; knee flexion rose with load. Meta norm (soft knees 15 to 25 degrees, trunk near level) matches the frames.
- Wrong: two bars. The source safety bar (yoke with the padded shoulder piece, the forward handles and its own sleeves and plates) is still drawn, plus the straight barbell the hands hold, so there are four plate stacks and a pad strap across the chest (bar.png, bar2.png, still picture).

## Muscles
- Main: Hamstrings, Glutes, Lower back. Helpers: Inner thighs.
- Vigotsky 2015 measured hamstrings and spinal erectors as the working muscles. Matches.

## Group
Glutes. Defensible (hip hinge); hamstrings would also fit.

## Still picture
Three quarter at 3.94 s, rising. Shows the double bar clearly; fine once the safety bar is removed.

## Framing
Side view: plates cover the head and upper back at the bottom (seeThrough fixes it once there is one bar). Front and three quarter readable.

## Fix
Model fix prompt: "In build/author-barbell-stiff-leg-good-morning.js the module comes from G.runAuthor('safety-bar-good-morning') and G.backBarAll (build/families/b8-42.js) only drops props attached to wrist_ joints, so the safety bar prop (attached to the trunk) stays. After backBarAll, filter out the safety bar prop so only BB.barbellProp() remains (or widen the filter in backBarAll to drop any bar prop it replaces, then re-check other users of backBarAll). Re-export and confirm one bar, two plate stacks, no shoulder pad."
