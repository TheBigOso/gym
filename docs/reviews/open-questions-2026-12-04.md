# Open questions from the ticket check, 2026-12-04

These are the points that neither a ticket nor the mockup settles. Nothing was guessed. Each has options to pick from. Until a question is answered, the point it covers is not built.


## Screen 1 Sign in

1. What is the password rule for Create account? Options: At least 8 characters, nothing else / At least 8 characters with a letter and a number / At least 12 characters
   - **Ryan's final answer (2026-12-05), ticket GYM-101:** Password must be at least 12 characters with a letter, a number and a special character. Confirmed on 2026-12-05 as: "password 12+ characters with a letter (any case), a number and a symbol." So the letter can be a capital or a small letter, and "special character" means a symbol.
2. Must a new user confirm their email after Create account? Options: Yes, they click a link in an email before they can use the app / They can use the app right away and a confirmation email is sent / No confirmation email
   - **Ryan's final answer (2026-12-05), ticket GYM-102:** Yes, the person must confirm their email before using the app.
3. What happens when Create account is pressed with an email that already has an account? Options: Show "This email already has an account. Sign in instead." / Sign them in if the password is right, otherwise show that message
   - **Ryan's final answer (2026-12-05), ticket GYM-103:** Show the "already has an account" message, and sign them in if the password is right. Added on 2026-12-05: "There's also a email that will be sent and notified to the person that someone is trying to sign in." Read back to him as: when Create account is tried with an email that already has an account and the password is wrong, the account owner gets an email saying someone tried to use their email. He agreed the warning email is for this case only ("No, I think that sounds right").
4. What happens when Email me a sign-in link is used with an email that has no account? Options: Send the link and make a new account when it is opened / Show "No account with this email. Create account instead."
   - **Ryan's final answer (2026-12-05), ticket GYM-104:** Send the link, and create the account when the link is opened.
5. Where does the sign-in link open when it is tapped on a phone? Options: In the gymbro app, signed in / In the web version in the browser, signed in
   - **Ryan's final answer (2026-12-05), ticket GYM-105:** The link opens in the gymbro app. Confirmed on 2026-12-05 with a fallback: the link opens in the gymbro app when the app is installed, and if the app is not installed it opens in the browser (web version or app store). His words: "Yeah, that sounds good".
6. How long does a sign-in link work? Options: 15 minutes / 1 hour / 24 hours
   - **Ryan's final answer (2026-12-05), ticket GYM-106:** The link works for 1 hour.
7. Can the user ask for another sign-in link? Options: Yes, after waiting 60 seconds / Yes, right away with no wait
   - **Ryan's final answer (2026-12-05), ticket GYM-107:** Another link can be sent after 20 seconds. This replaces the 60 seconds recorded on 2026-12-04. On the read back of 2026-12-05 he said: "Maybe do 20 seconds."
8. What does the screen say when the email or password is wrong? Options: One message for both: "Email or password is not right." / Two messages: "No account with this email." and "Wrong password."
   - **Ryan's final answer (2026-12-05), ticket GYM-108:** One message for a wrong email or a wrong password.
9. What shows for other sign-in problems (empty box, badly formed email, cancelled Apple, Google or Facebook sign-in, no connection)? Options: A short plain message on the Sign in screen for each one, and the user stays there / The same, except a cancelled Apple, Google or Facebook sign-in returns to the screen with no message
   - **Ryan's final answer (2026-12-05), ticket GYM-109:** No message when the person backs out of Apple, Google or Facebook sign in (other problems show a short plain message).
10. Forgotten password is in no ticket and not on the mockup. What should a user who forgot their password do? Options: Add a "Forgot password?" link that emails a link to set a new password / No new link: they use Email me a sign-in link to get in
   - **Ryan's final answer (2026-12-05), ticket GYM-110:** Add a Forgot password link. Confirmed on the read back of 2026-12-05, with two points recorded in the read back notes of 2026-12-05: the new password follows the Q1 password rule, and the link is added to the mockup and the wire diagram.
11. For a brand new user on the Free plan, which comes first? Options: Profile name step, then the ad, then Home / The ad, then the profile name step, then Home / Profile name step, then Home, with no ad on the very first sign-in
   - **Ryan's final answer (2026-12-05), ticket GYM-111:** Confirmed by Ryan on 2026-12-05 at the read back with pictures. the read back notes of 2026-12-05 records: "Q11 confirmed: new Free user picks profile name, then Home, no ad on the very first sign in." This is the same answer as decisions.md (2026-12-04, voice while driving). The line stored under Q11 in open-questions.md is the challenges answer and does not belong to this question.

## Screen 2 Free plan ad

12. A Free user taps "Go Pro, no ads" on the ad, then leaves the Go Pro page without paying (Stay on Free or Back). The mockup sends them to Home. What happens to today's ad? Options: They go to Home and today's ad counts as shown / They go back to the ad and the countdown starts again from 12 / They go to Home but the ad shows again at the next sign-in that day
   - **Ryan's final answer (2026-12-05), ticket GYM-112:** Confirmed by Ryan on 2026-12-05 at the read back with pictures. the read back notes of 2026-12-05 records: "Q12/Q13 confirmed: leave Go Pro without paying -> Home, today's ad counts as shown." (The voice note heard the last words wrongly; the meaning recorded is "counts as shown".) This is the same answer as decisions.md (2026-12-04). The line stored under Q12 in open-questions.md is the photo comparison answer and does not belong to this question.

## Screen 2a Go Pro

