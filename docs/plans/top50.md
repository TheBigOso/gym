# The top 50 exercises (GYM-235)

Ryan, 2026-12-08 (by voice, 22:20): "Work the top exercises into the app, so it shows the images like chest, back, and also shows the image of the workout, and then does the 3D modeling on the workout." He chose the top 50 for tonight.

## How they were chosen

- The most common gym exercises: the lifts that appear in nearly every beginner, strength and bodybuilding plan, plus the machines and cable stations almost every gym has. The examples in Ryan's brief (bench press, incline dumbbell press, push-up, pull-up, lat pulldown, seated cable row, bent-over barbell row, deadlift, back squat, leg press, lunge, Romanian deadlift, hip thrust, overhead press, lateral raise, biceps curl, hammer curl, triceps pushdown, plank, crunch) are all in.
- Only exercises that are in the library (an exact slug with a model in exports/ and a meta file in build/meta/). Library exercises are never renamed, so the name shown is the library's name, even where the everyday name is shorter (for example "Cable Bar Lateral Pulldown" for the lat pulldown, and "Barbell Full Squat" for the back squat).
- Where the library has several versions, the plainest one was chosen (no bands, pauses, deficits or one-arm variations), with the most common equipment.
- Spread over the seven groups that have exercise lists: Chest 7, Back 8, Shoulders 6, Arms 8, Legs 9, Glutes 6, Core 6. Cardio and Stretching have no exercise lists yet (GYM-123), so none are picked there.
- Each exercise keeps the muscle group the library already gives it (src/data/exercise-groups.json), so the top 50 show in the same group as the rest of the list. Two follow from that and are worth a look in GYM-239: Romanian deadlift is under Legs and the deadlift under Glutes.
- Inside each group the order is how common the exercise is (my judgement), and that is the order the list shows them in.
- Muscles come from the library's own meta (target muscles are "main", synergists are "helping"), put in plain words.

## Where the library had no plain version

- No plain barbell Romanian deadlift: the dumbbell one is used.
- No plain straight-bar barbell curl: the EZ bar curl is used.
- No plain two-leg lying leg curl: the seated leg curl machine is used.
- The only plain barbell bent-over row is the wide grip one.
- The plain barbell hip thrust is the one set up inside a rack.

## The 50

