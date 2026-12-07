# GYM-05 Home small fixes: validation

**Verdict: PASS.** All five fixes work as described. No blocking or medium problems. Four low notes below, none caused by this change except the Menu note, which is a side effect worth a decision.

Branch `gym-05-home-fixes`, commit c3f3560. Built a TEST build from a copy at `/tmp/val5-gymbro`, served on port 8087, driven with Playwright and Chrome. No app code was edited. Type check and lint on the changed folders are clean.

## Problems found

1. **Menu on phone and tablet clears typed text (low, side effect of fix 2).** Steps: type "che" on Home, open the Menu (phone or tablet menu button), close it. The box is empty and the results are gone. Cause: the Menu is its own route (`/menu`), so Home loses focus and the cleanup runs. It is consistent with "leaving Home empties the box" and Home underneath was hidden anyway, but a person who opens the Menu and changes their mind loses their text. Same for the Profile button. Decision for Ryan: keep as is, or skip clearing when the Menu opens.
2. **Escape only works with focus in the box (low, not a regression).** With focus on the Clear button or on a result button (after Tab), Escape does nothing and the results stay open. With focus elsewhere (nothing focused) Escape also does nothing. The fix says "in the search box", so this matches, but a keyboard user tabbing into the results cannot close them with Escape.
3. **Phone titles beside a Back link still wrap at 320 and 340 wide (low, existing).** Workout settings (320, 340), Progress photos (320), Developer panel (320) show two lines. This is the phone design in the code ("may wrap", two lines allowed, smaller 18 px size). The Home title never wraps, and no title wraps from 360 up, or at any tablet or computer width. The change note only claims Home at 600 to 609, so this is outside the five fixes, but it conflicts with "never wraps" if that is read as every screen at every width.
4. **Window 500 tall or shorter, at any width, uses the phone layout (info, existing).** Under 500 tall the box is not in the top bar and the results are in the page flow (about 750 px tall), reached by scrolling the page. Last row reachable. The new max height only applies to the floating list.

## What I checked

1. **Escape.** Tablet, computer, phone. Escape in the box empties it, closes the results, keeps focus in the box. Escape on an empty box is harmless. Escape on the Clear button or a result button: no effect (problem 2).
2. **Leaving Home empties the box.** Bottom bar (Social, Workout, Leaderboard, AI coach), phone Profile button, phone Menu then Profile, computer side menu (Profile, Stats, Go Pro), a Muscle group result, an exercise result, browser Back, Forward, Back again, and Social then Back: the box was empty every time on coming back, 3 sizes. Resizing 390, 1024, 1440, 700, 390 with text typed: one box exists, the same text and results show at every size, and typing more continues from the kept text. Typing slowly ("chest press"), scrolling the page, no text cleared during normal use. No console errors.
3. **Clear.** Click and keyboard Enter on Clear empties the box and the cursor is back in it on phone, tablet and computer.
4. **Title wrap.** 14 screens (Home, Pick exercises, Go Pro, Workout settings, Profile, Progress photos, Stats, Workout, Leaderboard, Social, AI coach, Developer panel, plus Weight class and Consent, which are sheets with no top bar on phone) at 320 to 1440 in steps of 20, plus 595, 599, 600, 601, 605, 609, 610, 639, 640, 759, 760, 761, 767, 768, 839, 840, 1023, 1025. Only the three phone cases in problem 3 wrap. No sideways scroll anywhere. At 600 to 1440 the search box measures 419 to 420 wide, and its full placeholder fits (251 px of text in a 377 px field) at 600, 640, 700, 760, 900, 1024 and 1440.
5. **Results list height.** Heights 400 to 900 in steps of 50 at 1024, 1440, 700 and 390 wide. From 500 tall up on tablet and computer the list is 410 to 460 px, bottom edge stays inside the window, and wheel scrolling reaches the last row ("507 more...") fully. Under 500 tall and on phone the page scrolls instead (problem 4). Hit tests across the list and just below it: everything inside the list hits the list, and the first pixel below it hits the page, not a tile (nothing clickable through it).
6. **Other.** Tap targets: Clear 44 by 44, Menu 44 by 44, every result row at least 44 tall, at 36 widths from 320 to 1440. No sideways scroll with results open. Tab order on tablet is sensible: Menu, five main buttons, Profile, search box, then tiles; from the box, Tab reaches Clear and then the first result, and Clear shows a focus outline. Console: no errors or warnings in any run.

## Wording
No section symbol, em dash or en dash in the added lines of the source, scripts or the change note. Code comments are plain.

## Changes not part of the five fixes
None in app behavior. The `check-home.py` additions and the change note are test and docs only. The title style change in `shell.tsx` and the `flexShrink` and `minWidth: 200` on the search box wrapper are the fix 4 mechanism but affect every screen's top bar (checked, no regression found). Removing `maxWidth: '100%'` from the box wrapper has no visible effect from 320 up.

## Not checked
Real phone keyboards (Escape does not exist on them), Safari, and touch devices.