13. A Free user opens Go Pro from the daily ad, then taps Back to Home or Stay on Free. The mockup sends them to Home. What happens to today's ad? (Same question as on 2 Free plan ad; one answer covers both.) Options: They go to Home and today's ad counts as shown / They go back to the ad and the countdown starts again from 12 / They go to Home but the ad shows again at the next sign-in that day
   - **Ryan's final answer (2026-12-05), ticket GYM-113:** Confirmed by Ryan on 2026-12-05 at the read back with pictures, together with Q12. the read back notes of 2026-12-05 records: "Q12/Q13 confirmed: leave Go Pro without paying -> Home, today's ad counts as shown." This is the same answer as decisions.md (2026-12-04). The line stored under Q13 in open-questions.md is the photo sharing answer and does not belong to this question.
14. Where does Restore purchases sit? The mockup has no such control. Options: On the Go Pro page, a small link under "Go Pro with this plan" / In Settings / Both places
   - **Ryan's final answer (2026-12-05), ticket GYM-114:** Restore purchases link on the Go Pro page.
15. Where does a Pro user cancel? The mockup only has the words "Cancel anytime". Options: A "Manage subscription" button on the Go Pro page that opens the store's own subscription page (or the billing page on the web) / The same button in Settings / No button, the user cancels in the App Store, Google Play or web account on their own
   - **Ryan's final answer (2026-12-05), ticket GYM-115:** Manage subscription (cancel) button in the settings part of Profile.
16. What does an account that is already Pro see on the Go Pro page? Options: Their plan (Monthly or Yearly) and the date it renews, with no buy button / They never see this page: every Go Pro entry is hidden for Pro / The same page as Free, with the button changed to "You are on Pro"
   - **Ryan's final answer (2026-12-05), ticket GYM-116:** A Pro user sees their plan and renewal date.
17. After a user cancels, when does Pro stop? Options: At the end of the month or year already paid for / At once
   - **Ryan's final answer (2026-12-05), ticket GYM-117:** Pro stops at the end of the paid period, and the app tells the user when it is ending and how many days are left.

## Screen 3 Home

