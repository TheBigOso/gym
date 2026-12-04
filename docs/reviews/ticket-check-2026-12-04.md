# Ticket check, 2026-12-04

Every control on the 18 mockup screens (phone, tablet and desktop) was checked against the tickets GYM-00 to GYM-93, and every line of docs/decisions.md was checked against the tickets. GYM-94 (Pro plan) was written after the check started, so gaps about Pro prices and the Pro list are already closed by it.

Controls are counted in groups: ten identical set rows count once.

| Screen | Covered | Partly | Missing |
|---|---|---|---|
| 1 Sign in | 7 | 3 | 0 |
| 2 Free plan ad | 3 | 1 | 0 |
| 2a Go Pro | 3 | 5 | 0 |
| 3 Home | 15 | 3 | 4 |
| 4 Pick exercises | 27 | 6 | 0 |
| 4a Search all exercises | 11 | 1 | 0 |
| 5 Workout | 48 | 5 | 0 |
| 6 Stats | 7 | 6 | 0 |
| 7 Leaderboard | 21 | 4 | 1 |
| 7a Weight class | 5 | 2 | 0 |
| 8 Social | 8 | 3 | 4 |
| 8a Consent | 14 | 5 | 1 |
| 9 Profile | 17 | 6 | 2 |
| 9a Progress photos | 5 | 4 | 0 |
| 10 AI coach | 9 | 4 | 1 |
| 11 Settings | 3 | 2 | 1 |
| 12 Developer panel | 11 | 3 | 0 |
| 13 Menu | 12 | 4 | 2 |
| **All screens** | **226** | **67** | **16** |

Decisions log: 185 lines covered, 8 partly, 10 missing, 19 replaced by later decisions.

The per-screen detail follows, then the two decisions log checks.

# Screen 1 Sign in

## Missing or partly covered

- Continue with Google (partly): a ticket needs to add Google to the GYM-03 list of sign-in methods, with its own setup task, the same matching-email linking rule as Facebook, and a line that it works on iPhone, Android and web.
- Create account (partly): a ticket needs to say what the button does step by step: the fields it uses, password rules, email confirmation, the message when the email is already registered, and that it leads to the profile name and #tag step.
- Email me a sign-in link (partly): a ticket needs to say what pressing it does (email required, confirmation message, where the link opens, expiry and resend) and add an acceptance line.
- Not a control, not counted: the text "Two-factor sign-in is available in Profile, under Privacy." conflicts with the tickets. GYM-66 (newer) takes two-factor off the Profile page for now, and GYM-03 puts it under Profile, Security, not Privacy. A ticket needs to say this line is removed from the Sign in screen until two-factor comes back.
- Not a control, not counted: no ticket says what the screen shows when sign-in fails (wrong password, unknown email, cancelled Apple, Google or Facebook sign-in, no connection), and there is no forgotten password flow in the tickets or the mockup.

## In tickets but not on the mockup

- First-login step: a new user picks a profile name and #tag number before Home (GYM-03 build and 03.6). No mockup screen shows this step, and no ticket says whether it comes before or after the free plan ad (GYM-74).
- Two-factor code entry at sign-in: GYM-03 acceptance says a user can "sign in with a code" and admin accounts need 2FA (03.8, 03.10). The mockup has no code entry step. GYM-66 defers two-factor on Profile but does not say GYM-03's sign-in parts are deferred too.
- Pro accounts skip the ad and go straight from sign-in to Home (GYM-74). The mockup sends every sign-in button to the ad; this is fine as behaviour but is not shown.
- If the ad cannot load, sign-in goes straight to Home (GYM-74). Not shown.
- Sign out returns to this screen (GYM-03, GYM-66). No effect on the mockup, listed for completeness.
- On desktop, Enter submits the form (GYM-22). Not shown, behaviour only.


# Screen 2 Free plan ad

## Missing or partly covered

- Play the countdown again (partly, GYM-82): the ticket needs one sentence saying this button is a mockup helper only and must not be built into the app (or, if Ryan wants it for testers, that it is test-only and removed before release like Skip).

## In tickets but not on the mockup

- GYM-82: Home opens by itself when the countdown reaches 0. The mockup needs a tap on "Continue to Home" instead.
- GYM-82: a progress bar next to the countdown. It is not in the screen's control list or visible text, so it could not be confirmed from the mockup file.
- GYM-74: if the ad cannot load (no connection, no ad available) the app goes straight to Home. The mockup shows no such state.
- GYM-74: a Pro account never sees this screen, and a second sign-in or open on the same day (any device) skips it. Not shown on the mockup (these are rules, not controls).
- GYM-74 and GYM-82: once a real ad network replaces the placeholder, a real skip button appears "when the ad allows skipping" and follows the network's rules. The mockup shows only the test Skip.
- GYM-93: the two test-only sign-in buttons skip this screen and open Home. Not shown here (they live on Sign in).
- Stale wording to tidy: GYM-42 (and its task GYM-42.6 "skip countdown") and the QA line GYM-49.5 still say the video ad plays before the first workout of the day. GYM-74 replaces that with "right after sign-in", so GYM-74 wins, but GYM-49.5 would test the old rule as written.


# Screen 2a Go Pro

## Missing or partly covered

- Back to Home: a ticket needs to say which screen Back opens (Home always, or the screen the user came from) for each way into the Go Pro page.
- Stay on Free: a ticket needs to name the landing screen and say whether a user who came from the daily video ad still has to watch the ad before reaching Home.
- Go Pro on the sample locked card: a ticket needs to say whether this button is for show only or does something (for example scrolls to "Choose your subscription").
- Search field on tablet and desktop: a ticket needs to say the search field shows in the top bar on pages other than Home at tablet and desktop size, and where its results open.
- Navigation: a ticket needs to describe the "gymbro" name in the desktop sidebar (opens Home), the profile chip at the bottom of the desktop sidebar (opens the Menu) and the "Your profile" button on the tablet rail.

Not controls, but asked for in this check (prices and plan contents):

