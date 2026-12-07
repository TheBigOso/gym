# GYM-02.1 to GYM-02.3: the app shell

**Ticket:** GYM-02 (App shell: the bottom bar, the tablet rail, the computer side menu, the Menu and the routes) · **Skill lane:** `skill:expo-app` · **Branch / PR:** `gym-02-app-shell`, pull request 821, merged to main on 2026-12-06
**Date:** 2026-12-06

## What changed
The gymbro app now has its frame. A phone gets the bottom bar, a tablet gets the rail on the left, and a computer gets the side menu. The five main buttons are Home, Social, Workout, Leaderboard and AI coach. The Menu slides in from the three-bar button. All 18 screens open as placeholders that show their number and name.

## Why
This is the first build ticket. It answers every acceptance line of GYM-02 as rewritten on 2026-12-06, tasks GYM-02.1, GYM-02.2 and GYM-02.3. The three tasks were built together because they share one shell.

## Screenshots
| | Phone (390 px) | Tablet (1024 px) | Desktop (1440 px) |
|---|---|---|---|
| After | ![](media/GYM-02/after-phone.png) | ![](media/GYM-02/after-tablet.png) | ![](media/GYM-02/after-desktop.png) |

There is no Before or Diff: the starter app only had two sample tabs.

More pictures:
- The Menu on a phone: ![](media/GYM-02/phone-menu.png)
- The Menu on a tablet: ![](media/GYM-02/tablet-menu.png)
- The consent screen on a phone, with no bottom bar: ![](media/GYM-02/phone-consent.png)
- A sheet on a tablet, with the rail covered: ![](media/GYM-02/tablet-sheet.png)
- A sheet on a computer, with the side menu covered: ![](media/GYM-02/desktop-sheet.png)
- The smallest phone, 360 wide: ![](media/GYM-02/phone-360.png)
- A 1920 wide window: ![](media/GYM-02/desktop-1920.png)

## Recording
[media/GYM-02/demo.mp4](media/GYM-02/demo.mp4): on a phone, the five main buttons, a sheet opening and closing, the Menu, a menu line, back, and the profile button.

## How it was tested
- [x] Tests run and passing: `gymbro/scripts/check-shell.py`, in Chrome against the built web app, 10 times at each size, on the final build: 11,113 checks (phone 3,991, tablet 3,931, computer 3,191). 4 came back as misses, all on the computer, in two runs of one flow. The test had clicked before a button had appeared. That flow was run 120 more times with the test waiting properly, with 0 misses, and the script now waits the same way.
- [x] Typecheck passes (`npx tsc --noEmit`).
- [x] Lint passes. It was set up afterwards in pull request 822 (see [GYM-02-lint-and-fonts.md](GYM-02-lint-and-fonts.md)); it was not run on the first build.
- [x] Checked on: Chrome, at phone (390 and 360), tablet (1024) and computer (1440 and 1920) widths.
- [x] Checked on a real Android phone by Ryan on 2026-12-06: a Pixel 10 Fold in Expo Go. The five main buttons, the Menu and a Menu line, back, closing the Menu, the edges of the screen, the word Leaderboard and the back swipe all worked. Closed, the phone shows the bottom bar; opened, it changes to the rail. This was a hands-on check, not the 10 times run.
- [ ] Not checked on: a real iPhone, a tablet app, Edge. An iPhone must be checked before GYM-02.4 can pass.
- [ ] Acceptance items in GYM-02 are left unticked until GYM-02.4, the separate check, has passed.

What the test covers, each time: every address opens its own screen with the right frame; each of the five main buttons opens its place from every screen and is highlighted; Workout opens the workout in progress when there is one; every Menu line opens its place, in the decided order; the Pro plan line and the developer-only line; the Menu opens and closes from every screen; back buttons and sheet Close buttons; the two consent buttons; the browser back button; signed out lands on Sign in, then the ad, then Home; a very long profile name causes no sideways scrolling. Also checked once: the frame changes live at 600 and 1025 wide; every button in the bar is at least 44 high; "Leaderboard" fits under its icon at 360 wide.

