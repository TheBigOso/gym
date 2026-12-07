# Validation: GYM-03 Sign in screen (screen 1), second run

**Date:** 2026-12-06
**Validator:** Rachel (independent, second run, did not build the change)
**Branch:** gym-03-sign-in-screen (uncommitted changes)

**Result: PASS on web, with one decision for Ryan and two small defects to fix.** All three problems from the first run are fixed in what a person's browser receives. No failure was found in any control, message, layout or flow. Not checked on a real iPhone or Android phone (see the last section).

## The three earlier problems

| # | Problem in the first run | Now | Evidence |
|---|---|---|---|
| 1 | Layout between 600 and 920 wide was squeezed | **Fixed** | Width of the Sign in button, measured at 600, 640, 700, 768, 820, 920, 960, 1024, 1025, 1100: 282, 304, 337, 374, 403, 420, 420, 451, 413, 419 pixels (first run: 48, 48, 68, 136, 188, 288, 328, 392). Never under 240 at any width. No cut off words, no sideways scroll, nothing past the right edge, no overlaps at 360, 390, 600, 640, 700, 768, 820, 920, 960, 1024, 1025, 1100, 1440, 1920 and 844x390. The password rule message with 3 and 4 missing parts is 3 lines in a column at least 100 pixels wide at 600 and 768 and sits beside Forgot password? without touching it. I looked at real screenshots at 360, 600, 768 and 1025. |
| 2 | "I am 13 or older" box could not be used from the keyboard, no aria-checked | **Fixed** | Tab reaches it, Space ticks it, Space again unticks it, focus stays on it, aria-checked goes false, true, false and follows every change (Space, mouse click). The visible tick follows. Same at all 7 widths tried (360, 390, 600, 768, 1025, 1440, 844x390), and also in the production build. A whole account was made with the keyboard only (type, Space on the box, Tab, Enter on Create account, name, Enter) at all 7 widths. |
| 3 | Test only box code shipped in the production JavaScript | **Fixed for the browser files, not for the server folder** | In a build made without the flag, the strings 'Test only: removed', 'test-new-session', 'test-current-session', 'test-box' and 'new session (test only)' are in 0 files under dist/client. They are still in dist/server/_expo/server/render.js (and its .map file), behind a check on process.env.EXPO_PUBLIC_TEST_BUILD. The production page has no test box at 390, 600, 768 and 1440 (raw page and after loading). I also started the production server with EXPO_PUBLIC_TEST_BUILD=1 set: the page still showed no box. See the decision below. |

### Decision for Ryan: the server folder still holds the box
GYM-93 says the box and buttons "must not exist in a production build" and GYM-93.3 asks for a release check that fails if they are present. Read literally, a dist folder that still contains the words fails that. In practice: nothing a browser downloads contains it, a production server never sets that variable, and even with the variable set the page showed no box (verified). So I judge it acceptable for this stage, because no real sign in exists yet, but it does not literally meet the ticket. The release check in GYM-93.3 must be written to look at dist/client and to decide on dist/server, or the server bundle should be changed so the box is removed there too. I did not check native (iPhone, Android) builds; the web browser files being clean says nothing about them.

## Enter in the Email box
GYM-97 says Enter in either box does the same as Sign in. **Verified, matches the ticket.** Enter in Email with a good email and an empty password shows "Enter your password." and goes to the Password box. With an empty or bad email it shows "Enter your email first." or "Enter a correct email address.". With a good email and password it signs in: Free to /ad, Pro (?plan=pro) to /. Enter in Password does the same. Tested at 7 widths. One defect remains with this, see problem A.

## What was checked, with counts

All on the web app in Chrome (test build on port 8082, and a production build for the production checks). No app code was edited.

| What | Checks | Failed |
|---|---|---|
| My own layout script, written fresh: 15 sizes, 4 states each (plain, password rule with 3 missing, with 4 missing, Forgot password? note) plus the profile name step with a refusal: controls present, words, order, inside the window, no overlap, nothing cut off, fonts, form width, no bar, rail or Menu button | 2,865 | 17 flagged, all judged false alarms (see smaller findings, text boxes 1 to 3 pixels narrower than the text inside them) |
| My own keyboard script: Tab order and visible focus ring on all 12 controls, tick box Space and Enter, mouse, Enter in Email and Password (empty, bad, good, Free, Pro), keyboard only new account, profile name Enter, resize and rotate | 158 | 15 flagged: Enter on the tick box does nothing (smaller finding), cursor lost after Enter (problem A), typed text lost when the window is resized across 600 (problem B) |
| My own edge checks: 17 passwords and 20 profile names, listed below | 37 | 0 |
| My own flows script at 10 sizes: Apple, Google, Facebook notes, Free to /ad, Pro to /, both test buttons and the Workout button, new account to profile name step to Home with no ad and the Menu name with a number, controls on the profile step | 150 | 0 |
| Builder's check-sign-in.py, once each at phone, narrow, tablet, desktop, w600, w640, w768, w920, w1025 | 911 | 0 |
| Builder's check-sign-in.py prod, once at phone and desktop | 53 | 0 |
| Builder's check-shell.py, 1 rep each at phone, tablet, desktop (run in parallel) | 1,114 | 0 |
| Production file search (5 strings, client and server) and production page at 4 sizes | 14 | 1 (the server folder, decision above) |
| `npx tsc --noEmit`, `npx expo lint`, `npx eslint . --max-warnings 0` | 3 | 0 (all exit 0) |

Total about 5,300 checks. The test build is left running on port 8082 (built with the flag, test box confirmed present).

## Problems found