- Prices: no ticket states the Pro monthly or yearly price. GYM-75 says the prices are placeholders and "still Ryan's decision", and has an open acceptance line "Ryan has set the monthly and yearly prices, and whether Yearly is chosen first". GYM-42.1 is the research task on competitor pricing. A ticket needs the two prices and the default plan before the page can be built.
- What Free includes: stated in GYM-42 (browse every muscle group and exercise, create and save workouts, see sets and reps, log sets, with ads). This matches the mockup's Free card.
- What Pro includes: GYM-42 says statistics, leaderboards and "the advanced features", with no ads, and leaves the list of advanced features as "Ryan's call before build". The mockup still shows "[decide which, for example AI coach, offline downloads, challenges]". decisions.md (2026-12-03) has Ryan's answer: Pro gets stats, leaderboards, progress photo compare and the AI coach, marked "no ticket yet". A ticket needs to carry that answer, lock those screens for Free, and settle offline downloads and challenges.
- Ad timing wording: GYM-42 says the video ad plays before the first workout of the day; GYM-74 (newer, wins) says right after sign-in. The mockup's Free card follows GYM-74. GYM-42.6 and GYM-49.5 still use the old wording.

## In tickets but not on the mockup

- Restore purchases (GYM-42: "restore purchases and cancel anytime", task GYM-42.7 "purchase and restore flow", acceptance "Buying, restoring and cancelling Pro work"). The mockup has no Restore purchases control.
- The message shown when a purchase fails or is cancelled (GYM-75). The mockup shows no error state.
- A way to cancel Pro (GYM-42 acceptance says cancelling works on iPhone, Android and the web). The mockup only has the line "Cancel anytime", with no control, and no ticket says where the user cancels.
- A Go Pro entry in the menu (GYM-75: "Every other Go Pro button in the app (locked Stats and Leaderboards, Remove ads on a banner, the menu) opens the same page"). The sidebar and rail shown on this screen have no Go Pro entry.
- Related gap in both tickets and mockup: nothing says what the Go Pro page shows to an account that is already Pro (current plan, renewal date from GYM-75.1, change plan).


# Screen 3 Home

## Missing or partly covered

- Your profile button (missing): a ticket needs to say the round profile button sits in the phone top bar and the tablet rail on every screen and opens Profile.
- All history (missing): a ticket needs to say the "All history" link in Recent workouts opens Stats, and on which view.
- gymbro logo (missing): a ticket needs to say the logo at the top of the desktop sidebar opens Home.
- Account chip on desktop (missing): a ticket needs to say the chip shows the photo, name#tag and current focus, and that tapping it opens the Menu.
- Search (partly): a ticket needs to say what tapping a muscle group result does now that the group page is removed, and to change "seven groups" to nine.
- Start workout (partly): a ticket needs to settle whether it opens Pick exercises (GYM-81) or starts the workout on the Workout screen (GYM-92 and the mockup), which exercises it uses, and what the "Today is push day" card shows.
- Workout settings, Settings and Privacy rows (partly): a ticket needs to say whether Workout settings and Settings are one screen or two, and what Privacy opens.

## In tickets but not on the mockup

- GYM-38: a small "Set your workout focus" card on Home until the user picks a goal and style.
- GYM-05: a friendly empty state for a new user with no history, in place of Recent workouts and Last session.
- GYM-93: the earlier-day card "You left [day]'s workout unfinished" with Resume workout and a "Finish it now" button.
- GYM-14: a star on every exercise in Recent workouts (the mockup only has star buttons on the Favorites rows).
- GYM-13: the search results view (Muscle groups section, then Exercises section) and the "No matches" empty state.
- GYM-18: a "Download for offline" button on each muscle group and on Favorites, and an "Offline" badge in the top bar.
- GYM-92: the short message saying the workout was stopped.
- GYM-02: tapping the active tab again scrolls the page back to the top.
- GYM-22: on desktop, pressing "/" puts the cursor in the search bar.
- Mockup link that disagrees with its ticket: Change goes to Pick exercises on the mockup, but GYM-81 says it opens Settings.


# Screen 4 Pick exercises

## Missing or partly covered

- Navigation (partly): a ticket needs to say what the "Your profile" button in the top bar, the gymbro logo and the desktop user chip open, and list the full desktop side menu.
- Search box on the muscle groups step (partly): a ticket needs to say what it searches, what tapping a group or exercise result does inside Pick exercises, and settle one label for all sizes.
- Cardio and Stretching tiles (partly): a ticket needs to say what these two tiles do in the pick flow now (hidden, disabled with a "coming later" note, or selectable) and after GYM-34 and GYM-36.
- Change on the Today bar (partly): a ticket needs one line saying Change opens the muscle group step and keeps picks and numbers.
- Download for offline (partly): a ticket needs to say exactly which exercises this button downloads on Pick exercises, how it differs from the automatic download in GYM-53, and whether it is free or Pro.
- Close set N and Done with set N on "Your workout" (partly): GYM-90 needs to say both close the editor and keep the numbers, and that Done here does not mark the set as done.

## In tickets but not on the mockup

- Saved workouts list at the top of Pick exercises; picking one loads its exercises and numbers (GYM-81, task 81.4). The mockup only has the "Saved workouts" line in the desktop side menu.
- "Workout in progress, Resume" bar on this screen while a workout is running (GYM-48, GYM-92).
- Download details: size shown first, progress bar, check mark on downloaded exercises, "Offline" badge and greyed "Needs connection" rows (GYM-18, GYM-53).
- Message when the filters match nothing (GYM-51) and message when a picked group has no exercises (GYM-83).
- Message when the user tries to turn off the last check box in the standard panel (GYM-89).
- Small looping animated preview on each exercise row (GYM-06); cannot be confirmed from the control list.
- Equipment drop-down on desktop (GYM-51 asks for it on every size; the control list shows it on phone and tablet only).
- Older items that newer tickets replaced, no action needed: typing a number for sets, reps and weight (GYM-44), the Both / first / second switch and Remove button (GYM-06), the "Loaded from" banner (GYM-51; its page was removed, but GYM-81 does not say whether a loaded saved workout shows a similar marker).


# Screen 4a Search all exercises

## Missing or partly covered
- Navigation (partly): a ticket needs to say that the gymbro logo opens Home, that the desktop account chip opens the Menu, and whether the rail, sidebar and phone bottom bar are shown and usable while the Search all exercises sheet is open (and that picks made in the sheet are kept if the user leaves that way).

