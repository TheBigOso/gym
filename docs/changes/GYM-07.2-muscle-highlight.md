# GYM-07.2 Muscle highlight on the 3D player

**Ticket:** GYM-07.2 (`skill:3d-player`, muscle highlight materials driven by each exercise's muscle data), part of GYM-07 and GYM-52 ("The muscle glow on the moving model is GYM-07.2"). Ryan's words from docs/decisions.md: "muscles highlighted per body group so you can see which ones fire".
**Branch:** mvp1-muscle-highlight. **Date:** 2026-12-09.

## What is done
- The working muscles of the Studio clay character are tinted in the app's orange (`colors.accent`, #FF7A1A) on the 3D player of every exercise that has a model in the app (the top 250).
- Main muscles are stronger than helping ones at every moment: a main muscle goes from 57 percent tint at rest to 95 percent at full effort; a helping one from 31 to 52 percent, a pale orange.
- The tint follows the animation: each muscle's activation curve from the library (build/meta `activation`, seconds and 0 to 1) is played with the same monotone cubic curve the library player uses (src/engine.js makeTrack), so the muscles brighten as they work and fade as they rest. Paused frames, a How to do it time stamp and a new camera angle show the tint for that moment.
- The Working muscles card and the tint always name the same muscles: the roles come from the card itself (src/data/top50.json and top250-next.json, reviewed changes included). The Main and Helping labels now use the same two oranges as the model (they were red and yellow), with a short note under them saying what the colours mean. A one-arm exercise lights only the working side (one-arm dumbbell row: right lats, upper back, rear shoulder, biceps, forearm).
- A **Muscles** toggle in the player controls (next to 0.5x and 1x, `model-highlight`, a pressed or not pressed button) turns the highlight off and on. Like the angle and speed, the choice is kept when Previous and Next change the exercise (GYM-52). With it off the note says "Muscle highlight is off. Tap Muscles to show it on the model."
- No effect on exercises without data: an exercise with no entry, or a model whose body is not the one the masks fit (vertex count and a position fingerprint are checked), is drawn exactly as before and shows no toggle. The player reports `data-highlight` none, on or off.

## How the character exposes muscles
The glb files carry no muscle regions: the body is one skinned mesh (material `reprig_body`) with three flat vertex colours, and no vertex groups other than the skin bones. The library works the muscle regions out at run time in `src/athlete.js` (buildAthlete, "muscles: per-vertex weights for each RepRig muscle id"), from the character in `src/character/studio-clay.json` (see also docs/changes/F-043-forearm-glow.md). The exporter (`src/player.js` exportGLB) writes that same mesh, so the vertex order matches.
- `gymbro/scripts/make-muscle-masks.mjs` runs the library's own athlete.js once and stores the masks in `gymbro/src/data/muscle-masks.json` (45 muscles, 13,524 vertices, 17 KB). It checks every bundled model against them: 50 of 50 match, and 3 top 250 models from exports/ matched too.
- `gymbro/scripts/make-muscle-activation.py` writes `gymbro/src/data/muscle-activation.json` (250 exercises, 2,013 muscles, 195 KB) from build/meta and the card lists. 28 card muscles that the library does not list for their exercise (reviewed changes) get a steady level.
- Both data files load only with the 3D player (its lazy chunk), not with the first screen.

## Files
- `gymbro/src/exercises/muscle-highlight.ts`: the logic (curves, plan per exercise, mask decoding, body check, tinting), no three.js, unit tested.
- `gymbro/src/workout/model-highlight.ts`: joins it to the loaded model (finds the body, keeps its own colours, tints in place, sends colours to the GPU only when the tint visibly changes).
- `gymbro/src/workout/model-player.tsx`: runs the highlight each drawn frame, tells the box whether a highlight exists.
- `gymbro/src/workout/model-box.tsx`: `ModelState.highlight` (on by default), the Muscles toggle, label colours and note.
- `gymbro/src/exercises/muscle-highlight.test.ts` and `gymbro/scripts/check-muscle-highlight.py`: the new unit test (9 tests).
- `gymbro/scripts/check-top50.py`: per exercise, highlight on, orange on the body, and the toggle turns it off (no orange) and on again.
- `gymbro/scripts/check-workout.py`: the toggle shows on the player, turns off, the note says off, off is kept on Next, turns back on.

## Checks
- Done: tsc and eslint clean; check-muscle-highlight.py 3 runs, 27 of 27 unit tests passed; check-sync.py 3 --bundle on the switch-off export, 703 checks, 0 failed; release-check.sh PASSED (61 files, 0 hits); check-workout.py phone 1, 203 checks, 0 failed.
- check-top50.py phone on 5 exercises: 119 checks, 2 failed with the old orange measure (pale tint not counted, row back muscles hidden from Front). The measure is fixed in this commit (pale orange counted, Front or Side); rerun still to do, with all 50 at phone and 5 at tablet.

## Proof
Pictures in `docs/changes/media/GYM-07.2-muscle-highlight/`:
- `phone-barbell-bench-press.jpg` and `phone-barbell-bench-press-off.jpg`: the page with the highlight on and off (390 x 844).
- `tablet-barbell-bench-press.jpg` (1024 x 768) and `desktop-barbell-bench-press.jpg` (1440 x 900).
- `canvas-sheet.jpg`: six exercises (bench press, one-arm row, squat, biceps curl, crunch, lateral raise) at Front 0:00, Front at the still moment, Side and Back. Looked at by eye: the tint sits on the right muscles, one side only on the one-arm row, main stronger than helping.

## Waits on Ryan
- Nothing blocks this ticket: no new package, account or key.
- Decision: the strengths (main 57 to 95 percent, helping 31 to 52 percent) and whether stabilizers (shown blue in the library player, hidden by default there) should also show. They are left out because the card lists only main and helping muscles.
- When the library adds muscles or changes the character mesh, rerun `node scripts/make-muscle-masks.mjs` and `python3 scripts/make-muscle-activation.py` (from gymbro/). A changed mesh is caught by the fingerprint check and simply shows no tint until then.
- Exercises past the top 250 have no muscle data in the app yet; when the server catalog (GYM-18, GYM-54) serves models for them, the activation data should come with the catalog row (same shape as muscle-activation.json) instead of growing the bundled file.
