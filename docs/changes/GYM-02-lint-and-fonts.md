# GYM-02 follow-up: lint and the mockup's fonts

**Ticket:** GYM-02 (App shell), two follow-ups from its first build · **Skill lane:** `skill:expo-app` · **Branch / PR:** `gym-02-lint-fonts`
**Date:** 2026-12-06

## What changed
1. The app now uses the mockup's two typefaces. Barlow is used for ordinary text and Barlow Condensed for titles and big numbers. Before this, the phone's or browser's own typeface was used.
2. The project now has a lint check. `npm run lint` in `gymbro/` runs it.

## Why
Both were left over from the first GYM-02 build, because they needed package installs. Ryan chose on 2026-12-06 to do them before the next screens, so the next screens are built on the right fonts.

## Screenshots
| | Phone (390 px) | Tablet (1024 px) | Desktop (1440 px) |
|---|---|---|---|
| Before | ![](media/GYM-02/after-phone.png) | ![](media/GYM-02/after-tablet.png) | ![](media/GYM-02/after-desktop.png) |
| After | ![](media/GYM-02/fonts-phone.png) | ![](media/GYM-02/fonts-tablet.png) | ![](media/GYM-02/fonts-desktop.png) |

The Before row is the first build's pictures. Nothing moved; only the lettering changed.

More pictures:
- The Menu on a phone: ![](media/GYM-02/fonts-phone-menu.png)
- The smallest phone, 360 wide: ![](media/GYM-02/fonts-phone-360.png)

## Recording
[media/GYM-02/fonts-demo.mp4](media/GYM-02/fonts-demo.mp4): on a phone, two main buttons, a sheet opening and closing, the Menu, a menu line and back, all in the new fonts.

## How it was tested
- [x] Lint passes with no errors and no warnings (`npx expo lint`, and `npx eslint . --max-warnings 0`). It was also shown to work: a file with a mistake put in on purpose was reported, then removed.
- [x] Typecheck passes (`npx tsc --noEmit`).
- [x] Tests run and passing: `gymbro/scripts/check-shell.py`, in Chrome against the built web app, 3 times at each size: 3,336 checks (phone 1,198, tablet 1,180, computer 958), 0 failed.
- [x] The fonts really load: in Chrome at 390, 360, 1024 and 1440 wide, every piece of text on Home is in Barlow or Barlow Condensed, and the browser reports the font files as loaded.
- [x] No text is cut off and no page scrolls sideways at those four widths. "Leaderboard" now has 10 px to spare under its icon at 360 wide (it had 4).
- [ ] Not checked on: a real phone. The fonts load a different way on a phone than on the web, so Ryan's Pixel and an iPhone should each be looked at once.

## Validation
Validated by a separate run with fresh context: [docs/validation/GYM-02-lint-and-fonts.md](../validation/GYM-02-lint-and-fonts.md) · Result: PASS on web, 1,412 checks, 0 failed. It measured 4,441 pieces of text across 33 screen states at 7 sizes, and all were in Barlow or Barlow Condensed. iPhone and Android not checked.

## Code diff in plain words
Two font packages are added, and only the six weights the mockup uses are loaded: Barlow 400, 500, 600 and 700, and Barlow Condensed 600 and 700. On a phone the app waits on the splash screen until they are in. On the web the page shows straight away, so on a slow connection the text can show for a moment in the browser's own typeface before Barlow arrives. If a font fails to load, the app still opens in the phone's own typeface. The theme file names each weight once, and the text styles pick a weight by its name. The wordmark and the big placeholder number go from the heaviest system weight to Barlow Condensed Bold, and the wordmark no longer has tightened letter spacing. Lint is the standard Expo setup with no changes.

## Files touched
- `gymbro/package.json`, `gymbro/package-lock.json`: the two font packages, and ESLint with Expo's settings.
- `gymbro/eslint.config.js`: new, the standard Expo lint setup.
- `gymbro/src/app/_layout.tsx`: loads the six font files and holds the splash screen until they are in.
- `gymbro/src/constants/theme.ts`: the font names, and the text styles now use them.
- `gymbro/src/shell/shell.tsx`, `gymbro/src/shell/placeholder.tsx`: the wordmark and the big placeholder number use the title font.

## Not done / follow-ups
- A look on a real phone (see above).
- Found by the separate check, left for later: with the fonts blocked on the web, the fallback typeface is a serif, which looks off; three of the six weights (Barlow 500 and 700, Barlow Condensed 600) are loaded but not used by any screen yet, and the coming screens use them.
- Lint does not yet run by itself on every pull request. That belongs with the checks in GYM-80.

## How to undo
Revert the pull request. Nothing is stored and no data changes.
