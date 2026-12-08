# Wave 1, stream 7: Social and Consent (screens 8 and 8a)

**Tickets:** GYM-153 (challenges hidden), GYM-20, GYM-67, GYM-87, GYM-98, GYM-157 to GYM-164, GYM-171, GYM-204, GYM-205 · **Skill lane:** `skill:expo-app` · **Branch:** `wave1-social`
**Date:** 2026-12-07

## What changed
Screen 8, Social, and screen 8a, Consent, are no longer placeholders.

**Social (screen 8)**
- Phone: an Activity jump link at the top, highlighted, that scrolls to Friends' activity. The Challenges jump link, the challenge card and Create a challenge are not shown at all (GYM-153).
- A Leaderboard card that opens the Leaderboard page.
- Friends' activity: personal records, finished workouts, streaks, shared workouts and routines, and posted photo comparisons, newest first, only from friends (and the person's own posts).
  - Kudos: one tap adds one, a second tap takes it back (count and pressed state change). The person's own posts show a count, not a button.
  - A friend's name opens their profile page: only the parts they turned on, "Private" for the rest (GYM-161). That page has no mockup yet, so it is a plain sheet.
  - Shared workout: exercises with sets and reps, weights only when the friend included them, a saves count, and Save to my workouts, which says it was saved and changes to Saved.
  - Posted photo comparison: the two photos with their dates only, never the What changed text. On the person's own post, Remove takes it down at once with no question and says "Post removed" (GYM-205).
- Find friends card, top to bottom:
  - Friend search: part of a profile name, the exact name#number, part of the private name, or the exact email. Results show name#number with Send request (changes to Request sent), Friends, or Accept. People who turned off being found and blocked people never show. Searching yourself says "That is you."
  - Friend requests with Accept and Decline. Decline removes it at once and shows "Request declined." with Undo for about 10 seconds (GYM-204).
  - My friends: the name opens their profile; Remove and Block ask first (Remove or Block, and Cancel), then act at once and say so. Their posts leave the activity list.
  - Add friends: From your contacts, From Facebook, From Google (only in a browser on a computer, with "Only finds people already on gymbro."; From Facebook gets the same note there), Copy an invite link, Show my QR code, Scan a code.
  - In a browser, From your contacts opens a short note (contacts are read in the phone or tablet app) with Copy an invite link and Close; it never opens the contacts consent (GYM-162). In the phone app it opens screen 8a.
  - People you may know after a consent was allowed: matches with Send request, and contacts not on gymbro with Invite (share sheet, or copy in a browser that has none), which changes to Invited.
  - Messages when a finder found nobody or the phone prompt was refused.
  - The plain line "Nothing is shared with friends until you turn it on in Profile, under Privacy."
- Every tap shows a change or a short message at the bottom (GYM-87).
- Tablet and computer: activity and Find friends side by side when the page is at least 760 wide; one column below that.

**Consent (screen 8a)**
- Contacts: the GYM-163 wording, three headings with one line each, two equal buttons (Allow contacts, Not now) and the fourth line "Change this anytime in Profile, under Privacy." No Close button; both buttons open Social. Phone: full screen, no bar. Tablet and computer: a pop-up over the covered frame (the shell already does this).
- `/consent?kind=facebook` and `/consent?kind=google` use the same layout for From Facebook and From Google (see open questions about their words).

## Not in this stream (needs someone else)
- Search box in the top bar on Social at tablet and computer sizes (wire diagram) lives in `src/shell/shell.tsx`, which only shows it on Home and Pick exercises.
- Saved workouts (stream 3) should list the copies saved from Social: `useSocial().saved` holds the post ids.
- Profile (stream 8): the Contacts card switch should open `/consent`, and Delete my contact matches should call `deleteContactMatches()` from `src/social/store.ts`. Show my QR code on Profile can reuse `QrSheet` from `src/social/sheets.tsx`.
- A real QR code needs a QR drawing package; Copy on a phone needs a clipboard package; Scan a code needs the camera; contacts need the contacts package. None are installed, and installing is not allowed in this wave.

## Stand-ins
All in `src/social/stand-in.ts` and `src/social/store.ts`; reset on reload; nothing is sent anywhere.
- People, friends, requests and posts are made up. The invite link is `https://gymbro.example/invite/<code>`.
- Allow contacts, Connect Facebook and Connect Google read nothing; they turn on stand-in matches. Address switches for tests: `?social=new` (no friends, requests or posts), `?contacts=none`, `?contacts=refused`, `?facebook=none`, `?google=none`.
- The QR code is a white square that says it is a stand-in, with the link under it. Make a new code changes the link.
- Ryan's answers above changed Remove, Block, the picture link, the card order, two consent lines, Show more and the Share screen.
- The test-only button "Open 8a Consent" (`open-8a`) stays on Social in test builds.

