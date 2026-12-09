# GYM-235 to GYM-238: the top 50 exercises, group pictures, still pictures and the 3D player

**Tickets:** GYM-235 (top 50), GYM-236 (muscle group pictures), GYM-237 (still pictures), GYM-238 (3D player); GYM-239 (research and test of the 50) is for the testing pass · **Skill lanes:** `skill:gym-domain`, `skill:expo-app`, `skill:3d-player` · **Branch:** `top50-exercises`
**Date:** 2026-12-08 (overnight build)

## What changed
- The 50 most common gym exercises in the library are chosen (`gymbro/src/data/top50.json`, reasons in `docs/plans/top50.md`) and come first in their group on Pick exercises, after starred ones.
- Every muscle group tile, on Home and on Pick exercises, shows an original body picture with the group's area in orange.
- Each of the 50 has a still picture in its list row and in the exercise page header.
- The exercise page plays the real 3D animation for these 50, with the existing controls (Play and Pause, Front, Side and Back, 0.5x and 1x, the How to do it time stamps). Every other exercise keeps the stand-in box.
- The Working muscles card lists each of the 50's own main and helping muscles.

## Why
Ryan, 2026-12-08 (by voice, 22:20): "Work the top exercises into the app, so it shows the images like chest, back, and also shows the image of the workout, and then does the 3D modeling on the workout." He chose the top 50 for tonight and approved expo-gl, three and @react-three/fiber.

## Screenshots
| | Phone (390 px) | Tablet (1024 px) | Desktop (1440 px) |
|---|---|---|---|
| Home tiles | ![](media/GYM-235-top50/home-tiles-phone.png) | ![](media/GYM-235-top50/home-tiles-tablet.png) | ![](media/GYM-235-top50/home-tiles-desktop.png) |
| Exercise list | ![](media/GYM-235-top50/exercise-list-phone.png) | ![](media/GYM-235-top50/exercise-list-tablet.png) | ![](media/GYM-235-top50/exercise-list-desktop.png) |
| 3D player | ![](media/GYM-235-top50/player-phone.png) | ![](media/GYM-235-top50/player-tablet.png) | ![](media/GYM-235-top50/player-desktop.png) |

Before: the tiles showed only their names, the list rows had no pictures, and the 3D panel was the dashed stand-in box (still shown for exercises without a model).

## Recording
[media/GYM-235-top50/phone-walkthrough.mp4](media/GYM-235-top50/phone-walkthrough.mp4): Home tiles, Legs, the list with pictures, Barbell Full Squat playing, then Side, half speed, Back and Pause.

