# GYM-251 Coach and Stats open as a sheet over your workout

Branch `flow-sheets`, from origin/main f03d88f. Asked for by Ryan on 2026-12-09 (flow and design batch, item 6 of the 2026-11-30 flow review).

## What changed
- During a workout in progress, "Ask the coach about this exercise" and "All your stats" on the Exercise page open the AI coach or Stats as a sheet over the page. The address stays /workout.
- The Exercise page stays mounted under the sheet, so Close returns exactly to it: scroll position, open set and checked sets are kept (checked by the script). The rest timer from GYM-250 is kept the same way, since nothing on the page unmounts.
- The sheet has its own header ("AI coach" or "Your stats") and a Close button named "Close (name) and go back to your set". Escape and the phone back button close it too.
- Phone: the sheet fills the screen over the bottom bar. Tablet: a 480 wide side sheet at the right. Desktop: 560 wide. The frame behind is dimmed and dead (GYM-130), covered the frame's one way: `useCoverFrame` from src/shell/frame-cover.tsx. The coach and Stats use their phone layout inside the sheet.
- The coach sheet starts the message box with "About (exercise name): " (GYM-133), as before. The Stats sheet starts Show for on the exercise on the page when the workout shown has it.
- Any button in the sheet that goes to another screen (Go Pro, Start workout) closes the sheet first; the sheet also closes whenever the Exercise page loses focus, so it never stays over another screen.
- Outside a workout both buttons open the AI coach and Stats screens exactly as before. The bottom bar AI coach button and menu lines are unchanged.

## Files changed (for the integrator)
- gymbro/src/workout/workout-sheet.tsx (new): the sheet.
- gymbro/src/workout/workout-screen.tsx: only the two entry points (`onAskCoach`, `onAllStats`), the `sheet` state and one line rendering `<WorkoutSheet>` after `<StandardPanel>`. GYM-250 and GYM-253 also edit this file; my hunks are small and separate.
- gymbro/src/coach/actions.ts: `openCoach` split into `prepareCoach` (fills the box, no navigation) plus `open`. Behaviour of `openCoach` unchanged.
- gymbro/src/coach/coach-screen.tsx: optional `inSheet` prop (phone layout). Default unchanged.
- gymbro/src/stats/stats-screen.tsx: optional `inSheet`, `focusExercise`, `onLeave` props (phone layout, no page title, never the after-Finish view, no test button). Default unchanged.
- gymbro/src/constants/theme.ts: `layout.sideSheetWidth` 480 and `layout.sideSheetWidthDesktop` 560.
- gymbro/scripts/check-flow-sheets.py (new); gymbro/scripts/check-workout.py and check-joining.py: the in-workout Ask the coach step now expects the sheet.
- frontend-tickets.md: new section GYM-251 at the end.

## Checks
- tsc and eslint: clean. check-sync.py 3 --bundle on a fresh switch-off export: 699 checks, 0 failed.
- check-flow-sheets.py phone, tablet, desktop (commit e596531): every sheet check passed (67, 63, 63 checks). The only failures were 4 per size in its own "outside a workout" step, a test setup bug (a reload lost the picks). That step is rewritten in the WIP commit but has not been re-run.
- Not run (stopped by the handover): the re-run of check-flow-sheets.py, check-workout.py, check-joining.py, check-stats.py and check-coach.py (the first two were edited to expect the sheet), check-shell.py and release-check.sh.

## Proof
docs/changes/GYM-251-flow-sheets/before/ (Ask the coach left the workout for /ai-coach; no Stats before shot was captured) and after/ (sheet open and the page after Close), at 390x844, 820x1180 and 1440x900.

## Left, and for Ryan
- Left for the next builder: run the checks listed as not run above and fix anything they find.
- GYM-130 says a pop-up on tablet and desktop is centered. This item allowed a side sheet, so Coach and Stats use a right side sheet there (the set stays visible at the left, dimmed). Ryan: keep the side sheet, or centre it like the other sheets?
- Only the two Exercise page buttons open the sheet. The bottom bar AI coach button and the menu lines still go to the full screens during a workout (they are navigation, and the Resume bar brings the person back). Ryan: should those open the sheet too while on the Exercise page?
- Tapping the dimmed area beside the side sheet does nothing, as GYM-130's open point drafts.
