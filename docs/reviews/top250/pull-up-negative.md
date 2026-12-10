# Pull-up (negative) (pull-up-negative)

Verdict: fix needed (model, hands)

## Name
"Pull-up (negative)"; common search name is "Negative pull-up" (already an alias). Fine.

## Movement (frames/pull-up-negative/side.png, front.png)
- Right: starts at the top, chin over the bar, holds 0.8 s, lowers slowly over about 4 s to a dead hang, feet down, jumps back to the top. Knees bent slightly, no swing. Overhand grip a little wider than the shoulders.
- Right: the bar is low enough (about 2.1 m) that the feet reach the floor with straight arms, which suits the jump to the top.
- Wrong: open hands, fingers pointing up past the bar in every frame (same as wide-grip-pull-up).

## Muscles
- Main: Lats. Helpers: Biceps, Upper back, Rear shoulders, Chest, Forearms. Correct; the eccentric uses the same muscles as the pull-up (Snarr et al. 2017, J Hum Kinet 58:5-13, https://pmc.ncbi.nlm.nih.gov/articles/PMC5548150).

## Group
Back. Correct.

## Still picture
OK. stillAt 1.6 s, early in the lowering, arms bent, chin near the bar.

## Framing
Side view: the body hangs in the plane of the upright, which covers a strip of it (as top 50 pull-up). Front and three quarter clear.

## Fix
Model fix prompt: "pull-up-negative: re-export with the GYM-239 grip fix (src/athlete.js, commit d773668: a planted hand that grips a pull-up bar keeps its fist and the thumb wraps). This export is from 2026-12-01, before that fix. The bar is built from build/families/b6-15.js meshes and meta props is empty, so check that player.js staticGrip / gripsFor sees it as a gripping bar (kind pullup_bar or a closeHands gear prop); if not, add that flag in build/families/b6-15.js. Keep the motion." Then re-export exports/pull-up-negative.glb and gymbro/assets/models/pull-up-negative.glb and re-render the still.
