# Open questions from the ticket check, 2026-12-04

These are the points that neither a ticket nor the mockup settles. Nothing was guessed. Each has options to pick from. Until a question is answered, the point it covers is not built.


## Screen 1 Sign in

1. What is the password rule for Create account? Options: At least 8 characters, nothing else / At least 8 characters with a letter and a number / At least 12 characters
2. Must a new user confirm their email after Create account? Options: Yes, they click a link in an email before they can use the app / They can use the app right away and a confirmation email is sent / No confirmation email
3. What happens when Create account is pressed with an email that already has an account? Options: Show "This email already has an account. Sign in instead." / Sign them in if the password is right, otherwise show that message
4. What happens when Email me a sign-in link is used with an email that has no account? Options: Send the link and make a new account when it is opened / Show "No account with this email. Create account instead."
5. Where does the sign-in link open when it is tapped on a phone? Options: In the gymbro app, signed in / In the web version in the browser, signed in
6. How long does a sign-in link work? Options: 15 minutes / 1 hour / 24 hours
7. Can the user ask for another sign-in link? Options: Yes, after waiting 60 seconds / Yes, right away with no wait
8. What does the screen say when the email or password is wrong? Options: One message for both: "Email or password is not right." / Two messages: "No account with this email." and "Wrong password."
9. What shows for other sign-in problems (empty box, badly formed email, cancelled Apple, Google or Facebook sign-in, no connection)? Options: A short plain message on the Sign in screen for each one, and the user stays there / The same, except a cancelled Apple, Google or Facebook sign-in returns to the screen with no message
10. Forgotten password is in no ticket and not on the mockup. What should a user who forgot their password do? Options: Add a "Forgot password?" link that emails a link to set a new password / No new link: they use Email me a sign-in link to get in
11. For a brand new user on the Free plan, which comes first? Options: Profile name step, then the ad, then Home / The ad, then the profile name step, then Home / Profile name step, then Home, with no ad on the very first sign-in
   - **Answered by Ryan on 2026-12-04:** Challenges are put off until after the app is built and published. Not in the first build.

## Screen 2 Free plan ad

12. A Free user taps "Go Pro, no ads" on the ad, then leaves the Go Pro page without paying (Stay on Free or Back). The mockup sends them to Home. What happens to today's ad? Options: They go to Home and today's ad counts as shown / They go back to the ad and the countdown starts again from 12 / They go to Home but the ad shows again at the next sign-in that day
   - **Answered by Ryan on 2026-12-04:** The two photos and the What changed text.

## Screen 2a Go Pro

13. A Free user opens Go Pro from the daily ad, then taps Back to Home or Stay on Free. The mockup sends them to Home. What happens to today's ad? (Same question as on 2 Free plan ad; one answer covers both.) Options: They go to Home and today's ad counts as shown / They go back to the ad and the countdown starts again from 12 / They go to Home but the ad shows again at the next sign-in that day
   - **Answered by Ryan on 2026-12-04:** They are separate: posting shares only that one comparison.
14. Where does Restore purchases sit? The mockup has no such control. Options: On the Go Pro page, a small link under "Go Pro with this plan" / In Settings / Both places
15. Where does a Pro user cancel? The mockup only has the words "Cancel anytime". Options: A "Manage subscription" button on the Go Pro page that opens the store's own subscription page (or the billing page on the web) / The same button in Settings / No button, the user cancels in the App Store, Google Play or web account on their own
16. What does an account that is already Pro see on the Go Pro page? Options: Their plan (Monthly or Yearly) and the date it renews, with no buy button / They never see this page: every Go Pro entry is hidden for Pro / The same page as Free, with the button changed to "You are on Pro"
17. After a user cancels, when does Pro stop? Options: At the end of the month or year already paid for / At once

## Screen 3 Home

