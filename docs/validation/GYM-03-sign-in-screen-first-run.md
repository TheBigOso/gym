# Validation: GYM-03 Sign in screen (screen 1)

**Date:** 2026-12-06
**Validator:** Rachel (independent, did not build the change)
**Branch:** gym-03-sign-in-screen (staged, not committed)

**Result: FAIL on web.** Three problems need fixing (one serious). Everything else checked passed.

## What was checked, with counts

All on the web app in Chrome (a TEST build on port 8082, and a production build for the production checks). No app code was edited.

| What | Checks | Failed |
|---|---|---|
| My own scripts, written fresh: layout, messages, keyboard, focus, profile name step, Home and Menu, test buttons, production build, at 360, 390, 768, 1024, 1440, 1920 and sideways phone 844x390 | 732 | 4 real failures (the tick box and Space, see problem 2) plus the 768 layout failure (problem 1) that my first scripts caught as "cut off" text; the other flagged items were false alarms (see smaller findings) |
| Edge inputs I tried and wrote down the result of (emails, passwords, profile names) | about 80 | none are failures, see the tables below |
| Builder's script check-sign-in.py, once each at phone, 360, tablet, desktop | 374 | 0 |
| Builder's script check-sign-in.py prod, once each at four sizes | 86 | 0 |
| Builder's script check-shell.py, 1 rep at phone, tablet, desktop | 1,114 | 0 |
| `npx tsc --noEmit`, `npx expo lint`, `npx eslint . --max-warnings 0` | 3 | 0 (all exit 0) |

Total: about 2,390 checks. I read real screenshots at every size (top of page, the long page scrolled to the Test only box, forgot-password message, password rule message with all four parts missing, the profile name step with a refusal, and the Menu).

## Problems found

### 1. Serious: tablet portrait and every width from 600 to about 920 is broken
The tablet layout puts a fixed 520 pixel picture panel on the left, so the form only gets what is left. At 768 wide the form is only 136 pixels wide.

How to see it: open /sign-in?signedOut=1 at 768x1024 (also 820x1180 and 834x1194, the usual iPad Air and Pro sizes).
- The three buttons read just "Continue..." so a person cannot tell Apple from Google from Facebook. "Sign in" and the two Test only buttons are also cut with dots.
- The Email box hint is cut ("you@example.c").
- Press Create account with a short password: the message is squeezed into a column about 5 pixels wide and 972 pixels tall, one letter per line, running down the whole page (screenshot /tmp/valsignin/shots/c-768-rule3.png).
- "I am 13 or older" wraps onto two lines.

Measured form width (the Sign in button): 599 wide 559 (phone layout, fine), 600 wide 48, 640 wide 48, 700 wide 68, 768 wide 136, 820 wide 188, 834 wide 202, 900 wide 268, 920 wide 288, 960 wide 328 (the first width where nothing is cut), 1024 wide 392.
- At 600 and 640 the controls also run off the right edge of the window (Forgot password?, Create account, Email me a sign-in link, and at 600 every control).
- The builder's tests only used 1024 for tablet, so this was never seen.

### 2. The "I am 13 or older" tick box cannot be used with the keyboard, and does not tell screen readers its state
- Tab reaches the box and it shows a focus ring, but pressing Space does nothing (tried on the real box at 390, 1024, 1440, 844x390; the tick never changes). Enter does nothing either. The brief and normal checkbox behaviour expect Space to tick it.
- The box has role "checkbox" but no checked or unchecked state is ever published (aria-checked is missing, both before and after ticking by mouse). A screen reader cannot say whether it is ticked.
- A keyboard-only person therefore cannot tick it, and so cannot make an account.
- Cause (inferred from the code): the box is a Pressable with role checkbox; the web library only turns Space and Enter into a press for button roles. Not confirmed in the library source.