### A. Enter leaves the cursor nowhere (small, keyboard)
How to see it: open /sign-in?signedOut=1, type "bad" in Email, press Enter. The message "Enter a correct email address." shows but the cursor is in no box (the page body has focus). The same happens with an empty Email, and with a good email plus an empty Password and Enter pressed in the Password box ("Enter your password."). Clicking Sign in or Forgot password? with the same inputs puts the cursor in the right box. The change note says each message puts the cursor in the right box; that is true for clicking, not for Enter. Cause (inferred): the box lets go of focus when Enter is pressed, after the screen asked it to keep focus. Same at 390 and 1440 (verified). Pressing Enter in Password with a bad email does move to Email correctly.

### B. Typed text is lost when the window crosses 600 wide (small)
How to see it: open /sign-in?signedOut=1 at 700 wide, type an email, narrow the window to 500. The Email box is empty (verified). Going from 1200 to 1000, and turning a phone from 390x844 to 844x390, keep the text (verified). A tablet turned on its side stays in the wide layout, so this only hits unusual cases (a computer window dragged narrow). The cause is that the phone and wide layouts are different trees, so the form starts again (inferred from the code and the result).

## Mismatches against the tickets and wire diagram
- **Enter in Email:** now matches GYM-97 (the first run found it did not).
- **Order of the lower controls:** wire diagram lists Create account and Email me a sign-in link, then the 13 tick box. The build puts the tick box between Sign in and Create account. Sensible, and the change note asks Ryan. Not a failure.
- **Create account** does not send a confirm email (wire diagram); this is in the change note's not-built list.
- The tick box sits in a row of its own on all sizes; it is not on the mockup boards (change note says so).
- Everything else compared matched the wording: the tagline on phone and the two line version on wide layouts, the three Continue buttons, "or with email", the hints "you@example.com" and "Your password", hidden password letters, Forgot password? messages, Sign in, Create account, Email me a sign-in link, and the Test only wording. No two-factor sentence.
- Order of controls and Tab order at all 7 widths: Apple, Google, Facebook, Email, Password, Forgot password?, Sign in, tick box, Create account, Email me a sign-in link, then the two test buttons. Every one shows a visible focus ring (pixels change when focused).

## What each behaviour did (verified)
- Free sign in goes to /ad; Pro goes to / ; Apple, Google, Facebook each show "Continue with X is not connected yet in this build." and stay on the page.
- Test new session goes to / with no ad and the Workout button opens /pick-exercises. Test current session goes to / and Workout opens /workout. At 10 sizes.
- New account: good name goes to / with no ad text, Menu shows the name with a number between 1 and 9999 (seen 9969, 5158, 9546, 2504).
- Passwords on Create account: 12 characters accepted, 11 refused ("The password needs at least 12 characters."), a space is not a symbol ("needs a symbol"), no number, no letter, 3 missing ("at least 12 characters, a number and a symbol."), 4 missing, a single space ("at least 12 characters, a letter, a number and a symbol."), 12 accented letters accepted, 11 refused, 12 Japanese characters accepted, 10 emoji plus "a1" (12) accepted, 9 emoji plus "a1" (11) refused, a trailing tab accepted, no tick gives "Tick the box to say you are 13 or older.".
- Profile names: "ab" (2) and 24 letters accepted, 25 refused ("Pick a name of 24 characters or fewer."), 1 character, spaces only and empty refused ("Pick a name of at least 2 characters."), ADMIN, Admin, Gym Bro, g y m b r o, Support_, support, GYMBRO, "a d m i n", "_admin_" all "That name is reserved. Pick another.", "  Ryan  " accepted trimmed, "name!" and "na-me" refused with the letters, numbers, spaces and underscores message, "shit" refused as not allowed, "Ünï99" accepted.
- Fonts: all visible text is Barlow or Barlow Condensed (checked on elements that hold text, at 15 sizes).
- No bottom bar, rail, side menu or Menu button on Sign in or on the profile name step, at all sizes.
- Profile name step: the only things a person can do are type a name and press Continue (or Enter). There is no Back, Close or Sign out. On the web the browser Back button still leaves the page; on a real phone I could not check what Back does. Worth a decision from Ryan (unchanged from the first run).

## Smaller findings (not failures)
- Enter on the tick box does nothing (Space works). The code comment says Enter also ticks. Normal checkboxes use Space only, so this is harmless; the comment is wrong.
- 1025 wide: the big tagline wraps leaving "3D." alone on the second line.
- 1920 wide: the form stretches to 900 pixels, very long buttons (unchanged from the first run).
- The 17 flagged layout items are the picture panel's small text and the Forgot password? note, whose text measures 1 to 3 pixels wider than its box; nothing is cut in the screenshots.
- A style called testBox is left unused in sign-in.tsx (the real one is in test-box.tsx). Lint does not complain.
- Carried over from the first run, not re-tested in full: the stand-in offensive word list refuses names like "Scunthorpe", "ADM1N" slips past the reserved check, a name of only underscores is accepted, the email check is loose ("a@b.c" passes), the Password box tells password managers it is a current password even on Create account, the page title is empty.

## Not checked
- A real iPhone, a real Android phone, Safari, Firefox, Edge: not checked. Only Chrome on a computer with the window set to phone, tablet and computer sizes. Everything above is from the web build.
- Native builds (whether the test box is removed from iPhone and Android production bundles): not checked.
- On screen keyboard, hardware Back, swipe back, screen readers (only the page attributes were read): not checked.
- Everything in the change note's not-built list (needs the server): out of scope.

## Verified versus inferred
- Verified by running the app and reading screenshots and measurements: all three earlier fixes, problems A and B (symptoms), all tables above, the production page and the file searches, lint and type results.
- Inferred, not confirmed in code or library source: the cause of problem A (focus released after Enter) and problem B (different layout trees restart the form).
