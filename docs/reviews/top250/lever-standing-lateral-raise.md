# lever-standing-lateral-raise: Lever Standing Lateral Raise
Verdict: fix needed (hands)

## Name
"Lever Standing Lateral Raise" (standing lateral raise machine). Correct for the library naming.

## Movement (frames: frames/lever-standing-lateral-raise/front.png, side.png, threeQuarter.png; zoom/lr.png)
- Right: standing facing the chest pad, elbows bent about 90 degrees, forearms pointing forward. Upper arms rise in the frontal plane from near the sides to about shoulder height (t=1.8 to 2.4) and lower slowly. Pads on the outside of the upper arms turn with the arms; lever axles line up with the shoulders. Torso stays still, no shrug. Path even both sides.
- Wrong: the hands are open and limp for the whole clip. At the top (zoom t=2.0) the wrists drop and the fingers hang down like a claw; at the bottom the fingers are splayed in the air. Nothing is in the hands.

## Muscles
- Data: main Side shoulders; helpers Front shoulders, Upper traps, Serratus.
- Coratella et al. 2020 (Int J Environ Res Public Health, https://pmc.ncbi.nlm.nih.gov/articles/PMC7503819): lateral raises load the medial (side) deltoid most; anterior deltoid and upper trapezius also work, and a bent elbow lowers side deltoid activity a little because of the shorter lever. A machine with pads on the upper arm keeps the load on the side deltoid.
- Verdict: correct.

## Group
Shoulders. Correct.

## Framing
Front view: the vertical post covers the middle of the torso but both arms are clear. Three quarter and side are fine. Still at 1.22 three quarter shows the arms rising; fine.

## Fix
Model fix prompt (build/author-lever-standing-lateral-raise.js, handle geometry in src/gear/g3-machines-frontal.js): "lever-standing-lateral-raise: add a short vertical handle on each lever arm just in front of the hand, and close both hands around it in a loose neutral grip (fingers curled, thumb wrapped) for the whole clip. Keep the wrists straight (no drop at the top). Keep the arm motion and the pads as they are."