## Validation
Validated by a separate run with fresh context, twice.
- First run: [docs/validation/GYM-02.4-first-run.md](../validation/GYM-02.4-first-run.md) · Result: FAIL on web. It found 6 real problems, now fixed: Enter did not work on the main buttons and menu lines; Tab could reach controls behind the open Menu and behind a sheet; "Leaderboard" was cut off at 360 wide; a phone turned sideways got the rail, which did not fit; a title was cut off beside a back button on a phone; the consent screen had a Close button besides its two buttons.
- Second run, on the fixed build: [docs/validation/GYM-02.4.md](../validation/GYM-02.4.md) · Result: PASS on web, 17,952 checks, 0 failed. iPhone and Android not checked, so GYM-02.4 stays open until they are.

## Code diff in plain words
The starter's two sample tabs and sample components are removed. A shell component draws the bottom bar, the rail or the side menu from one size hook. The five main buttons, the Menu lines and the 18 screens are each written once, in one file, and everything reads from that. Each of the five main places keeps its own history. Colours, spacing and sizes are in one theme file, set to the mockup.

## Files touched
- `gymbro/src/shell/routes.ts`: the 18 screens, the five main buttons and the Menu lines, written once.
- `gymbro/src/shell/shell.tsx`: the frame: top bar, bottom bar, rail, side menu, and covering it under a sheet.
- `gymbro/src/shell/nav-buttons.tsx`: the main buttons and the Menu lines, shared by all three sizes.
- `gymbro/src/shell/menu-overlay.tsx`: the slide-in Menu.
- `gymbro/src/shell/navigate.ts`: going to a screen from a button, a line or back.
- `gymbro/src/shell/frame-cover.tsx`: one way for any sheet to cover the frame.
- `gymbro/src/shell/placeholder.tsx`: the placeholder screens and sheets.
- `gymbro/src/app/`: one route file for each of the 18 screens, and the layouts for the five main places.
- `gymbro/src/constants/theme.ts`: colours, spacing, sizes and the two widths where the frame changes.
- `gymbro/src/hooks/use-screen-size.ts`, `use-hydrated.ts`, `use-inert.ts`: phone, tablet or computer; waiting for the browser on the web; and putting covered parts out of reach of the keyboard.
- `gymbro/src/app/+not-found.tsx`: the page for an address that does not exist.
- `gymbro/src/state/session.ts`: stand-ins for the plan, developer status and a workout in progress.
- `gymbro/src/components/icon.tsx`, `avatar.tsx`, `gymbro/assets/icons/`: the icons from the mockup.
- `gymbro/app.json`: dark only, black splash background.
- `gymbro/scripts/check-shell.py`: the browser check.
- Removed: the starter's sample screens, components and hooks.

## Not done / follow-ups
- An iPhone is untested (see above).
- The mockup's fonts (Barlow and Barlow Condensed) were added afterwards in pull request 822, merged on 2026-12-06, and Ryan saw them on his Pixel. The first build used the system font.
- The search box on tablet and computer (GYM-96), the Resume bar (GYM-92), what the Menu lines show beside their names (GYM-189, GYM-195, GYM-79, GYM-187) and the real screens are left to their own tickets, as GYM-02 says.
- Tapping the highlighted main button again goes to the first screen of that place. Scrolling a long page to the top comes with the first long page.
- The three open points in GYM-02 are built as the draft says and are easy to change: a tap outside the Menu closes it; on a computer the account chip opens the same Menu panel; the Pro plan line reads "Pro".
- On the web the frame is drawn once the page is running in the browser, not in the first HTML the server sends, because the server does not know the window width.

## Open question for Ryan
- GYM-02 says each of the five main places remembers where the person was. Today the only place with a second full screen is Workout, and its button follows the other rule in the ticket: it opens Pick exercises, or the workout in progress. So going Pick exercises, Workout screen, Social, then Workout lands on Pick exercises. Keep that, or have it return to the Workout screen?

## Smaller findings from the second check (not failures, left for later)
- After the Menu closes, keyboard focus goes to the top of the page, not back to the three-bar button.
- "Leaderboard" has 4 px to spare at 360 wide in Chrome; real phone fonts may differ, so check it on a phone.
- Any window under 500 high gets the phone frame, including a short computer window.
- On a computer window between 500 and about 790 high, the last side menu lines need a scroll and no scrollbar shows.
- The phone title beside a back button is smaller than other titles and can take two lines.
- Sheets do not take keyboard focus when they open, and Escape does not close them.
- On tablet and computer a sheet's name shows twice: dimmed in the top bar and bright on the sheet.
- The browser back button across main places goes to Home and then leaves the app.

## How to undo
Revert the pull request. Nothing is stored and no data changes.