## How it was checked
- `scripts/check-social.py` (new), 1 run each after Ryan's answers: phone 169 checks, tablet 167, desktop 170, 0 failed. It covers every control above, including the Remove and Block questions (Cancel, Escape, confirm), the picture link, the card order, the Facebook fourth line, the Share with friends screen (both buttons, once only), Show more on posts, friends, requests and search, and the new note wording, plus: jump link, leaderboard card, kudos (tap, second tap, Enter), name to profile and back (Close and Escape), weights only when included, Save to my workouts, Remove own post and no Remove on friends' posts, search by profile name, name#number, name, email, hidden and blocked people, yourself, no match, Send request, Accept, Decline with Undo and the bar going after about 10 seconds, Remove, Block, From Google only on a computer, the Facebook note, Copy an invite link (clipboard read back), Scan a code, the QR sheet and Make a new code, the contacts note in a browser, the Facebook and Google consent and their suggestions, the contacts consent wording, equal buttons, footer under them, fits one screen, Allow, Not now, no matches, refused, a brand new person, the open-8a test button, a long name, 44 px touch targets, names on every control, and no sideways scroll at 10 widths from 320 to 1440 on Social and both consent kinds.
- `scripts/check-home.py phone 1`: 177 checks, 0 failed. `scripts/check-shell.py phone 1`: 400 checks, 0 failed (rerun after Ryan's answers and the validator fixes).
- `npx tsc --noEmit` and `npx eslint . --max-warnings 0` are clean.
- After the last check run, only the search box hint was shortened ("Name, name#number or email") so it is not cut off on a phone.
- Found and fixed while checking: on tablet and computer the pop-ups (QR code, friend profile, contacts note, consent) collapsed to 0 high because `flex: 0` on the web means a 0 basis; they now take their content's height. Also, values read from the store inside render were cached by the React Compiler (kudos count, search after Block); they are now passed the state.

## Proof
| | Phone (390) | Tablet (1024) | Desktop (1440) |
|---|---|---|---|
| Social | ![](media/GYM-153-social/social-phone.png) | ![](media/GYM-153-social/social-tablet.png) | ![](media/GYM-153-social/social-desktop.png) |
| Consent | ![](media/GYM-153-social/consent-phone.png) | ![](media/GYM-153-social/consent-tablet.png) | ![](media/GYM-153-social/consent-desktop.png) |
| My QR code | ![](media/GYM-153-social/qr-sheet-phone.png) | ![](media/GYM-153-social/qr-sheet-tablet.png) | ![](media/GYM-153-social/qr-sheet-desktop.png) |

Phone, Find friends card: ![](media/GYM-153-social/social-find-friends-phone.png)

Recording: [media/GYM-153-social/social-phone.mp4](media/GYM-153-social/social-phone.mp4): kudos, open a friend, save a shared routine, remove own post, accept and decline with Undo, search and send a request, From Facebook consent, contacts consent and the suggestions.

## Ryan's answers (2026-12-07, through the integrator) and what changed
- Remove friend and Block now ask first: a sheet with Remove (or Block) and Cancel. Escape and the X also cancel.
- The round picture on a friend's post also opens their profile (the person's own picture does not).
- Add friends now sits above My friends (order: search, Friend requests, Add friends, My friends, People you may know).
- The Facebook consent gets a fourth line under the buttons: "You can turn this off any time in Profile." Its third line (GYM-20) still says the same thing in other words; worth a look on the next pass.
- Share with friends is built at `/consent?kind=share`, same layout: headings "What friends see" (Everything is private until you turn it on. Pick exactly what friends can see: workouts, stats, body weight, progress photos, leaderboards.) and "You can change this" (Change it anytime in Profile, under Privacy.), buttons Choose what to share (opens Profile) and Keep everything private (back to Social, nothing turned on). It shows once, when the person's first friend is added. A test can see it with `?social=first`.
- Show more on long lists: activity, search results, Friend requests, My friends and People you may know show 5 rows, then 5 more per tap ("Show more (n)"). The empty-list wording is kept. `?social=many` gives 15 friends and 8 requests.
- The web contacts note reads "Contacts can only be found in the phone app."
- The Google consent keeps the stand-in wording.

## Fixes from the validator's review of 74edbf8
- On a post the round picture and the name are now one button. Name links, the post picture, the Leaderboard card and the Activity jump link are now buttons, so Enter and Space work (before, they could be reached with Tab but did nothing).
- A Free person no longer sees a posted photo comparison of their own (posting is Pro only); Pro still sees it with Remove.
- Searching your own name without the number also says "That is you." (others with the same name still show).
- Remove and Block do nothing for someone already removed or blocked: no second message, no duplicate blocked entry.

- Small finding: right after a sheet is closed with Escape, the first Space press on another control can be lost while focus goes back to where the sheet was opened. The check opens a fresh page before each keyboard test; worth a look by the validator.

## Still open
- Choose what to share opens Profile at the top; going straight to its What friends can see part needs a Profile anchor (stream 8).
- The friend profile page has no mockup; built as a plain sheet with the five sharing parts.

## How to undo
Revert the commit. Nothing is stored and no shared file changed.
