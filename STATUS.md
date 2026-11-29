# RepRig status

As of 2026-11-29. Rollback point: tag `library-2871` on main (5ddc91e6).

## Library

- **2,871 exercises** on main, all original animations of the Studio clay athlete, each with an author, meta, module and GLB.
- The library viewer app (`npm run app`) browses, plays and tests every exercise.
- The batch tools are saved in `tools/batch/`; batch records are in `docs/batches/`; the big review media are zipped in `C:\Users\ryanr\OneDrive\Documents\gym-archive`.

## Batch history

| PR | Batch | Added | Total |
| --- | --- | --- | --- |
| #102 | Batch 8b (packages b8-29 to b8-65) | 795 | 2,871 |
| #101 | Batch 8a (packages b8-01 to b8-28) | 616 | 2,076 |
| #100 | Batch 7 | 782 | 1,460 |
| #99 | Exercise library app (browse, play, test) | 0 | 678 |
| #98 | Gear pack and batch 6 | 406 | 678 |
| #97 | Equipment pack and batch 5 | 100 | 272 |
| #96 | Rig v2 fitted to the Studio clay athlete | 0 | |

Batch 8 also moved the author list to `build/authors.txt` (154 KB npm script over the shell limit) and raised the CI timeout to 360 minutes.

## Open candidates: 34 names not built yet

Batch 8 triaged 1,503 names as KEEP and built 1,411. Of the 92 left, 58 are duplicates of existing exercises and stay skipped. These 34 are still open. Ryan marks which ones to build next. The full review list is the "Batch 8 skipped exercises: review list" doc, and `docs/batches/batch8/skipped.json`.

### Needs a rig or gear feature (25)