### 3. The Test only box code ships in the production build
- The production build does not show the box (checked at 390, 768 and 1440: no test-box, test-new-session or test-current-session on the page, and the builder's prod script passes).
- But the production JavaScript file (dist/client/_expo/static/js/web/sign-in-....js) still contains the box: the words "Test only: removed before release", "Sign in, new session (test only)", "Sign in, current session (test only)" and the ids test-box, test-new-session, test-current-session, each once, wrapped in a runtime "if isTestBuild". It is hidden, not removed.
- GYM-93 says "Not present in a production build" and GYM-93.3 asks for a build flag that removes the box and a release check that fails if present. The change note says only "not on the screen". Today the buttons only set a stand-in session, so there is no real risk yet, but once real sign in exists this is a back door waiting to be switched on. The EXPO_PUBLIC_TEST_BUILD text is not in the bundle (it was replaced at build time), so the flag is fixed at build time and cannot be turned on in the browser.

## Mismatches against the tickets and wire diagram

- **Enter in the Email box.** GYM-97 says "pressing Enter in either box does the same as pressing Sign in". The build moves the cursor from Email to Password on Enter, and only Enter in Password signs in. This is what the brief for this validation expects, so I pass it, but the ticket words and the build disagree. Ryan should say which he wants, and the ticket should be corrected.
- **Order of the lower controls.** The wire diagram lists Forgot password?, Sign in, Create account, Email me a sign-in link, then the 13 tick box last. The build puts the tick box between Sign in and Create account. This is sensible and the change note asks Ryan about it; not a failure.
- **Wire diagram Create account** (sends a confirm email, app unusable until confirmed) is not built, and is in the change note's not-built list. Not a mismatch.
- Everything else I compared matches the wording exactly: the tagline on phone and the two-line version on tablet and desktop, the three Continue buttons, "or with email", the hints "you@example.com" and "Your password", hidden password letters, Forgot password? messages ("Enter your email first." with the cursor put in Email, "Enter a correct email address.", "Check your email for a link to set a new password."), Sign in, Create account, "Email me a sign-in link" (message "Check your email for a sign-in link."), the Test only box wording, the two test buttons, no two-factor sentence, no bar, rail, side menu or Menu button on the screen.
- Every control present and in the order: Apple, Google, Facebook, divider, Email, Password, Forgot password?, Sign in, tick box, Create account, Email me a sign-in link, Test only box (test build only).

## What each behaviour did (verified)

**Sign in and flows (all seven widths where noted):**
- Free sign in goes to /ad. Pro (?plan=pro) goes to / (Home). Passed at all 7 widths.
- Create account with the tick, a good email and password shows the Pick a profile name step. Then Home at path / with no ad text. The Menu shows the name with #number. Numbers seen: 4451, 2126, 4382, 3729, 1335, 1673, 6700 (all inside 1 to 9999). The code makes 1 to 9999.
- Enter in the profile name box continues. Passed at all 7 widths.
- Test only, new session: opens / (Home), Workout main button then opens /pick-exercises. Current session: opens /, Workout then opens /workout. Passed at all 7 widths.
- Sign in does not apply the password rule: password "x" or 200 letters signs in.
- Order of messages on Create account: bad email first, then password rule, then the tick message.

**Email (Sign in):** " a@b.co " (spaces) accepted; "A@B.CO" accepted; "a@b", "a b@c.de", "a@@b.co" refused with "Enter a correct email address."; "a@b.c", "a@b..co", an emoji before the at sign, and "émile@exämple.com" are accepted (very loose, see smaller findings).

**Password on Create account (GYM-101):**
| Password | Result |
|---|---|
| exactly 12 small letters + number + symbol | accepted |
| exactly 12 capitals + number + symbol | accepted |
| 11 characters | "The password needs at least 12 characters." |
| 12+ with no symbol / no number / no letter | "needs a symbol" / "a number" / "a letter" |
| space as the only symbol (12 characters) | refused, "needs a symbol" (space is not a symbol, as ticket) |
| tab as the only symbol | refused, "needs a symbol" |
| 3 parts missing (abc) | "The password needs at least 12 characters, a number and a symbol." |
| 4 parts missing (a single space) | "The password needs at least 12 characters, a letter, a number and a symbol." (longest message) |
| accented letters, CJK letters, emoji, fullwidth letters | accepted as letters and, for emoji, as the symbol |
| Arabic-Indic digit, superscript 2, Roman numeral XII as the only number | accepted as a number |
| 74 characters, 202 characters | accepted, no error |
| leading space | accepted |
| paste (text inserted without typing) | handled like typing |

The messages wrap and never overlap Forgot password? or push Sign in off screen at 360, 390, 1024, 1440, 1920 and 844x390 (measured boxes), only at 768 is it broken (problem 1).

**Profile name (GYM-111):**
| Name | Result |
|---|---|
| empty, only spaces, 1 character | "Pick a name of at least 2 characters." |
| 2 characters ("ab") | accepted |
| exactly 24 | accepted |
| 25 | "Pick a name of 24 characters or fewer." |
| "ADMIN", "Admin ", "support", "SUPPORT", "Support_", "gymbro", "GymBro", "gym_bro", "Gym Bro", "g y m b r o" | "That name is reserved. Pick another." |
| "  Ryan  " | accepted, spaces trimmed |
| "ünï", "José 99", Japanese letters, "12", "1_" | accepted |
| "name!", "na-me", emoji, "ab" plus emoji, a tab inside | "Use only letters, numbers, spaces and underscores." |
| "shit", "Sh_it", "f u c k" | "That name is not allowed. Pick another." |

All match the ticket (2 to 24, letters, numbers, spaces, underscores; reserved admin, support, the app name; offensive refused).

**Back button and browser back on the profile name step:** the step has no Back, Close or Sign out control (only the name box and Continue), and Escape does nothing. Browser Back leaves the page for whatever was before it (the step is not its own address). Back from Home after a new account does not return to the step or the form. On the web nobody is trapped. On a real phone there is no browser Back, so the only way out of the step is to pick a name (not checked on a device). Worth a decision from Ryan.

**Keyboard:** Tab order is the visual order: Apple, Google, Facebook, Email, Password, Forgot password?, Sign in, tick box, Create account, Email me a link, the two test buttons, then out of the page. Same at 390, 1024, 1440, 844x390. Every control shows a visible ring (white and black outline; compared pixels with and without focus, 328 to 1,984 pixels change). Enter on Forgot password? works. Enter in Email moves to Password; Enter in Password signs in. Space on the tick box fails (problem 2).

**Fonts:** all visible text is Barlow or Barlow Condensed (Times New Roman showed up only on hidden style and script tags, not on screen).

**Accessibility:** Email and Password have labels. The message area is a live region (polite, role alert) on both the form and the profile step. Touch targets: Forgot password? 119x44, Create account 102x44, Email me a sign-in link 147x44, tick row 44 high, buttons 52 high, test buttons 44 high. All at least 44. Checkbox state: fails (problem 2).

**No chrome on Sign in:** no bottom bar, rail, side menu or Menu button at any of the seven widths, and none on the profile step.

**No sideways scroll** at 360, 390, 1024, 1440, 1920, 844x390 (and 599). Fails at 600 to 700 only for controls running off the edge (problem 1).

## Smaller findings (not failures)

- The offensive-name stand-in list also refuses innocent names: "Scunthorpe" and "Mishit" are refused. Ryan should know the real list needs care.
- Look-alike reserved names slip through: "ADM1N" is accepted. "administrator" and "Assistant" are accepted (fine by the ticket).
- A name of only underscores or spaces and underscores ("__", "_ _") is accepted. It follows the ticket words literally but is probably not wanted.
- Letters with a separate accent mark (a plus a combining accent) are refused as a name, but the same letter typed as one character is accepted. A person pasting from some keyboards may be refused with no clear reason.
- Two spaces inside a name ("Ry  an") are kept as typed.
- The email check is very loose: "a@b.c", "a@b..co" and an emoji before the at sign are accepted. Fine for a first check, the server must decide.
- The Password box uses "current-password" for autofill even on Create account. Password managers may offer the old password instead of suggesting a new one.
- The web page title is empty and only one heading (the phone tagline) is marked as a heading on phone.
- At 1920 the form stretches 900 pixels wide, with very long buttons and boxes. Readable, but looks stretched.
- The tagline box is 3 pixels shorter than its text at 1024, 1440, 1920 (my check flagged it). Nothing is visibly cut.
- The profile name step has the tagline and the gymbro name above it on a phone and sideways phone, so the step starts lower on the page on small windows. On a sideways phone (844x390) the Continue button is just in view.
- The stand-in note, "(Stand-in: no email is sent in this build.)", makes the Forgot password? and link messages three lines long on 360. They fit, nothing overlaps.
- The profile name step has the goal "muscle size" in the Menu ("Focus: muscle size") because the stand-in session has it by default, while GYM-97 says nothing about a goal is asked. It is not asked; it is only the default.
- A reload of the page puts the stand-in session back to the start, so "close the app in the middle of the profile name step" from GYM-111 cannot be checked until the server exists.

## Not checked

- A real iPhone, a real Android phone, Ryan's Pixel, Edge, Safari and Firefox: not checked. Only Chrome on a desktop, with window sizes set to phone, tablet and computer sizes.
- The on-screen keyboard on a phone (it covering the form), Android hardware Back, and swipe-back on iPhone: not checked, no device.
- Screen reader behaviour (VoiceOver, TalkBack): not run. Only the labels and attributes in the page were read.
- Everything in the change note's not-built list that needs the server (real sign in, Apple, Google, Facebook, the emailed links, confirm email, wrong password message and wait timer, daily ad check, Set a new password, real refused-name list): not in scope.
- The 3D athlete picture from the mockup (change note says it is not built).
- Whether the production bundle is the one that will actually ship (there is no release pipeline yet).

## Verified versus inferred

- Verified by running the web app and reading screenshots: problems 1 and 2 (symptoms), the production page having no test box, all tables above, regression script results, lint and type results.
- Verified by reading the built file: the Test only text and ids are present in the production JavaScript (problem 3).
- Inferred, not confirmed in library code: the reason Space fails on the tick box.
- Inferred, not tested on a device: how the missing Back control feels on a real phone.