18. Which exercises does Start workout on Home begin with? Options: Always the plan on the card (today's suggested workout) / The exercises I last picked in Pick exercises if I have any, and the plan on the card if I have none
   - **Answered by Ryan on 2026-12-04:** 
19. If I have selected muscle groups on Home and then press Start workout instead of Next, what happens? Options: Start the plan on the card and ignore my selection / Start a suggested workout for the groups I selected
   - **Answered by Ryan on 2026-12-04:** 
20. In the Home search, what does tapping a muscle group result do, now that the separate muscle group page is gone? Options: Select that muscle group tile on Home, nothing opens / Open Pick exercises with that muscle group selected
21. On the Free plan, what does the Last session card on Home show (14 sets, 9,840 lb moved, +5 lb)? Options: A locked card with Go Pro, because stats are Pro / The same numbers as the mockup, and only See stats leads to the locked Stats page
   - **Answered by Ryan on 2026-12-04:** 

## Screen 4 Pick exercises

22. What does the phone search box on the muscle groups step do when a result is tapped? Options: The same as the top search on tablet and desktop (GYM-96) / A group result selects that tile and an exercise result picks it for today / Remove this box, since "Search all exercises" is on the next step
23. What should the phone search box be called? Options: "Search muscle groups and exercises", as on tablet and desktop / "Search all exercises", as the phone mockup shows
24. Before the Cardio and Stretching tickets (GYM-34, GYM-36) are built, what does a user see after selecting Cardio or Stretching and pressing Next? Options: A "Coming soon" message in the list / The cardio and stretch moves already in the library, with sets and reps / Hide both tiles until those tickets are built
   - **Answered by Ryan on 2026-12-04:** 
25. What does Download for offline download on Pick exercises? Options: Every exercise in today's muscle groups / Only the exercises picked so far / Remove the button, since picked exercises already download by themselves (GYM-53)
26. When a saved workout is picked and exercises are already picked for today, what happens? Options: The saved workout replaces today's picks, after asking first / The saved workout is added to today's picks
27. Where does the user land after picking a saved workout? Options: On "Your workout", ready to review and start / On the exercise step, with its exercises shown as picked
28. Can a saved workout be removed from the list? Options: Yes, each row has a Remove button that asks first / Not in the first build
29. What does the Saved workouts list show when nothing is saved yet? Options: A short line saying how to save one (Save as a workout on Stats) / Nothing, the list is hidden

## Screen 4a Search all exercises

30. What counts as "Recent" on this sheet? Options: The last 10 different exercises you did, newest first / Every exercise from your last 3 workouts / Every exercise you did in the last 30 days
31. While the sheet is open, can the user tap the bottom bar (phone), the rail (tablet) or the side menu (desktop)? GYM-02 says the bottom bar shows on every screen with no exceptions; the mockup covers or dims them. Picks are kept either way. Options: No, the sheet covers them until it is closed, as the mockup shows / Yes, they stay in view and usable, and tapping one closes the sheet
32. Should each exercise row here have a star to tap? GYM-14 says every exercise in search results has one; the mockup rows have none. Options: Yes, add a star on each row (tap the star to star it, tap the rest of the row to pick it) / No, rows here only pick, and starring is done on other screens
33. Which filter does the Leaderboard "Pick an exercise" sheet use? GYM-21 says chips, GYM-70 says it matches this sheet, and the Leaderboard mockup shows a search box and list only. Options: The same Muscle groups drop-down with checkboxes as this sheet / Search box and list only, as the Leaderboard mockup shows / Keep the chips from GYM-21

## Screen 5 Workout

34. When Ask the coach about this exercise opens the AI coach, what does the coach already know? Options: The message box is filled with "About (exercise name): " and the user finishes the question / The coach opens with a ready answer about this exercise from the user's own numbers / It opens the plain AI coach page with nothing filled in (as the mockup does)
35. All exercises used to open the muscle group page, which is gone (GYM-81). It now opens Pick exercises. Which list shows first? Options: Pick exercises as it normally opens, on today's muscle groups / Pick exercises set to this exercise's muscle group / The Search all exercises sheet with the whole library (GYM-70)
36. GYM-40 says Ryan adds YouTube links. GYM-26 says users add them. The mockup shows the box to everyone and says "Link added. It shows here after a quick review." Who can add a link, and when does it show? Options: Every user can add one, and it shows after the app team approves it / Only the app team sees the box, and the video shows at once / Every user can add one, and it shows at once
37. When a user replies to a comment, is the person they replied to told? Options: Yes, they get a notification / No, only App team replies notify (as GYM-15 says today)
38. What is the most a user can type for one set? No ticket gives a limit and the mockup has none. Options: Weight up to 999 lb, reps up to 99 / Weight up to 1,500 lb, reps up to 100 / No upper limit
39. Can a weight be typed with a decimal, like 47.5? The mockup number pad allows it; the plus and minus buttons only move by 5 lb. Options: Yes, weight to one decimal place, reps whole numbers only / No, whole numbers only for both

## Screen 6 Stats

40. Profile has a "Workouts done" switch under What friends can see. If that is off, what does the Share switch on Stats do? Options: It still shares this one workout / It cannot be turned on, and a line says to turn on "Workouts done" in Profile first / Turning it on asks once to also turn on "Workouts done"
41. Does the note ("How did it feel?") show in the post friends see? Options: No, the note stays private / Yes, the note shows under the post
42. In the mockup, Save as a workout leaves Stats for Pick exercises, so Done, the note and the share choice are skipped. What should the tap do? Options: Stay on Stats, show "Saved as [name]" and change the button to Saved / Save the note and share choice first, then open Pick exercises with the new workout at the top of Saved workouts / Open Pick exercises as the mockup does, with a short "Saved as [name]" message
   - **Answered by Ryan on 2026-12-04:** 
43. When does the Where you left off card show? Options: Always, as the mockup shows / Only while the workout still has sets not checked off / Only when Stats is opened from the menu or Home, since Back to the workout already does this after Finish
44. In the Favorites panel, when does a row say "Not done in N days" in place of "Last: ..."? Options: When the exercise was not done in the last 7 days / When it was not done in the last 14 days / Always show both lines
45. When Stats is opened from the menu on a day with no workout, what does it show? Options: The last finished workout / A "No workout today yet" message with a Start workout button / Today with zeros, and the slider to look back
46. Where does Done on the Free summary go? Options: Home / The Leaderboard page, which shows its locked card
47. Does the Free summary keep anything else from the finish-up card? Options: Nothing else, only sets done, Save as a workout and Done / Back to the workout as well / Back to the workout, the note and the Share switch as well

## Screen 7 Leaderboard

48. GYM-21 says anyone can report an entry in the top 100, but the mockup rows have no Report button. Which is right? Options: Add a Report button on each of the top 100 rows; a tap sends the entry to the app team, greys the button and says "Reported. Thank you, the app team will take a look." / Leave Report off the Leaderboard in the first build
49. GYM-21 says the World ranking can be filtered by age group, but the mockup has no age filter and no ticket asks the user for their age or names the age groups. Which is right? Options: Leave the age filter out of the first build / Add an age group picker on World, and ask for the year of birth in Profile
50. GYM-21 lets the owner of a held lift attach a short video to clear it faster. The mockup has no place for that. Where does it go? Options: An "Add a video" button next to the "Pending review" label on the user's own row / Leave video proof out of the first build; the app team reviews held lifts without it
51. The locked card on the Go Pro board says "You can still see your own best set", but GYM-94 says nothing is half shown. What does a Free user see on the locked Leaderboard? Options: Only the locked card and Go Pro, with no numbers / The locked card plus the user's own best set
52. When a Pro user goes back to Free, do other people still see their row on the Leaderboard? Options: No, the row is hidden until they are Pro again / Yes, the row stays if "Show me to the whole world" is on

## Screen 7a Weight class

53. What should a starred weight class do on the Leaderboard page? GYM-21 (older) says starred classes show as on/off buttons under the leaderboard. GYM-71 (newer) only says stars are remembered, and the mockup Leaderboard shows no starred buttons. Options: A) Starred classes show as quick on/off buttons in the Leaderboard's weight class area, as GYM-21 says / B) Nothing on the Leaderboard. A star is only a saved marker on the 7a list, as the mockup shows
54. On phone, should the bottom bar (Home, Social, Workout, Leaderboard, AI coach) stay visible while the weight class screen is open? GYM-02 and GYM-67 say the bar is on every screen with no exceptions, but the mockup covers it with the sheet. Options: A) No bar while it is open. It is a sheet over the Leaderboard and the bar comes back on Close or Confirm, as the mockup shows / B) Keep the bar visible under the Confirm bar, so the rule has no exceptions
55. On tablet and desktop, the side menu is dimmed behind the pop-up in the mockup. Should it still work while the pop-up is open? Options: A) No. The user presses Close or Confirm first / B) Yes. Tapping a side menu button leaves the screen without changing the classes, the same as Close

