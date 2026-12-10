# cable-reverse-grip-pushdown: Cable Reverse grip Pushdown

**Verdict: fix needed (hands open, bar tilts)**

## Name
"Cable Reverse grip Pushdown" is understood; the usual spelling is "Reverse-Grip Cable Pushdown". Library names are not renamed; aliases already cover it.

## Movement (frames/cable-reverse-grip-pushdown/side.png, threeQuarter.png, zoom.png)
- Right: stands facing a high pulley, straight bar, palms up, hands about shoulder width, upper arms pinned, elbows straighten from about 95 degrees to nearly straight at the thighs (about 1.65 s) and return. Even timing, no sway.
- Wrong: zoom.png t=0: both hands are open, thumbs pointing up and fingers straight, the bar lying across the palms. At t=1.65 the left hand is a fist but the right hand is still open.
- Wrong: the bar is not level; one end sits clearly higher than the other through the clip (threeQuarter.png 1.10 s, zoom.png).

## Muscles
- Main: Triceps. Helpers: Forearms (wrist flexors hold the palms-up grip). Correct.
- Source: Boehler et al. 2011, ACE sponsored EMG study of triceps exercises (pushdown variations activate the triceps as the main mover), and Human Kinetics pushdown cues (https://us.humankinetics.com/blogs/excerpt/cable-push-down).

## Group
Arms. Correct.

## Framing
- Front view: tower in front of the body, handled by render-thumbs.py see-through. Side and three quarter clear.
- Still (1.74 s, three quarter): OK once the hands are fixed.

## Fix
Model fix prompt (build/author-cable-reverse-grip-pushdown.js, grip set through families/b8-08 pushdownKeys grip 'under'): "cable-reverse-grip-pushdown: close both hands round the straight bar in a full underhand grip (palms up, fingers curled up and over the bar, thumbs wrapped under) for the whole clip; keep both hands at the same height so the bar stays level; keep the motion." Then re-render the still and frames entry.
