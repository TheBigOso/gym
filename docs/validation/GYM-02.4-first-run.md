# Validation: GYM-02.4 App shell
**Validated on:** web (Chrome) at phone, tablet and computer sizes · **Date:** 2026-12-06
**Validator:** separate run with fresh context · **Result:** FAIL on web (7 failures: keyboard use, covered frame reachable by keyboard, Leaderboard cut off at 360 wide, top bar title cut off on phone, rail does not fit a phone turned sideways, place memory). iPhone and Android not checked.

Not checked, and not claimed: a real iPhone, a real Android phone, a tablet app, the phone back swipe, the Android back button, the largest text size the phone allows, safe areas (notch, home bar), and a side by side comparison with the mockup boards. Everything below is the web export served at http://localhost:8082, driven by my own Playwright scripts in /tmp/val02.

Sizes used: phone 390x844 and 360x640; tablet 1024x768, 600x900 and 800x900; computer 1440x900, 1920x1080 and 1025x768. Function checks ran 3 times at 390, 1024 and 1440, and once at the other five sizes. "Which screen is showing" was always judged by the topmost element, not by presence in the page.

| Check | Phone | Tablet | Computer | Notes |
|---|---|---|---|---|
| 1. 18 addresses, placeholder with number and name, reload keeps the screen | PASS | PASS | PASS | 742 checks, 0 failed. |
| 2. Five main buttons: order, each opens its place from every framed screen, right one highlighted | PASS | PASS | PASS | 4,544 checks, 0 failed. Workout is highlighted on 4, 4a and 5. No button is highlighted on 2a, 6, 9, 9a, 11, 12. |
| 3. Workout opens Pick exercises, or the Workout screen with ?workout=1 | PASS | PASS | PASS | 336 checks, 0 failed. |
| 4. Bottom bar, rail, side menu; live change on resize; nothing lost | PASS | PASS (see failure 5 for short windows) | PASS | 1,516 resize checks across 599/600 and 1024/1025 on all 18 screens, 0 failed. Bottom bar stays pinned at top, middle and bottom of a 3,000 px page (tall content injected by the test). |
| 5. The Menu: opens, closes, line order, every line target, Pro, developer, side menu, name, chip, profile button, identity header | PASS | PASS | PASS | About 3,900 checks. Every line went to the right screen. At 1025x768 the last two side menu lines need a scroll first (smaller finding 1). |
| 6. Covered and hidden (mouse) | PASS | PASS | PASS | 3,300 checks, 0 failed. Every covered control was really clicked on all three sheets; nothing responded. By keyboard it is a different story: failure 3. |
| 7. Back | FAIL | FAIL | FAIL | Back buttons, labels, tap on the highlighted button and browser back inside a flow all pass. Place memory fails (failure 7). Browser back across main places is odd (smaller finding 2). |
| 8. Signed out | PASS | PASS | PASS | All 18 addresses with ?signedOut=1 land on Sign in with no frame. Free goes to the ad then Home; Pro goes straight to Home. Sign out lands on Sign in and browser back stays there. |
| 9. Formatting | FAIL | FAIL | PASS | No sideways scrolling at 14 widths from 360 to 1920 on every screen. Contrast lowest 6.1 to 1. All phone and tablet controls are 44 or more both ways. Failures 4, 5, 6. Computer side menu rows are 40 high by design (noted). |
| 10. Keyboard and accessibility | FAIL | FAIL | FAIL | Failures 1, 2 and 3. All controls have names. Tab does not reach hidden screens behind the one showing (pass). |
| 11. No console or page errors | PASS | PASS | PASS | 0 errors on all 18 screens in every run. One 404 line only on a made-up address (/nope). |
| 12. Code read-through | n/a | n/a | n/a | See failures 1, 3, 7 for causes, and the smaller findings. |

## Failures