18. Which exercises does Start workout on Home begin with? Options: Always the plan on the card (today's suggested workout) / The exercises I last picked in Pick exercises if I have any, and the plan on the card if I have none
   - **Ryan's final answer (2026-12-05), ticket GYM-118:** Confirmed and sharpened by Ryan on 2026-12-05 at the read back with pictures. the read back notes of 2026-12-05 records: "Q18 confirmed and sharpened: Start workout begins with exercises already picked today if the user came back to Home; if nothing picked, it starts the plan on the card." The earlier wording (decisions.md-12-04) said "the exercises I last picked". The final wording is "already picked today". The answer line under Q18 in open-questions.md is empty.
19. If I have selected muscle groups on Home and then press Start workout instead of Next, what happens? Options: Start the plan on the card and ignore my selection / Start a suggested workout for the groups I selected
   - **Ryan's final answer (2026-12-05), ticket GYM-119:** CHANGED by Ryan on 2026-12-05 at the read back with pictures. the read back notes of 2026-12-05 records: if muscle group tiles are selected and the user taps Start workout, the app asks first ("You selected Legs. Add exercises for it before you start?") with two buttons. Add exercises opens Pick exercises with those groups selected, the picks are added and nothing is lost. Start now starts with what they have. With no tiles selected, it just starts. His words: "you should be able to add something to that workout" and "Maybe it needs to be notified to the person." This replaces the 2026-12-04 answer (decisions.md), which said Start workout ignores the selected tiles.
20. In the Home search, what does tapping a muscle group result do, now that the separate muscle group page is gone? Options: Select that muscle group tile on Home, nothing opens / Open Pick exercises with that muscle group selected
   - **Ryan's final answer (2026-12-05), ticket GYM-120:** A muscle group search result opens Pick exercises with that group selected.
21. On the Free plan, what does the Last session card on Home show (14 sets, 9,840 lb moved, +5 lb)? Options: A locked card with Go Pro, because stats are Pro / The same numbers as the mockup, and only See stats leads to the locked Stats page
   - **Ryan's final answer (2026-12-05), ticket GYM-121:** Confirmed by Ryan on 2026-12-05 at the read back with pictures. the read back notes of 2026-12-05 records: "Q21 confirmed: Free user's Last session card on Home is locked with Go Pro, no numbers." This is the same answer as decisions.md (2026-12-04): "The Last session card on Home is a locked card with Go Pro on the Free plan."

## Screen 4 Pick exercises

22. What does the phone search box on the muscle groups step do when a result is tapped? Options: The same as the top search on tablet and desktop (GYM-96) / A group result selects that tile and an exercise result picks it for today / Remove this box, since "Search all exercises" is on the next step
   - **Ryan's final answer (2026-12-05), ticket GYM-122:** The phone search box on Pick exercises works like the main search, with the same label.
23. What should the phone search box be called? Options: "Search muscle groups and exercises", as on tablet and desktop / "Search all exercises", as the phone mockup shows
   - **Ryan's final answer (2026-12-05), ticket GYM-122:** The phone search box on Pick exercises works like the main search, with the same label.
24. Before the Cardio and Stretching tickets (GYM-34, GYM-36) are built, what does a user see after selecting Cardio or Stretching and pressing Next? Options: A "Coming soon" message in the list / The cardio and stretch moves already in the library, with sets and reps / Hide both tiles until those tickets are built
   - **Ryan's final answer (2026-12-05), ticket GYM-123:** Confirmed by Ryan on 2026-12-05 at the read back with pictures. the read back notes of 2026-12-05 records: "Q24 confirmed: Cardio and Stretching show Coming soon." This is the same answer as decisions.md (2026-12-04): "Cardio and Stretching show Coming soon until their lists are built."
25. What does Download for offline download on Pick exercises? Options: Every exercise in today's muscle groups / Only the exercises picked so far / Remove the button, since picked exercises already download by themselves (GYM-53)
   - **Ryan's final answer (2026-12-05), ticket GYM-124:** Remove the Download for offline button (replaces his earlier request; also remove it from the mockup).
26. When a saved workout is picked and exercises are already picked for today, what happens? Options: The saved workout replaces today's picks, after asking first / The saved workout is added to today's picks
   - **Ryan's final answer (2026-12-05), ticket GYM-125:** A saved workout replaces today's picks after asking.
27. Where does the user land after picking a saved workout? Options: On "Your workout", ready to review and start / On the exercise step, with its exercises shown as picked
   - **Ryan's final answer (2026-12-05), ticket GYM-126:** After loading a saved workout the person lands on Your workout.
28. Can a saved workout be removed from the list? Options: Yes, each row has a Remove button that asks first / Not in the first build
   - **Ryan's final answer (2026-12-05), ticket GYM-127:** A saved workout has a Remove button that asks first.
29. What does the Saved workouts list show when nothing is saved yet? Options: A short line saying how to save one (Save as a workout on Stats) / Nothing, the list is hidden
   - **Ryan's final answer (2026-12-05), ticket GYM-128:** An empty Saved workouts list shows how to save one.

## Screen 4a Search all exercises

30. What counts as "Recent" on this sheet? Options: The last 10 different exercises you did, newest first / Every exercise from your last 3 workouts / Every exercise you did in the last 30 days
   - **Ryan's final answer (2026-12-05), ticket GYM-129:** Recent = every exercise done in the last 30 days, newest first.
31. While the sheet is open, can the user tap the bottom bar (phone), the rail (tablet) or the side menu (desktop)? GYM-02 says the bottom bar shows on every screen with no exceptions; the mockup covers or dims them. Picks are kept either way. Options: No, the sheet covers them until it is closed, as the mockup shows / Yes, they stay in view and usable, and tapping one closes the sheet
   - **Ryan's final answer (2026-12-05), ticket GYM-130:** A sheet covers the navigation until it is closed.
32. Should each exercise row here have a star to tap? GYM-14 says every exercise in search results has one; the mockup rows have none. Options: Yes, add a star on each row (tap the star to star it, tap the rest of the row to pick it) / No, rows here only pick, and starring is done on other screens
   - **Ryan's final answer (2026-12-05), ticket GYM-131:** Confirmed on 2026-12-05, with one addition. Every row of Search all exercises has a star, in all three parts of the list (Starred, Recent, A to Z). The star makes the exercise a favorite and the rest of the row picks it. Addition: on the sketch he saw the star "is kind of covering" the name, so the star must never cover the exercise name. A long name is cut short with three dots or wraps.
33. Which filter does the Leaderboard "Pick an exercise" sheet use? GYM-21 says chips, GYM-70 says it matches this sheet, and the Leaderboard mockup shows a search box and list only. Options: The same Muscle groups drop-down with checkboxes as this sheet / Search box and list only, as the Leaderboard mockup shows / Keep the chips from GYM-21
   - **Ryan's final answer (2026-12-05), ticket GYM-132:** The Leaderboard exercise picker is a search box and a list only.

## Screen 5 Workout

34. When Ask the coach about this exercise opens the AI coach, what does the coach already know? Options: The message box is filled with "About (exercise name): " and the user finishes the question / The coach opens with a ready answer about this exercise from the user's own numbers / It opens the plain AI coach page with nothing filled in (as the mockup does)
   - **Ryan's final answer (2026-12-05), ticket GYM-133:** Ask the coach starts the message with "About (exercise name): ".
35. All exercises used to open the muscle group page, which is gone (GYM-81). It now opens Pick exercises. Which list shows first? Options: Pick exercises as it normally opens, on today's muscle groups / Pick exercises set to this exercise's muscle group / The Search all exercises sheet with the whole library (GYM-70)
   - **Ryan's final answer (2026-12-05), ticket GYM-134:** All exercises opens Pick exercises on that exercise's muscle group.
36. GYM-40 says Ryan adds YouTube links. GYM-26 says users add them. The mockup shows the box to everyone and says "Link added. It shows here after a quick review." Who can add a link, and when does it show? Options: Every user can add one, and it shows after the app team approves it / Only the app team sees the box, and the video shows at once / Every user can add one, and it shows at once
   - **Ryan's final answer (2026-12-05), ticket GYM-135:** Any user can add a YouTube link, shown after the app team approves it.
37. When a user replies to a comment, is the person they replied to told? Options: Yes, they get a notification / No, only App team replies notify (as GYM-15 says today)
   - **Ryan's final answer (2026-12-05), ticket GYM-136:** A reply notifies the person.
38. What is the most a user can type for one set? No ticket gives a limit and the mockup has none. Options: Weight up to 999 lb, reps up to 99 / Weight up to 1,500 lb, reps up to 100 / No upper limit
   - **Ryan's final answer (2026-12-05), ticket GYM-137:** Reps up to 999 (three digits), weight up to 9,999 lb (four digits). On 2026-12-05, at the read back, he said: "reps should be 999. and weight should be 9999." This replaces the earlier answer of 3,000 lb and 100 reps.
39. Can a weight be typed with a decimal, like 47.5? The mockup number pad allows it; the plus and minus buttons only move by 5 lb. Options: Yes, weight to one decimal place, reps whole numbers only / No, whole numbers only for both
   - **Ryan's final answer (2026-12-05), ticket GYM-138:** Final answer, 2026-12-05. Weight, reps and the count of sets can each have a decimal, with one digit after the point, and it can only be typed in. Plus and minus change by whole numbers and never change the decimal digit (7.5 becomes 8.5 or 6.5). To change the decimal, or to go back to a whole number, the user types it or deletes it. Typing 4.5 sets shows 5 rows: rows 1 to 4 are full sets and row 5 is marked "half set". Stats count 4.5 sets. Only the last row can be a part set. His words: "you can only type in a decimal number and it should be only one decimal... when you press the up arrow or the down arrow, it should change by whole numbers... if you want to change the decimal number, you should have to type that in." On sets: "Can be counted as decimal, like 4.5 sets." On the row design: "Yeah, that sounds good". He also said "Make that a new ticket". This replaces the 2026-12-04 answer "sets are whole numbers".

## Screen 6 Stats

40. Profile has a "Workouts done" switch under What friends can see. If that is off, what does the Share switch on Stats do? Options: It still shares this one workout / It cannot be turned on, and a line says to turn on "Workouts done" in Profile first / Turning it on asks once to also turn on "Workouts done"
   - **Ryan's final answer (2026-12-05), ticket GYM-139:** Share still shares that one workout.
41. Does the note ("How did it feel?") show in the post friends see? Options: No, the note stays private / Yes, the note shows under the post
   - **Ryan's final answer (2026-12-05), ticket GYM-140:** The note stays private.
42. In the mockup, Save as a workout leaves Stats for Pick exercises, so Done, the note and the share choice are skipped. What should the tap do? Options: Stay on Stats, show "Saved as [name]" and change the button to Saved / Save the note and share choice first, then open Pick exercises with the new workout at the top of Saved workouts / Open Pick exercises as the mockup does, with a short "Saved as [name]" message
   - **Ryan's final answer (2026-12-05), ticket GYM-141:** Confirmed by Ryan on 2026-12-05 at the read back with pictures. the read back notes of 2026-12-05 records: "Q42 confirmed: Save as a workout saves and stays on Stats." This is the same answer as decisions.md (2026-12-04). It is the first option, whose full wording was: stay on Stats, show "Saved as [name]" and change the button to Saved.
43. When does the Where you left off card show? Options: Always, as the mockup shows / Only while the workout still has sets not checked off / Only when Stats is opened from the menu or Home, since Back to the workout already does this after Finish
   - **Ryan's final answer (2026-12-05), ticket GYM-142:** Where you left off shows only while sets are unchecked.
44. In the Favorites panel, when does a row say "Not done in N days" in place of "Last: ..."? Options: When the exercise was not done in the last 7 days / When it was not done in the last 14 days / Always show both lines
   - **Ryan's final answer (2026-12-05), ticket GYM-143:** Final answer, confirmed on 2026-12-05 with the wording fixed: a Favorites row shows "Not done in N days" when the exercise was not done in the last 7 days. Otherwise it shows the "Last: ..." line. (The 2026-12-04 record said "A set shows 'Not done' after 7 days"; the rule is about the exercise on the row, not a set.)
45. When Stats is opened from the menu on a day with no workout, what does it show? Options: The last finished workout / A "No workout today yet" message with a Start workout button / Today with zeros, and the slider to look back
   - **Ryan's final answer (2026-12-05), ticket GYM-144:** Stats from the menu opens on the last finished workout.
46. Where does Done on the Free summary go? Options: Home / The Leaderboard page, which shows its locked card
   - **Ryan's final answer (2026-12-05), ticket GYM-145:** Done on the Free summary goes to the Leaderboard with its locked card. Confirmed on 2026-12-05 (spoken): "locked card". He was told this means a Free user ends every workout on a locked screen, and he kept the answer. (He first leaned to Home on 2026-12-04 and changed it to the Leaderboard.)
47. Does the Free summary keep anything else from the finish-up card? Options: Nothing else, only sets done, Save as a workout and Done / Back to the workout as well / Back to the workout, the note and the Share switch as well
   - **Ryan's final answer (2026-12-05), ticket GYM-146:** The Free summary also keeps Back to the workout.

## Screen 7 Leaderboard

48. GYM-21 says anyone can report an entry in the top 100, but the mockup rows have no Report button. Which is right? Options: Add a Report button on each of the top 100 rows; a tap sends the entry to the app team, greys the button and says "Reported. Thank you, the app team will take a look." / Leave Report off the Leaderboard in the first build
   - **Ryan's final answer (2026-12-05), ticket GYM-147:** No Report button on the Leaderboard in the first build.
49. GYM-21 says the World ranking can be filtered by age group, but the mockup has no age filter and no ticket asks the user for their age or names the age groups. Which is right? Options: Leave the age filter out of the first build / Add an age group picker on World, and ask for the year of birth in Profile
   - **Ryan's final answer (2026-12-05), ticket GYM-148:** Add an age group picker on the World ranking and ask year of birth in Profile. On 2026-12-05 (spoken) he named the groups: by decade ("Yeah, by decade."), with the top group at 100 and over ("Actually, 100 and over."). The ten groups are: under 20, 20 to 29, 30 to 39, 40 to 49, 50 to 59, 60 to 69, 70 to 79, 80 to 89, 90 to 99, 100 and over. This replaces his two earlier lists from the same day (top group "60 and over", then "80 and over").
50. GYM-21 lets the owner of a held lift attach a short video to clear it faster. The mockup has no place for that. Where does it go? Options: An "Add a video" button next to the "Pending review" label on the user's own row / Leave video proof out of the first build; the app team reviews held lifts without it
   - **Ryan's final answer (2026-12-05), ticket GYM-149:** No video proof in the first build.
51. The locked card on the Go Pro board says "You can still see your own best set", but GYM-94 says nothing is half shown. What does a Free user see on the locked Leaderboard? Options: Only the locked card and Go Pro, with no numbers / The locked card plus the user's own best set
   - **Ryan's final answer (2026-12-05), ticket GYM-150:** A Free user sees only the locked card on the Leaderboard, with no numbers.
52. When a Pro user goes back to Free, do other people still see their row on the Leaderboard? Options: No, the row is hidden until they are Pro again / Yes, the row stays if "Show me to the whole world" is on
   - **Ryan's final answer (2026-12-05), ticket GYM-151:** Rows a person earned while Pro stay on the Leaderboard after they cancel, because they paid for Pro when they set them. Lifts done on Free do not show. When the person pays for Pro again, the lifts from their Free time now show up. Confirmed by voice on 2026-12-05, and the gap was filled in his words: "the free time now shows up". (His own third answer, not one of the two offered.)

## Screen 7a Weight class

53. What should a starred weight class do on the Leaderboard page? GYM-21 (older) says starred classes show as on/off buttons under the leaderboard. GYM-71 (newer) only says stars are remembered, and the mockup Leaderboard shows no starred buttons. Options: A) Starred classes show as quick on/off buttons in the Leaderboard's weight class area, as GYM-21 says / B) Nothing on the Leaderboard. A star is only a saved marker on the 7a list, as the mockup shows
   - **Ryan's final answer (2026-12-05), ticket GYM-152:** A starred weight class does nothing on the Leaderboard; the star is only a saved marker on the weight class list.
