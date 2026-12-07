# GYM-03.5 and part of GYM-03.6, GYM-97.3 and GYM-111: the Sign in screen, with a stand-in for the server

**Ticket:** GYM-03 Sign in, rewritten by GYM-97 (the screen), GYM-101 (password rule), GYM-110 (Forgot password), GYM-111 (first login), GYM-93 (test-only box), GYM-148 (13 or older) · **Skill lane:** `skill:expo-app` · **Branch / PR:** `gym-03-sign-in-screen`
**Date:** 2026-12-06

## What changed
Screen 1, Sign in, is built on phone, tablet and computer. It has the app name and tagline, the Apple, Google and Facebook buttons, the "or with email" line, the Email and Password boxes, Forgot password?, Sign in, the "I am 13 or older" tick box, Create account, Email me a sign-in link and, in test builds only, the dashed Test only box with its two buttons. A new account goes on to the "Pick a profile name" step and then to Home.

Everything that needs the server is a stand-in for now: Sign in and Create account let the person in as a test user, and Apple, Google and Facebook say they are not connected yet. The checks and messages that need no server are real.

## Why
Real sign in needs a Supabase project, which does not exist yet (GYM-01), and Apple, Google and Facebook accounts that Ryan sets up with each company. Ryan chose on 2026-12-06 to build the screen first with a stand-in, so the screen can be checked and the real sign in plugs in later.

## Screenshots
| | Phone (390 px) | Tablet (1024 px) | Desktop (1440 px) |
|---|---|---|---|
| After | ![](media/GYM-03/signin-phone.png) | ![](media/GYM-03/signin-tablet.png) | ![](media/GYM-03/signin-desktop.png) |

There is no Before: Sign in was a placeholder with one button.

More pictures:
- The whole phone screen, with the Test only box: ![](media/GYM-03/signin-phone-full.png)
- The password rule message on a phone: ![](media/GYM-03/signin-phone-rule-message.png)
- The profile name step, refusing a reserved name: ![](media/GYM-03/signin-phone-profile-name.png)
- A message on a computer (Forgot password?): ![](media/GYM-03/signin-desktop-message.png)
- The smallest phone, 360 wide: ![](media/GYM-03/signin-phone-360.png)

## Recording
[media/GYM-03/signin-demo.mp4](media/GYM-03/signin-demo.mp4): on a phone, Sign in with empty boxes, a bad email, Forgot password?, Apple, the password rule, the profile name step refusing "admin", then a good name and Home.

