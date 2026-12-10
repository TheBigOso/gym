# Scapula Pull-up (scapula-pull-up)

Verdict: fix needed (model, hands)

## Name
"Scapula pull-up" / scap pull-up. No change.

## Movement (frames/scapula-pull-up/shoulders.png, shoulders_side.png)
- Right: dead hang, overhand grip about shoulder width plus, arms stay straight; pulls the shoulders down away from the ears so the body rises about 10 cm (0.8 to 1.6 s), holds, lets the shoulders rise back to the hang. Elbows do not bend. Matches the meta check (root travel 2 to 12 cm).
- Wrong: open hands, fingers pointing up past the bar in every frame.

## Muscles
- Main: Upper back, Lats. Helpers: Chest, Serratus, Forearms. Correct: scapular depression comes from the lower trapezius (shown under Upper back), lats and pec minor (Chest helper fits). McCabe et al. 2007, N Am J Sports Phys Ther 2(1):34-43, used unilateral scapular depression to load the lower trapezius (https://pmc.ncbi.nlm.nih.gov/articles/PMC2953285).

## Group
Back. Correct.

## Still picture
OK. stillAt 1.6 s at the start of the hold, shoulders down. The change from the hang is small, so any still looks like a hang; acceptable for this exercise.

## Framing
Side view: upright covers part of the body (as top 50 pull-up).

## Fix
Model fix prompt: "scapula-pull-up: re-export with the GYM-239 grip fix (src/athlete.js, commit d773668: a planted hand that grips a pull-up bar keeps its fist and the thumb wraps). This export is from 2026-12-01, before that fix. The bar is built from build/families/b6-15.js meshes and meta props is empty, so check that player.js staticGrip / gripsFor sees it as a gripping bar (kind pullup_bar or a closeHands gear prop); if not, add that flag in build/families/b6-15.js. Keep the motion." Then re-export exports/scapula-pull-up.glb and gymbro/assets/models/scapula-pull-up.glb and re-render the still.