## Screen 8 Social

56. What should Create a challenge open? GYM-21 says the user picks what is measured and the dates. The mockup makes a ready-made challenge in one tap ("most weight moved this week") with no choices. Options: A short form (name, what is measured, start and end dates, friends to invite, with Create and Cancel) / One tap makes "most weight moved this week" and friends are invited afterwards
   - **Answered by Ryan on 2026-12-04:** 
57. If a form opens, what can a challenge measure? Options: Total weight moved only, for all exercises or one chosen exercise / The same four as the friends leaderboard: total weight moved, workout streak, most improved, personal records set
   - **Answered by Ryan on 2026-12-04:** 
58. How does an invited friend join a challenge? No mockup shows it. Options: An invite card in the Challenges part of Social with Join and Not now, plus a notification / A notification only, which opens the challenge with a Join button
   - **Answered by Ryan on 2026-12-04:** 
59. Leaderboards are Pro. Are challenges Pro too? Options: Challenges are free for everyone / Challenges are Pro, and a Free user sees a locked card with Go Pro in place of the challenge card / Anyone can join a challenge, but only Pro can create one
   - **Answered by Ryan on 2026-12-04:** 
60. Who sees the From Facebook button? GYM-20 says people who did not sign in with Facebook see no Facebook part. The mockup shows the button to everyone. Options: Only people who signed in with Facebook / Everyone, and Connect Facebook links their Facebook account
61. Friend search, friend requests and the friends list have no place on the mockup. Where do they go? Options: On Social itself: a search box at the top of the Find friends card, then Friend requests and My friends lists below it / On a separate Friends screen opened by a "Friends" button in the Find friends card
62. Can a friend request be turned down? GYM-20 only names Accept. Options: Accept and Decline / Accept only, and a request that is not accepted just stays in the list
63. Invite by QR code is in GYM-20 and GYM-25 but has no button on the mockup. Options: Add a "Show my QR code" button under Copy an invite link / Leave QR codes out of the first build
64. Names in Friends' activity are not links on the mockup. Should tapping a friend's name there open their profile page? Options: Yes / No, only from the friends list