54. On phone, should the bottom bar (Home, Social, Workout, Leaderboard, AI coach) stay visible while the weight class screen is open? GYM-02 and GYM-67 say the bar is on every screen with no exceptions, but the mockup covers it with the sheet. Options: A) No bar while it is open. It is a sheet over the Leaderboard and the bar comes back on Close or Confirm, as the mockup shows / B) Keep the bar visible under the Confirm bar, so the rule has no exceptions
   - **Ryan's final answer (2026-12-05), ticket GYM-130:** A sheet covers the navigation until it is closed.
55. On tablet and desktop, the side menu is dimmed behind the pop-up in the mockup. Should it still work while the pop-up is open? Options: A) No. The user presses Close or Confirm first / B) Yes. Tapping a side menu button leaves the screen without changing the classes, the same as Close
   - **Ryan's final answer (2026-12-05), ticket GYM-130:** A sheet covers the navigation until it is closed.

## Screen 8 Social

56. What should Create a challenge open? GYM-21 says the user picks what is measured and the dates. The mockup makes a ready-made challenge in one tap ("most weight moved this week") with no choices. Options: A short form (name, what is measured, start and end dates, friends to invite, with Create and Cancel) / One tap makes "most weight moved this week" and friends are invited afterwards
   - **Ryan's final answer (2026-12-05), ticket GYM-153:** Challenges are not in the first build. They wait until after the app is built and published. Confirmed by voice on 2026-12-05. New on 2026-12-05: in the first build the challenge card and the Create a challenge button are hidden completely, not shown as coming soon. His words: "This should be hidden completely". He did not pick the form or the one tap option.