| # | Group | Slug | Name | Equipment | Why |
|---|---|---|---|---|---|
| 1 | Chest | `barbell-bench-press` | Barbell Bench Press | Barbell | The most common chest lift in any gym; the plain flat barbell version. |
| 2 | Chest | `incline-dumbbell-press` | Incline Dumbbell Press | Dumbbell | The usual second chest press, upper chest; named in Ryan's brief. |
| 3 | Chest | `dumbbell-bench-press` | Dumbbell Bench Press | Dumbbell | Flat press with dumbbells, in nearly every beginner and bodybuilding plan. |
| 4 | Chest | `push-up` | Push-up | Bodyweight | The most done bodyweight chest exercise; no equipment. |
| 5 | Chest | `dumbbell-fly` | Dumbbell Fly | Dumbbell | The standard chest isolation with dumbbells. |
| 6 | Chest | `cable-standing-crossover` | Cable Standing Crossover | Cable | The cable crossover station is in almost every gym; this is the plain standing version. |
| 7 | Chest | `lever-chest-press` | Lever Chest Press | Machine | The seated chest press machine, the usual machine choice for beginners. |
| 8 | Back | `pull-up` | Pull-up | Bodyweight | The classic back exercise; named in the brief. |
| 9 | Back | `cable-bar-lateral-pulldown` | Cable Bar Lateral Pulldown | Cable | The lat pulldown: a cable with a lat bar, the library's plain wide-bar version (the library has no slug named just lat-pulldown). |
| 10 | Back | `cable-low-seated-row` | Cable Low Seated Row | Cable | The seated cable row (low pulley); the library has no slug named seated-cable-row. |
| 11 | Back | `barbell-bent-over-wide-grip-row` | Barbell Bent Over Wide Grip Row | Barbell | The only plain barbell bent-over row in the library (the others are paused, one arm or reverse grip). |
| 12 | Back | `one-arm-dumbbell-row` | One-Arm Dumbbell Row | Dumbbell | The usual dumbbell row on a bench. |
| 13 | Back | `chin-up` | Chin-Up | Bodyweight | Underhand pull-up, very common in plans. |
| 14 | Back | `lever-t-bar-row-plate-loaded` | Lever T-bar Row (plate loaded) | Machine | The T-bar row machine, a gym staple. |
| 15 | Back | `hyperextension` | Hyperextension (45-Degree Back Extension) | Bodyweight | The 45 degree back extension bench, the common lower back exercise. |
| 16 | Shoulders | `barbell-standing-shoulders-press` | Barbell Standing Shoulders Press | Barbell | The standing barbell overhead press; named in the brief. |
| 17 | Shoulders | `seated-dumbbell-shoulder-press` | Seated Dumbbell Shoulder Press | Dumbbell | The seated dumbbell press, the most common shoulder press with dumbbells. |
| 18 | Shoulders | `dumbbell-lateral-raise` | Dumbbell Lateral Raise | Dumbbell | The standard side shoulder exercise; named in the brief. |
| 19 | Shoulders | `cable-standing-face-pull` | Cable Standing Face Pull | Cable | Face pulls with a cable, common for rear shoulders and shoulder health. |
| 20 | Shoulders | `dumbbell-rear-delt-fly` | Dumbbell Rear Delt Fly | Dumbbell | Bent-over rear delt fly, the usual rear shoulder isolation. |
| 21 | Shoulders | `dumbbell-front-raise` | Dumbbell Front Raise | Dumbbell | The standard front shoulder raise. |
| 22 | Arms | `dumbbell-biceps-curl` | Dumbbell Biceps Curl | Dumbbell | The biceps curl; named in the brief. |
| 23 | Arms | `dumbbell-hammer-curl` | Dumbbell Hammer Curl | Dumbbell | Hammer curl; named in the brief. |
| 24 | Arms | `cable-pushdown` | Cable Pushdown | Cable | The triceps pushdown on a cable with a straight bar; named in the brief. |
| 25 | Arms | `ez-barbell-curl` | EZ Barbell Curl | Other | The bar curl; the library has no plain straight barbell curl, and the EZ bar is the most used bar for curls. |
| 26 | Arms | `barbell-lying-triceps-extension-skull-crusher` | Barbell Lying Triceps Extension Skull Crusher | Barbell | Skull crushers, the common lying triceps exercise. |
| 27 | Arms | `seated-dumbbell-overhead-triceps-extension` | Seated Dumbbell Overhead Triceps Extension | Dumbbell | Overhead triceps extension with one dumbbell, held in both hands. |
| 28 | Arms | `barbell-preacher-curl` | Barbell Preacher Curl | Barbell | Preacher curl bench, in most gyms. |
| 29 | Arms | `bench-dip` | Bench Dip (Knees Bent) | Bodyweight | Bench dips, the usual triceps dip with no dip station. |
| 30 | Legs | `barbell-full-squat` | Barbell Full Squat | Barbell | The back squat with a barbell in a rack (the library's name for it); named in the brief. |
| 31 | Legs | `sled-45-degrees-leg-press` | Sled 45 degrees Leg Press | Other | The 45 degree leg press sled, the common leg press; named in the brief. |
| 32 | Legs | `dumbbell-romanian-deadlift` | Dumbbell Romanian Deadlift | Dumbbell | Romanian deadlift; named in the brief. The library has no plain barbell Romanian deadlift (only banded, sumo and to-row versions), so the dumbbell one is used. The library lists it under Legs. |
| 33 | Legs | `dumbbell-lunge` | Dumbbell Lunge | Dumbbell | Lunge with dumbbells; named in the brief. |
| 34 | Legs | `lever-leg-extension` | Lever Leg Extension | Machine | The leg extension machine. |
| 35 | Legs | `lever-seated-leg-curl` | Lever Seated Leg Curl | Machine | The seated leg curl machine (the library has no plain two-leg lying leg curl). |
| 36 | Legs | `dumbbell-goblet-squat` | Dumbbell Goblet Squat | Dumbbell | Goblet squat, the most taught squat for beginners. |
| 37 | Legs | `dumbbell-bulgarian-split-squat` | Dumbbell Bulgarian Split Squat | Dumbbell | Bulgarian split squat, very common single-leg exercise. |
| 38 | Legs | `standing-calf-raise` | Standing Calf Raise | Bodyweight | Standing calf raise, the most common calf exercise. |
| 39 | Glutes | `barbell-deadlift` | Barbell Deadlift | Barbell | The deadlift; named in the brief. The library lists it under Glutes. |
| 40 | Glutes | `barbell-hip-thrust-inside-rack` | Barbell Hip Thrust inside Rack | Barbell | Barbell hip thrust; named in the brief. The plain barbell version in the library is the one set up inside a rack. |
| 41 | Glutes | `glute-bridge` | Glute Bridge | Bodyweight | Glute bridge on the floor, the common no-equipment glute exercise. |
| 42 | Glutes | `step-up` | Step-up | Bodyweight | Step-ups onto a box. |
| 43 | Glutes | `cable-kneeling-glute-kickback` | Cable Kneeling Glute Kickback | Cable | Cable glute kickback, common in glute plans. |
| 44 | Glutes | `lever-seated-hip-abduction` | Lever Seated Hip Abduction | Machine | The hip abduction machine. |
| 45 | Core | `front-plank` | Front Plank | Bodyweight | The plank (forearm plank); named in the brief. |
| 46 | Core | `crunch` | Crunch | Bodyweight | The crunch; named in the brief. |
| 47 | Core | `hanging-knee-raise` | Hanging Knee Raise | Bodyweight | Hanging knee raise, the usual hanging abs exercise. |
| 48 | Core | `russian-twist` | Russian Twist | Bodyweight | Russian twist, the common oblique exercise. |
| 49 | Core | `side-plank` | Side Plank | Bodyweight | Side plank. |
| 50 | Core | `lying-leg-raise` | Lying Leg Raise | Bodyweight | Lying leg raise on the floor. |

## Checking one exercise

Each row of `gymbro/src/data/top50.json` has everything the app shows for it. Its still picture is `gymbro/assets/exercises/<slug>.webp`, its model `gymbro/assets/models/<slug>.glb` (a copy of `exports/<slug>.glb`), its framing and camera angles are in `gymbro/src/data/top50-frames.json`, and the library's research for it is `build/meta/<slug>.json`. To open just that one in a browser: `GYM_BASE=http://localhost:<port> python3 scripts/check-top50.py phone <slug>` (from gymbro/).

To change the list, edit TOP50 in `gymbro/scripts/make-top50.py`, run it, then run `gymbro/scripts/render-thumbs.py` for the new pictures.
