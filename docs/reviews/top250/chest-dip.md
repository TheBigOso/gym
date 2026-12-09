# chest-dip: Chest Dip

**Verdict: fix needed** (hands not closed on the bars)

## Name
"Chest Dip" (forward lean parallel bar dip). OK.

## Movement (frames/chest-dip/side.png, front.png, threeQuarter.png, zoom-hands.png, zoom-front.png, zoom-top.png)
- Right: arms straight on the parallel bars, knees bent, feet behind; lowers with a growing forward lean to upper arms about parallel and a chest stretch (2.5 to 3.1 s); presses back up keeping the lean. Elbows drift a little out. Good.
- Wrong: the hands do not grip the bars. The bar sits under the heel of the palm but the fingers hang open down the outside of the bar, and in zoom-hands.png (2.5 s) the right hand looks like it is beside the bar rather than around it. Same problem the top 50 review found on other bar exercises.
- Cause: build/families/gear-benches.js dipHands() places the palm on top (palm in, fingers pointing down, tilt 35) with no finger wrap; used by build/families/g3-benches.js dips() (and b7-22-dipsx.js, b8-60.js), so other dip models share it.

## Muscles
- Main: Chest. Helpers: Triceps, Front shoulders.
- McKenzie et al. 2022, Int J Environ Res Public Health 19(20):13211: the bar dip gave greater peak activation than the bench dip in pectoralis major, anterior deltoid, triceps, upper trapezius, serratus anterior and latissimus dorsi, with more trunk lean (https://pmc.ncbi.nlm.nih.gov/articles/PMC9603242/). Forward lean shifts work toward the chest (meta).
- Current data is fine. Triceps could reasonably be a second main muscle; keep as is to separate it from the triceps dip.

## Group
Chest. Correct.

## Still picture
stillAt 3.68 s threeQuarter is on the way up, lean visible. OK (2.8 s would show the bottom better; optional).

## Framing
Good; the station does not hide the body.

## Fix
Model fix prompt for build/families/gear-benches.js dipHands(): "close each hand around its dip bar: bar in the heel of the palm, fingers wrapping over the outer side and under the bar, thumb around the inner side; keep wrist targets and arm paths. Re-export chest-dip and check the hand contact at 0 and 2.5 s; also re-check the other dips that use dipHands."
