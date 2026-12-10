# GYM-242: top 250 review, fixes and integration

Branch `t250-integrate`, from `top250-exercises` (78a76cc). Tickets GYM-240 (the list), GYM-241 (model storage,
merged last from `t250-storage`, see GYM-241-model-storage.md) and GYM-242 (the review).

## What was reviewed

The next 200 exercises of the top 250 (src/data/top250-next.json) were each reviewed by one of 20 review groups:
name, movement (frames from three angles and close-ups), muscles with a source, group, still picture and framing.
The 200 review files are in docs/reviews/top250/<slug>.md (frames were not copied).

- 200 reviewed
- 104 OK (some with an optional note)
- 96 needed a fix: 92 are fixed in this branch, 4 are not (below)

## What changed

Fix branches merged with --no-ff, in this order, with no conflicts (no file was changed by two branches):

| Branch | Commit | What |
| --- | --- | --- |
| t250-fix-data | e989357 | 71 rows of top250-next.json (names, equipment, muscles, still moments and views), render-thumbs.py `--slugs-file`, the decline Front pitch rule, hand-picked camera angles, frames and stills for all 200 |
| t250-fix-shared | 4b57ec7 | dip hands wrap mode (triceps dip, chest dip), six bar models re-exported with fists, dumbbell front rack (front squat, thruster), barbell front rack (front chest squat) |
| t250-fix-a | 1c5f8a1 | stiff leg good morning with one bar; text for pause incline press, seated overhead press, wide grip upright row |
| t250-fix-b | 8a806ef | new assisted pull-up machine and lying T-bar machine (src/gear/g242-*.js), low row pivot |
| t250-fix-c | 98d8d9f | cable lateral raise handles, lever curl, Smith squat grip (src/gear/smithgrip.js), belt squat (src/gear/g3lower-sledbelt.js), pendulum squat |
| t250-fix-d | b98437a | glute press machine, seated crunch pad, bar in the fist (shrug, EZ raise), kettlebell rack (src/gear/b8-11-kbtilt.js), wrist roller rope that winds |
| t250-fix-e | a78cda2 | nordic curl (3 s lower and catch), dragon flag grip, weighted crunch plate and mat, sled push (5.0 s), cable seated press elbows, cable low fly stance |
| t250-fix-f | c4856ae | grips on five cable models, level bars, one arm pushdown, pull-through mat |
| t250-fix-g | f1996aa | wood chopper reach, squeeze press, incline hammer press, chest supported row, shrug, upright row |
| t250-fix-h | ac491c7 | step-up bench, incline curl, spider curl |
| t250-fix-i | 49b210b | windmill gaze, plyo push-up flight, single leg hip thrust, handstand push-up wall |
| t250-fix-j | 6a90337 | heel touchers, squat thrust, plank jack, jab-crosses, forward hops, inchworm, lying twist, thoracic rotation, shoulder flexion |
| t250-storage | 0f934a6 | GYM-241: models from Supabase Storage, manifest, offline saving (merged last; one conflict in top50.ts imports) |

Integration work (this branch):

- Re-ran the 1069 authors that the merged changes can reach (build/ci.mjs plan from 78a76cc, in authors.txt
  order): 0 failures. Modules that changed and were regenerated: smith-squat-to-bench and
  lever-single-arm-bicep-curl (flagged by fx-c), smith-frankenstein-squat, razor-curl (follows the nordic timeline),
  kettlebell-single-leg-step-up, kettlebell-incline-alternate-curl, kettlebell-incline-alternating-row,
  dumbbell-reverse-grip-incline-bench-one-arm-row and -two-arm-row, cable-twin-handle-reverse-grip-lat-pulldown.
  Their 10 glbs are re-exported. A second plan found nothing further to re-run.
- Re-exported all 75 changed models from the merged code: every fixer's own glb comes out the same (only the
  random uuids three.js writes in node extras differ, so the fixers' files were kept).
- Data follow-ups:
  - barbell-stiff-legged-deadlift is in Legs in exercise-groups.json (GROUP_OVERRIDE in make-exercise-groups.py,
    so a re-run keeps it); the GROUP_DIFFERS entry in make-top250.py and the test exception are gone.
  - lever-glute-press: equipment "Glute press machine (kneeling, foot pad on a lever, weight stack)" to match the
    rebuilt machine, alias "Plate-loaded glute press" now "Glute kickback machine", setup phase "Kneel on the machine"
    (was "All fours, band on"); build/families/b7-02-specs.js.
  - hollow-body-hover cue 2: legs "about 25 cm off the mat" (was "a few centimetres"); build/families/b7-36-specs.js.
  - Already done by the fix branches: nordic without Glutes, power sled 5.0 s with stillAt 2.0, seated crunch
    stillAt 1.9, EZ front raise stillAt 1.5 and phase "Bar at the thighs". The sled clipPending exception is removed
    now that its frames were re-rendered (clip 5.0 s). Nordic stillAt moved from 2.48 to 2.4 because its new timeline
    moves the activation peak (make-top250.py output).
- Stills and frames re-rendered for the 62 top 250 slugs whose glb changed
  (`render-thumbs.py --list top250 --slugs-file`), checked on a contact sheet. None of the rebuilt models is in
  the top 50, so nothing new is bundled in the app.
