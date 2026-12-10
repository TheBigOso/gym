# dumbbell-spider-curl: Dumbbell Spider Curl

**Verdict: fix needed (movement: upper arms swing forward)**

## Name
"Dumbbell Spider Curl" (prone incline curl). Standard. OK.

## Movement (frames: frames/dumbbell-spider-curl/side.png, threeQuarter.png, front.png, zoom.png)
- Right: chest down on a low incline bench, shoulders over the top edge, feet on the floor behind, arms hanging straight down with palms forward (t=0), both arms curl together and return. Hands close on the handles. The bench front post sits between the dumbbells without touching them (front.png).
- Wrong: the upper arms swing forward as the weights rise. In zoom.png the upper arm is about 45 degrees forward at t=1.4 and near level with the floor at the top (t=2.1), with the hands at the face. This turns it into a front raise plus curl and drops the constant tension the spider curl is chosen for. The library cue says "the upper arms stay perpendicular to the floor".

## Muscles
- Main: Biceps. Helpers: Forearms.
- Sources: Wikipedia Biceps curl, spider curl entry: lie face down on an incline bench, supinated grip, keep the upper arms fixed and curl (https://en.wikipedia.org/wiki/Biceps_curl). Coratella et al. 2023 (https://pmc.ncbi.nlm.nih.gov/articles/PMC10054060/): a supinated grip gives the highest biceps excitation, with brachioradialis also active, which supports Forearms as helper.
- Current data matches.

## Group
Arms. Correct.

## Still picture
threeQuarter at 2.3 s currently shows the upper arms swung forward; fine after the fix.

## Framing
Good. Side view is clear; the bench does not hide the body.

## Fix
Model fix prompt for build/author-dumbbell-spider-curl.js: "Keep both upper arms vertical (perpendicular to the floor) and fixed under the shoulders for the whole rep; only the elbows bend. At the top (about 2.1 to 2.8 s) the forearms point up and slightly back toward the shoulders, elbows still directly under the shoulders, dumbbells about at shoulder height in front of the upper arms, not at the face."
