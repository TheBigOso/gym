# barbell-decline-wide-grip-press: Barbell Decline Wide Grip Press

Verdict: fix needed (Front view framing)

## Name
Clear ("wide grip decline bench press"). The plan picks it as the plain decline barbell press. OK.

## Movement (frames/barbell-decline-wide-grip-press/side.png, front.png, threeQuarter.png)
- Right: decline bench with leg rollers, feet hooked, wide overhand grip, bar unracked over the shoulders, lowered to the lower chest (2.8 to 3.1 s), pressed back up. Stands at the head end. Elbows flare wider than a flat press, as cue c2 says.
- Hands: closed around the bar in every frame (measured).
- Wrong: nothing in the model.

## Muscles
- Data: main Chest, Front shoulders, Triceps; helper Serratus. Matches the library and the flat bench in the top 50.
- Saeterbakken et al. 2017 (J Hum Kinet 57:61, https://pmc.ncbi.nlm.nih.gov/articles/PMC5504579): pectoralis similar flat, incline and decline; front delt similar flat and decline; triceps similar flat and decline.
- Barnett et al. 1995 (J Appl Biomech, https://www.bisp-surf.de/Record/PU199603106332): sternal pec higher flat than decline, triceps high in flat and decline, front delt rises with incline.
- Glass and Armstrong 1997 (cited in Rodriguez-Ridao 2020): more lower pec on a -15 degree decline.
- Data acceptable. ACSM had no decline page.

## Group
Chest. Correct.

## Framing
- Still (threeQuarter, 3.7 s): clear. OK.
- Side: near plate covers the chest; seeThrough handles it.
- Front: wrong. The body is lying, so Front looks from the feet at pitch 22, but on a decline the knees sit about 0.57 m above the neck (measured) and hide the chest, head and bar touch in every frame (front.png). Pitch 45 shows the chest, pitch 60 shows the whole body (frames/barbell-decline-wide-grip-press/front-pitch-test.png: 22, 45, 60).

## Fix
Framing rule, in gymbro/scripts/thumbs/render.html bodyViews (and the same rule in src/exercises/scene.ts if it has a copy): when the body is lying face up and the knees (calf_r) are more than 0.3 m higher than neck_01, use Front pitch 50 instead of 22. Then rerun render-thumbs.py for this slug. It only touches decline exercises (decline press, decline fly, decline crunch and the like).
