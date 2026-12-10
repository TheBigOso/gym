# GYM-250 Set logger stays in view, and section chips (WIP, stopped 2026-12-09)

Branch `flow-logger` from origin/main f03d88f. Stopped early: Ryan handed the project over before the browser checks ran.

## What changed (code done, not browser checked)
- Phone: a pinned logger (new `gymbro/src/workout/log-bar.tsx`) sits at the bottom of the Workout page, above the bottom bar, while the Sets and reps card is mostly out of view: up next set with weight and reps (tap opens that set in Sets and reps), Log set, Next. Hidden when the card is in view, on a viewed exercise, and Next is left out on the last exercise. The floating Finish moves up above it.
- Tablet and computer: two columns. The exercise scrolls on the left; the logger column on the right (Start card, Sets and reps, Today's exercises, Save for offline) scrolls on its own and stays in view. No pinned bar.
- Section chips sit under the title and stay pinned (stickyHeaderIndices), in the GYM-48 order and labels: Log sets, How to, Videos, Why it works, Comments, Your stats, Easier, harder, similar. Jumps land just under the chips; Log sets scrolls the side column on wide screens.
- SetsCard takes an `openRequest` prop so the bar can open a set. New theme tokens: layout.logBarHeight, loggerColumnWidth, loggerColumnWidthDesktop.
- check-workout.py: new section 12b (chip order, pinned chips, bar position, Log set, set line, Next, side column).
- Ticket GYM-250 added at the end of frontend-tickets.md.

## Files changed
gymbro/src/workout/workout-screen.tsx, gymbro/src/workout/log-bar.tsx (new), gymbro/src/workout/sets-card.tsx, gymbro/src/constants/theme.ts, gymbro/scripts/check-workout.py, frontend-tickets.md, docs/changes/GYM-250-logger.md, docs/changes/GYM-250-logger/before-*.png

## Checks
- Passed: tsc, eslint (whole app, 0 warnings), check-sync.py 3 --bundle on a fresh switch-off export (699 checks, 0 failed).
- NOT run (stopped while queued for the shared lock): check-workout.py phone/tablet/desktop with the new 12b, check-joining, check-your-workout, check-top50, check-shell, check-home, release-check.sh, and the after screenshots. Only the before screenshots (390x844, 820x1180, 1440x900, top and scrolled) are in docs/changes/GYM-250-logger/.

## Left to do
- Export, take after screenshots (scratch script was shots.py: pick 3 Chest exercises, step-workout, open-5, Start, screenshot top and scrolled), run the checks above, look at the layout (side column widths 340/400, chips bar spacing) and fix anything off.

## For Ryan
- Rest timer left out: GYM-85 (2026-12-02) removed it, and the brief says earlier ticket decisions win. Say if you want it back in the bar.
- Chip labels follow GYM-48 (longer labels plus Easier, harder, similar), not the shorter list in the item.
- GYM-253 owns Finish; on phone the floating Finish plus the pinned bar take bottom space; folding Finish into the bar may be worth deciding.
