# Validation: GYM-02 follow-up, lint and the mockup's fonts

**Date:** 2026-12-06
**Branch:** `gym-02-lint-fonts` (changes not yet committed)
**Validator:** separate run with fresh context. I did not build this change and I changed no app code.
**Checked on:** web only, in Chrome, against the built web app at `http://localhost:8082`. The build was newer than the source files.

**Result: PASS on web.** No failures found. Six smaller findings are listed below; the first two are worth reading before the change document is finalised. iPhone and Android were not checked at all.

## What was checked, with counts

Total: 1,412 checks, 0 failures.

| Check | Count | Outcome |
|---|---|---|
| Screen states looked at for fonts and layout | 231 (33 states at each of 7 sizes) | all pass |
| Pieces of text measured inside those states | 4,441 | all in Barlow or Barlow Condensed |
| The existing regression script, 1 run per size | 1,114 (phone 400, tablet 394, desktop 320) | 0 failures |
| App used with the font files blocked | 49 | all pass |
| First paint timing runs | 6 | see finding 1 |
| Code and tooling checks | 12 | all pass |

**Sizes:** 360, 390, 768, 1024, 1440 and 1920 wide, plus a sideways phone at 844 by 390.

**The 33 states at each size:** all 18 screen addresses, the not-found page (`/nope`), a very long profile name on Home, Menu, Profile and a sheet, the Pro plan Menu, a workout in progress, signed out, the Menu opened by tapping, a sheet opened by tapping, and each of the five main buttons tapped.

**Fonts.**
- Every one of the 4,441 pieces of text is set to a Barlow or Barlow Condensed family. None is in another family.
- I also asked Chrome which font file it really drew each piece with. Every answer was a real Barlow file (Barlow Regular, Barlow SemiBold or Barlow Condensed Bold), never a system font and never a faked weight.
- All six font files load when asked, and each gives a different text width, so they are six distinct real faces.

**Layout.**
- No page scrolls sideways at any size.
- No text overlaps other text. Nothing sits outside the bottom bar, rail, side menu, top bar or Menu.
- No main button label wraps to two lines.
- The very long profile name is cut with three dots, on one line, in the Menu (179 px wide) and in the desktop account box (165 px wide). It pushes nothing else out of place.
- I looked at real screenshots at every size, and at 2x and 3x zoom of the tight spots: the phone bottom bar, the top bar with a Back button, the Menu header, the rail, the side menu and the sideways phone.

**Fonts blocked.** With every font file request refused, at 390, 1024 and 1440 wide:
- Home, Menu, a sheet, Sign in, the not-found page and Profile all open with their text showing.
- All five main buttons, the Menu, a Menu line, and opening and closing a sheet all work.
- There is no blank screen and no error that breaks the app. No page scrolls sideways.

**Code.**
- No `fontWeight` is left anywhere in `gymbro/src` (the one match is a comment).
- No font name is written outside `theme.ts` and `_layout.tsx`.

**Lint and typecheck.**
- `npx expo lint`, `npx eslint . --max-warnings 0` and `npx tsc --noEmit` all exit 0.
- To prove lint really works, I added a scratch file with three planted mistakes. Both lint commands then exited 1 and reported all three (2 errors, 1 warning). I deleted the file and lint passed again. Nothing extra is left in the project.

**Packages.**
- The two font packages are in `dependencies`. `eslint` and `eslint-config-expo` are in `devDependencies`.
- `eslint-config-expo` is 58.0.4, which matches Expo SDK 58, and it accepts the installed eslint 9.39.5.
- `npm ls` reports no errors. Compared with `main`, the lock file adds 259 packages and changes or removes none of the 570 already there. Of the 259, 257 are development only; the other two are the font packages.

## Problems found

None that fail the change.

## Smaller findings (not failures)

**1. On a slow connection the web app does flash in the wrong typeface. The change document says it never does.**
- On a fast connection there is no flash. In 4 runs with the cache off, the first frame that had any text (0.24 to 0.27 seconds in) was already in Barlow, and nothing shifted.
- When I held the font files back by 4 seconds at 390 wide, the text was invisible until about 2.2 seconds, then showed in a Times-like serif typeface until the fonts arrived at about 4.1 to 4.4 seconds, then changed to Barlow. The "Leaderboard" label changed from 55.6 px to 62.3 px wide at that moment. Layout movement was tiny (shift score 0.0012).
- With a 1 second hold the label changed width at 1.1 seconds. I did not capture pictures for that run. Going by the 4 second run, the text would have been invisible, not in the wrong typeface.
- Why: on the web the page is drawn ahead of time, so the "wait on the splash screen" step does not hold anything back.
- Severity: low. It is cosmetic and only shows on slow connections. The sentence in the change document ("so no screen flashes in the wrong typeface") should say this applies to phones, not the web.
- How to see it: in Chrome developer tools, set the network to Slow 3G, turn off the cache, and reload `/`.

**2. When fonts fail on the web, the fallback typeface is a serif (Times-like), not a clean system typeface.**
- With fonts blocked, Chrome drew the text in Liberation Serif on this machine. On most computers it would be Times.
- Everything stays readable and usable. It looks unlike the design.
- How to see it: block `*.ttf` in Chrome developer tools and reload.

**3. The "a font failed, open anyway" code is not what protects the web app.**
- On the web the ahead-of-time page counts the fonts as present from the start, so that code never has to act.
- To exercise it I removed the ahead-of-time font rules from the page. With font requests refused, the app opened after about 1.4 seconds. With font requests left hanging forever, the screen stayed blank for 13.0 seconds and then opened. That wait is the font library's own 12 second limit.
- This is an artificial test and it only suggests how a phone might behave. It is not a check of a phone.

**4. Three of the six font files are loaded but no screen uses them yet.**
- Barlow 500, Barlow 700 and Barlow Condensed 600 are used by no text in the app today. The `heading` text style is not used on any screen.
- They add about 300 KB of the 612 KB of fonts fetched on every web load. This is fine if the next screens will use them.

**5. "Leaderboard" in the phone bottom bar is the tightest label.**
- At 360 wide the label is 62.3 px in a 72 px button. That is 9.7 px spare in total, 4.9 px each side. The change document's "10 px to spare" is the total.
- At 390 wide there is 15.7 px spare in total.
- It fits on one line at every size checked. I did not check a phone set to larger text.

**6. Small things in the change document.**
- It still contains the unfilled placeholders `CHECKS_LINE` and `VALIDATION_LINE`.
- It does not mention that the "gymbro" wordmark and the big placeholder number went from weight 800 to 700, or that the wordmark lost its slightly tightened letter spacing. Both look fine in the screenshots.

Two things I looked at that turned out fine:
- On a phone the title beside a Back button is 18 px text in a 21 px line. The text box is 1 px taller than the line. At 3x zoom nothing is visibly cut on "Progress photos" or "Workout settings".
- The only console message in normal use is the expected 404 for the not-found page.

## Not checked

- **A real iPhone or a real Android phone. Not checked at all.** Fonts load a different way on phones. These are untested there: the splash screen hold, the "open anyway if a font fails" path, whether weights look right, and whether labels fit.
- Browsers other than Chrome (Safari, Firefox, Edge).
- Phones set to larger or smaller system text.
- Whether the package versions are the exact ones Expo recommends for SDK 58. `npx expo install --check` could not reach the network here. Compatibility was judged from the version numbers and from `npm ls` being clean.
- The regression script was run once per size, not ten times.
- The recording `fonts-demo.mp4` in the change document was not watched.
