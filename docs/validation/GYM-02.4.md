# Validation: GYM-02.4 App shell (second run)
**Validated on:** web (Chrome) at phone, tablet and computer sizes · **Date:** 2026-12-06
**Validator:** separate run with fresh context · **Result:** PASS on web. iPhone and Android not checked.

All 7 earlier failures were re-checked. 6 are fixed. The 7th (place memory) was not changed, behaves as the builder describes, and is listed below as an open question for Ryan, not as a failure.

Not checked, and not claimed: a real iPhone, a real Android phone, a tablet app, the phone back swipe, the Android back button, the largest text size the phone allows, safe areas (notch, home bar), and a side by side comparison with the mockup boards. I cannot test those here. Everything below is the web export served at http://localhost:8082, driven by my own Playwright scripts in /tmp/val02b. Nothing under /home/claude/work/gym was edited.

Sizes: phone 390x844, tablet 1024x768, computer 1440x900. Part A ran 3 times at each of these, plus once at 360x640, 600x900 and 1025x768, plus the sizes each failure names. Part B ran once at each of the three sizes. "Which screen is showing" was always judged by the topmost element, never by presence in the page.

| Check | Phone | Tablet | Computer | Notes |
|---|---|---|---|---|
| A1. Enter and Space work on the frame | PASS | PASS | PASS | Reached each control with real Tab presses, then pressed the key. Five main buttons, every Menu line (12), every side menu line (11), back button (3 screens), profile button, three-bar button, gymbro name, account chip, Menu identity header, Menu Close. 2,992 checks, 0 failed. |
| A2. Menu open: Tab stays inside, Escape closes, focus starts on Close, page usable after | PASS | PASS | PASS | 45 Tab and 45 Shift+Tab presses each time: only the 14 Menu controls ever got focus. Covered controls refused focus even when a script asked. Escape, Close and a click outside all close it. After closing, nothing is left inert and the main buttons work by mouse and by keyboard. Also holds when /menu is opened by address. 2,544 checks, 0 failed. |
| A3. Sheet open: covered frame cannot be reached | n/a (no frame on phone) | PASS | PASS | /search-exercises, /weight-class, /consent, opened by address and from the parent screen. Tab stops are only the sheet's own controls. Covered controls refuse focus, Enter does nothing, clicks do nothing (10 controls tried each time). After closing: no inert parts left, main buttons work by mouse and keyboard, the Menu opens. 5,416 checks at 1024, 1440, 600 and 1025 wide, 0 failed. |
| A4. "Leaderboard" not cut off at 360x640 and 360x800 | PASS | n/a | n/a | Every framed screen, 3 times each. The word is 68.03 px in a 72 px button, so 4 px to spare. 504 checks, 0 failed. Zoomed screenshot looked at: /tmp/val02b/shots/a4_360_bar_3x.png |
| A5. Phone turned sideways (844x390, 800x360, 640x360, 932x430) | PASS | n/a | n/a | The frame is the phone frame: top bar plus bottom bar. A window under 500 high keeps the bottom bar. All 7 or 8 controls are fully in view, 44 or more both ways and clickable on every framed screen; no label cut; every Menu line can be reached (the Menu scrolls) and works; sheets fill the screen with their buttons in view. Turning live from 390x844 and back keeps the screen. This is sensible: the page keeps 239 to 309 px of height. 3,002 checks, 0 failed. |
| A6. Phone top bar title beside a back button at 360, 375, 390, 414 | PASS | n/a | n/a | 7 screens x 4 widths x 3 runs. No dots, no clipped letters, no word broken in the middle. Two lines at 360 for Workout settings, Progress photos, Developer panel; at 375 for the first two; one line from 390. All 28 top bars looked at by eye (montages in /tmp/val02b/shots/montage_a6_*.png). 588 checks, 0 failed. |
| A7. Place memory | Open question | Open question | Open question | Behaves as the builder describes. See "Open question for Ryan". 45 checks confirm the described behaviour. |
| Smaller fix: consent has no Close X | PASS | PASS | PASS | Only "Allow contacts" and "Not now". Phone consent has no top or bottom bar. |
| Smaller fix: /developer?developer=0 | PASS | PASS | PASS | Lands on Home, the panel is not drawn, the Menu line is hidden. A developer account still opens it. |
| Smaller fix: made-up address | PASS | PASS | PASS | /nope and /nope/deeper/x show "This page does not exist" with a "Go to Home" button that works, inside the normal frame. Only the expected 404 line in the console. |
| Smaller fix: top bar and highlight under the open Menu | PASS | PASS | PASS | Title still reads the screen underneath (Stats, Leaderboard) and the main button keeps its highlight. |
| B1. All 18 addresses open their placeholder, reload keeps the screen | PASS | PASS | PASS | Number and name shown; frame hidden on Sign in, the ad, and phone sheets. |
| B2. Five main buttons from every framed screen, right place, highlighted | PASS | PASS | PASS | 12 framed screens x 5 buttons per size; order Home, Social, Workout, Leaderboard, AI coach; exactly one aria-current="page". With ?workout=1 Workout opens the Workout screen from every framed screen. |
| B3. Every Menu line, decided order | PASS | PASS | PASS | Header, Go Pro, Exercises, Profile, Workout settings, Saved workouts, AI coach, Friends, Stats, Settings, Privacy, Developer panel, Sign out. Each opens its screen. Pro shows "Pro"; non developer has no Developer panel line; Sign out lands on Sign in and browser back stays there. Computer side menu: same order (AI coach is with the main buttons), gymbro name opens Home, chip opens the Menu. The Menu opens and closes from all 12 framed screens. |
| B4. Back buttons | PASS | PASS | PASS | All 7 framed screens with a back button: label says where it goes and it goes there. Screens without one show none. Browser back inside a flow is right. |
| B5. Sheets close | PASS | PASS | PASS | Close, both consent buttons and browser back. Nothing left covered afterwards. |
| B6. Signed out | PASS | PASS | PASS | All 18 addresses with ?signedOut=1 land on Sign in with no frame. Sign in, then the ad, then Home. Pro goes straight to Home. |
| B7. No sideways scrolling at 360, 390, 600, 800, 1024, 1025, 1440, 1920 | PASS | PASS | PASS | Every screen, also with the Menu open and with a 60 letter profile name. No cut text found. Bottom bar stays pinned at top, middle and bottom of a 3,000 px page. |
| B8. Controls at least 44 px | PASS | PASS | noted | Phone and tablet: nothing under 44 either way, Menu included. Computer side menu rows are 40 high by design (unchanged). |
| B9. No console or page errors | PASS | PASS | PASS | 0 errors in every run. One 404 line only on the made-up address, as expected. |
| Live resize across 600 and 1024 | PASS | PASS | PASS | Frame changes, screen and address stay, on all 12 framed screens. |
| C. New breakage hunt | PASS | PASS | PASS | Resizing with a sheet or the Menu open, 10 open and close cycles in a row, browser back and forward through the Menu: the covered state always follows and always clears. 267 checks, 0 failed. Screenshots of every screen at the three sizes are in /tmp/val02b/shots. |

