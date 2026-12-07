# Validation: GYM-05 slice 2, Home search box

**Verdict: PASS** (no blocking problems; 6 low or minor problems listed below, none break the wire diagram lines)

Commit checked: 1a8dc1d, branch gym-05-home-search. Own copy at /tmp/val-gymbro, test build, served on port 8084. Chrome via Playwright at 390x844, 360x740, 1024x768, 1440x900, plus a width sweep from 320 to 1200 (every 40 px) and short windows (1024x500, 1440x500, 390x500, 700x420). No app code was edited.

## Problems found

1. **Low. Title "Home" wraps to two lines ("Hom" / "e") at widths 600 to 609.** Steps: open Home at 600x800, type anything or nothing (the box is always in the top bar). The 420 px box leaves about 52 px for the title next to the 88 px rail. At 610 and wider the title is one line. Tablet size starts at 600, so this is the first tablet widths only.
2. **Low. Results panel is cut off at the bottom in short windows.** Steps: 1024x500 or 1440x500, type "chest". The panel is up to 460 px tall starting at y=66, so its bottom edge is at 526, beyond the 500 px window. The panel scrolls inside itself, but the last 26 px (the end of the last row or the "more" line) cannot be reached. Gets worse the shorter the window. Not seen at 768 or 900 high.
3. **Low. Search text stays after leaving Home by the menu.** Steps: phone, type "chest", press Social in the bottom bar, press Home. The box still says "chest", the results are open and the Next bar is hidden. Only a result tap or Clear empties it. The wire diagram does not say either way. Browser Back after a result does empty it (checked).
4. **Low (keyboard). Escape does nothing and clicking outside the box does not close the results** (tablet, desktop; on a phone the panel is in the page). Enter in the box does nothing. Results can be reached by keyboard: Tab goes Clear, first group, then each exercise, and Enter on a result works (group opens Pick exercises, exercise opens Workout). Focus is not sent back to the box after Clear (goes to the page body).
5. **Low (already noted as not fixed from slice 1). On desktop the box is 11 or more Tab stops from the top of the page**, after the side menu items. At tablet it is 7, on phone 2.
6. **Minor. A group result matches inside the word but exercises match only at the start of a word.** Typing "hest" lists the group Chest but no exercises. Typing "est" is the same. Not wrong, just uneven.

## What passed

- Type then Clear: text and results emptied, Next bar returns, at all four sizes.
- Whitespace only: no results, no Clear button, Next bar stays.
- CHEST, cHeSt and "  chest  " give the same results as "chest".
- Punctuation and regex text ( [ * \ .* chest( +? $^ a\ % <script> and quotes: no crash, no console errors; shows "Nothing found" or the right matches (for example "chest(" finds Chest).
- Very long text (2,400 and 3,000 characters): no sideways scroll, no layout break.
- Rapid typing and select-all delete: results follow, no stale results.
- All nine groups (including Cardio and Stretching) are found by name; each opens /pick-exercises with the search box empty afterwards.
- Finding Chest, Back, Cardio and Stretching one after another leaves all four ticked ("4 muscle groups picked"); finding Chest again keeps it ticked, no duplicate, no untick.
- ?workout=1, ?picked=Chest:2 and both together: after a group result and browser Back the workout in progress card or "Chest: 2 exercises" is still there and Shoulders is added.
- Exercise result ("curl") opens /workout; browser Back returns to / with an empty box and a healthy Home. 8 exercises shown with "240 more. Type more of the name to narrow it down."
- Results panel not hidden or clipped at 390, 360, 1024 and 1440 high enough windows, and at every width from 320 to 1200 at 800 high (sampled by element-at-point, 0 covered points). The floating panel lies over the top bar and the page; it does not cover the title or profile button except the title being squeezed in problem 1. No profile button is in the top bar on tablet and desktop (it is in the rail), so there is nothing for the panel to overlap there.
- No sideways scroll at any size, with results open.
- Next bar is hidden only while text (not only spaces) is in the box, on phone, tablet and desktop.
- Phone Home with the "Workout in progress" Today card message: box above the card, results open above it, layout fine.
- Text typed on tablet is kept when the window is resized to phone and the results still show.
- Screen reader labels: box aria-label "Search muscle groups and exercises"; Clear button "Clear search"; results are buttons labelled "Chest, muscle group" and "Chest Dip, exercise"; results area has aria-live polite.
- Console errors and page errors: none at any size.
- Wording rules: no section symbol and no em or en dashes in docs/changes/GYM-05-home-slice-2.md, search-box.tsx, search.ts, check-home.py, or in the 2,871 stand-in exercise names and aliases.

## Not done

- Did not rerun scripts/check-home.py or check-shell.py (the 331 and 400 check counts in the change note were not independently confirmed). Did not play the .webm.
- Tested web only; no native phone.