## How the pieces work
- **Choosing (GYM-235):** `gymbro/scripts/make-top50.py` holds the ranked list per group and builds `top50.json` from the library (name and group from the app's exercise index, muscles, equipment and clip length from `build/meta/<slug>.json`). It also copies each model to `gymbro/assets/models/<slug>.glb` and writes `gymbro/src/exercises/assets.ts`, the static requires Metro needs.
- **Group pictures (GYM-236):** `gymbro/scripts/make-group-pictures.py` draws the nine SVGs in `gymbro/assets/groups/` from simple rounded shapes (nothing traced or copied). They are decoration: the tile's name stays its accessible name.
- **Still pictures (GYM-237):** `gymbro/scripts/render-thumbs.py` opens `gymbro/scripts/thumbs/render.html` in headless Chrome, poses each model with three.js at the moment its main muscles work hardest, draws it from three quarters on the row colour (#121212), crops to the body and props and saves a 256 px WebP (2 to 4 KB each, 112 KB for all 50). A few use another angle where a machine or cable tower hid the body (`STILL_VIEW` in make-top50.py). It also writes `gymbro/src/data/top50-frames.json`: the box around the whole movement and the Front, Side and Back angles.
- **Camera angles:** the library's own camera presets are not always named for what they show (its "Side" for the cable pushdown faces the chest), so Front, Side and Back are worked out from the body: the hips give right and left, pelvis to neck gives up, and Front looks at the chest. Lying face up, Front looks from the feet; lying face down, from the head. The camera stays still while the clip plays, as close as it can be with the whole movement in view.
- **3D player (GYM-238):** `gymbro/src/workout/model-player.tsx` (loaded only when a model is opened, so the 1.1 MB three.js chunk is not in the first download) loads the glb with three.js's GLTFLoader (on the web from the bundle's address; on phones fiber's loader reads the bundled file through expo-asset and expo-file-system), plays the clip with an AnimationMixer and draws through @react-three/fiber (a canvas on the web, expo-gl on phones). It shows the still picture with "Loading the 3D animation" while loading, and an error box with Try again if the model cannot load or WebGL is missing. Low power: it draws only while playing, on screen (IntersectionObserver on the web), on the focused screen and with the app in the foreground; paused it draws once per change; the pixel ratio is capped at 1.5. A wall prop (standing calf raise) is drawn see-through so Front shows the body.
- The model sends its time about twice a second, so the time shown ("playing at 0:02 of 0:05") and the suggestion box moment follow the animation; a How to do it time stamp jumps it.
- **Models are bundled for now (only the 50, about 70 MB).** That is over the 50 MB install budget in CLAUDE.md, which is fine for testing but not for release. Later they move to server storage (Supabase Storage and CDN) with download ahead of time for offline use (Ryan's plan); only the `source` passed to the player changes then, and `metro.config.js` can drop the .glb line.

## How it was tested
- `node --test src/exercises/top50.test.ts`: 6 tests, 6 passed (50 different slugs, library names and groups, a model, copy, picture, meta and frame for each, ranks, muscles).
- `scripts/check-top50.py` (new) on a test build: phone, all 50: 757 checks, 0 failed, 50 of 50 passed. Tablet, 10 spread over the list: 159 checks, 0 failed. Desktop, the same 10: 159 checks, 0 failed. Per exercise: the row is at its rank, the row and header pictures load, the player loads, the canvas is not blank, Play moves the frame, Pause stops it, Side turns the view, no console errors. Nine tile pictures checked once per run.
- `npx tsc --noEmit` clean; `npx eslint . --max-warnings 0` clean.
- `check-home.py phone 1`: 177 checks, 0 failed. `check-pick.py phone 1`: 85 checks, 0 failed. `check-workout.py phone 1`: 197 checks, 0 failed. `check-shell.py phone 1`: 402 checks, 0 failed.
- `check-sync.py 3 --bundle` on a fresh switch-off export: 673 checks, 117 unit tests passed, bundle checked, 0 failed.
- `scripts/release/release-check.sh`: passed (61 files scanned, 0 hits).
- Not checked here: phones through Expo Go (no device in this environment). GYM-238.1 asks for it on Ryan's Pixel.

## Bundle size (release web export, client)
| | Before | After |
|---|---|---|
| JavaScript, all chunks | 2.47 MB | 3.62 MB |
| First download (entry chunk) | 1.13 MB | 1.13 MB (unchanged) |
| Shared chunk | 0.83 MB | 0.89 MB |
| 3D player chunk (only on an exercise with a model) | none | 1.10 MB (0.27 MB gzipped) |
| Models (.glb) | none | 72.5 MB |
| Still pictures (.webp) | none | 0.11 MB |
| Whole client folder | 3.1 MB | 76.9 MB |

## Code diff in plain words
New data and scripts for the top 50, nine SVG pictures, 50 WebP pictures and 50 models; the group tiles show a picture; list rows and the exercise page header show the still picture and the list sorts the top 50 first; the model box plays the real model through a new lazy-loaded player and keeps the stand-in for the rest; check-workout reads the shared `model-status` line so it works with either; check-pick expects a newly starred row among the starred rows rather than always first (starred rows keep the top 50 order among themselves).

## Files touched
- `gymbro/package.json`, `package-lock.json`: expo-gl ~58.0.4, three ^0.187.0, @react-three/fiber ^9.8.2 (installed with `npx expo install`; the Expo version service was blocked by the network, so it ran with `EXPO_OFFLINE=1`, which uses the versions bundled with the SDK).
- `gymbro/metro.config.js` (new): .glb as an asset.
- `gymbro/src/data/top50.json`, `top50-frames.json`; `gymbro/src/exercises/top50.ts`, `assets.ts`, `scene.ts`, `top50.test.ts`; `gymbro/src/types/three.d.ts`, `assets.d.ts`.
- `gymbro/src/home/group-pictures.ts`, `muscle-groups.tsx`; `gymbro/assets/groups/*.svg`.
- `gymbro/src/pick/exercise-step.tsx`; `gymbro/assets/exercises/*.webp`.
- `gymbro/src/workout/model-player.tsx` (new), `model-box.tsx`, `workout-screen.tsx`; `gymbro/assets/models/*.glb`.
- `gymbro/scripts/make-top50.py`, `make-group-pictures.py`, `render-thumbs.py`, `thumbs/render.html`, `check-top50.py` (new); `check-workout.py`, `check-pick.py` (updated).
- `frontend-tickets.md` (GYM-235 to GYM-239), `docs/plans/top50.md`.

## GYM-239 review of the 50 (branch dec9-batch)
Five research reviewers looked at every one of the 50 (name, movement frame by frame, muscles with cited sources, group, still picture, framing) and one tester ran the app and its speed. The reviews are in `docs/reviews/top50/<slug>.md` and the app test in `docs/reviews/top50/APP-TEST.md` (the frame pictures they cite stayed outside the repo).

**Result: 34 OK, 16 fixed.**
- OK as they were (34): bench press, incline and flat dumbbell press, push-up, dumbbell fly, lat pulldown, seated cable row, bent-over row, hyperextension, both shoulder presses, lateral, front and rear delt raises, face pull, biceps, hammer and preacher curls, overhead triceps extension, Romanian deadlift, Bulgarian split squat, goblet squat, lunge, leg press, leg extension, leg curl, calf raise, glute bridge, step-up, hip abduction, plank, crunch, side plank, lying leg raise. A few had optional notes (Side view plates on the row and press, closer framing on the face pull, still time on the lunge, muscle tweaks), and those that were cheap were taken with the fixes below.
- Models rebuilt (7): pull-up, chin-up and hanging knee raise (hands were open with the bar through the palm; a gripping planted hand now keeps its fist in `src/athlete.js`), lever T-bar row (machine built wrong; new platform machine in `src/gear/tbar-platform.js`, plates at the front, one beam between the legs), Russian twist (side bend instead of a twist, uneven sides, hands came apart; now pure rotation, even sides, hands clasped, still at 1.45 s), skull crusher (upper arms drifted back; now still and vertical, bar stops over the forehead), cable crossover (split stance in front of the pulleys, forward lean, arms sweep from high and wide to the lower chest).
- Framing (5): deadlift, full squat (also a new still from the front at the bottom, 3.0 s), hip thrust, cable kickback and cable pushdown. The frame box is now built from the body and what it moves (towers and racks count only near them), and any part that hides at least 12 percent of the body from an angle is drawn see-through (player and still). Hanging knee raise and chin-up Side views get the see-through upright too.
- Still pictures (3): bench dip at the bottom (2.75 s), ez-bar curl from the front, one-arm row from the side.
- Data (1): lever chest press lists front shoulders and triceps as main muscles (with hyperextension hamstrings, leg press glutes and glute bridge side glutes from the optional notes). The pulldown shows as "Lat Pulldown" (slug and old name kept).
- App and speed test: all 50 pass at phone, tablet and desktop; the player frees its models and WebGL contexts, pauses off screen and in a hidden tab, the picture list scrolls at 60 fps, and the first page is 44 KB of JavaScript bigger. No app change was needed.

**Merging.** `dec9-batch` from `top50-exercises` (e411b99) merges, in order, top50-fix-view (97b2da2), top50-fix-tbar (a86ab39), top50-fix-grip (d773668), top50-fix-move (646119c) and overnight-dec9 (049939e: sign-in web back button, e2e tests, storage stand-in). Each model branch's models and sources were kept; stills and frames for the seven rebuilt models were then re-rendered with `render-thumbs.py` so stills, frame boxes and see-through lists match the new models.

**Checks on the merged branch (fresh switch-off test export):** `top50.test.ts` 6 of 6; check-top50 phone all 50: 757 checks, 0 failed; tablet and desktop 10 each: 159 checks, 0 failed; tsc and eslint clean; check-sync 3 --bundle: 673 checks, 117 unit tests, bundle checked, 0 failed; check-auth-server: 31 checks, 23 unit tests, 0 failed; check-sign-in phone 182, tablet 183, desktop 183, 0 failed; check-home 177, check-pick 85, check-workout 197, check-shell 402, all 0 failed at phone; release-check.sh passed (61 files scanned, 0 hits).

**Left from the review:** the other standing T-bar rows still use the old machine; in the T-bar Front view the plates hide the face at the top of the pull; the `src/athlete.js` fix reaches other bar exercises only when their models are re-exported (re-export all pull-up bar models); Russian twist could list hip flexors as helpers; going back from an exercise page lands on Pick step 1, not the list (older behaviour, Ryan to decide).

## Not done / follow-ups
- Phones through Expo Go not tried here (GYM-238.1).
- three.js has no TypeScript types without `@types/three`, which is not an approved package; `src/types/three.d.ts` types it loosely for now. Approving `@types/three` (a dev package) would let the player be fully typed.
- @react-three/fiber prints a deprecation note about THREE.Clock with three 0.187 (a console warning, not an error).
- The player does not light up the working muscles yet: the library's activation curves are in `build/meta/<slug>.json` and could tint the body later.
- Some models are small in the frame because a tall cable tower or rack is part of the movement box (lat pulldown, cable kickback, hip thrust in a rack). GYM-239 can flag any that need a closer framing.
- The bundled models (70 MB) must move to server storage before release.
- For GYM-239: the library puts Romanian deadlift under Legs and the deadlift under Glutes; the top 50 keep the library's groups.

## How to undo
Revert the GYM-235 to GYM-238 commits on branch `top50-exercises`, then run `npm ci` in gymbro to drop the three packages.