- Model manifest (GYM-241) regenerated from the integrated exports with make-model-manifest.py: version 2, 62
  models with a new size, sha256 and path. Version 3 (validation, cabe0eb): the front chest squat rack re-made, its
  elbows had met at the midline (the solver could not reach the review's elbow target inside the wrist limits).
- App: the next 200 are wired in like the top 50, their models through the GYM-241 model source:
  - src/exercises/top250.ts and top250-assets.ts (the 200 still pictures, made by make-top250.py; under 20 KB each).
  - Pick exercises: the top 50 first, then the next 200 in list order, each with its still picture. Cardio and
    Stretching picks show in their library group until those groups get lists (GYM-123).
  - The list's reviewed names (for example Bicycle Crunch for air-bike) show in Pick exercises, on the exercise page
    and in Home search; the old library name still finds the exercise (search and shared workouts).
  - Exercise page of one of the 200: the header still picture and the list's own muscles. modelFor now covers the
    200 with their framing from top250-frames.json, so in builds that download models they download and play like
    the top 50. A build with no server address (test builds) cannot download them and shows their still picture
    with "3D model downloads when you open it in the app (this build has no server to download from)".
  - New scripts/check-top250.py: every one of the 250 has its row in its group at its rank, the right name and a
    loaded picture in the row and on the page, and the player (top 50) or the picture box (next 200); with
    --storage, on a storage-mode build against the Storage stand-in, every exercise downloads, loads and draws.
- Server test fix (GYM-151): supabase/tests/2002_training_last_time_and_stats.test.sql failed from 9 Dec on with
  "That set time is before the workout". Its planned workout took created_at from now(), and the logged_at window
  (migration 9090) checks a not-started workout's set times against one day before it was made, so the fixed 8 Dec
  set time fell outside it once the day moved on. The rule is right; the test now gives that workout a fixed
  created_at. db-test.sh: 41 passed, 0 failed.

## Checks

All on the final code (b4055a5), phone size where a size applies, 0 failed in every one:

- Library: 1069 reachable authors re-run, 0 failures, no further changes; build/validate.js 2871 valid;
  tools/batch/vids.mjs on the 75 changed ids, 636 passed; 75 models re-exported (fixers' glbs identical).
- Unit tests: top50 and top250 (13 passed); check-model-source.py 14 tests; tsc and eslint clean.
- check-sync.py 3 --bundle on a fresh switch-off test export: 697 checks, 117 unit tests, bundle checked.
- Test build: check-top250 all 250, 3347 checks; check-top50 all 50, 757 checks; check-home 177; check-pick 85;
  check-workout 197; check-shell 402.
- Storage-mode build against scripts/storage-stand-in.py (manifest version 2): check-model-storage 54 checks;
  check-top250 --storage all 250 download, load and draw, 3247 checks.
- supabase/scripts/db-test.sh: 41 passed, 0 failed.
- scripts/release/release-check.sh: passed (61 files scanned, 0 hits).
- Stills of the 62 rebuilt models looked at on a contact sheet: all framed and posed as the fixes describe.

## Not fixed, and why

- barbell-jm-bench-press, dumbbell-wrist-curl, dumbbell-reverse-wrist-curl: the open hand and thumb on a held bar or
  handle needs a change in src/athlete.js, which is Ryan's (question below).
- dumbbell-kickback: fx-h checked the model and found the elbow does stay fixed beside the trunk; what looks like a
  swing is the mesh and the camera angle. No model change; worth a second look by eye.
- Partly fixed: dumbbell-upright-row rises 35 cm (review asked about 45); the cable low fly split stance is not
  supported by its family (feet stay square); smith incline triceps activation (fx-b) not changed.

## Question for Ryan: thumbs and fists on held bars

Hands that hold a bar or handle without being planted on it (JM press, skull crusher at the bottom, wrist curls,
cable handles, curls) show open fingers or a thumb pointing away from the bar at some moments. The fix branches
closed the grip where they could from their own author files (grip offsets, fist hollow grip points), but the
thumb wrap and the loose library fist (FIST and THUMB_WRAP) live in src/athlete.js, which is shared and needs your
OK. Do you want the pinned-grip thumb wrap from GYM-239 (fx-grip) extended to every held bar and handle? It changes
every model with a held item once re-exported (about 2,000 glbs), so it would be its own batch.

## Library follow-ups

- Re-export the whole library after an athlete.js change: committed glbs that predate GYM-239 are stale (for
  example kettlebell-goblet-pulse-squat re-exports differently with or without this branch's gear files).
- 16 other library dips still use the old dip hands (list in the fx-shared report).
- Kind "mat" props are never exported (fx-f drew the pull-through mat as a floor box): library-wide.
- src/gear/b8-65-roller.js wraps RepRig.buildTimeline for every exercise (it returns the timeline unchanged unless
  the exercise has the rope prop; 7 unrelated models re-exported the same here) and src/gear/b8-11-kbtilt.js finds
  the left clip by export order (the live viewer tilts the left bell the wrong way).
- barbell-shoulder-grip-upright-row (not in the top 250) still has dumbbell text in its base meta.
- Other pull-up bar models get closed fists only when re-exported.
- Search all exercises still searches the library aliases only (the old library name of the 6 renamed exercises
  is not one of them).
- Upload the 250 models of manifest version 3 to the bucket (upload-models.ps1 on Ryan's PC, needs his Approve);
  until then a server build cannot download the 62 rebuilt models (or any of the 200).
