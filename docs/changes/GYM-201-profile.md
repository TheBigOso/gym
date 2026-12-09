# GYM-201 Profile and Progress photos (wave 1, stream 8)

**Ticket:** GYM-11 (Profile screen), GYM-66 (Profile controls), GYM-12 (Progress photo tracker), with GYM-165, GYM-169, GYM-170 and GYM-176. The file name says GYM-201, which is Recently removed workouts; kept so links keep working. Added by the ticket audit GYM-211 on 2026-12-08. Pull request 833.

**Screens:** 9 Profile, 9a Progress photos · **Branch:** wave1-profile · **Date:** 2026-12-07

## What changed
Screen 9 Profile and screen 9a Progress photos replace their placeholders. Every control on the wire diagram for the two screens works, using stand-in data on the device.

**Profile (9).** Phone and tablet show one column, computer shows two.
- Name and photo: the picture or initial with the name and number, which change as you type. Show my QR code opens a sheet with the code, the name, Make a new code (the old one stops working) and Close (Escape works too). On tablet and computer the sheet covers the frame. Change photo: Pro sets a stand-in picture, Free gets the locked card with Go Pro. Profile name box. Tag number: Pro types digits only, at most four, no leading zeros (0042 becomes 42), checked as you type. Free sees the number the app gave, and tapping it opens the locked card. The help line says whether the name is yours, free or taken. Save: Pro refuses a taken pair with "Not saved"; Free gets a new free number on a clash (GYM-169). Name or number can change once every 30 days, with the next allowed date shown (GYM-170).
- Private details: first and last name, email, phone (optional), year of birth (optional, four digits). Save checks each one. A changed email waits as pending until it is confirmed, and "Signed in as" keeps the old address until then.
- Body: the units choice (lb, ft or kg, cm) sets `units` in today's workout, so every screen shows the same unit. Height takes "5 ft 11.5", "5 11", "6'1" or "180.5" cm, between 3 ft 0 and 8 ft 11 (91 to 272 cm). It saves with Save, on leaving the box and on leaving the page (GYM-165). A height that cannot be saved on leaving goes back to the last saved one, with the decided message. Values are kept as typed, so switching units and back never drifts. Log weight refuses only an empty, zero or unreadable number, adds today's weigh-in, updates the latest line and adds a point to the trend chart. The Workout settings link shows the goal.
- Progress photos card: help text and Private tag. Add a progress photo first asks which pose (Front, Side, Back, or Cancel), then puts a stand-in tile with today's date at the front of the list, replacing today's photo of that pose. The X asks "Remove this photo? This can't be undone." with Remove and Cancel before removing. Compare with my last photo: Pro opens 9a, Free gets the locked card. Pro also has the photo comparison permission switch, which can only take permission back.
- What friends can see: five switches plus Let people find me, all off to start. Preview what friends see opens a panel under the button that follows the switches and never shows private details. Close shuts it, and tapping the button again also closes it.
- What the world can see: four switches, all off.
- Contacts: the switch opens the consent screen (8a) and stays off; see "Not in this stream". Delete my contact matches shows its message.
- Settings: Manage subscription and the Pro ends line (Pro only), Leaderboard opens sorted by (Weight moved or Lift / body weight), and Recently removed workouts, which opens a list with days left and Restore. An empty list says "Nothing removed in the last 30 days."
- Notices: four switches, all on.
- Sign-in: "Signed in as", the ways you sign in, Disconnect Facebook (removed at once when there is another way to sign in; when Facebook is the only way, an email and password form appears first, with the 12 character rule and Cancel), and Sign out (the same path as the Menu line: asks nothing).
- My suggestions: a stand-in list with status and the App team reply.

**Progress photos (9a).**
- The Private tag, a pose hint, and a dashed outline of the last photo on the empty Today frame. Four pose buttons, with Front picked first.
- Pro: Last time beside Today, with dates and body weight. Free: Today only, and one locked card in place of the side by side view and What changed (GYM-176).
- Take today's photo saves a stand-in photo for the picked pose with today's date and the latest weight. It never asks for permission. Delete today's photo does not ask first.
- What changed (Pro): Compare photos opens the permission sheet, which has two equal buttons, Allow and Not now, and the 30 day abuse-check wording. Not now sends nothing and shows "Allow photo comparison". Allowed shows the days between and the body weight then and now; change by body area is labelled as waiting on the service.
- Who sees this (Pro): the Post this comparison switch asks for permission first if needed, posts, and turns itself off again. While posted, a line with Remove shows; Remove does not ask and shows "Post removed". Deleting either photo takes the post down.
- See all my photos opens the list (newest first, with date, pose and weight), with Delete on each row and Delete all my photos, which asks first (Delete all, Keep them). Back to Progress photos returns to the screen.

