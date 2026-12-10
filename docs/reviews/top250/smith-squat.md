# smith-squat: Smith Squat
Verdict: fix needed (hands open on the bar)

## Name
"Smith Squat" (Smith machine back squat). Correct.

## Movement (frames: frames/smith-squat/side.png, front.png, threeQuarter.png; zoom/ss.png)
- Right: bar on the upper traps, feet a little in front of the bar line and a little wider than the hips, toes out. Bar moves straight down the rails; hips sit back, trunk fairly upright, thighs at or a little below parallel at t=3.0, then drive up. Knees track over the toes. Even both sides.
- Wrong: both hands are open on the bar with the fingers pointing up (zoom t=0 and t=3.0); the bar rests on the palm, not wrapped by the fingers.

## Muscles
- Data: main Quads, Glutes; helpers Inner thighs, Hamstrings, Calves.
- Svensson et al. 2022 (PMC, https://pmc.ncbi.nlm.nih.gov/articles/PMC9745169): quadriceps, hamstrings and gluteus maximus all work in Smith and free squats; quads a bit lower on the Smith, glutes not different. It also reports Schwanbeck et al. 2009 (J Strength Cond Res, https://pubmed.ncbi.nlm.nih.gov/19855308/): lower gastrocnemius, biceps femoris and vastus medialis on the Smith than the free squat.
- Verdict: correct.

## Group
Legs. Correct.

## Framing
- Side view: the near plate covers the head and upper torso for the whole clip; tall frame makes the body small.
- Three quarter near the bottom: the near plate overlaps the hips. Front view is clean.

## Fix
Model fix prompt (build/author-smith-squat.js, grip from build/families/barbell.js): "smith-squat: close both hands around the bar in a full overhand grip, fingers curled over the bar from behind and thumbs wrapped, for the whole clip. Keep the hand positions on the bar and the motion."
Optional data change in gymbro/src/data/top250-next.json: "stillView": "front", "stillAt": 3.0 (bottom position with no plate in the way).
