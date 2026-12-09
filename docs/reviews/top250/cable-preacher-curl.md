# cable-preacher-curl: Cable Preacher Curl

**Verdict: fix needed (hands not closed; still hidden by the pad)**

## Name
Standard name (also "cable Scott curl", in the aliases). OK.

## Movement (frames/cable-preacher-curl/side.png, threeQuarter.png, zoom.png)
- Right: seated at a preacher bench facing a low pulley, both upper arms on the angled pad, straight cable bar underhand. Curls from nearly straight arms to the forearms vertical (about 2.0 s) and lowers slowly. Even path, upper arms stay on the pad.
- Wrong: hands do not close on the bar. zoom.png t=0: thumbs stick out and the fingers are half open; at t=2.03 one hand is open with the thumb up and the bar is not inside the fingers.
- Small: at the top the bar comes up to the nose (side.png 2.03 s); most cues stop with the bar at chin or shoulder height. Acceptable.

## Muscles
- Main: Biceps. Helpers: Forearms. Correct.
- Source: ACE biceps study (2014) tested the preacher curl as a biceps exercise and found less brachioradialis activity than the narrow EZ curl, so Forearms as a helper (not main) is right (https://www.acefitness.org/continuing-education/prosource/august-2014/4933/ace-study-reveals-best-biceps-exercises/).

## Group
Arms. Correct.

## Framing
- Three quarter: the large pad stands in front of the chest and belly in every frame; only the arms and head show. Side view is clear and shows the pad, arm and bar line best.
- Still is at 1.32 s three quarter, where the pad covers the torso.

## Fix
- Data: top250-next.json cable-preacher-curl stillView "threeQuarter" to "side" (keep stillAt 1.32).
- Model fix prompt (build/author-cable-preacher-curl.js, built by families/g3-benches preacher with grip 'under'): "cable-preacher-curl: close both hands fully round the straight cable bar in an underhand grip (fingers wrapped, thumbs around, bar in the base of the fingers) for the whole clip; keep the motion."