## Failures
None.

## Smaller findings
1. Focus after the Menu closes goes to the start of the page, not back to the three-bar button or the account chip. A keyboard user has to Tab from the top again. Not asked for by the ticket.
2. "Leaderboard" fits at 360 wide with 4 px to spare, and is cut again at 340 wide and below. Measured in this Chrome with its system font. A real phone uses its own font, so the margin may be smaller or larger there. Worth a look on a real 360 wide Android phone.
3. The short window rule applies to every width: a tablet or computer window under 500 px high also gets the phone frame (for example 1440x499 shows the top bar and bottom bar). Sensible for a phone on its side. Say so if a short computer window should keep the side menu. Screenshot: /tmp/val02b/shots/a5b_1440x499.png
4. Still there from the first run: on a computer window between 500 and about 790 high, the last side menu lines sit below the fold with no scrollbar showing (at 1366x657: Stats, Settings, Privacy, Developer panel, Sign out; at 1025x768: Developer panel and Sign out). The mouse wheel and the Tab key bring them into view and they work.
5. On a phone the title beside a back button is drawn at 18 px, smaller than the title on screens with no back button. It is the price of the fix for failure 6. A look question, not a fault.
6. Sheets: focus is not moved into the sheet when it opens (the first Tab lands on it), and Escape does not close a sheet although it closes the Menu. On consent that is right (two buttons only). For Search all exercises and Weight class it is a choice to make.
7. With a sheet open on tablet and computer, the covered top bar still shows the sheet's name and a dimmed back chip, so the name appears twice (dim in the bar, bright in the sheet). Screenshot: /tmp/val02b/shots/tablet_sheet_8a.png
8. The shade beside the open Menu is almost black, so the screen underneath (and the kept title and highlight) can hardly be seen. Screenshot: /tmp/val02b/shots/tablet_menu_open.png
9. From reading the code only: the Menu is marked as modal but has no dialog role for screen readers (src/shell/menu-overlay.tsx).
10. Not re-checked in this run, and not said to be fixed: browser back across main places, the stand-in session not being kept after a reload, Saved workouts and Privacy passing nothing that says which part to open, unused code. See findings 2, 7, 8 and 11 of the first report.

## Open question for Ryan
Place memory. The ticket says "Each of the five main places remembers where the person was in it; tapping the highlighted button again goes to the top of that place."

What the app does today, the same 3 times at each size:
- Open Pick exercises, tap "Open 5 Workout", tap Social, tap Workout: Pick exercises shows, not the Workout screen.
- With a workout in progress (?workout=1), Workout opens the Workout screen, and Workout is highlighted.
- On the Workout screen, tapping the highlighted Workout button goes to Pick exercises (the top of that place).

This matches the builder's note: the Workout button follows "opens Pick exercises, or the workout in progress", and no other main place has a second full screen yet. The question for Ryan: should a main button always open the first screen of its place (with the workout in progress rule for Workout), or should it bring the person back to the deeper screen they left? If the first, the ticket line should be reworded. If the second, it needs building before a place gets deeper screens.

## Counts
- Checks run: 17,952. Failed: 0.
- Part A: A1 2,992; A2 2,544; A3 5,416; A4 504; A5 3,002; A6 588; A7 45; smaller fixes 191; plus 7 error listener checks (0 errors).
- Part B: 1,879 across the three sizes, plus 517 format checks at the 8 widths.
- Part C: 267.
- My first attempt at the A2 and A3 script logged 36 raw failures. Both causes were faults in my own test, not in the app: it counted the hidden screens of other main places (which the navigator keeps inert on purpose), and it pressed Enter while focus was still on the sheet's own Close button. I fixed the script and re-ran the whole of A1 to A3 from the start; the totals above are from the clean re-run.
- Screenshots: 160 in /tmp/val02b/shots (all 18 screens at 390, 1024 and 1440; Menu open; sheets; long name; sideways phone; short windows; not found). 17 images were looked at by eye; 4 of them are montages that hold all 28 phone top bar crops.
- Scripts: /tmp/val02b/lib.py, a123.py, a4567.py, b.py, bf.py, c_extra.py. Raw results: /tmp/val02b/out_*.json and log_*.txt.
