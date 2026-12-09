# cable-kneeling-pull-through: Cable Kneeling Pull Through

**Verdict: fix needed (small: mat missing)**

## Name
"Cable Kneeling Pull Through" is a known variation of the cable pull-through. OK.

## Movement (frames/cable-kneeling-pull-through/side.png, threeQuarter.png, zoom.png)
- Right: kneels tall facing away from a low pulley, rope passing between the thighs, hands closed on the rope at the groin (zoom.png). Hinges at the hips with a flat back, torso about 45 degrees forward, then drives the hips forward to tall kneeling (about 1.8 to 2.4 s) and hinges again. Even, smooth path; knees and shins stay put.
- Small: the hips stay close to over the knees at the bottom; a deeper sit back toward the heels is also coached. Acceptable.
- Wrong: equipment lists a Mat, but meta props are empty and no mat is drawn; the knees rest on bare floor.

## Muscles
- Main: Glutes. Helpers: Hamstrings, Lower back. Correct.
- Source: University of Sussex Sport exercise sheet for the cable pull-through: primary glutes, hamstrings and erector spinae (https://www.sussex.ac.uk/sport/documents/cable-pull-throughs.pdf). Kneeling removes most knee bend, keeping the work at the hip. No peer reviewed EMG study of the kneeling version was found.

## Group
Glutes. Correct.

## Framing
- All views clear; the tower stands well behind. Still (2.1 s, three quarter) shows tall kneeling with the cable between the legs. Fine.

## Fix
Model fix prompt (build/author-cable-kneeling-pull-through.js): "cable-kneeling-pull-through: add the 180 x 62 cm mat as a prop under the knees and shins (as in cable-kneeling-glute-kickback); keep the motion." Or data: drop "Mat" from equipment in top250-next.json if no mat is wanted.