## Screen 8a Consent

65. In a web browser the app cannot read phone contacts. GYM-22 hides the contacts button there and shows invite links only. The mockup shows the button and the consent pop-up on desktop. Which one? Options: Hide "From your contacts" in a web browser and show only the invite link / Keep the button, and in a web browser it opens a short note saying contacts work in the phone app, with Copy an invite link
66. The contacts consent screen on the mockup has three small headings (Only matches, Nothing uploaded, You stay in control) and a fourth line, "Change this anytime in Profile, under Privacy." GYM-20 asks for three plain lines and nothing else. Which wording ships? Options: The mockup wording, with headings and the Profile line, and the Facebook and Share screens get headings too / GYM-20 wording, three plain lines with no headings and no fourth line / Three plain lines with no headings, plus the Profile line under the buttons
67. No mockup shows the Contacts switch or "Delete my contact matches" in Profile. Where do they go? Options: Inside "What friends can see", as one more row with the delete button under it / In the Sign-in card, next to Disconnect Facebook / In a new card of their own called "Contacts"

## Screen 9 Profile

68. The Body section has no Save button. When should height save? Options: As soon as the user leaves the box, with a short "Height saved." message / Add a Save button to the Body section
69. Which heights are allowed? Options: 3 ft 0 to 8 ft 11 (91 to 272 cm) / 4 ft 0 to 7 ft 6 (122 to 229 cm) / Any number above zero
70. Facebook is the only way the user signs in and they tap Disconnect Facebook. What happens? Options: Nothing is removed and a message says "Add an email and password first" / The app asks them to set an email and password right there, then disconnects / The button is hidden until another way to sign in exists
71. After Disconnect Facebook, do friends who were added from Facebook suggestions stay friends? Options: Yes, they stay / No, they are removed
72. A Free user changes their profile name, and the new name with their given number is already taken. What happens? Options: The app gives them a new free number / The name is refused and they pick another name
73. GYM-11 says the name or number can be changed at most once every 30 days. The mockup shows no such limit. Keep it? Options: Keep the 30 day limit / No limit

