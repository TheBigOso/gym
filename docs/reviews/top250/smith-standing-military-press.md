# smith-standing-military-press: Smith Standing Military Press
Verdict: OK (optional still and muscle tweak)

## Name
"Smith Standing Military Press" is the usual name (also Smith machine standing overhead press). Correct.

## Movement (frames: frames/smith-standing-military-press/side.png, front.png, threeQuarter.png; zoom/smp_top.png, smp_bot.png)
- Right: standing tall, feet hip width, overhand grip a little wider than the shoulders. Bar lowers straight down the rails in front of the face to the top of the chest (t=2.5 to 3.1), then presses back to nearly straight arms overhead. Elbows forward of the bar at the bottom. Hands are closed around the bar (zoom). Bar path vertical, even on both sides.
- Wrong: nothing in the movement.

## Muscles
- Data: main Front shoulders, Side shoulders; helpers Triceps, Upper traps, Serratus, Chest.
- Coratella et al. 2022 (Front Physiol, https://pmc.ncbi.nlm.nih.gov/articles/PMC9354811): in front overhead presses (barbell and machine) the anterior deltoid and pectoralis major are strongly active and triceps works in all variants; back (behind the neck) presses favour the medial deltoid. Smith was not tested there.
- Saeterbakken and Fimland 2013 (J Strength Cond Res, https://pubmed.ncbi.nlm.nih.gov/23096062/) compared standing and seated barbell and dumbbell presses; anterior deltoid is the prime mover.
- Verdict: acceptable. Front shoulders is the clear main mover; Side shoulders as main is defensible but could move to helpers.

## Group
Shoulders. Correct.

## Framing
- Side view: the near weight plate covers the head and face for most of the clip, and the tall Smith frame makes the body about half the picture height.
- Three quarter at the bottom (t=2.5 to 3.5): the near plate covers part of the chest. Front view is clean.

## Fix
Optional data change in gymbro/src/data/top250-next.json: "stillView": "front", "stillAt": 2.9 (bar at the top of the chest, both elbows visible, no plate in the way).
Optional muscle change: "main": ["Front shoulders"], "helpers": ["Side shoulders", "Triceps", "Upper traps", "Serratus", "Chest"].
