# GYM-254 Home hierarchy (branch flow-home)

Asked for by Ryan on 2026-12-09 in the flow and design batch. Ticket: `## GYM-254` at the end of `frontend-tickets.md`.

## What changed

- **Order of importance, every size:** search box (phone), the Today card with the one main action (Start workout, or Resume workout and Stop workout, GYM-92; the Unfinished workout card when one is open, GYM-93), the muscle group tiles with their pictures (GYM-236) and the banner ad straight after them (GYM-42), Recent workouts, Saved workouts, Favorites, then the small Last session glance and the Pro ends card. Before, Favorites came first and there was no Saved workouts on Home.
- **Type:** the Today card heading is now the biggest line on Home (new token `type.hero`, 32). Before it was smaller (21) than the section headings (26). Last session uses `type.heading`, one step under the sections, because it is the glance.
- **Spacing on the 4 point grid:** sections 32 apart, things inside 8 to 24; the Today card padding 24; the room under the content for the Next bar 192 (was 190); the goal tag padding 8 and 4 (was 10 and 4); row text gap 4 (was 2); the Next bar slot 16 from the edges (was 12) to line up with the content.
- **Orange only on tappable things:** the goal tag is white on black (Change stays orange); the Today card frame, the Today message, the Next bar count and the Next bar frame are white and grey; the questions' frames are white. The Last session Go Pro is a plain button so Home has one orange main button at the top (see Ryan's call below). The selected tile look, the tick, stars, links and buttons stay orange.
- **Saved workouts on Home (new):** up to three rows (the AI coach workout first), each with its exercise count and groups, and See all. A row or See all opens the Saved workouts list on Pick exercises (the same place as the menu line), where loading asks first (GYM-125). With nothing saved, one line says how to save one.
- **Brand new person:** with no history, one "Your first workout" card with the three steps in order replaces the empty Recent workouts, Favorites and Last session. Its last line keeps the `recent-empty` test id that `scripts/e2e/check-e2e.py` looks for. Favorites and Saved workouts still show if the person has starred or saved something.
- **Tablet and computer use the width:** from 640 wide (content) the Today card puts its buttons beside its words, the tiles take up to five a row (were three) and the lists sit in two columns (Recent workouts left; Saved, Favorites and Last session right). From 1100 wide (the computer) Recent workouts sits beside the tiles and Saved workouts, Favorites and Last session share one row under them. Before, the computer had the Today card at the top right and long lists under the tiles.
- Every test id, link and behavior kept: Start workout and the Add exercises first question, Resume, Stop workout, the Next question, Change, tiles, stars, search, Favorites and Recent rows, All history, See stats, Go Pro, Remove ads, Keep Pro, Unfinished workout.

## Files changed

- `gymbro/src/app/(main)/(home)/index.tsx` (layout)
- `gymbro/src/home/today-card.tsx` (hero heading, wide row layout, no orange on the tag, frame and message)
- `gymbro/src/home/exercise-lists.tsx` (new `SavedOnHome`, row spacing)
- `gymbro/src/home/welcome-card.tsx` (new)
- `gymbro/src/home/last-session.tsx` (smaller heading, plain Go Pro button)
- `gymbro/src/home/next-bar.tsx` (white count, grey frame; also shown on Pick exercises, so its bar changes the same way)
- `gymbro/src/constants/theme.ts` (new tokens `type.hero` and `colors.surfaceFloating`)
- `gymbro/scripts/check-home.py` (five tiles a row on tablet and computer, the first workout card, Saved workouts on Home, order, colour checks)
- `frontend-tickets.md` (GYM-254)
- `docs/changes/GYM-254-home.md` and `docs/changes/GYM-254-home/` (proof)

## Proof

`docs/changes/GYM-254-home/before/` and `docs/changes/GYM-254-home/after/`: phone 390x844, tablet 820x1180, desktop 1440x900, each in three states: `start` (picks made, Start workout showing, Pro), `workout` (a workout in progress), `new` (brand new person, nothing saved). `-full` files show the whole scroll.

## Checks

- `npx tsc --noEmit` and `npx eslint . --max-warnings 0`: clean.
- `scripts/check-home.py` (updated) at phone, tablet and desktop, 1 rep each, on a test build: 192, 197 and 197 checks, 0 failed.

## What is left (stopped early on 2026-12-09, handover)

- After the check run, one fix went in: on tablet a brand new person's first workout card now takes the full width (it sat in half the width with nothing beside it; see `after/after-tablet-new-full.png`, taken before the fix). Not re-exported or re-checked yet.
- Not run yet: `check-sync.py 3 --bundle` on a fresh switch-off export, `check-pick.py` (the Next bar change shows there too), `check-shell.py phone 1`, `release-check.sh`.
- Retake the `after/*-tablet-new*` screenshots once rebuilt.

## For Ryan

- **Go Pro on Last session** is now a plain button, not orange, so Home has a single orange main button. Say if you want it orange again.
- **Saved workouts on Home** open the Saved workouts list on Pick exercises. When the saved workout detail screen (GYM-249) lands, a row should open that screen instead; it is one line in `SavedOnHome`.
- **Recent workouts** still lists every line it is given (6 in the stand-in; up to 30 from the server). A cap (for example 5 with All history) would keep Home shorter; not done, because nobody has decided it.
- The Next bar on Pick exercises gets the same white count and grey frame, since it is the same bar.
