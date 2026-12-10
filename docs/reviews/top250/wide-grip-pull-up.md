# Wide Grip Pull-Up (wide-grip-pull-up)

Verdict: fix needed (model, hands)

## Name
"Wide grip pull-up". No change.

## Movement (frames/wide-grip-pull-up/front.png, hands.png)
- Right: overhand grip about 1.6 shoulder widths (grip points 74 cm apart), dead hang, pull until the chin clears the bar (2.2 to 2.6 s), elbows travel down and out, slow lower to straight arms. Even, symmetric path.
- Wrong: open hands with the fingers pointing up past the bar in every frame (hands.png); the hands never wrap the bar.

## Muscles
- Main: Lats, Biceps. Helpers: Upper back, Rear shoulders, Chest, Forearms. Correct.
- Sources: Snarr et al. 2017, J Hum Kinet 58:5-13, traditional pull-up at 1.5 times bi-acromial width (lats about 80, posterior deltoid about 106, mid trap about 61, biceps about 44 percent MVC; https://pmc.ncbi.nlm.nih.gov/articles/PMC5548150). Grip width changes muscle use only a little (EKU 2019 poster, no significant differences; https://encompass.eku.edu/swps/2019/graduate/7). Biceps as a main muscle is generous for the wide grip; acceptable, could move to helpers like pull-up-negative.

## Group
Back. Correct.

## Still picture
OK. stillAt 2.2 s at the top, three quarter.

## Framing
Body fills about 70 percent of the height; side view upright overlap as in the top 50 pull-up.

## Fix
Model fix prompt: "wide-grip-pull-up: re-export with the GYM-239 grip fix (src/athlete.js, commit d773668: a planted hand that grips a pull-up bar keeps its fist and the thumb wraps). This export is from 2026-12-01, before that fix. The bar is built from build/families/b7-22.js (hangSet) meshes and meta props is empty, so check that player.js staticGrip / gripsFor sees it as a gripping bar (kind pullup_bar or a closeHands gear prop); if not, add that flag in build/families/b7-22.js (hangSet). Keep the motion." Then re-export exports/wide-grip-pull-up.glb and gymbro/assets/models/wide-grip-pull-up.glb and re-render the still.
