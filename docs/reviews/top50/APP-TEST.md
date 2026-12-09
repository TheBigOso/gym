# GYM-239 app and performance test of the top 50 build

**Branch:** `top50-exercises` at e411b99 (worktree w8) · **Date:** 2026-12-09 · **Build:** fresh test export (`EXPO_PUBLIC_TEST_BUILD=1 npx expo export -p web --clear`), served on port 8300
**Browser:** headless Chrome through Playwright, software WebGL (SwiftShader) on a 2 CPU machine. Read the frame numbers as a worst case: SwiftShader draws on the CPU, a phone draws on its GPU.
**Test script:** `/home/claude/wt/top50-reviews/perf-test.py` (parts: load, fps, leak, pause, switch, scroll, firstload). Raw results: `app-test-results.json` next to this file.

## Verdict
All 50 work at phone, tablet and desktop. The player frees its models and WebGL contexts, pauses off screen, in a hidden tab and on leaving, survives fast angle and speed taps, and the picture list scrolls at 60 fps. The first page (Home, no model) loads no three.js or model and is 44 KB of JavaScript bigger than before. No app problem was found that needed a code change, so there are no new commits.

## 1. check-top50, all 50 at every size

| Size | Exercises passed | Checks | Failed | Smallest share of canvas drawn |
|---|---|---|---|---|
| Phone 390x844 | 50 of 50 | 757 | 0 | cable kneeling glute kickback 0.020 |
| Tablet 1024x768 | 50 of 50 | 757 | 0 | cable kneeling glute kickback 0.016 |
| Desktop 1440x900 | 50 of 50 | 757 | 0 | cable kneeling glute kickback 0.013 |

Each exercise: row at its rank, row and header pictures load, player loads without error, canvas not blank, Play moves the frame, Pause stops it, Side turns the view, no console errors. Phone run took 6 minutes.

## 2. Smoothness

### Time to first 3D frame and frames per second while playing
Clock starts at the How to do it tap and stops at the first WebGL draw. Frames: requestAnimationFrame timing over 10 s while playing, CPU throttled 4x (a phone stand-in). "Dropped" counts missed 60 Hz frames in those 10 s. Ten models spread over the model sizes (1.3 to 2.1 MB).

| Model | Size | Model KB | glb download ms | First frame ms | fps | p95 frame ms | Longest frame ms | Dropped in 10 s |
|---|---|---|---|---|---|---|---|---|
| side-plank | phone | 2053 | 42 | 913 | 42.4 | 33.4 | 117 | 176 |
| front-plank | phone | 1589 | 22 | 753 | 52.6 | 33.3 | 117 | 74 |
| barbell-full-squat | phone | 1427 | 22 | 787 | 48.0 | 33.4 | 100 | 120 |
| sled-45-degrees-leg-press | phone | 1411 | 12 | 773 | 46.6 | 33.4 | 67 | 134 |
| barbell-bent-over-wide-grip-row | phone | 1396 | 11 | 732 | 49.6 | 33.4 | 83 | 104 |
| dumbbell-fly | phone | 1367 | 17 | 755 | 43.9 | 33.4 | 67 | 162 |
| hyperextension | phone | 1362 | 9 | 659 | 53.3 | 33.3 | 150 | 67 |
| dumbbell-hammer-curl | phone | 1355 | 10 | 848 | 47.8 | 33.4 | 100 | 122 |
| cable-low-seated-row | phone | 1348 | 21 | 736 | 50.3 | 33.4 | 67 | 97 |
| crunch | phone | 1322 | 17 | 818 | 46.2 | 33.4 | 100 | 138 |
| side-plank | tablet | 2053 | 34 | 877 | 43.4 | 33.4 | 83 | 167 |
| front-plank | tablet | 1589 | 12 | 769 | 47.9 | 33.4 | 67 | 121 |
| barbell-full-squat | tablet | 1427 | 23 | 819 | 45.1 | 33.4 | 67 | 149 |
| side-plank | desktop | 2053 | 58 | 967 | 36.5 | 50.0 | 150 | 235 |
| front-plank | desktop | 1589 | 19 | 1022 | 42.1 | 33.4 | 50 | 179 |
| barbell-full-squat | desktop | 1427 | 11 | 790 | 39.1 | 33.4 | 100 | 209 |

Phone at 4x throttle: first frame median 764 ms (659 to 913), 47.9 fps median (42.4 to 53.3). Without throttle (side-plank, barbell-full-squat, crunch): first frame 453 to 543 ms, 58.9 to 59.5 fps, longest frame 33 ms. A CPU profile while playing at 4x shows about 84 percent of the main thread in native code (SwiftShader drawing and compositing) and only a few percent in app or three.js JavaScript, so the missed frames come from software drawing on this machine, not from the app. The bigger desktop canvas costs more for the same reason. The glb download is from a local server; on a phone network 1.3 to 2.1 MB takes longer, which the still picture with "Loading the 3D animation" covers.