### 1. Enter does not work on most of the frame (all sizes)
- Steps: open /stats. Press Tab until Social is focused (the focus ring shows). Press Enter. Repeat for Home, Workout, Leaderboard, AI coach, the back button, the profile button, the gymbro name, the account chip, any Menu line, any side menu line, the identity header in the Menu.
- What happened: nothing. The screen stays on Stats. Space does nothing either. Only real buttons respond to the keyboard: the three-bar button, the Menu Close, the sheet Close and the placeholder buttons. Repeated 3 times at each size, same result every time.
- What the ticket and the check list say: every main button and Menu line must open its place; keyboard check 10 asks that Enter activates them.
- Likely cause (src/shell/nav-buttons.tsx, shell.tsx, menu-overlay.tsx): these are Pressable with accessibilityRole="link". On the web that draws a plain div with role="link" and no address, and React Native Web leaves Enter to the browser for links, which only works on a real link. Use a real link (with an address) or the button role.
- Screenshot: /tmp/val02/shots/focus_ring_tablet.png (Social focused; Enter did nothing).

### 2. With the Menu open, Tab goes behind it; Escape does not close it (all sizes)
- Steps: open /stats, click the three-bar button (or the account chip on a computer), then press Tab.
- What happened: focus stays on the three-bar button behind the Menu. On phone and tablet the next Tab presses walk the covered profile button and the five covered main buttons before reaching the Menu. On a computer Tab walks the Menu and then the whole covered side menu. Escape does nothing. The Menu can be closed by Tab to Close and Enter. Menu lines cannot be opened with Enter (failure 1).
- What the ticket says: the Menu covers what is behind it; check 10 asks that covered controls cannot be reached.

### 3. With a sheet open, the covered frame can be reached and used by keyboard (tablet and computer)
- Steps: at 1024x768 open /consent (or /search-exercises, /weight-class). Press Tab once: the covered three-bar button gets focus. Press Enter.
- What happened: the Menu opens on top of the sheet (address becomes /menu). On the consent pop-up this is a way out that is not one of its two buttons. Tab also reaches the covered main buttons, profile button and back button on tablet, and all 19 covered side menu controls on a computer. Those do nothing today only because of failure 1; fixing failure 1 without fixing this would make them all usable.
- What the ticket says: "while a sheet is open nothing behind it can be used, on any size" and Acceptance "With a sheet open nothing behind it can be tapped".
- Cause (src/shell/shell.tsx, Coverable): pointer events are switched off and aria-hidden is set, but the controls keep tabindex 0. The covered part needs to be inert (or its controls taken out of the Tab order).
- Screenshots: /tmp/val02/shots/FAIL_keyboard_covered_menu_button_8a.png, /tmp/val02/shots/FAIL_keyboard_covered_menu_button_4a.png

### 4. The word Leaderboard is cut off at 360 wide (phone)
- Steps: open any framed screen at 360x640 and look at the bottom bar.
- What happened: the label reads "Leaderboa..." on every screen. The word needs 68.03 px and its box is 68 px. From 361 wide it fits. Measured in this Chrome with the Inter font; other devices use other fonts, so it may fit or miss by more there.
- What the ticket says: "The word Leaderboard fits under its icon at 360 wide with nothing cut off (GYM-67)".
- Screenshots: /tmp/val02/shots/FAIL_leaderboard_cut_360.png, /tmp/val02/shots/phone360_3.png, /tmp/val02/shots/phone360_7.png

### 5. The rail does not fit a phone turned sideways or a short window (tablet frame)
- Steps: open / at 844x390 (a 390x844 phone turned), 800x360 or 640x360.
- What happened: the frame changes to the rail, which needs about 448 px of height. The profile button sits below the window (388 to 432) and cannot be reached; the rail does not scroll. At 360 high the AI coach button is cut through the middle. At 932x430 everything is just reachable.
- What the ticket says: edge case "turn the phone ... and the frame changes with nothing lost", and "nothing is cut off".
- Cause: src/shell/shell.tsx, the rail has a fixed 320 px block of buttons and no scrolling.
- Screenshots: /tmp/val02/shots/FAIL_landscape_rail_844x390.png, /tmp/val02/shots/FAIL_landscape_rail_640x360.png

### 6. The top bar title is cut off on phone screens that have a back button (phone)
- Steps: open /workout-settings, /progress-photos or /developer at 360 to 414 wide; /workout at 360 wide.
- What happened: the title ends in dots, for example "Workout ..." on Workout settings at 390 wide, squeezed between the back chip and the profile button.
- What the ticket says: "from 360 to 1920 wide nothing is cut off".
- Screenshot: /tmp/val02/shots/phone_11.png