57. If a form opens, what can a challenge measure? Options: Total weight moved only, for all exercises or one chosen exercise / The same four as the friends leaderboard: total weight moved, workout streak, most improved, personal records set
   - **Ryan's final answer (2026-12-05), ticket GYM-154:** Challenges are not in the first build. Confirmed by voice on 2026-12-05. In the first build the challenge card and the Create a challenge button are hidden completely ("This should be hidden completely", 2026-12-05). He did not pick what a challenge measures.
58. How does an invited friend join a challenge? No mockup shows it. Options: An invite card in the Challenges part of Social with Join and Not now, plus a notification / A notification only, which opens the challenge with a Join button
   - **Ryan's final answer (2026-12-05), ticket GYM-155:** Challenges are not in the first build. Confirmed by voice on 2026-12-05. In the first build the challenge card and the Create a challenge button are hidden completely ("This should be hidden completely", 2026-12-05). He did not pick how a friend joins.
59. Leaderboards are Pro. Are challenges Pro too? Options: Challenges are free for everyone / Challenges are Pro, and a Free user sees a locked card with Go Pro in place of the challenge card / Anyone can join a challenge, but only Pro can create one
   - **Ryan's final answer (2026-12-05), ticket GYM-156:** Challenges are not in the first build. Confirmed by voice on 2026-12-05. In the first build the challenge card and the Create a challenge button are hidden completely ("This should be hidden completely", 2026-12-05), for Free and Pro users alike. He did not say whether challenges are Free or Pro.
60. Who sees the From Facebook button? GYM-20 says people who did not sign in with Facebook see no Facebook part. The mockup shows the button to everyone. Options: Only people who signed in with Facebook / Everyone, and Connect Facebook links their Facebook account
   - **Ryan's final answer (2026-12-05), ticket GYM-157:** Everyone sees From Facebook, and it lets them connect their Facebook account.
61. Friend search, friend requests and the friends list have no place on the mockup. Where do they go? Options: On Social itself: a search box at the top of the Find friends card, then Friend requests and My friends lists below it / On a separate Friends screen opened by a "Friends" button in the Find friends card
   - **Ryan's final answer (2026-12-05), ticket GYM-158:** Friend search, Friend requests and My friends live on the Social page: a search box at the top of the Find friends card, then the two lists below.
62. Can a friend request be turned down? GYM-20 only names Accept. Options: Accept and Decline / Accept only, and a request that is not accepted just stays in the list
   - **Ryan's final answer (2026-12-05), ticket GYM-159:** A friend request has Accept and Decline.
63. Invite by QR code is in GYM-20 and GYM-25 but has no button on the mockup. Options: Add a "Show my QR code" button under Copy an invite link / Leave QR codes out of the first build
   - **Ryan's final answer (2026-12-05), ticket GYM-160:** Add a "Show my QR code" button (he chose this over the recommendation), and put it in both places: in the Find friends card on Social, right under Copy an invite link, and on Profile next to the name and picture. His words on 2026-12-05 about the place: "Both places." His earlier words: "let's add that as a to do item. Make sure that's ticketed everywhere to test it and we got to find a good place to put it." It needs its own ticket and a test task.
64. Names in Friends' activity are not links on the mockup. Should tapping a friend's name there open their profile page? Options: Yes / No, only from the friends list
   - **Ryan's final answer (2026-12-05), ticket GYM-161:** Tapping a friend's name in Friends' activity opens their profile.

## Screen 8a Consent