## How it was tested
- [x] Tests run and passing: `gymbro/scripts/check-sign-in.py`, in Chrome against the built web app (a test build), on the final build: 10 times on a phone, a tablet and a computer (3,053 checks), and 3 times at each of six more widths, 360, 600, 640, 768, 920 and 1025 (1,824 checks). 4,877 checks, 0 failed.
- [x] Production build: built without the test flag, the Test only box and both its buttons are not on the screen (`check-sign-in.py ... prod`) and none of the browser files contain them. The web server file `dist/server/_expo/server/render.js` still contains the box's code, behind a check on `process.env.EXPO_PUBLIC_TEST_BUILD` that a production server never sets (the separate check served a production build with it set, and the box still did not show). That is not "not in the build" in the strict sense of GYM-93, so the release check GYM-93.3 must look at that folder too.
- [x] The frame test `gymbro/scripts/check-shell.py` still passes: 1,114 checks (phone 400, tablet 394, computer 320), 0 failed. Its signed-out step now types an email and a password first, because Sign in now checks them.
- [x] Lint passes (`npx expo lint`, `npx eslint . --max-warnings 0`) and typecheck passes (`npx tsc --noEmit`).
- [x] Checked on: Chrome, at phone (360 and 390), tablet and in between (600 to 1025) and computer (1440 and 1920) widths, and a phone turned sideways.
- [ ] Not checked on: a real phone (Ryan's Pixel look is the next step), an iPhone, Edge.
- [ ] Acceptance items are left unticked: most of them need the real server.

What the test covers, each time: every control is on the screen at each size and nothing scrolls sideways or is cut off; the tagline reads the phone way on a phone and the short way, with the smaller line, on a tablet and computer; the box hints; the password letters are hidden; an empty email, a badly formed email (no at sign, no dot, a space) and an empty password each show their message and put the cursor in the right box; Free sign in goes to the ad and Pro goes to Home; Enter in the Password box signs in; Forgot password? and Email me a sign-in link each show the right message for an empty, a bad and a good email and stay on the screen; Apple, Google and Facebook each show their note; Create account refuses 11 characters, no number, no letter, no symbol and an empty password, with the right words, makes no account without the tick, and accepts capitals only, small letters only, a mix and exactly 12 characters; the password rule is not applied on Sign in; the profile name step refuses an empty, a 1 character, a 25 character, a bad character, a reserved (Admin, ad_min, Support, gymbro) and an offensive name, accepts exactly 24 characters, and a good name goes to Home with a number after it shown in the Menu; the two test buttons go to Home, and Workout then opens Pick exercises for a new session and the workout in progress for the current session.

## Validation
Validated by a separate run with fresh context, twice.
- First run: [docs/validation/GYM-03-sign-in-screen-first-run.md](../validation/GYM-03-sign-in-screen-first-run.md) · Result: FAIL on web. It found 3 real problems, now fixed: from 600 to about 920 wide (an iPad held upright) the form was squeezed so narrow that buttons and messages were cut, down to 48 px at 600; the "I am 13 or older" box could not be ticked from the keyboard; and the Test only box's code was inside the production browser files.
- Second run, on the fixed build: [docs/validation/GYM-03-sign-in-screen.md](../validation/GYM-03-sign-in-screen.md) · Result: PASS on web, about 5,300 checks, 0 failed. It confirmed the three fixes. iPhone and Android not checked. It found two small things: Enter with a problem took the cursor out of every box (fixed afterwards, and now tested), and typed text is lost if a window is dragged across 600 wide (left as is, see the follow-ups).

## Code diff in plain words
Sign in is one screen file with two parts: the form and the profile name step. The checks that need no server (email, password rule, profile name rules) are plain functions in one file, so the server can repeat them later and a test can call them. Three small shared pieces are new: a button, a box to type in, and a tick box. A test-build flag decides whether the Test only box shows. A new setting remembers that a new account has no ads on its first day.

## Files touched
- `gymbro/src/app/sign-in.tsx`: the screen, on all three sizes, and the profile name step.
- `gymbro/src/auth/rules.ts`: the email check, the password rule, the profile name rules, the stand-in number.
- `gymbro/src/components/button.tsx`, `text-field.tsx`, `check-box.tsx`: shared button, box and tick box.
- `gymbro/src/config.ts`: whether this is a test build.
- `gymbro/src/state/session.ts`: a new `noAdsToday` stand-in.
- `gymbro/scripts/check-sign-in.py`: the new browser check. `gymbro/scripts/check-shell.py`: types an email and password before Sign in.

## Not done / follow-ups
- Everything that needs the server: real sign in, Apple, Google and Facebook, the emailed sign-in link, the confirm email, the wrong password message and the wait timer, the warning email, the daily ad check, Set a new password, and the real list of refused names. These come with GYM-97.1, GYM-102 to GYM-110 and GYM-01.
- The picture of the 3D athlete from the mockup is not on the screen yet. The tablet and computer left side is a plain dark panel with the words; the phone has no picture.
- The stand-in messages under the Test only box and for the emailed links say plainly that nothing is sent in this build.
- Typed text in the boxes is lost if a window is dragged across 600 wide, because the phone and wide layouts are separate. Turning a phone sideways keeps the text. This only shows on a dragged desktop window.
- The profile name step has no Back, Close or Sign out. A person there can only pick a name. Whether it needs one is an open point below.
- Small looseness of the stand-in checks: the email check accepts "a@b.c"; the refused word list also refuses harmless names such as "Scunthorpe"; "ADM1N" and a name of only underscores are accepted; the Password box is marked as a current password even on Create account; the page title is empty. The server will own the real versions.
- Open points for Ryan (below).

## Open points for Ryan
- The "I am 13 or older" tick box (GYM-148) is not on the mockup's Sign in boards. It is built as a row under Sign in, always visible, and Create account says "Tick the box to say you are 13 or older." if it is not ticked. Keep that, or show the box only after Create account is pressed?
- The profile name step is built as a second view on the Sign in screen, not a new screen, and no mockup board shows it yet. Its words are my first draft: "Pick a profile name", and the refusal messages in `rules.ts`.
- The exact words of the password rule message are my draft: "The password needs at least 12 characters, a number and a symbol." (GYM-101 leaves them open).
- Should the profile name step have a way back, such as Use a different email or Sign out? Today a person there can only pick a name.
- A symbol is built as anything that is not a letter, a number or a space (GYM-101's suggested reading).

## How to undo
Revert the pull request. Nothing is stored and no data changes.