### Leak check: 20 exercises opened and left in a row (phone, no reload)
Open each Legs exercise from the list, play 1.2 s, go back, repeat (one warm up first so the 1.1 MB player code is in the baseline). Heap after a forced garbage collection; counts from a heap snapshot.

| | JS heap MB | Canvases held | WebGL2 contexts held | Heap snapshot MB | Live (not lost) WebGL contexts after leaving |
|---|---|---|---|---|---|
| Baseline (after 1 open) | 17.2 | 8 | 4 | 26.5 | 0 |
| After 10 more | 20.3 | 8 | 4 | 29.8 | 0 |
| After 20 more | 20.5 | 8 | 4 | 29.9 | 0 |

21 WebGL contexts were made and every one was lost (freed) on leaving; canvases and contexts in memory stay flat, and the heap is flat from 10 to 20 (the first 3 MB is router and React state that does not keep growing). No leak. Note for anyone repeating this: Playwright element handles that are not disposed keep the old screen and its canvas alive and look exactly like a leak (the first run showed one extra context per open, traced to "DevTools console" handles); the script now disposes them.

### Pausing (GL draw calls per second, barbell full squat)

| | Phone | Desktop |
|---|---|---|
| Paused, on screen | 0 | 0 |
| Playing | 1008 | 1053 |
| Scrolled off screen (player 400 px above the top) | 0, state paused | 0, state paused |
| Back on screen | 1053 | 1053 |
| Tab hidden (visibilitychange) | 0, state paused | 0, state paused |
| Tab visible again | 1062, state playing | 1062, state playing |
| After leaving the exercise page | 0 | 0 |

### Fast angle and speed switching
20 taps in a row while playing (Side, 0.5x, Back, 1x, Front, four times), CPU 4x: no errors, 6 long tasks, longest 70 ms (about 18 ms unthrottled), one WebGL context throughout, final status correct ("Front view, normal speed, playing"). The 595 ms per tap is Playwright's own click overhead at 4x throttle.

### Scrolling the exercise list with pictures (wheel, 4 s, CPU 4x)

| List | Size | fps | p95 frame ms | Dropped frames | Pictures loaded |
|---|---|---|---|---|---|
| Legs | phone | 58.5 | 16.8 | 6 | 9 of 9 |
| Back | phone | 60.0 | 16.7 | 0 | 8 of 8 |
| Legs | desktop | 60.0 | 16.8 | 0 | 9 of 9 |
| Back | desktop | 60.0 | 16.7 | 0 | 8 of 8 |

### First page load (Home, no model), phone, cache off, median of 3
Baseline is the commit before the top 50 work (eb1e025), exported the same way and served on the same port.

| | Before (eb1e025) | After (e411b99) | Change |
|---|---|---|---|
| JavaScript | 1991 KB | 2035 KB | +44 KB (+2 percent): the shared chunk holds the top 50 list, frames and asset table |
| Everything downloaded | 2640 KB | 2703 KB | +63 KB (the nine group pictures are 19 KB) |
| Requests | 23 | 32 | +9 group tile SVGs |
| First contentful paint | 248 ms | 260 to 276 ms | within run to run noise (one cold run 408 ms) |
| Load event | 136 ms | 129 to 144 ms | same |
| three.js player chunk or any .glb requested | no | no | unchanged |

The entry chunk is unchanged (1.13 MB); the 1.1 MB player chunk and the models load only on an exercise with a model.

## 3. Other checks on this build
- `check-workout.py phone 1`: 197 checks, 0 failed. `check-pick.py phone 1`: 85 checks, 0 failed.
- `npx tsc --noEmit` clean. `npx eslint . --max-warnings 0` clean.

## Problems
None in the app needing a fix. Worth knowing:
1. Frame rate at 4x CPU throttle with software WebGL is 42 to 53 fps on a phone canvas and 37 to 42 on a desktop canvas; unthrottled it is 59. This machine has no GPU, so the real phone number needs Ryan's Pixel (GYM-238.1).
2. The first page carries 44 KB more JavaScript (the top 50 data) and 9 more small requests (tile pictures). Small; could move the camera frames JSON into the lazy player chunk later if the first download ever matters.
3. Smallest bodies in frame (share of the canvas drawn on desktop): cable kneeling glute kickback 0.013, cable standing face pull 0.023, cable pushdown 0.025, hyperextension 0.030. They pass, but are the ones to reframe if any look small (the cable tower is in the movement box).
4. Seen while testing, not from this branch: going back from an exercise page opened with How to do it lands on Pick exercises step 1 (muscle groups and saved workouts), not the exercise list it came from, although the address still says step=exercises (`pick-screen.tsx` resets the step on leaving, on purpose per its comment). Older behaviour; up to Ryan whether back should return to the list.

## Fixes
None made: no commits on `top50-exercises` from this pass. The test script fix (disposing Playwright element handles) is in `perf-test.py`, outside the app.