### 7. A main place does not remember where the person was (all sizes)
- Steps: open /pick-exercises, tap "Open 5 Workout", tap Social, tap Workout.
- What happened: Pick exercises shows, not the Workout screen. Same 3 times at every size. With ?workout=1 the Workout screen shows, but that is the "workout in progress" rule, not memory.
- What the ticket says: "Each of the five main places remembers where the person was in it; tapping the highlighted button again goes to the top of that place."
- Cause (src/shell/navigate.ts, goTo): a main button always navigates to the first address of its place, so the kept history is thrown away. Today the only place with a second full screen is Workout, and that screen is normally reached with a workout in progress, so the effect is small now; it will show as soon as a place gets deeper screens. Worth a decision from Ryan if the ticket line or the behaviour should change.
- Screenshot: /tmp/val02/shots/FAIL_place_memory_phone.png

## Smaller findings
1. Computer side menu on a short window: under about 790 px of height the last lines sit below the fold of the side menu with no scrollbar showing. At 1366x657 Stats, Settings, Privacy, Developer panel and Sign out are hidden; at 1025x768 and 1366x768 Developer panel and Sign out are. The mouse wheel scrolls them into view and they work. Screenshot: /tmp/val02/shots/sidemenu_1366x657.png
2. Browser back across main places: Home, Social, Leaderboard, AI coach by the main buttons, then browser back, goes to Home and the next back leaves the app. Home, Workout, "Open 5 Workout", Leaderboard, then browser back lands on Pick exercises. Browser back inside one flow, from the Menu and from a sheet is right.
3. Computer side menu rows (main buttons and lines) are 40 high by design; the gymbro name is 44 and the account chip 63.
4. Consent (8a) has a Close X as well as its two buttons. The code comment in consent.tsx says the two buttons are the only ways forward (GYM-163).
5. /developer?developer=0 still opens the Developer panel by address; only the Menu line is hidden.
6. A made-up address shows Expo's stock "Unmatched Route" page with a Sitemap link and no frame.
7. The stand-in session is not kept: a reload after Sign out is signed in again, and ?plan, ?developer and ?workout drop from the address after the first tap. After a signed out redirect, Sign in goes to the ad and Home, not to the address first asked for.
8. Saved workouts and Privacy open their screens but pass nothing that says "at the Saved workouts list" or "the Privacy part".
9. While the Menu is open the top bar behind it reads "Menu" and the main button highlight is dropped.
10. Accessibility details: the bottom bar has the tablist role but its children are links; the dark area beside the Menu can take focus, has no role, and has the same name as the Close button.
11. Unused code: useCoverFrame (kept for later sheets, nothing calls it yet), icons search, book and camera, theme entries type.heading, type.body, radius.sm, spacing.xxl. The Resume bar place draws nothing, as the ticket says.
12. Stats says "Home" on its back button even when opened from the Workout screen. This matches "a back button that says where it goes".
13. Long profile name: shortened with dots in the Menu header and the account chip, nothing overlaps. Screenshots: /tmp/val02/shots/phone_menu_over_workout_longname.png, /tmp/val02/shots/computer_menu_via_chip_longname.png

## Counts
- Automated checks in the main runs: about 26,700 (item 1: 742; item 2: 4,544; item 3: 336; item 4: 3,712; item 5: 3,986; item 6: 3,300; item 7: 1,680; item 8: 1,520; item 9: 6,192; item 10: 704; item 11: 30 runs with error listeners on).
- Raw failed checks: 289. Of these, 62 were test artefacts that I re-ran alone and cleared (the Menu covering rail buttons on /menu, hidden side menu lines at 1025x768, and sign out checks confused by the session stand-in not being kept). The rest are the 7 failures and smaller finding 1.
- Every failure was re-run alone, 3 times per size, in separate scripts (k2.py, v3.py, lb.py) before it was written down.
- Screenshots: 115 in /tmp/val02/shots (all 18 screens at 390, 1024 and 1440; Menu open; sheets; long name; short windows). 16 were looked at by eye.
- Scripts: /tmp/val02/lib.py, a_routes_main.py, bc_resize_menu.py, def_sheets_back_signout.py, g_format.py, h_keyboard.py, k2.py, v3.py, lb.py. Raw results: /tmp/val02/out_*.json.
