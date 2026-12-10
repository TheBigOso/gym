# cable-biceps-curl-sz-bar: Cable Biceps Curl (SZ bar)

**Verdict: fix needed (hands do not close on the bar)**

## Name
"Cable Biceps Curl (SZ bar)" is a fair name; the everyday name is "cable EZ-bar curl", already in the aliases. OK.

## Movement (frames/cable-biceps-curl-sz-bar/side.png, front.png, threeQuarter.png, zoom.png)
- Right: stands tall facing a low pulley, feet hip width, elbows pinned at the sides, curls from nearly straight arms to the bar at the shoulders (about 1.8 s) and lowers slowly. Even path, no trunk swing.
- Wrong: in zoom.png (t=0 and t=1.84) both hands are open: fingers spread or straight, the bar rests against the palms or slips beside them, and at the top one hand is fully open with the thumb pointing up. The bar also tilts at the bottom.
- The bar reads as almost straight at app size; the SZ bends are hard to see but the mesh comes from the b8-07 SZ bar, so no change.

## Muscles
- Main: Biceps. Helpers: Forearms. Correct.
- Source: ACE biceps study (Oliver and colleagues, 2014) tested the cable curl, EZ curls and preacher curl as biceps exercises; the narrow grip EZ curl drew more brachioradialis than the preacher curl, which supports Forearms as a helper (https://www.acefitness.org/continuing-education/prosource/august-2014/4933/ace-study-reveals-best-biceps-exercises/).

## Group
Arms. Correct.

## Framing
- Front view: the tower stands in front of the body for the whole clip; render-thumbs.py marks it see-through, so no change.
- Still (1.7 s, three quarter) is readable.

## Fix
Model fix prompt (build/author-cable-biceps-curl-sz-bar.js): "cable-biceps-curl-sz-bar: close both hands around the SZ bar's angled grips in a full underhand (semi-supinated) grip for the whole clip, fingers wrapped round the bar toward the lifter and thumbs around it, bar in the base of the fingers; keep the bar level (both hands at the same height) and keep the motion." Then re-render the still and frames entry.
