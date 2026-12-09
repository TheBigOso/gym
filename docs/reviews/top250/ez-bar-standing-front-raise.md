# ez-bar-standing-front-raise (Shoulders, rank 20)

**Verdict: fix needed (open hands, leftover dumbbell data)**

## Name check
"EZ Bar Standing Front Raise". Fine.

## Movement check (frames/ez-bar-standing-front-raise/side.png, threeQuarter.png, zoom.png, zoom2.png at 2.6 s)
- Right: standing, overhand grip on the outer cambers of an EZ bar, arms nearly straight, bar rises in an arc from the thighs to a little above shoulder height (2.4 to 2.8 s), lowers slowly. Even both sides, no trunk swing.
- Wrong: at the top (zoom2 2.6 s) both thumbs hang straight down below the bar and the fingers lie flat over it; the hands do not wrap the bar.
- Wrong data: phase 1 label is "Dumbbells at the thighs" and meta props list two dumbbells (copied from the dumbbell front raise). The rendered gear is the EZ bar, so only the meta is wrong.
- Small: in the three quarter view the near plate covers the right shoulder at the top (2.0 to 2.7 s).

## Muscles
- Library: main Front shoulders; helpers Chest, Side shoulders, Serratus, Upper traps. Front raise is an anterior deltoid exercise (ACE deltoid study tested the front raise among 10 exercises, https://www.acefitness.org/resources/pros/expert-articles/9074/smart-shoulder-solutions-an-evidence-based-approach-to-training-the-deltoids/). Correct.

## Group
Shoulders. Correct.

## Still picture
Three quarter at 2.4 s: plate over the shoulder. Use stillView "front" at 2.4 s, or keep three quarter at 1.5 s.

## Framing
See still picture.

## Fix
1. Data: in build/meta/ez-bar-standing-front-raise.json (or b8-12-meta.js) rename phase 1 to "Bar at the thighs" and remove the two dumbbell props.
2. Model fix prompt: "In build/author-ez-bar-standing-front-raise.js (b8-12.js ezPath), close both hands on the EZ bar at every key: fingers around the bar, thumbs wrapped under it."
3. Data: stillAt 1.5 (three quarter).