| Exercise | Package | What we would need to add |
| --- | --- | --- |
| [Lever Neck Left Side Flexion (Plate Loaded)](https://gymvisual.com/videos/22838-lever-neck-left-side-flexion-plate-loaded.html) (`lever-neck-left-side-flexion-plate-loaded`) | b8-05 | Neck side bending: add a lateral-flexion channel to neck_c7 and head_c1 in src/rig.json |
| [Lever Neck Right Side Flexion (Plate Loaded)](https://gymvisual.com/videos/22839-lever-neck-right-side-flexion-plate-loaded.html) (`lever-neck-right-side-flexion-plate-loaded`) | b8-05 | Same neck side-bending channel |
| [Weighted Lying Side Neck Raise](https://gymvisual.com/animated-gifs/12203-weighted-lying-side-neck-raise.html) (`weighted-lying-side-neck-raise`) | b8-51 | Same neck side-bending channel |
| [Weighted Side Lying Side Neck Raise](https://gymvisual.com/animated-gifs/12204-weighted-side-lying-side-neck-raise.html) (`weighted-side-lying-side-neck-raise`) | b8-51 | Same neck side-bending channel |
| [Weighted Lying Neck Side to Side](https://gymvisual.com/animated-gifs/12205-weighted-lying-neck-side-to-side.html) (`weighted-lying-neck-side-to-side`) | b8-51 | Same neck side-bending channel |
| [Resistance Band Assisted Muscle Up](https://gymvisual.com/videos/23861-resistance-band-assisted-muscle-up.html) (`resistance-band-assisted-muscle-up`) | b8-09 | Grip that rolls over the bar mid-rep. Since built: b8-28 muscle-ups use a per-pose hand rotation, so this is likely doable now |
| [Dumbbell Waiter Biceps Curl](https://gymvisual.com/videos/13316-dumbbell-waiter-biceps-curl.html) (`dumbbell-waiter-biceps-curl`) | b8-19 | A flat palms-up "waiter" hold for the dumbbell (grip frame in src/athlete.js) |
| [Knuckle Push Up](https://gymvisual.com/videos/22580-knuckle-push-up.html) (`knuckle-push-up`) | b8-64 | A fist hand shape for planted hands (the hand is a fixed open shape). b8-24 got close with a knuckle push-up against a wall |
| [EZ Barbell Standing Single Arm Neutral Wrist Curl](https://gymvisual.com/videos/15776-ez-barbell-standing-single-arm-neutral-wrist-curl.html) (`ez-barbell-standing-single-arm-neutral-wrist-curl`) | b8-40 | A one-hand mode for the EZ bar in src/gear/bars.js (a shared file) |
| [Barbell One Arm Twisted Clean and Press](https://gymvisual.com/videos/20063-barbell-one-arm-twisted-clean-and-press.html) (`barbell-one-arm-twisted-clean-and-press`) | b8-40 | A one-hand clean solve that keeps a full-length barbell level |
| [Barbell Jefferson Squat](https://gymvisual.com/videos/953-barbell-jefferson-squat.html) (`barbell-jefferson-squat`) | b8-15 | A solver for a bar running front to back between the legs. b8-41 since built a Jefferson deadlift, so this may be reachable |
| [Barbell Side Rollout](https://gymvisual.com/videos/22659-barbell-side-rollout.html) (`barbell-side-rollout`) | b8-16 | Separate right and left arm solves on one bar (the bar turns diagonally) |
| [Barbell Zercher Deadlift](https://gymvisual.com/animated-gifs/14159-barbell-zercher-deadlift.html) (`barbell-zercher-deadlift`) | b8-14 | More hip flexion than the rig allows (limit 140 degrees) to reach the bar on the floor |
| [Self Assisted Inverted Pullover](https://gymvisual.com/videos/7650-self-assisted-inverted-pullover.html) (`self-assisted-inverted-pullover`) | b8-54 | Shoulder extension past the rig limit, for a skin-the-cat rotation over the bar |
| [Ring Russian Push-up](https://gymvisual.com/videos/17999-ring-russian-push-up-male.html) (`ring-russian-push-up`) | b8-23 | Feet that can slide or roll during the rep |
| [Transverse Plane Dumbbell Lunge](https://gymvisual.com/animated-gifs/3665-transverse-plane-dumbbell-lunge.html) (`transverse-plane-dumbbell-lunge`) | b8-47 | Foot contacts that can turn (change direction) mid-loop |
| [Dumbbell Plank Pass Through Push up](https://gymvisual.com/videos/20659-dumbbell-plank-pass-through-push-up.html) (`dumbbell-plank-pass-through-push-up`) | b8-47 | Handing a dumbbell from one hand to the other (props cannot change hands) |
| [Lever Lying Leg Curl to Reverse Hyperextension](https://gymvisual.com/videos/24989-lever-lying-leg-curl-to-reverse-hyperextension.html) (`lever-lying-leg-curl-to-reverse-hyperextension`) | b8-04 | A leg-curl roller contact that slides along the shin |
| [Weighted Ball Reverse Hyperextension on GHD](https://gymvisual.com/videos/23698-weighted-ball-reverse-hyperextension-on-ghd-female.html) (`weighted-ball-reverse-hyperextension-on-ghd`) | b8-51 | A reverse-hyper machine, or a flat pad on the glute-ham machine |
| [Sled Backward Angled Calf Raise](https://gymvisual.com/videos/951-sled-backward-angled-calf-raise.html) (`sled-backward-angled-calf-raise`) | b8-29 | A hack-squat sled you can face (chest to the pad) |
| [Lever Single Leg Deadlift on Hack Squat Machine](https://gymvisual.com/videos/19838-lever-single-leg-deadlift-on-hack-squat-machine-female.html) (`lever-single-leg-deadlift-on-hack-squat-machine`) | b8-31 | A hip hinge with the hands locked to the hack-sled rails |
| [Lever Good Morning on the Hack Squat Machine](https://gymvisual.com/videos/16751-lever-good-morning-on-the-hack-squat-machine-female.html) (`lever-good-morning-on-the-hack-squat-machine`) | b8-05 | Same hinge on the hack sled (helper gave no more detail) |
| [Cable Bent Over Neutral Grip Kickback with Rope Attachment](https://gymvisual.com/videos/14732-cable-bent-over-neutral-grip-kickback-with-rope-attachment.html) (`cable-bent-over-neutral-grip-kickback-with-rope-attachment`) | b8-07 | Rope strands that can route outside the legs; every two-hand setup ran them through the thighs |
| [Wall Walks](https://gymvisual.com/videos/16143-wall-walks.html) (`wall-walks`) | b8-65 | A wall-climb solver for alternating hand and foot steps. b8-62 since built a working wall walk, so this is likely doable now |
| [Wall Walks to Handstand Shoulder Tap](https://gymvisual.com/videos/23856-wall-walks-to-handstand-shoulder-tap.html) (`wall-walks-to-handstand-shoulder-tap`) | b8-62 | The wall walk works; only the shoulder-tap pose at the top still collides with the wall or floor |

### Could not stage cleanly (6)

| Exercise | Package | What happened |
| --- | --- | --- |
| [Kettlebell Bottoms-Up to Knee Turkish Get-Up](https://gymvisual.com/animated-gifs/10260-kettlebell-bottoms-up-to-knee-turkish-get-up.html) (`kettlebell-bottoms-up-to-knee-turkish-get-up`) | b8-39 | Bridge and leg sweep to a kneel kept landing on bad poses (hip limits, support hand drifting). The to-hand get-up is in the library |
| [Dumbbell Renegade Row to Squat](https://gymvisual.com/animated-gifs/12337-dumbbell-renegade-row-to-squat.html) (`dumbbell-renegade-row-to-squat`) | b8-47 | Standing up from the squat with hands on the dumbbells put them through the legs |
| [Push up and Triceps Dip on Parallel Bars](https://gymvisual.com/animated-gifs/10961-push-up-and-triceps-dip-on-parallel-bars.html) (`push-up-and-triceps-dip-on-parallel-bars`) | b8-53 | Name implies a switch between push-up and dip stations mid-set; could not stage it from the name |
| [Glute Ham Developer Full Sit up](https://gymvisual.com/videos/23156-glute-ham-developer-full-sit-up.html) (`glute-ham-developer-full-sit-up`) | b8-60 | Ran out of time. GHD sit-ups have been built since (b8-53, b8-59, b8-61), so this should be quick now |
| [Exercise Ball One Leg Prone Lower Body Rotation](https://gymvisual.com/animated-gifs/3184-exercise-ball-one-leg-prone-lower-body-rotation.html) (`exercise-ball-one-leg-prone-lower-body-rotation`) | b8-50 | Movement unclear from the name, and it needs a ball rolling under one shin |
| [Power Sled Triceps Extension](https://gymvisual.com/animated-gifs/10171-power-sled-triceps-extension-male.html) (`power-sled-triceps-extension`) | b8-05 | Helper skipped it without recording a reason |

### Not strength or unclear (3)

| Exercise | Package | Why |
| --- | --- | --- |
| [Barbell Side Hip Rollout](https://gymvisual.com/videos/22660-barbell-side-hip-rollout.html) (`barbell-side-hip-rollout`) | b8-15 | Probably self-massage (bar rolled over the side of the hip) |
| [Barbell Hip Twist Rollout](https://gymvisual.com/videos/22661-barbell-hip-twist-rollout.html) (`barbell-hip-twist-rollout`) | b8-15 | Probably self-massage |
| [Barbell Spiderman Rollout](https://gymvisual.com/videos/22662-barbell-spiderman-rollout.html) (`barbell-spiderman-rollout`) | b8-16 | Movement could not be pinned down from the name or a web search |

## Next up

1. Ryan picks from the 34 open candidates. Likely quick: the band-assisted muscle-up, wall walks and the GHD full sit-up (the techniques now exist), plus the five neck side bends if the neck channel is approved.
2. Use the local render script and the sharded CI for the next batch, and keep a timing log.
