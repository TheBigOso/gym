# GYM-05 Home: small fixes from the validation findings

**Ticket:** GYM-05 Home endless scroll · **Skill lane:** `skill:expo-app` · **Branch / PR:** `gym-05-home-fixes`
**Date:** 2026-12-07

## What changed
Five of the low findings from the Home validation runs, fixed:
- **Escape** in the search box empties it and closes the results.
- **Leaving Home empties the search box**, so coming back shows the normal Home (before, the old text and results were still there).
- **Clear** puts the cursor back in the search box.
- **The Home title no longer wraps** in windows 600 to 609 wide: the search box in the top bar gives way instead (the title was "Hom/e" before).
- **The results list fits a short window** on tablet and computer: it is never taller than the window, so its last rows can be reached by scrolling the list (before, about 26 px were cut off in a 500 tall window).

Nothing else changed. No new screens.

## Left as it is (still low, still in the earlier notes)
- Enter in the search box does nothing, and clicking outside does not close the results.
- Exercises match only at the start of a word, groups match inside a word ("hest" finds Chest).
- Long exercise names are cut at two lines on Home.
- With the "workout in progress" question open, the taller Next bar covers the Pro ends card.
- Tab order on computer, focus after some buttons, missing button icons, Next with no group picked still opens Pick exercises.
- "Not done in N days" starts at 8 days (the wire diagram says "not done in the last 7 days"; say if it should start at 7).

## How it was checked
- `scripts/check-home.py` at phone, narrow phone, tablet and computer, 3 runs each: 451 checks at phone and narrow, 456 at tablet and computer, 0 failed. New checks: Escape, Clear puts the cursor back, the box is empty after leaving Home and coming back, the title does not wrap at 600, 605, 609 and 700, the results list fits a 500 tall window.
- `scripts/check-shell.py` (the app frame) at phone, tablet and computer, because the top bar title style changed: 400, 394 and 320 checks, 0 failed.
- Lint and the type check are clean.
- Separate validation: see `docs/validation/GYM-05-home-fixes.md`.

## Found by the separate validation (PASS), not changed
- Opening the Menu (or the Profile button) with text typed in the search box empties it, because the Menu is its own screen and Home loses focus. It follows "leaving Home empties the box". Say if the text should be kept for the Menu.
- Escape only works while the cursor is in the search box, not when focus is on Clear or a result.
- On a 320 or 340 wide phone, a few titles beside a Back link (Workout settings, Progress photos, Developer panel) take two lines. That is the existing phone design.
- In a window under 500 tall the search box uses the phone layout on the page, which is how it already worked.
