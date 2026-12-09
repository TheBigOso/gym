# lying-crossed-legs-twist (Stretching, rank 9)

**Verdict: fix needed (knees only drop half way; helpers miss the lower back)**

## Name check
"Lying Crossed Legs Twist" (supine twist with the legs crossed). Correct.

## Movement check (frames/lying-crossed-legs-twist/threeQuarter.png, front.png; bones every 0.5 s)
- Right: supine, arms out in a T with hands planted (still all clip), hips and knees at about 90 degrees, right shin crossed over the left. Legs lower to the right, back through the middle, to the left, and back. Shoulders and head stay down (upper arm y 0.11 all clip). Smooth and symmetric.
- Wrong: the twist is only TW = 46 degrees. At the end of each side the knees are still 0.41 to 0.43 m above the floor (calf bone y), the pelvis rolls only 8 cm. A lying twist stretch lowers the knees toward the floor while the far shoulder stays down; ACE says rotate to the point of tension (https://www.acefitness.org/resources/everyone/exercise-library/229/supine-spinal-twist-with-rib-grab-and-progressions). At 46 degrees there is little stretch to see.
- Note: when the hips roll past about 30 degrees the still renderer stops treating the body as lying, so Front and Side switch angle mid clip (front.png 2.05 and 6.15 s). The three quarter still at 2.76 s still looks fine.

## Muscles
- Library: main Obliques; helpers Abs, Hip flexors.
- ACE lists abs, back, chest and shoulders for its supine spinal twist (URL above); the plan itself calls this the common lower back stretch. Hip flexors are not lengthened with the hips bent to 90 degrees.
- Fix: main Obliques; helpers Lower back, Glutes, Chest, Abs.

## Group
Stretching. Correct.

## Still picture
stillAt 2.76 three quarter is near the right end; fine once the range is larger.

## Framing issues
None beyond the view switch noted above.

## Fix suggestion
- Model fix prompt: in build/author-lying-crossed-legs-twist.js raise TW from 46 to about 70 (and DROP if needed) so the lower knee ends about 0.15 to 0.20 m above the floor on each side; keep the upperBack check (opposite shoulder stays down) and the legGap check passing. Rebuild exports/lying-crossed-legs-twist.glb.
- Data change in gymbro/src/data/top250-next.json, lying-crossed-legs-twist: "helpers": ["Lower back", "Glutes", "Chest", "Abs"].