## Screen 9a Progress photos

74. When "Post this comparison to friends" is turned on, what do friends get to see? Options: The two photos and the What changed text / The What changed text only, no photos / The two photos only, no text
   - **Answered by Ryan on 2026-12-04:** 
75. How does "Post this comparison to friends" tie to the "Progress photos" switch under What friends can see on Profile? Options: They are one setting shown in two places and always match / The Profile switch must be on first, then this switch posts one comparison / They are separate: this one posts only this comparison, the Profile one shares the photo list
   - **Answered by Ryan on 2026-12-04:** 
76. GYM-12 asks for a compare view where the user picks any two photos, but the mockup only compares last time with today. Build the pick-any-two view in the first build? Options: Yes, picked from the all photos list (Pro only) / No, last time against today is enough for the first build
77. GYM-12 says the date of a photo can be changed, but the mockup has no control for it. Should the date be editable? Options: Yes, by tapping the date in the all photos list / No, the date is always the day the photo was added
78. The mockup has no consent step before the first photo, and where photos are stored and analysed is still open (GYM-47, GYM-50). When should the app ask? Options: One short consent screen before the very first photo is saved / Only before the first comparison, when a photo is sent to be analysed / No consent screen, the Private tag is enough
   - **Answered by Ryan on 2026-12-04:** 
79. On Free, should the Last time and Today photos still sit side by side with the outline, with only the What changed card locked? Options: Yes, only the What changed card is locked / No, Free sees only today's photo and the all photos list, and the side by side view is locked too
   - **Answered by Ryan on 2026-12-04:** 

## Screen 10 AI coach

80. GYM-78 says an accepted next workout is offered "on Home and on the Workout tab". The Workout tab page is gone (GYM-81) and you said Home stays exactly as the mockup shows it, which has no place for it. Where is the accepted workout offered? Options: At the top of the Saved workouts list inside Pick exercises, Home unchanged / A card on Home as well as in Pick exercises (this adds something to Home) / It loads by itself the next time Start workout is tapped
81. After Change it, where does the changed workout show? Options: The "Your next workout" card at the top updates to the new version / A new workout card appears in the chat under the answer, with its own Use this next time
82. GYM-19 and GYM-47 say the coach's replies can be heard out loud. GYM-79 changed Talk so the spoken words go into the message box, and says nothing about hearing the reply; the mockup has no control for it. Are replies read aloud in the first build? Options: No, replies are text only / Yes, but only when the question was spoken with Talk / Yes, with a speaker button on each reply to play it

## Screen 11 Settings