## In tickets but not on the mockup
- GYM-70: a clear message when the search or the checked groups match nothing. The mockup has no empty state.
- GYM-14: a star toggle on every exercise in search results. The mockup rows have no star to tap; they only sit under a Starred heading.
- GYM-70: picked exercises are marked in the list. The control list does not show a picked mark on any row, so confirm the mockup draws one.
- GYM-70: picks made in the sheet carry back to Pick exercises. The mockup does not do this (the ticket says so).
- GYM-70 and GYM-68 say this sheet and the Leaderboard "Pick an exercise" sheet use the same search and list, but GYM-21 describes that sheet with body-area chips, and this one uses a drop-down with checkboxes. No ticket settles which the Leaderboard sheet uses.
- GYM-02: the bottom bar is on every screen with no exceptions. The phone version of this screen shows no bottom bar.
- GYM-53: an exercise picked here starts its 3D model download in the background (no control; nothing to show on the mockup).


# Screen 5 Workout

## Missing or partly covered

- Ask the coach about this exercise (partly, GYM-19): a ticket needs to say it opens the AI coach with the current exercise already named in the question, and how the user gets back to the workout.
- All exercises link in Similar exercises (partly, GYM-45): a ticket needs to say it opens Pick exercises (filtered to this exercise's muscle group or not), now that the muscle group page is gone.
- Add a YouTube link (partly, GYM-40, GYM-26, GYM-87): a ticket needs to say who sees the box (every user or only Ryan), and whether an added video shows at once or waits for a check.
- Reply on a comment (partly, GYM-87, GYM-15): a ticket needs to say what a user's reply looks like once sent (under the comment or as a new comment naming the person) and whether that person is notified.
- Search box on tablet and desktop (partly, GYM-13, GYM-22): a ticket needs to say the search bar shows on the Workout screen at those sizes and what tapping a result does while a workout is in progress.

Smaller gaps inside covered rows (not counted above):
- Desktop gymbro logo (opens Home) and desktop profile chip (opens the Menu) are not written in any navigation ticket.
- No ticket says whether a checked set can be unchecked.
- No ticket gives limits for a typed weight or typed reps.
- The ad banner's place on this screen differs between GYM-42 (below Why it works) and the mockup (below the videos); GYM-60 does not list it.

## In tickets but not on the mockup

- GYM-15: edit and delete your own comment, "Show more" (20 at a time), and the 500-character counter.
- GYM-15: the profanity filter message when a comment is refused.
- GYM-63: the "Sending" mark on a comment written offline.
- GYM-16: the "Thanks, we'll review this." message and the once-a-day limit message for the same type.
- GYM-40: the admin list to reorder and remove videos per exercise.
- GYM-26: upload your own short video, with like and Report on each video (later layer).
- GYM-25: share a workout or rep scheme from the player (its storyboard line names the player; no share button is on the mockup).
- GYM-52: pause as its own state, the still image before Play, the loading message and the try-again message for the 3D model; the phone full-screen (Fill) view.
- GYM-48: the progress dots beside "Exercise 1 of 4".
- GYM-61: the "Do this exercise again to see your progress" state for a new exercise.
- GYM-62 and GYM-91: the short confirmation messages after swap, add, set removed and set brought back.
- GYM-89: the message when the user tries to turn both check boxes off.
- GYM-58 and GYM-39: the "No good research found yet" state and the "not yet reviewed" mark.
- GYM-56: the plain play-button card when a thumbnail cannot load.
- GYM-19: "Apply to workout" from the AI coach fills this screen's sets and reps (the button lives on the coach page).
- Old wording that newer tickets replaced and that should be cleaned up: GYM-07 "Start" control and "last note" in 07.4, GYM-60 still lists "Your last note" (removed by GYM-85), GYM-08 says marking a set done opens the next one (GYM-55 says it closes), GYM-09 "skip".


# Screen 6 Stats

## Missing or partly covered
- Navigation extras ("Your profile" picture shortcut, gymbro logo, desktop user chip): a ticket needs to say that the profile picture opens Profile, the logo opens Home and the user chip opens the Menu, on every screen.
- "Share this workout to friends' activity" switch: a ticket needs to say what is posted when it is on, who can see it, and how it fits with the Profile sharing switches (GYM-20).
- "Save as a workout": a ticket needs to say what gets saved, how the saved workout is named, and what the user sees before or after landing on Pick exercises.
- "Pick up where you left off": a ticket needs to say what the button opens, whether the "Where you left off" card shows after Finish, and how it differs from Back to the workout.
- Search box on tablet and desktop: a ticket needs to say the search box shows on Stats (and other screens) at those sizes and where a tapped result goes.
- Desktop Favorites panel rows: a ticket needs to say the panel shows beside Stats on desktop, that a row opens that exercise on the Workout screen, and what the "Last" and "Not done in" lines mean.

## In tickets but not on the mockup
- GYM-76: the finish-up card and the floating Done must be hidden when Stats is opened from the menu or Home. The mockup always shows them (the ticket says so).
- GYM-10: Stats must be reachable from Home and from the menu. The mockup menu and desktop sidebar have no Stats line; the bottom bar has none either.
- GYM-10 and GYM-33: a chart comparing this session with the last one, with a legend, stays on the page. The phone mockup shows only an "Against last time" column, no such chart.
- GYM-61: the plain-words line ("Today you are 10 lb above where this range started") and the "Do this exercise again to see your progress" state for a new exercise are not visible in the phone text.
- GYM-65: the one-exercise view (top weight, change in the range, sessions, estimated one-rep max) is in the ticket; the phone text only shows the Total workout view, so it could not be checked here.
- GYM-73: "See all your stats" at the end of the page. GYM-76 leaves it out of the merged card, so it is likely dropped, but no ticket says so.
- decisions.md line 253: stats are a Pro feature, with no ticket yet. The mockup shows no Pro notice on Stats.


# Screen 7 Leaderboard

## Missing or partly covered
- All privacy settings (missing): a ticket needs to say this link opens the privacy part of Profile and where Back returns to.
- Close on the exercise picker (partly): GYM-68 needs to say Close leaves the picker and keeps the current exercise and ranking.
- Done on the class chooser (partly): GYM-68 needs to say Done closes the chooser, keeps the chosen classes, and what happens if the chooser is left another way.
- Search muscle groups and exercises on tablet and desktop (partly): a ticket needs to say the GYM-13 search sits in the top bar of every screen on tablet and desktop, and what tapping a result does from the Leaderboard.
- Navigation (partly): a ticket needs to say the gymbro logo goes Home, the tablet "Your profile" button opens Profile, and the desktop profile chip opens the Menu.

## In tickets but not on the mockup
- Report button on top-100 entries (GYM-21, GYM-21.5).
- Sort the board by either column, weight moved or the ratio (GYM-21). GYM-68 says the list is always sorted by weight moved, so this conflict needs settling.
- Age group filter on the world ranking (GYM-21).
- "Pending review" label on a held entry, with optional video proof (GYM-21.6). The mockup only has a sentence about the 20 lb rule.
- Exercise picker extras: body-area chips, starred, recent, then A to Z, with the current pick check-marked (GYM-21). The mockup picker shows only a search box and a list.
- A star on each class in the chooser, with starred classes listed first and shown as on/off buttons under the leaderboard (GYM-21). The mockup shows stars only on screen 7a.
- An "All weight classes" entry in the class list (GYM-21). The mockup uses Clear weight class for this.
- Nothing-to-show message that suggests a longer range or clearing the weight class (GYM-68).
- Pro notice or locked card with Go Pro when the user is on the free plan (GYM-42, GYM-67).
- Other friend boards: workout streak, most improved, personal records (GYM-21).
- Create a challenge is on tablet and desktop only; GYM-87 does not say whether the phone Leaderboard has it.
- GYM-49.3 still checks ten time ranges up to "all time"; GYM-65 changed this to eleven stops ending at 5 years.


# Screen 7a Weight class

## Missing or partly covered

- Star the N lb class (partly): a ticket needs to say what a star does on 7a and on the Leaderboard (stays in place or moves to the top of the list, shows as a quick button under the leaderboard or not, does not tick the class), settling GYM-21 against GYM-71.
- Navigation (partly): a ticket needs to say that the gymbro logo opens Home, the "Your profile" button on the tablet rail opens Profile, and the desktop profile chip shows name, tag and focus and opens the Menu.

## In tickets but not on the mockup

- Bottom bar on phone: GYM-02 and GYM-67 say the bottom bar is on every screen with no exceptions, but the phone version of 7a lists no bottom bar (only Close, Select all, Clear, the rows and Confirm). A ticket should say whether 7a is a full-screen sheet without the bar on phone.
- GYM-67 calls this a "weight class sheet" that opens over the Leaderboard page; the mockup shows it as its own screen with the rail and sidebar on tablet and desktop.
- GYM-21: an "All weight classes" entry in the list, and starred classes listed first. Neither is on the mockup (the mockup uses Select all and Clear weight class, and keeps the list in weight order).
- GYM-71: the other Confirm labels, "Confirm: show 1 class" and "Confirm: show everyone". The mockup shows only the 3 classes state.
- GYM-71.1: saving the user's ticked classes (not only the starred ones) between visits. Nothing on the mockup shows this.


# Screen 8 Social

## Missing or partly covered

- "Your profile" button, top right (missing): a ticket needs to say the round profile button sits in the top bar on phone and tablet, shows the user's photo or initial, and opens Profile.
- "Activity" and "Challenges" jump links (missing): a ticket needs to say these two links scroll the Social page to Friends' activity and to the challenge card, and on which sizes they show.
- "gymbro" name on the desktop side menu (missing): a ticket needs to say that clicking the app name opens Home.
- Account chip at the bottom of the desktop side menu (missing): a ticket needs to say it shows the photo or initial, name#tag and this week's focus, and what clicking it opens.
- "Create a challenge" (partly): a ticket needs to describe what opens on tap (the form, the list of metrics, the date range, inviting friends), what happens on Save or Cancel, and where the new challenge appears.
- Search box on tablet and desktop (partly): a ticket needs to say the GYM-13 search box is in the top bar of Social (or of every screen) on tablet and desktop, and that it is not shown on phone.
- "Settings" and "Privacy" menu lines (partly): a ticket needs to settle where each line opens (the Settings screen, and one named privacy place), because GYM-20, GYM-46 and the mockup disagree.

## In tickets but not on the mockup

- GYM-20: adding a friend by searching a profile name, exact name#tag, name or email. The mockup has no friend search box.
- GYM-20: a "People you may know" list (Facebook and contact matches), each with a send request control.
- GYM-20: incoming friend requests with accept, and a friends list with remove and block.
- GYM-20: a friend's profile page that shows only what they share, with "Private" for the rest. Names in the activity list are not links on the mockup.
- GYM-20: invite by QR code, and the phone share sheet for the invite link.
- GYM-20: the "Find friends from Facebook" consent screen (Connect Facebook / Not now) and the "Share with friends" consent screen shown the first time a friend is added. Only the contacts consent screen (8a) has a board.
- GYM-20: people who did not sign in with Facebook should see no Facebook section; the mockup shows "From Facebook" to everyone.
- GYM-22: in desktop browsers the "From your contacts" button should be hidden and invite links shown instead; the desktop mockup shows it.
- GYM-21: joining a challenge, inviting friends to one, and the winner badge when it ends. The mockup shows one live challenge with no join or invite control.
- GYM-25: shared workouts, routines and rep schemes posted to friends' activity, with "Save to my workouts". The mockup activity list has no shared workout post.


# Screen 8a Consent

## Missing or partly covered

- All privacy settings (missing): a ticket needs to say this link under the three switches opens the privacy part of Profile.
- From your contacts, Allow contacts, Not now on desktop (partly): a ticket needs to settle whether desktop browsers hide the contacts button (GYM-22) or show it as the mockup does, and what Allow contacts does in a browser.
- Navigation extras (partly): a ticket needs to say the gymbro logo opens Home, the tablet "Your profile" picture opens Profile, and the desktop profile chip opens the Menu.
- Search box on Social, tablet and desktop (partly): a ticket needs to say the Home search bar (GYM-13) also sits in the top bar of other pages on tablet and desktop and works the same there.
- Close on the exercise picker (partly): a ticket needs to say Close shuts the picker and leaves the chosen exercise as it was.
- Done on the weight class chooser (partly): a ticket needs to say Done closes the chooser and keeps the chosen classes.

## In tickets but not on the mockup

- GYM-20: after Allow contacts, matched contacts show under "People you may know" with a request and an accept, and contacts not on the app get an Invite button that opens the share sheet. No mockup shows this result.
- GYM-20: the phone's own permission prompt appears only after Allow contacts, with a one-line reason first, and iOS limited access (pick only some contacts) is supported. Not shown.
- GYM-20: "Not now" never asks again in that session. Not shown.
- GYM-20: Privacy must list Contacts with an on/off switch and a "Delete my contact matches" button. The consent screen says "Change this anytime in Profile, under Privacy", but no mockup has a contacts switch or that button. GYM-20 also says Settings then Privacy, while the mockup says Profile, under Privacy.
- GYM-20: two more consent screens with exact copy, Find friends from Facebook (Connect Facebook, Not now) and Share with friends (Choose what to share, Keep everything private). There is no mockup board for either.
- GYM-20: the exact copy is three lines with no headings. The mockup adds three headings (Only matches, Nothing uploaded, You stay in control) and a fourth line about Profile, which breaks "three lines at most".
- GYM-22: on desktop browsers the contacts button is hidden and invite links are shown instead. The mockup shows the button and the pop-up on desktop.
- GYM-67: Social has no leaderboard of its own, only a card that opens the Leaderboard page. The tablet and desktop background of this board still shows the full Leaderboard panel, and lacks the "Open the leaderboard" card, "Create a challenge" and "Resume" that the Social board has.


# Screen 9 Profile

## Missing or partly covered
- "gymbro" logo (desktop sidebar), missing: a ticket needs to say the logo opens Home.
- Account chip (desktop sidebar), missing: a ticket needs to say the chip opens the Menu and what the "Focus" line shows.
- Settings and Privacy links (desktop sidebar), partly: a ticket needs to say which screen each one opens, because the mockup sends both to Profile while GYM-69 and GYM-20 name a Settings screen and a privacy list.
- Height box, partly: a ticket needs to say when height saves (there is no Save button in Body) and which values are accepted in each unit.
- Compare with my last photo, partly: a ticket needs to name this link, say it opens 9a Progress photos on the compare view, and say whether it is Pro only.
- Close on the friends preview, partly: a ticket needs to say Close shuts the preview and returns to the same place on Profile.
- Disconnect Facebook, partly: a ticket needs to say what happens when Facebook is the only sign-in, whether it asks first, and what happens to Facebook friend suggestions.
- Search box on tablet and desktop, partly: a ticket needs to say the Home search bar (GYM-13) also shows at the top of Profile and other screens on tablet and desktop.

## In tickets but not on the mockup
- GYM-66: Log weight "adds it to the list" of weigh-ins. The mockup shows only the latest weigh-in and the chart, no list.
- GYM-66: the email change confirmation step and the "name and number taken" message have no mockup state beyond the sample check.
- GYM-11: removing the profile photo (falls back to the default picture) and the circle crop. The mockup has only Change photo.
- GYM-11: free tag numbers are suggested when one is taken. Not shown.
- GYM-11: first and last name "stay private unless the user chooses to show them". There is no switch for this.
- GYM-12: each progress photo has an editable date and shows the body weight. The mockup shows the date only.
- GYM-33: an overall weight score "in the profile" with time ranges. Not shown.
- GYM-20: "Delete my contact matches", the contacts and Facebook permission switches, and the notification switches under "Settings, Privacy". Not on Profile, although the mockup's Privacy link opens Profile.
- GYM-03 (tasks 03.8 and 03.9): a Security screen in Profile for two-factor sign-in. GYM-66 takes it off the page for now, but GYM-03 was not updated to match.
- GYM-02: a menu button on every screen. The phone Profile shows "Back to Home" and no menu button.


# Screen 9a Progress photos

## Missing or partly covered

- **Navigation extras (partly):** a ticket needs to state that the desktop gymbro logo opens Home, the desktop profile chip opens the Menu, and the tablet rail has a "Your profile" link to Profile.
- **Flexed (partly):** GYM-87 needs to add Flexed next to Front, Side and Back, in the build line, the function review and the QA check.
- **Search box on tablet and desktop (partly):** a ticket needs to say the search box is in the top bar on every screen at tablet and desktop size (not only Home), and where a muscle group result opens now that the group page is removed.
- **Post this comparison to friends switch (partly):** a ticket needs to say exactly what happens when it is turned on and off: where the post shows, what is in it, how it ties to the Profile "Progress photos" switch, and that it is saved and off by default.

## In tickets but not on the mockup

- GYM-12: a compare view where the user picks any two photos and sees them side by side. The mockup only compares last time with today, with no way to pick other photos.
- GYM-12: the photo date can be edited. The mockup shows no control to change a date.
- GYM-12: a timeline grid of all photos with date and body weight. "See all my photos" leads to it, but there is no mockup board for that list, and no control to delete an older photo (GYM-12 says any photo can be deleted; the mockup only has "Delete today's photo").
- GYM-66: on Profile, "Add" a progress photo and a remove button on each photo. This is on the Profile screen, but it overlaps "Take today's photo" and "Delete today's photo" here; no ticket says the two are the same action.
- GYM-12: where photos are analysed and stored, and with what consent, is still an open decision (points to GYM-47 and GYM-50). The mockup shows no consent step before the first photo.
- decisions.md (2026-12 Free and Pro line, "no ticket yet"): progress photo compare is a Pro feature. No ticket says it, and the mockup shows no Pro notice on this screen.


# Screen 10 AI coach

## Missing or partly covered

- Privacy settings link in "What the coach can see" (missing): a ticket needs to describe this tablet and desktop panel, what it lists, and that the link opens the privacy part of Profile.
- Navigation (partly): a ticket needs to say that the "Your profile" button in the top bar opens Profile, the gymbro logo goes Home, the desktop account chip opens the Menu, and the desktop sidebar always shows the full menu list.
- Search muscle groups and exercises on tablet and desktop (partly): a ticket needs to say the Home search (GYM-13) is also in the top bar of the AI coach page (and the other screens) on tablet and desktop, with the same results.
- Change it (partly): GYM-78 or GYM-79 needs one line saying what happens on tap and how the next-workout card changes after the AI coach answers.
- Undo on the next-workout card (partly): GYM-78 or GYM-79 needs to say what Undo takes back (the accepted workout), when the button shows, and what the card looks like after.

## In tickets but not on the mockup

- Offline: the screen says there is no connection and keeps the draft (GYM-19).
- Daily message limit per user, and the message shown when it is reached (GYM-19).
- Consent before the first video upload, with where the video is kept and for how long, and a way to delete the video (GYM-47). The mockup shows no consent step and no delete control on the video message.
- Size and length limits stated before a video upload (GYM-79).
- Listening state for Talk, the microphone permission prompt, and the message when permission is refused (GYM-79).
- Replies read aloud or spoken (GYM-19, GYM-47); no control for this is on the mockup, and GYM-79 does not say if it stays.
- Undo for "Add to today's workout" (GYM-79); the mockup's only Undo is on the next-workout card.
- Safety answer when the user mentions pain (GYM-19).
- Weekly summary on request (GYM-19).
- "Ask the coach" button in the player as a second way in (GYM-19); not part of this screen.
- Old wording to settle: GYM-19 and CLAUDE.md still say "Apply to workout"; the mockup and GYM-79 say "Add to today's workout".
- Not a ticket yet: decisions.md says Pro gets the AI coach ("no ticket yet"), so no ticket says what a Free user sees on this page.


# Screen 11 Settings

## Missing or partly covered

- Save button (missing): a ticket needs to say whether goal and style save on tap or only on Save, what message shows, and where Save goes (back to where the user came from, for example Home when opened from Change, not always Pick exercises).
- Style choices (partly): a ticket needs to settle whether Style is one choice or two (a split such as full body, plus a set scheme such as straight sets), fix the default to match, say how a set scheme works with the standard sets and reps gear (GYM-89, GYM-90), and cover the explanation line under the list.
- Search box on tablet and desktop (partly): a ticket needs to say the top search box shows on this screen (and other screens) on tablet and desktop and works the same as the Home search in GYM-13.
- Navigation small gaps (row counted as covered): a ticket should say the gymbro logo opens Home, that the desktop profile chip ("TheBigOso#7777, Focus: muscle size") opens the menu and shows the current focus, and that Back returns to Home when Settings was opened from Change on Home (the mockup always says "Back to Profile").

## In tickets but not on the mockup

- GYM-81 says Change on Home's "This week's focus" tag opens this screen. The mockup has no way back to Home from it: Back goes to Profile and Save goes to Pick exercises.
- GYM-38 and GYM-09 keep two values, a default goal and "this week's focus" (the `workout_settings` table has both). The mockup shows only one goal list. After GYM-81 removed the Workout tab switch, no ticket says whether the weekly focus is still separate from the goal picked here.
- The mockup's intro text says "For a quick switch each week, use This week's focus on the Workout tab." The Workout tab was removed by GYM-81, so this text is out of date and should point to the tag on Home.
- GYM-38: until the user picks, the app uses a default (Muscle size, full body, straight sets). The mockup does not show this "nothing picked yet" state on the screen.
- GYM-02 lists "Workout settings", "Settings" and "Privacy" as three menu lines, and GYM-69 calls this screen "11 Settings". The mockup titles it "Workout settings" and sends the Settings and Privacy lines to Profile. No ticket says what the plain "Settings" line opens.
- GYM-87: no tap may be silent, so a saved choice needs a visible change or a short message. The mockup shows no saved message.


# Screen 12 Developer panel

## Missing or partly covered

- Search muscle groups and exercises (tablet and desktop top bar), partly: a ticket needs to say the GYM-13 search box sits in the top bar of every screen on tablet and desktop, and what picking a result does when you are not on Home.
- Give developer status to a friend, partly: GYM-77 needs to say what the button does when pressed (opens a friend picker, or gives status to the friend chosen from the name buttons).
- Sam#0088, Priya#2210, Marco#0519 friend name buttons, partly: GYM-77 needs to say which friends are shown, what a tap does (select or give at once), and how the new developer then appears in the list.

Small gaps on controls judged covered (worth one line each in a ticket):
- Send message: say an empty message is not sent.
- Remove: say whether there is a confirm step.
- Desktop sidebar: say the gymbro logo opens Home and the profile chip opens the menu.

## In tickets but not on the mockup

- GYM-77 function 5: the empty title message, the confirmation after Create ticket, and the form clearing are not shown.
- GYM-77 function 3: the chat line that says which GYM number was created after Approve is not shown.
- GYM-77 function 7: a new ticket appearing at the top of Recent tickets without reloading is not shown (the list itself is shown).
- GYM-43 and GYM-77 function 9: only the owner can give or remove status, so a friend with developer status should see the list without Remove and without the Give button; the mockup shows only the owner's view.
- GYM-77 function 4: the Add a ticket form filled in from a draft after Edit first is not shown.
- GYM-22: Enter submits forms on desktop (applies to Send message and Create ticket); not visible on a mockup.
- GYM-85: the sample chat text about the rest timer is only an example and can be swapped (the rest timer itself is removed).


# Screen 13 Menu

## Missing or partly covered

- Identity header (phone and tablet), partly: a ticket needs to say the header shows the photo, name#tag and current focus, and that tapping it opens Profile.
- Settings line, partly: a ticket needs to say exactly what "Settings" opens, since screen 11 Settings is already the Workout settings page and the mockup sends this line to Profile.
- Privacy line, partly: a ticket needs to say where "Privacy" lands (the privacy part of Profile or its own list from GYM-20) and settle GYM-20 against GYM-46.
- Sign out, partly: a ticket needs to say the menu and the desktop sidebar have a Sign out line that does the same as Sign out on Profile (GYM-66).
- "gymbro" name on the desktop sidebar, missing: a ticket needs to say that tapping the app name opens Home.
- Identity card on the desktop sidebar, missing: a ticket needs to say what tapping it does on desktop (open Profile, or open the menu as the mockup does).
- Small gaps on covered lines (not counted): no ticket describes the "3" count on Saved workouts, the "New" tag on AI coach, or the "Muscle size" value on Workout settings.

## In tickets but not on the mockup

- Exercises line in the menu: GYM-67 (task GYM-67.4) and GYM-81 say the menu has an Exercises line that opens Pick exercises. Only the desktop sidebar shows it; the phone and tablet menus do not.
- Go Pro in the menu: GYM-75 says a Go Pro button in the menu opens the Go Pro page. The menu mockup has no Go Pro line at any size.
- Stats on desktop: GYM-10 says Stats is reachable from the menu, but the desktop sidebar has no Stats line (phone and tablet do).
- GYM-38 still describes a "This week's focus" switch on the Workout tab; that page is removed and GYM-81 wins, so nothing is needed on the menu.


# Decisions log, first half

PART: decisions lines 1-127
COUNTS: covered=80 partly=5 missing=4 superseded=15

Counted: 104 bullet lines. Not counted (they are not build wants): lines 95 and 96 (parked, decide later), line 99 (push approval), line 104 (mockup approval, already marked "no ticket needed").

## Missing or partly covered

### Missing
- Line 9: "Work through roughly 1,600+ GymVisual exercises as a to-do list ... animations are our own". No ticket; the library work is finished (2,871), so the line needs "no ticket needed" with that reason, or a ticket if more exercises are still to be animated.
- Line 10: "Separate exercises when movements differ". No ticket says it; the tickets only say "Do not rename exercises". A gym-domain ticket (GYM-06.1 or GYM-54.5) needs a rule that two different movements are never merged into one exercise.
- Line 13: "Render videos on my own PC ... split CI into parallel jobs". No ticket; CLAUDE.md has the render-on-PC rule only. A devops ticket needs to add rendering on Ryan's PC and CI split into parallel jobs (GYM-22.4 only builds the three app targets).
- Line 100: "The project report goes in as docs/project-report.md, and CLAUDE.md links to it". No ticket names the file. It already exists as a link in CLAUDE.md, so either mark the line "no ticket needed (done)" or add a task to keep the report up to date.

### Partly
- Line 11: "A daily scheduled review ('Gym app daily review') of the exercise models ... with fix prompts". GYM-17 only says its report "fits alongside the existing daily review"; no ticket owns the review itself (naming, movement, muscles, paste-ready fix prompts), so one ticket needs to state it and keep it running.
- Line 12: "use the full set of 20 parallel helpers end to end, including packaging and video rendering". GYM-35, GYM-39, GYM-40 and GYM-54 say 20 helpers, but none covers packaging and video rendering or a speed target against batch 8; a ticket needs to add those two steps and the timing goal.
- Line 14: "Keep skills.md and memory.md in the repo ... plus a 20+ agent playbook, a rollback tag, a status file and a new-chat starter prompt". GYM-24 reads skills.md and memory.md, but no ticket keeps them updated or covers the playbook, rollback tag, status file or starter prompt; a devops ticket needs to list all five.
- Line 51: "Run the tickets through Claude's Dispatch feature". Only the shared rules line mentions `dispatch-prompts.md`; no ticket task writes a prompt for each new ticket or checks the file matches the ticket list (GYM-31 is the natural place).
- Line 63: "Use OAuth as a login option, and offer two-factor authentication". OAuth is covered by GYM-03. Two-factor was put off on 2026-12-02 (GYM-66 takes it off the Profile page and says it "comes back later as its own ticket"), but GYM-03.8, GYM-03.9 and GYM-03.10 still build it now and no later ticket exists; GYM-03 needs updating and a later two-factor ticket needs creating.

### Superseded (for reference, no action unless noted)
- Line 18 (tap a group to list its exercises): GYM-86 (tap only selects, Next opens Pick exercises) and GYM-81.
- Line 21: replaced by line 87 (GYM-38).
- Line 37 (four tabs with Exercises): line 127, GYM-67 and GYM-81 (Home, Social, Workout, Leaderboard, AI coach).
- Line 52 (README write-up): line 100 (docs/project-report.md).
- Line 57 (tap one group, pick one exercise): GYM-44, GYM-86.
- Line 58 (screen called Exercise): GYM-69 names it "5 Workout". The shared rules at the top of the tickets file still say "Exercise page".
- Line 59 (forum, suggestions, stats order): GYM-60.
- Line 60 (weekly, monthly, quarterly, yearly stats page): GYM-65 (slider replaces the four buttons).
- Line 68 (30 days to all time): GYM-65 (eleven stops, 1 day to 5 years).
- Line 90 (focus switch on the Workout tab): GYM-81 (tab removed; focus tag on Home).
- Line 108 (ten stops with all time): GYM-65.
- Line 113 (sources below the videos): GYM-60 moves Why it works up under Sets and reps; GYM-39 still builds the lists but its text still says "below the videos".
- Line 118 (video ad before picking a workout): GYM-74 (right after sign-in). Banner ads stay in GYM-42.
- Line 120 (Exercises tab with nine tiles): GYM-67 and GYM-81.
- Line 122 (one or two groups for the day): GYM-44 (any number) and GYM-86 (picked on Home).

## Ticket cited but does not say it
none. Every ticket named on lines 92 to 127 was opened and does say it (GYM-02, GYM-06, GYM-07, GYM-08, GYM-21, GYM-38, GYM-39, GYM-40, GYM-41, GYM-42, GYM-48).

Old text left in cited tickets that a newer ticket overrides (worth tidying so builders are not misled):
- GYM-02 still lists four tabs with Exercises and a Workout tab with the focus switch (overridden by GYM-67, GYM-81); GYM-49.1 still tests for the Exercises tab.
- GYM-07 and GYM-44 send the Working muscles Change button "back to the Exercises tab"; GYM-83 says it opens the muscle group step.
- GYM-21 body, GYM-33 and GYM-34 still list the old time ranges with "all time" (overridden by GYM-65).
- GYM-42.6 still says the video ad plays before the first workout (overridden by GYM-74).
- Muscle group count disagrees: GYM-05, GYM-06 and GYM-70 say seven groups; GYM-02.3, GYM-44 and line 120 say nine tiles. No ticket settles which.
- Lines 6 to 15 (earlier decisions) carry no ticket id and no "no ticket needed", so the GYM-59.2 check script would fail on them.


# Decisions log, second half

PART: decisions lines 128-end
COUNTS: covered=105 partly=3 missing=6 superseded=4

118 bullet lines checked (128 to 253). Line 184 ("two home pages", marked no ticket needed) is counted as covered. Every ticket named on a line was opened and read.

## Missing or partly covered

### Missing (all six are the lines marked "no ticket yet: foundation planning")

- Line 246: "set it, draw it out, connect all the dots, look at each and every ticket ... draw up a wire diagram of how everything flows". Needs a foundation ticket for the full ticket audit (every control on every screen has a ticket) followed by a wire diagram of the whole flow, with Ryan's sign-off. GYM-59 reviews decisions against tickets but does not check buttons or draw a diagram.
- Line 249: "The mockup is good enough. Start building the app foundation". Needs a ticket (or an update to GYM-32) that closes the mockup phase, logs the sign-off, and says each thing is built and tested once in the real app, not again in the mockup.
- Line 250: "First a flowchart of how everything fits together, with a ticket for every button". Needs a flowchart ticket: one diagram of all 13 screens and their sheets, every button drawn as an arrow, and each arrow labelled with its ticket id. No ticket mentions a flowchart.
- Line 251: "Stack: Rust for backend services, React Native with Expo ..., TypeScript ..., Postgres on Supabase". Needs a stack decision ticket. GYM-22 still says "Recommended stack ... An alternative is ... Capacitor. Pick one", and no ticket mentions Rust at all or says which services are Rust and which are edge functions.
- Line 252: "Every ticket says what I said, how to build it with code, and its testing. Every function is tested 10 times, and formatting is checked 10 times at phone, tablet and desktop". Needs a ticket for the ticket template (what Ryan said, how to build it, tests) and the 10-times testing rule, added to GYM-28 and the GYM-80 release gate. No ticket says 10 times.
- Line 253: "Free gets muscle groups, sets, reps, weight, every 3D model and adding workouts. Pro gets stats, leaderboards, progress photo compare and the AI coach". Needs a Free versus Pro ticket (or a rewrite of GYM-42) that lists the split as decided and adds the locked state to every Pro screen; GYM-42 still says which advanced features are Pro "is Ryan's call before build". See the contradictions below.

### Partly covered

- Line 183: "The time range should be the slider, kept congruent everywhere" (eleven stops). GYM-65 and GYM-61 say it, and GYM-21 has an update line, but GYM-21's build text, acceptance and task 21.1 still say ten stops ending in "all time", GYM-33 (overall weight score, tasks 33.5 and 33.6) still says ten ranges to "all time", and check task GYM-49.3 still tests "the ten time ranges ... to all time". A ticket needs to update those three to the eleven stops.
- Line 211: "It should say Finish and bring you back home, or ask AI for a critique ... set up your next workout". GYM-78 builds it, but says the accepted next workout is offered "on Home and on the Workout tab" (build text and task 78.3); the Workout tab was removed by GYM-81. GYM-78 needs to say where the accepted workout shows now (Home and the Saved workouts list on Pick exercises). Its button label "Ask AI for a critique" also differs from "Ask the AI coach" in GYM-79.
- Line 216: "Consent is 8a, Progress photos is 9a, the Menu is 13". The list inside GYM-69 has these, but GYM-69's title, acceptance and both tasks still say "ten screens" and "1 to 10", while GYM-81 expects "the same 1 to 13 order". GYM-69 needs its title, acceptance and tasks changed to 1 to 13.

### Superseded (for reference)

- Line 145: last 10 workout plans under the muscle groups (GYM-44, GYM-51). Replaced by line 244 and GYM-81: Repeat a recent workout stays out, and a Saved workouts list sits on Pick exercises. GYM-51 (task 51.4) and GYM-53 still mention Repeat a recent workout.
- Line 175: slider with ten stops ending in "all time". Replaced by line 183 and GYM-65: eleven stops, no all time.
- Lines 195 and 196: screen numbers (2 Home ... 10 Settings). Replaced by line 207 and GYM-69: the ad is 2, Home is 3, and every later screen moved down one.

## Ticket cited but does not say it

No cited ticket is missing the want outright. Three cited tickets say it in one place and the opposite in another:

- Line 135 cites GYM-44 for "select multiple muscle groups". The build text says any number, but the acceptance ("One or two groups can be picked") and task 44.3 ("one or two selections") were not changed. GYM-86 does cover it properly.
- Line 128 and 129 cite GYM-43 for developer status. The first build line says developer status, but the acceptance and task 43.2 still say "owner account" and "owner-only menu row". GYM-77 does cover it properly.
- Line 183 cites GYM-21 for the eleven-stop slider. See the partly entry above.

Also: GYM-67 cites GYM-49 for "If the leaderboard is a Pro feature". GYM-49 is the validation pass; the Pro ticket is GYM-42.

## Free versus Pro contradictions

No ticket puts a Free feature behind Pro. The problems are Pro features that tickets give to everyone, and a flow that walks Free users into locked screens:

- GYM-42: says which advanced features are Pro "(for example AI coach, offline downloads, challenges) is Ryan's call before build". That is now decided: AI coach and progress photo compare are Pro. Its locked cards cover only Stats and Leaderboards. It also names offline downloads as a possible Pro feature, which would clash with "every 3D model" on Free if downloads (GYM-18, GYM-53) were locked.
- GYM-75: lists the Go Pro buttons as "locked Stats and Leaderboards, Remove ads on a banner, the menu" only. Nothing for a locked AI coach or a locked photo compare. The mockup Go Pro text says only "statistics, leaderboards and the advanced features".
- GYM-72, GYM-76 and GYM-73: every Finish opens Stats, and Done opens the Leaderboard, for every user. Both are Pro. No ticket says what a Free user sees after Finish. The finish-up card (the workout note, and "Save as a workout", which is the Free feature "adding workouts") lives on the Pro Stats page.
- GYM-61, GYM-84 and GYM-33: the "Your stats" card with the live chart and slider sits on the Workout screen for every user, with no Pro lock. Stats are Pro.
- GYM-78: the Leaderboard after a workout offers "Ask AI for a critique" to everyone. The AI coach is Pro.
- GYM-19, GYM-47 and GYM-79: the AI coach is in the bottom bar and fully usable, with only a daily message limit. No ticket says it is Pro or shows a locked state. GYM-62 and GYM-87 are not affected.
- GYM-12 and GYM-66: the photo compare view and the AI comparison are open to everyone. Progress photo compare is Pro; no ticket says whether taking and keeping photos stays Free.
- GYM-67: says "If the leaderboard is a Pro feature". It is, so the "if" should go, and the citation should be GYM-42 (see above).
- GYM-21 and GYM-68: no mention of Pro on the leaderboard or challenges; only GYM-42 and GYM-67 carry the lock.
- Consistent with the decision: GYM-74 (ad gone with Pro), GYM-75 "Stay on Free", and GYM-42's Free list (browse every group and exercise, create and save workouts, sets and reps, log sets).