## Ryan's answers (2026-12-07, through the integrator)
- Body weight has no limit. Any positive number is saved. Outside 50 to 1000 lb (23 to 454 kg) a gentle line shows: "That looks unusual. Check the number."
- The X on a progress photo tile asks first: "Remove this photo? This can't be undone." with Remove and Cancel.
- Profile "Add a progress photo" asks which pose first (Front, Side, Back), then saves that pose, replacing today's photo of that pose. Flexed is taken on Progress photos (9a).
- Kept as built: profile name 1 to 24 characters with no #; Free users see the outline of the last photo; Free users do not see Manage subscription, but do see "Leaderboard opens sorted by"; the draft permission wording; the comparison permission is turned on only from 9a; the posted line wording; notices start on.

## Checker findings fixed (second commit)
- A quick double tap on Restore restores one workout only; a second press within 0.7 seconds is ignored, so the row that slides under the finger is not restored.
- The QR sheet and the photo permission sheet move keyboard focus into themselves, keep Tab and Shift+Tab inside, and give focus back to the button that opened them (Show my QR code, Compare photos). The page behind is inert while they are open (`src/profile/use-dialog-focus.ts`, `useInert`).
- Escape closes the QR sheet, and acts as Not now on the permission sheet.
- The name line at the top previews only a name and number that could be saved (no more "Bad#Name#7777").

## Stand-ins (nothing leaves the device)
- `src/profile/store.ts` holds all profile data in memory, reset on reload. Address options for tests: `?facebookOnly=1`, `?photos=0`, `?removed=0`, `?nameChanged=1`. The session's `?plan=pro`, `?proEnds=9` and `?name=` work too.
- "Taken" names are a short list in the store, not the server.
- Photos: no camera, library, upload or AI service. Tiles are grey frames that say "Stand-in photo". The QR code is drawn from the name and says it cannot be scanned yet. The permission sheet says that no AI service is connected and nothing is sent. Email confirmation, billing, notices and Facebook are not connected, and each message says so.

## Not in this stream (integrator)
- World switches must stay in step with the same switches on the Leaderboard (stream 6). They are in `useProfile().world` for now; one shared store is needed.
- The contacts switch should turn on only after Allow contacts on 8a (stream 7). 8a's Allow can call `setProfile({ contacts: true })` from `@/profile/store`.
- Restore puts workouts in `useProfile().restoredWorkouts`. Saved workouts (stream 3) needs to read it, and its Remove should add to `removedWorkouts`.
- Leaderboard (stream 6) should read `useProfile().leaderboardSort` for the opening sort.
- The Menu and side menu "Privacy" line should open the privacy part of Profile; it opens the top for now.

## Checks
- `npx tsc --noEmit` and `npx eslint . --max-warnings 0`: clean.
- `scripts/check-profile.py` (new) covers every control of both screens, Free and Pro, touch target sizes, accessible names, and no sideways scroll from 320 to 1440 with a long name. Results are in the report and below.

| Check | Size | First commit | Second commit |
|---|---|---|---|
| check-profile.py | phone | 231 checks, 0 failed | 262 checks, 0 failed |
| check-profile.py | tablet | 232, 0 failed | 263, 0 failed |
| check-profile.py | desktop | 232, 0 failed | 263, 0 failed |
| check-home.py | phone | 177, 0 failed | not rerun (Home not touched) |
| check-shell.py | phone | 400, 0 failed | 400, 0 failed |

## Proof
`docs/changes/media/GYM-201-profile/`: Profile Free and Pro, the QR sheet, 9a Free, 9a Pro and the permission sheet at 390, 1024 and 1440 (`-full` images show the whole page), the new Which pose question, Remove this photo question and unusual weight line at three sizes (`9-add-photo-pose-*`, `9-remove-photo-confirm-*`, `9-unusual-weight-*`), and `flow-phone.mp4` (QR, tag rules, height, units, weight, preview, restore, photo, permission, post, remove, all photos).

## How to undo
Revert the commit. The two route files go back to `<Placeholder>`.