65. In a web browser the app cannot read phone contacts. GYM-22 hides the contacts button there and shows invite links only. The mockup shows the button and the consent pop-up on desktop. Which one? Options: Hide "From your contacts" in a web browser and show only the invite link / Keep the button, and in a web browser it opens a short note saying contacts work in the phone app, with Copy an invite link
   - **Ryan's final answer (2026-12-05), ticket GYM-162:** In a web browser (PC): friends and people already matched from phone contacts show the same as on the phone; From Google and From Facebook buttons work there; From your contacts stays and opens a short note saying phone contacts are read in the phone or tablet app, with Copy an invite link. (His own answer. He said people should be able to pull Facebook, Apple or Google friends lists from a PC.) Confirmed as recorded on 2026-12-05. What Google, Facebook and Apple allow must still be checked before the ticket is final.
66. The contacts consent screen on the mockup has three small headings (Only matches, Nothing uploaded, You stay in control) and a fourth line, "Change this anytime in Profile, under Privacy." GYM-20 asks for three plain lines and nothing else. Which wording ships? Options: The mockup wording, with headings and the Profile line, and the Facebook and Share screens get headings too / GYM-20 wording, three plain lines with no headings and no fourth line / Three plain lines with no headings, plus the Profile line under the buttons
   - **Ryan's final answer (2026-12-05), ticket GYM-163:** The contacts consent screen uses the mockup wording with headings and the Profile line; the Facebook and Share screens get headings too.
67. No mockup shows the Contacts switch or "Delete my contact matches" in Profile. Where do they go? Options: Inside "What friends can see", as one more row with the delete button under it / In the Sign-in card, next to Disconnect Facebook / In a new card of their own called "Contacts"
   - **Ryan's final answer (2026-12-05), ticket GYM-164:** A new Profile card called "Contacts" holds the contacts switch and "Delete my contact matches".

## Screen 9 Profile

68. The Body section has no Save button. When should height save? Options: As soon as the user leaves the box, with a short "Height saved." message / Add a Save button to the Body section
   - **Ryan's final answer (2026-12-05), ticket GYM-165:** Height saves both ways. The Body section gets a Save button, and leaving the Height box or the page also saves it. Nothing is dropped. On 2026-12-05 he said: "both would be good. So you can press the save button or you can exit and it'll save it." This replaces the 2026-12-04 answer, which was a Save button only.
69. Which heights are allowed? Options: 3 ft 0 to 8 ft 11 (91 to 272 cm) / 4 ft 0 to 7 ft 6 (122 to 229 cm) / Any number above zero
   - **Ryan's final answer (2026-12-05), ticket GYM-166:** Height from 3 ft 0 to 8 ft 11 (91 to 272 cm).
70. Facebook is the only way the user signs in and they tap Disconnect Facebook. What happens? Options: Nothing is removed and a message says "Add an email and password first" / The app asks them to set an email and password right there, then disconnects / The button is hidden until another way to sign in exists
   - **Ryan's final answer (2026-12-05), ticket GYM-167:** Disconnect Facebook when it is the only sign in: the app asks for an email and password right there first, then disconnects. He stressed the email must be made before disconnecting.
71. After Disconnect Facebook, do friends who were added from Facebook suggestions stay friends? Options: Yes, they stay / No, they are removed
   - **Ryan's final answer (2026-12-05), ticket GYM-168:** Friends added from Facebook stay friends after disconnect.
72. A Free user changes their profile name, and the new name with their given number is already taken. What happens? Options: The app gives them a new free number / The name is refused and they pick another name
   - **Ryan's final answer (2026-12-05), ticket GYM-169:** A Free user's new name with their number is taken: the app gives them a new free number.
73. GYM-11 says the name or number can be changed at most once every 30 days. The mockup shows no such limit. Keep it? Options: Keep the 30 day limit / No limit
   - **Ryan's final answer (2026-12-05), ticket GYM-170:** Keep the limit: name or number can change at most once every 30 days.

## Screen 9a Progress photos

74. When "Post this comparison to friends" is turned on, what do friends get to see? Options: The two photos and the What changed text / The What changed text only, no photos / The two photos only, no text
   - **Ryan's final answer (2026-12-05), ticket GYM-171:** CHANGED on 2026-12-05 (read back with pictures). A posted comparison shows friends just the two photos. The What changed text stays private to the user. His words: "it should be just the photo, I think" and "What changed is really kind of individual to the user." This replaces the 2026-12-04 answer "the two photos and the What changed text" (decisions.md, which is now out of date).
75. How does "Post this comparison to friends" tie to the "Progress photos" switch under What friends can see on Profile? Options: They are one setting shown in two places and always match / The Profile switch must be on first, then this switch posts one comparison / They are separate: this one posts only this comparison, the Profile one shares the photo list
   - **Ryan's final answer (2026-12-05), ticket GYM-172:** "Posting one comparison and sharing the photo list are separate." (decisions.md-12-04). The same answer, "They are separate: posting shares only that one comparison.", is written in open-questions.md under Q13 by mistake. Confirmed by Ryan on 2026-12-05 when read back: posting one comparison and the Profile photo list switch are separate.
76. GYM-12 asks for a compare view where the user picks any two photos, but the mockup only compares last time with today. Build the pick-any-two view in the first build? Options: Yes, picked from the all photos list (Pro only) / No, last time against today is enough for the first build
   - **Ryan's final answer (2026-12-05), ticket GYM-173:** No pick-any-two photo compare in the first build.
77. GYM-12 says the date of a photo can be changed, but the mockup has no control for it. Should the date be editable? Options: Yes, by tapping the date in the all photos list / No, the date is always the day the photo was added
   - **Ryan's final answer (2026-12-05), ticket GYM-174:** A photo's date cannot be changed.