83. Style is one pick out of ten on the mockup and in GYM-87, but the GYM-38 default names two at once (full body and straight sets). Which is right? Options: One pick, default is Full body / One pick, default is Straight sets / Two picks: one split (Push-pull-legs, Upper/lower, Full body, Bro split) plus one set scheme (the other six), default Full body plus Straight sets
84. When are goal and style saved? The mockup has a Save button, but its own message after a tap says "Your workouts are set up this way from now on." Options: Saved the moment a card or chip is tapped, and Save just closes the screen / Saved only when Save is pressed, and leaving with Back drops the changes
85. Where does Save land? The mockup always opens Pick exercises, even when the screen was opened from Change on Home. Options: Always Pick exercises, as the mockup shows / Back to where the user came from (Home, Profile or the menu)
86. How does a set scheme (5x5, Pyramid 10-8-6-4-2, Reverse pyramid) fit with the standard sets and reps gear? GYM-09 says rep targets match the pyramid exactly. GYM-89 says starting numbers come only from last time or from the standard (10 sets of 12). Options: The set scheme fills the starting sets and reps for an exercise never done before, in place of the standard (5x5 gives 5 sets of 5) / The gear always wins, and the set scheme is only shown as a label and used by the AI coach / Take the set schemes off this screen and keep only the four splits
   - **Answered by Ryan on 2026-12-04:** 

## Screen 12 Developer panel

87. After Edit first, what goes in the "What should happen?" box? The mockup leaves it empty, but the ticket says the draft moves into the form. Options: Claude's drafted description goes in / it stays empty and the developer types it
88. What does a developer who is not the owner see of "Who has developer status"? Options: the list of names with no Remove and no Give button / the whole section is hidden

## Screen 13 Menu

89. When does the "New" tag on the AI coach line go away? Options: After the user opens the AI coach once / After a set time from launch (say 30 days) / Drop the tag
90. What does a Pro user see in place of the Go Pro line? Options: Nothing, the line is hidden / A line that shows their plan (Pro) and opens the Go Pro page
91. Where does the Go Pro line sit in the menu? Options: At the top, right under the identity header / At the bottom, just above Sign out
92. What does the Saved workouts line show when nothing is saved yet? Options: The number 0 / No number at all
93. Where does the Exercises line sit on the phone and tablet menu? Options: First line, above Profile, as on desktop / Next to Saved workouts

## From the ticket clean-up (older tickets that disagree)

94. GYM-21 says users can sort the leaderboard by either column (weight moved or the ratio). GYM-68 says the list is always sorted by weight moved. Which one? Options: Always sorted by weight moved / The user can sort by either column
95. GYM-21 gives the Leaderboard "Pick an exercise" sheet body-area chips. GYM-70 says it uses the same search and list as Search all exercises, which has a Muscle groups drop-down with checkboxes. Which does the Leaderboard sheet use? Options: The drop-down with checkboxes / The body-area chips / Search box and list only, as on the mockup
96. GYM-78: with the Workout tab gone, where is an accepted next workout offered? The fix above keeps Home only. Options: Home only / Home and the Saved workouts list on Pick exercises
97. GYM-51 (build text and task 51.5) saves every finished workout as a plan for the last 10 list. Repeat a recent workout is out. Are finished workouts still saved by themselves? Options: No, only when the user taps Save as a workout / Yes, every finished workout also goes in the Saved workouts list
98. GYM-54.6 tests a sample of 100 exercises "across all seven groups". Cardio and Stretching models come later (GYM-34, GYM-36). What should the test cover? Options: The seven strength groups now, Cardio and Stretching when they are built / All nine groups
99. GYM-38 and GYM-02 call the goal and style screen "Workout settings". GYM-69 and GYM-81 call screen 11 "Settings". Is it one screen, and what is it called? Options: One screen called Settings / One screen called Workout settings / Two screens
100. GYM-38 and GYM-09 keep two values, a default goal and this week's focus. With the Workout tab switch gone (GYM-81), is the weekly focus still separate from the goal picked in Settings? Options: One goal only, shown as the focus tag on Home / Two values, a default goal and a weekly focus
101. GYM-19 has an "Apply to workout" button that fills sets and reps. GYM-79 and the mockup have "Add to today's workout" that adds exercises. Is it one button or two? Options: One button called Add to today's workout / Two buttons, one for exercises and one for numbers
