# Neutral Grip Chin-up (neutral-grip-chin-up)

Verdict: fix needed (model, hands)

## Name
"Neutral grip chin-up" / neutral grip pull-up on parallel handles. Both names are used; keep it.

## Movement (frames/neutral-grip-chin-up/front.png, side.png, hands.png, hands_side.png)
- Right: dead hang on two parallel handles (palms facing each other, about shoulder width), shoulders set, pull until the chin is over the handles (2.2 to 2.6 s), slow 2 s lower to straight arms. No swing.
- Wrong: the hands never close. In every frame the fingers point straight up beside the handles, open, with the handle passing the palm (hands.png, hands_side.png). Same bug the top 50 review found on pull-up and chin-up.
- Equipment: short parallel handles sit on top of the main bar; reads fine.

## Muscles
- Main: Lats, Biceps. Helpers: Upper back, Rear shoulders, Chest, Forearms. Correct.
- Sources: Snarr et al. 2017, J Hum Kinet 58:5-13 (pull-up: lats about 80, posterior deltoid about 106, mid trap about 61, biceps about 44 percent MVC; https://pmc.ncbi.nlm.nih.gov/articles/PMC5548150). EKU 2019 grip poster (wide, close, neutral pull-ups): all muscles active in every grip, no significant grip differences (https://encompass.eku.edu/swps/2019/graduate/7). Neutral grip adds brachioradialis (Forearms helper fits).

## Group
Back. Correct.

## Still picture
OK. stillAt 2.2 s, chin over the handles, three quarter. Open fingers are visible but small.

## Framing
- The rig is 2.6 m tall, so the body fills about 60 to 70 percent of the frame height; acceptable.
- Side view: the near upright covers a strip of the body (same as top 50 pull-up; handled by the app's see-through blockers).

## Fix
Model fix prompt: "neutral-grip-chin-up: re-export with the GYM-239 grip fix (src/athlete.js, commit d773668: a planted hand that grips a pull-up bar keeps its fist and the thumb wraps). This export is from 2026-12-01, before that fix. The bar is built from build/families/gear-g3-bars.js / build/families/b7-22.js meshes and meta props is empty, so check that player.js staticGrip / gripsFor sees it as a gripping bar (kind pullup_bar or a closeHands gear prop); if not, add that flag in build/families/gear-g3-bars.js / build/families/b7-22.js. Keep the motion." Then re-export exports/neutral-grip-chin-up.glb and gymbro/assets/models/neutral-grip-chin-up.glb and re-render the still.