78. The mockup has no consent step before the first photo, and where photos are stored and analysed is still open (GYM-47, GYM-50). When should the app ask? Options: One short consent screen before the very first photo is saved / Only before the first comparison, when a photo is sent to be analysed / No consent screen, the Private tag is enough
   - **Ryan's final answer (2026-12-05), ticket GYM-175:** "Ask permission before the first photo comparison." (decisions.md-12-04). This matches the option "Only before the first comparison, when a photo is sent to be analysed". Confirmed by Ryan on 2026-12-05 when read back: "you have to ask".
79. On Free, should the Last time and Today photos still sit side by side with the outline, with only the What changed card locked? Options: Yes, only the What changed card is locked / No, Free sees only today's photo and the all photos list, and the side by side view is locked too
   - **Ryan's final answer (2026-12-05), ticket GYM-176:** "Side by side photos are locked on the Free plan." (decisions.md-12-04). This matches the option "No, Free sees only today's photo and the all photos list, and the side by side view is locked too". Confirmed by Ryan on 2026-12-05 when read back: the side by side view and What changed are locked on Free.

## Screen 10 AI coach

80. GYM-78 says an accepted next workout is offered "on Home and on the Workout tab". The Workout tab page is gone (GYM-81) and you said Home stays exactly as the mockup shows it, which has no place for it. Where is the accepted workout offered? Options: At the top of the Saved workouts list inside Pick exercises, Home unchanged / A card on Home as well as in Pick exercises (this adds something to Home) / It loads by itself the next time Start workout is tapped
   - **Ryan's final answer (2026-12-05), ticket GYM-177:** An accepted coach workout is offered at the top of the Saved workouts list inside Pick exercises; Home unchanged.
81. After Change it, where does the changed workout show? Options: The "Your next workout" card at the top updates to the new version / A new workout card appears in the chat under the answer, with its own Use this next time
   - **Ryan's final answer (2026-12-05), ticket GYM-178:** After Change it, the "Your next workout" card at the top updates to the new version.
82. GYM-19 and GYM-47 say the coach's replies can be heard out loud. GYM-79 changed Talk so the spoken words go into the message box, and says nothing about hearing the reply; the mockup has no control for it. Are replies read aloud in the first build? Options: No, replies are text only / Yes, but only when the question was spoken with Talk / Yes, with a speaker button on each reply to play it
   - **Ryan's final answer (2026-12-05), ticket GYM-179:** Coach replies are text only in the first build. Confirmed by Ryan on 2026-12-05: "text only for right now".

## Screen 11 Settings

83. Style is one pick out of ten on the mockup and in GYM-87, but the GYM-38 default names two at once (full body and straight sets). Which is right? Options: One pick, default is Full body / One pick, default is Straight sets / Two picks: one split (Push-pull-legs, Upper/lower, Full body, Bro split) plus one set scheme (the other six), default Full body plus Straight sets
   - **Ryan's final answer (2026-12-05), ticket GYM-180:** Style is one pick; default is Full body. This stands as recorded after the 2026-12-05 read back. Linked change the same day (Q86): "maybe the style should set the numbers". A style with its own numbers (for example Pyramid 10-8-6-4-2) fills the gear's standard sets and reps. The four split styles (Push-pull-legs, Upper/lower, Full body, Bro split) have no numbers, so the standard stays as it is (10 sets of 12 reps to begin).
84. When are goal and style saved? The mockup has a Save button, but its own message after a tap says "Your workouts are set up this way from now on." Options: Saved the moment a card or chip is tapped, and Save just closes the screen / Saved only when Save is pressed, and leaving with Back drops the changes
   - **Ryan's final answer (2026-12-05), ticket GYM-181:** Changed back on 2026-12-05: "Let's match the height". Workout settings works like the height box on Profile (Q68): there is a Save button, and leaving with Back also saves the goal and style. Nothing is dropped. The "from now on" message shows whichever way the user leaves. This replaces the answer from that morning, "saved only when Save is pressed". The general rule is now a Save button plus save on leaving.
85. Where does Save land? The mockup always opens Pick exercises, even when the screen was opened from Change on Home. Options: Always Pick exercises, as the mockup shows / Back to where the user came from (Home, Profile or the menu)
   - **Ryan's final answer (2026-12-05), ticket GYM-182:** Save goes back to where the user came from (Home, Profile or the menu).
86. How does a set scheme (5x5, Pyramid 10-8-6-4-2, Reverse pyramid) fit with the standard sets and reps gear? GYM-09 says rep targets match the pyramid exactly. GYM-89 says starting numbers come only from last time or from the standard (10 sets of 12). Options: The set scheme fills the starting sets and reps for an exercise never done before, in place of the standard (5x5 gives 5 sets of 5) / The gear always wins, and the set scheme is only shown as a label and used by the AI coach / Take the set schemes off this screen and keep only the four splits
   - **Ryan's final answer (2026-12-05), ticket GYM-183:** CHANGED on 2026-12-05 (read back with pictures). The style sets the standard numbers. A style with its own numbers (for example Pyramid 10/8/6/4/2) fills the gear's standard sets and reps. The four split styles (Push-pull-legs, Upper/lower, Full body, Bro split) have no numbers, so the standard stays (10 x 12 to begin). "Use what I did last time" still wins for an exercise done before. The gear can still be changed by hand. A small line at the bottom of the gear says "Change your style in Workout settings to change the standard reps." His words: "maybe the style should set the numbers", "a little message at the bottom saying change your style to change the standard reps", "yeah go with that". This replaces the 2026-12-04 answer "the gear always wins" (decisions.md, now out of date).

## Screen 12 Developer panel

87. After Edit first, what goes in the "What should happen?" box? The mockup leaves it empty, but the ticket says the draft moves into the form. Options: Claude's drafted description goes in / it stays empty and the developer types it
   - **Ryan's final answer (2026-12-05), ticket GYM-184:** After Edit first, Claude's drafted description goes into the "What should happen?" box.
