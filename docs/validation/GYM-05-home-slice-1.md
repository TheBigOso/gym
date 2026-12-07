# Validation: GYM-05 Home slice 1

**Verdict: FAIL** (two blocking layout problems, four real behaviour problems, several small ones)

Validated on branch gym-05-home-frame (commit 018b0ec) with a test build served on port 8084, driven with my own Playwright scripts (Chrome, no sandbox).

## What I checked
- `npx tsc --noEmit` and `npx eslint . --max-warnings 0`: both clean.
- `scripts/check-shell.py tablet 1` against the server on 8082 (it serves the same dist folder, which I had just rebuilt with the test build): 394 checks, 0 failed.
- Layout at 390x844, 360x740, 820x1180, 1024x768, 1440x900, plus a sweep of widths 320 to 1180: no sideways scroll at any width, tiles per row (2 below 600, 3 from 600), last tiles not hidden by the Next bar when scrolled to the end (phone: last tile bottom 589, bar top 629; 360: 485 / 525), tap targets (all Home controls 44 px or more).
- Wording against the wire diagram and mockup: goal tag, Change, Build today's workout, the helper line, Add exercises first? text, Resume my workout / Stop it and pick new exercises / Cancel match the mockup.
- Buttons: Change, Start workout, Add exercises, Start now, Cancel, Resume workout, Stop workout, Clear, Next, Resume my workout, Stop it and pick new exercises, Cancel on the resume-or-stop question all go where the wire diagram says. Star does not select or open; selecting a tile does not move it; starring reorders; selection survives going to Pick exercises and back.
- Start workout: hidden with no picks; shown with picks; the question names only groups with no picks ("Legs and Glutes", "them"/"it").
- Keyboard: Tab order, Space on tiles and stars, Enter on buttons and stars, focus ring (Chrome default white/blue outline, visible).
- Long goal text (edited into the tag in the page): tag wraps inside the card, Change stays at 44 px high and inside the card at 360 and 1024.
- Resize across 600 and 1024 with picks selected: selection, stars and counts survive.
- Other screens /pick-exercises, /workout, /workout-settings, /stats, /social, /sign-in load with no console errors; Home underneath is inert.

## Problems

### Blocking
1. **Tablet layout is broken from 600 to about 700 wide.** Tiles shrink to 32 px and the names break one letter per line. See: 600x900. Cause: the three-column tile area gets only about 100 px next to the 320 px Today card and the 88 px rail. Tablet width 600 is the lowest tablet size, so this is a normal iPad mini portrait range.
2. **Names break mid word on tablets up to about 820 wide, and on small desktops.** See: 820x1180 ("Shoulder / s", "Stretchin / g"); also 740 to 820 wide, and 1040x900 (Stretching) where the tile is 106 px wide. The 1024x768 and 1440x900 sizes are fine. Fix by stacking the Today card above the tiles until the tile area is wide enough, or by shrinking or not breaking the name.

### Real problems
3. **Pressing Enter on a tile does nothing.** Focus a tile, press Enter: selection does not change (the key handler and the Pressable both fire, so it toggles twice). Space works. The code comment says Enter toggles.
4. **"Add exercises first?" can name no group.** Select Legs and Glutes with picks in Chest, press Start workout, then unselect Legs and Glutes while the question is open: it reads "You selected . Add exercises for it before you start?" and Start now still works. It should close or update.
5. **"Workout stopped. Your checked sets are saved." stays after the next start.** Stop workout, press Start workout, go back to Home: the card says "Workout in progress" with the old "Workout stopped" line under it. Also the message claims sets are saved, which is not true yet (stand-in, GYM-92).
6. **The question is lost when the window crosses 600 or 1024 wide** (Today card is remounted, local state resets). Selection is kept, but the question vanishes with no notice. Small to medium.
7. **Cardio or Stretching only:** the wire diagram says the question is skipped and a short line says Cardio and Stretching are coming soon. The build shows "Add exercises first?" naming Cardio. See: `?picked=Chest:2&selected=Cardio`, Start workout.
8. **With picks, the card still says "Build today's workout".** The wire diagram says "Your workout today", the groups and the exercise count, with Start workout. See: `?picked=Chest:2,Back:1`.

### Small
9. Focus is lost to the page body when Start workout is pressed (question opens), when Cancel is pressed, and presumably after Add exercises; a keyboard user has to Tab from the top again. Move focus to the question heading and back to Start workout.
10. A tile focused by keyboard can sit behind the Next bar (Tab to Core on a phone: tile is mostly covered). Needs scroll padding for the bar.
11. On a computer and tablet the Today card controls (Change, Start workout) come after all 18 tile and star stops in Tab order, because the card is after the tiles in the page.
12. Mockup buttons carry icons (play on Start workout, Resume workout and Start now; plus on Add exercises; close on Stop workout, Stop it and Clear; check on the picked count; arrow on Next). The build has text only.
13. Next with no group selected still opens Pick exercises (count reads "0 muscle groups picked"). Not covered by the wire diagram; flag for a decision.
14. Goal tag is a plain View; a very long goal wraps to three lines at 360. Fine, but the tag text is not truncated.
15. Side menu items on a computer (main-*, line-*) are 40 px high, below 44. This is the app frame from earlier tickets, not this slice.
16. The page for `/pick-exercises`, `/workout` still shows Home content in the markup (inert, hidden); not a fault, noted only because testIDs repeat.

## Not checked
- A real phone, iPhone, screen reader. Touch gestures (only mouse and keyboard used). Pro plan (`plan=pro`) was not visually compared because Home does not change with it.