88. What does a developer who is not the owner see of "Who has developer status"? Options: the list of names with no Remove and no Give button / the whole section is hidden
   - **Ryan's final answer (2026-12-05), ticket GYM-185:** A developer who is not the owner sees the list of names with no Remove and no Give button. Confirmed by Ryan on 2026-12-05 (the read back notes of 2026-12-05: the 5 CHECK answers, Q88 among them, "were all confirmed as recorded").

## Screen 13 Menu

89. When does the "New" tag on the AI coach line go away? Options: After the user opens the AI coach once / After a set time from launch (say 30 days) / Drop the tag
   - **Ryan's final answer (2026-12-05), ticket GYM-186:** The "New" tag on the AI coach line goes away after the user opens the AI coach once.
90. What does a Pro user see in place of the Go Pro line? Options: Nothing, the line is hidden / A line that shows their plan (Pro) and opens the Go Pro page
   - **Ryan's final answer (2026-12-05), ticket GYM-187:** A Pro user sees the same full line across the menu, the first line under the header, where a Free user sees Go Pro. For a Pro user it shows their plan (Pro) and opens the Go Pro page. Final words on 2026-12-05 (the later Q91 entry in the read back notes of 2026-12-05): "No, actually, it should be a full line. It would be more definitive and easier for the user to see." This replaces his answer a minute earlier, a small button in the upper right corner of the header.
91. Where does the Go Pro line sit in the menu? Options: At the top, right under the identity header / At the bottom, just above Sign out
   - **Ryan's final answer (2026-12-05), ticket GYM-188:** FINAL (2026-12-05, changed twice in the walkthrough, the later entry wins): Go Pro is a full line across the menu, the first line under the header, not a corner button. His words: "No, actually, it should be a full line. It would be more definitive and easier for the user to see." For a Pro user that line shows their plan and opens the Go Pro page. This replaces his answer a minute earlier (a small button in "The upper right hand corner." of the menu header) and the older "Upper right" note recorded on 2026-12-04.
92. What does the Saved workouts line show when nothing is saved yet? Options: The number 0 / No number at all
   - **Ryan's final answer (2026-12-05), ticket GYM-189:** FINAL (2026-12-05, changed after seeing the picture): the Saved workouts line shows no number when nothing is saved. The count box appears once a workout is saved. His words, choosing the picture on the right: "Oh, I like the right." This replaces the earlier answer "shows the number 0".
93. Where does the Exercises line sit on the phone and tablet menu? Options: First line, above Profile, as on desktop / Next to Saved workouts
   - **Ryan's final answer (2026-12-05), ticket GYM-190:** Exercises is the first line of the phone and tablet menu, above Profile.

## From the ticket clean-up (older tickets that disagree)

94. GYM-21 says users can sort the leaderboard by either column (weight moved or the ratio). GYM-68 says the list is always sorted by weight moved. Which one? Options: Always sorted by weight moved / The user can sort by either column
   - **Ryan's final answer (2026-12-05), ticket GYM-191:** FINAL (2026-12-05, confirmed with a new part): the user can sort the Leaderboard by either column, weight moved or the ratio. It opens sorted by weight moved by default. Which sort it opens on is a setting in Settings. His words: "This should be a setting in the settings, but it should open as default on weight."
95. GYM-21 gives the Leaderboard "Pick an exercise" sheet body-area chips. GYM-70 says it uses the same search and list as Search all exercises, which has a Muscle groups drop-down with checkboxes. Which does the Leaderboard sheet use? Options: The drop-down with checkboxes / The body-area chips / Search box and list only, as on the mockup
   - **Ryan's final answer (2026-12-05), ticket GYM-132:** The Leaderboard exercise picker is a search box and a list only.
96. GYM-78: with the Workout tab gone, where is an accepted next workout offered? The fix above keeps Home only. Options: Home only / Home and the Saved workouts list on Pick exercises
97. GYM-51 (build text and task 51.5) saves every finished workout as a plan for the last 10 list. Repeat a recent workout is out. Are finished workouts still saved by themselves? Options: No, only when the user taps Save as a workout / Yes, every finished workout also goes in the Saved workouts list
   - **Ryan's final answer (2026-12-05), ticket GYM-192:** Finished workouts are saved only when the user taps Save as a workout.
98. GYM-54.6 tests a sample of 100 exercises "across all seven groups". Cardio and Stretching models come later (GYM-34, GYM-36). What should the test cover? Options: The seven strength groups now, Cardio and Stretching when they are built / All nine groups
   - **Ryan's final answer (2026-12-05), ticket GYM-193:** The 100 exercise test covers the seven strength groups now; Cardio and Stretching when they are built.
99. GYM-38 and GYM-02 call the goal and style screen "Workout settings". GYM-69 and GYM-81 call screen 11 "Settings". Is it one screen, and what is it called? Options: One screen called Settings / One screen called Workout settings / Two screens
   - **Ryan's final answer (2026-12-05), ticket GYM-194:** One screen called Workout settings.
100. GYM-38 and GYM-09 keep two values, a default goal and this week's focus. With the Workout tab switch gone (GYM-81), is the weekly focus still separate from the goal picked in Settings? Options: One goal only, shown as the focus tag on Home / Two values, a default goal and a weekly focus
   - **Ryan's final answer (2026-12-05), ticket GYM-195:** One goal only, shown as the focus tag on Home. Confirmed by Ryan on 2026-12-05 (the read back notes of 2026-12-05: the 5 CHECK answers, Q100 among them, "were all confirmed as recorded").
101. GYM-19 has an "Apply to workout" button that fills sets and reps. GYM-79 and the mockup have "Add to today's workout" that adds exercises. Is it one button or two? Options: One button called Add to today's workout / Two buttons, one for exercises and one for numbers
   - **Ryan's final answer (2026-12-05), ticket GYM-196:** One button called Add to today's workout. Confirmed by Ryan on 2026-12-05 in his words: "One button".
