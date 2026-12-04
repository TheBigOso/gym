# GYM-99 clean-up list

Part of ticket GYM-99 in frontend-tickets.md. Older ticket text that a newer ticket or a dated decision has overtaken, found by the ticket check of 2026-12-04.

## Part 1: 128 exact changes

Each item gives the ticket, the line number in frontend-tickets.md as of commit 28c04f8, the exact current text, the corrected text, and what settles it. Every OLD text was checked to occur exactly once in the file. Line numbers move as the file changes, so find each item by its OLD text. Two items change ticket titles (GYM-69 and GYM-78): the GitHub issue titles need the same change. Three tasks lose their checkbox so they stop being built: GYM-03.8, GYM-03.9 and GYM-51.4.

### GYM-69 (line 8)
OLD: - The player screen is called the **Exercise** page and always opens the exercise the user selected.
NEW: - The player screen is step 5 and is called **Workout** (GYM-69). Older tickets call it the Exercise page. It always opens the exercise the user selected.
WHY: GYM-69 names the screen 5 Workout and says this replaces the old Exercise page name.

### GYM-24 (line 45)
OLD: Exercise names, seven everyday groups
NEW: Exercise names, nine everyday groups
WHY: Decision by Ryan on 2026-12-04: nine muscle groups (Chest, Back, Shoulders, Arms, Legs, Glutes, Core, Cardio, Stretching).

### GYM-38 (line 116)
OLD: ☰ menu → Workout settings, and the Workout tab
NEW: ☰ menu → Workout settings, and the focus tag on Home
WHY: GYM-81 removed the Workout tab. Answered 2026-12-04: the weekly focus stays as the tag on the Home card.

### GYM-38 (line 124)
OLD: - **This week's focus** switch at the top of the Workout tab: one tap changes the goal for this week without opening settings. It stays until changed; the style stays as set in Workout settings.
NEW: - **This week's focus** is a tag on the Home card with a Change button. Change opens Settings, where the goal and style are picked. There is no Workout tab and no weekly row of days (GYM-81, answered by Ryan on 2026-12-04).
WHY: GYM-81 removed the Workout tab and its focus switch. Ryan's answer on 2026-12-04 keeps the focus as the tag on Home.

### GYM-38 (line 130)
OLD: - [ ] The Workout tab's focus switch changes the week's goal in one tap, and the suggestions update.
NEW: - [ ] Change on the Home focus tag opens Settings, where the goal and style are picked (GYM-81).
WHY: GYM-81: the Workout tab is removed and Change on the Home tag opens Settings.

### GYM-38 (line 131)
OLD: Mockups show Workout settings and the Workout tab at phone
NEW: Mockups show Workout settings and the Home focus tag at phone
WHY: GYM-81 removed the Workout tab page.

### GYM-38 (line 134)
OLD: Mock up Workout settings and the Workout tab focus switch at phone
NEW: Mock up Workout settings and the Home focus tag at phone
WHY: GYM-81 removed the Workout tab page.

### GYM-38 (line 138)
OLD: This week's focus switch at the top of the Workout tab, and the
NEW: This week's focus tag on the Home card with Change (opens Settings, GYM-81), and the
WHY: GYM-81 removed the Workout tab. Answered 2026-12-04: the focus is the tag on Home.

### GYM-24 (line 183)
OLD: the seven everyday groups, muscle mapping
NEW: the nine everyday groups, muscle mapping
WHY: Decision by Ryan on 2026-12-04: nine muscle groups (Chest, Back, Shoulders, Arms, Legs, Glutes, Core, Cardio, Stretching).

### GYM-22 (line 267)
OLD: - Recommended stack: React Native with Expo (Expo Router), exporting the same app to the web. An alternative is a web app wrapped with Capacitor for the stores. Pick one and record the choice in the repo README before GYM-02 starts.
NEW: - Stack (decided by Ryan on 2026-12-03): Rust for backend services, React Native with Expo (Expo Router) for the app, exporting the same app to the web, TypeScript for the app and edge functions, and Postgres on Supabase for data. Record the choice in the repo README before GYM-02 starts.
WHY: Decision by Ryan on 2026-12-03 (decisions.md): Rust backend services, React Native with Expo, TypeScript, Postgres on Supabase. Nothing is left to pick.

### GYM-22 (line 271)
OLD: a left sidebar with the same four tabs
NEW: a left sidebar with the same five buttons
WHY: GYM-67 and GYM-81: the bar has five buttons (Home, Social, Workout, Leaderboard, AI coach).

### GYM-02 (line 418)
OLD: (Home, Social, Workout, Exercises, Coach)
NEW: (Home, Social, Workout, Leaderboard, AI coach)
WHY: GYM-67 replaced Exercises with Leaderboard. GYM-79 names the button AI coach.

### GYM-02 (line 421)
OLD: Four tabs with icons and labels:
NEW: Five buttons with icons and labels (GYM-67, GYM-79, GYM-81):
WHY: GYM-67 and GYM-81: five buttons, Home, Social, Workout, Leaderboard, AI coach.

### GYM-02 (line 423)
OLD: friends, friend activity, leaderboards and challenges (GYM-20, GYM-21)
NEW: friends' activity, challenges, find friends and a card that opens the Leaderboard page (GYM-20, GYM-67)
WHY: GYM-67: the Social page no longer holds the leaderboard.

### GYM-02 (line 424)
OLD: - **Workout:** a **This week's focus** switch at the top (GYM-38), then the workout in progress (player and set logging, GYM-07/08). With no workout running, it shows "Start workout" with today's suggested exercises for that focus and style (GYM-09).
NEW: - **Workout:** opens Pick exercises (step 4). With a workout in progress it opens that workout (step 5) (GYM-81).
WHY: GYM-81 removed the Workout tab page and its focus switch, and says what the Workout button opens.

### GYM-02 (line 425)
OLD: - **Exercises:** takes you back to the exercise list for the muscle group you're working on (e.g. while doing chest, it opens the chest exercises). If you haven't picked a group yet, it opens the seven muscle group tiles.
NEW: - **Leaderboard:** opens the Leaderboard page (GYM-67). **AI coach:** opens the AI coach (GYM-79).
WHY: GYM-67 replaced the Exercises tab with Leaderboard. This also removes the old seven tiles wording.

### GYM-02 (line 428)
OLD: **The four tabs float while you scroll.** Home, Social, Workout and Exercises stay fixed
NEW: **The five buttons float while you scroll.** Home, Social, Workout, Leaderboard and AI coach stay fixed
WHY: GYM-67 and GYM-79.

### GYM-02 (line 434)
OLD: and all four tabs work from each. During a chest workout, Exercises opens the chest list; with no group chosen, it opens the group tiles.
NEW: and all five buttons work from each. None shows Exercises (GYM-67).
WHY: GYM-67 replaced the Exercises tab with Leaderboard.

### GYM-02 (line 435)
OLD: - [ ] Workout shows the running workout, or "Start workout" with routine suggestions when none is running.
NEW: - [ ] Workout opens the workout in progress, or Pick exercises when none is running (GYM-81).
WHY: GYM-81 removed the Workout tab page.

### GYM-02 (line 436)
OLD: Home, Social, Workout and Exercises are still on screen
NEW: Home, Social, Workout, Leaderboard and AI coach are still on screen
WHY: GYM-67 and GYM-79.

### GYM-02 (line 439)
OLD: Bottom tab bar (Home, Social, Workout, Exercises) on every screen
NEW: Bottom bar (Home, Social, Workout, Leaderboard, AI coach) on every screen
WHY: GYM-67 and GYM-79.

### GYM-02 (line 440)
OLD: - [ ] GYM-02.3 `skill:expo-app` Exercises tab opens the nine muscle group tiles with a search box; the group list sits one level down with a back button to Exercises (changed 2026-11-30, was: the last group worked on). On the tiles you pick one group for the day, or two that go together (Chest and Back, Legs and Glutes); a "Today" bar shows the pick with a Clear button, tapping a tile again unselects it, and the pick resets the next day
NEW: - [ ] GYM-02.3 `skill:expo-app` Leaderboard button opens the Leaderboard page (GYM-67). There is no Exercises tab: muscle groups are picked on the nine tiles on Home, any number, and Next opens Pick exercises (GYM-86)
WHY: GYM-67 removed the Exercises tab. GYM-86 moved picking muscle groups to Home with any number of groups.

### GYM-18 (line 450)
OLD: the seven muscle group tile images
NEW: the nine muscle group tile images
WHY: Decision by Ryan on 2026-12-04: nine muscle groups (Chest, Back, Shoulders, Arms, Legs, Glutes, Core, Cardio, Stretching).

### GYM-05 (line 491)
OLD: seven everyday groups, not scientific muscle names: **Chest, Back, Shoulders, Arms, Legs, Glutes, Core**
NEW: nine everyday groups, not scientific muscle names: **Chest, Back, Shoulders, Arms, Legs, Glutes, Core, Cardio, Stretching**
WHY: Decision by Ryan on 2026-12-04: nine muscle groups (Chest, Back, Shoulders, Arms, Legs, Glutes, Core, Cardio, Stretching).

### GYM-05 (line 495)
OLD: - [ ] Tapping a tile opens that group's list (GYM-06).
NEW: - [ ] Tapping a tile only selects it, and "Next: pick your exercises" opens Pick exercises with the selected groups (GYM-86).
WHY: GYM-86: tapping a muscle group on Home selects it and nothing opens until Next.

### GYM-05 (line 501)
OLD: Seven muscle group tiles in a responsive grid
NEW: Nine muscle group tiles in a responsive grid
WHY: Decision by Ryan on 2026-12-04: nine muscle groups (Chest, Back, Shoulders, Arms, Legs, Glutes, Core, Cardio, Stretching).

### GYM-06 (line 515)
OLD: the one or two groups picked on the Exercises tab for today, with a Both / first group / second group switch and a Today bar with Change
NEW: the muscle groups picked on Home for today, any number (GYM-86), with the Muscle group drop-down in place of the Both / first group / second group switch (GYM-51)
WHY: GYM-44 update and GYM-86: any number of groups, picked on Home. GYM-51: the group filter is a drop-down. GYM-67 removed the Exercises tab.

### GYM-06 (line 517)
OLD: not scientific names: Chest, Back, Shoulders, Arms, Legs, Glutes, Core.
NEW: not scientific names: Chest, Back, Shoulders, Arms, Legs, Glutes, Core, Cardio, Stretching.
WHY: Decision by Ryan on 2026-12-04: nine muscle groups (Chest, Back, Shoulders, Arms, Legs, Glutes, Core, Cardio, Stretching).

### GYM-06 (line 518)
OLD: Stretches go in the group for the body area they stretch.
NEW: Stretches go in Stretching (GYM-36) and cardio activities go in Cardio (GYM-34).
WHY: Nine groups (2026-12-04). GYM-36 says the stretches already in the library move to Stretching.

### GYM-06 (line 523)
OLD: exactly one of the seven groups; a test fails
NEW: exactly one of the nine groups; a test fails
WHY: Decision by Ryan on 2026-12-04: nine muscle groups (Chest, Back, Shoulders, Arms, Legs, Glutes, Core, Cardio, Stretching).

### GYM-06 (line 528)
OLD: exactly one of the seven groups, plus a test
NEW: exactly one of the nine groups, plus a test
WHY: Decision by Ryan on 2026-12-04: nine muscle groups (Chest, Back, Shoulders, Arms, Legs, Glutes, Core, Cardio, Stretching).

### GYM-07 (line 542)
OLD: a Change button that goes back to the Exercises tab to change today's muscle groups
NEW: a Change button that opens the muscle group step inside Pick exercises, keeping the picked exercises and their numbers (GYM-83, GYM-81)
WHY: GYM-67 removed the Exercises tab. GYM-83 says Change opens the muscle group step and keeps picks.

### GYM-07 (line 556)
OLD: muscle chips, last note, sets and reps
NEW: muscle chips, sets and reps
WHY: GYM-85 removed the Your last note line from the Workout screen.

### GYM-13 (line 569)
OLD: Tapping a muscle group opens its list (GYM-06).
NEW: Tapping a muscle group opens Pick exercises for that group (GYM-81).
WHY: GYM-81: no link leads to a removed page, and everything that opened one now opens Pick exercises.

### GYM-13 (line 570)
OLD: suggests the seven groups
NEW: suggests the nine groups
WHY: Decision by Ryan on 2026-12-04: nine muscle groups (Chest, Back, Shoulders, Arms, Legs, Glutes, Core, Cardio, Stretching).

### GYM-39 (line 612)
OLD: "Why it works", below the videos)
NEW: "Why it works", right under Sets and reps)
WHY: GYM-60 moves Why it works up under Sets and reps and says it wins over GYM-39.

### GYM-39 (line 623)
OLD: shows the two lists below the videos at phone
NEW: shows the two lists right under Sets and reps (GYM-60) at phone
WHY: GYM-60.

### GYM-39 (line 631)
OLD: per the mockup, below the videos
NEW: per the mockup, right under Sets and reps (GYM-60)
WHY: GYM-60.

### GYM-53 (line 686)
OLD: or loaded through Repeat a recent workout, its
NEW: or loaded from a saved workout (GYM-81), its
WHY: GYM-81 removed Repeat a recent workout. Confirmed by Ryan on 2026-12-04. Saved workouts load from Pick exercises.

### GYM-53 (line 699)
OLD: today's picks and repeated workouts, in the order
NEW: today's picks and saved workouts that were loaded, in the order
WHY: GYM-81 and the 2026-12-04 decision.

### GYM-60 (line 816)
OLD: Working muscles, Your last note, the Picked for today tiles
NEW: Working muscles, the Picked for today tiles
WHY: GYM-85 removed the Your last note line.

### GYM-60 (line 818)
OLD: The right column has Your last note, the Picked for today tiles
NEW: The right column has the Picked for today tiles
WHY: GYM-85 removed the Your last note line.

### GYM-67 (line 898)
OLD: is now: Home, Social, Workout, Leaderboard, Coach. On tablet
NEW: is now: Home, Social, Workout, Leaderboard, AI coach. On tablet
WHY: GYM-79: the name is AI coach everywhere, including the bottom bar.

### GYM-67 (line 901)
OLD: - Picking exercises is still easy to reach without its own button: the Workout page has a "Pick today's exercises" button at the top, Home keeps its muscle group tiles, signing in still lands on picking muscle groups, and the menu has an Exercises line.
NEW: - Picking exercises is still easy to reach without its own button: the Workout button opens Pick exercises (GYM-81), Home has its muscle group tiles with "Next: pick your exercises" (GYM-86), and the menu has an Exercises line.
WHY: GYM-81 removed the Workout tab page and the separate muscle group page. GYM-74: sign-in now lands on the ad, then Home.

### GYM-67 (line 904)
OLD: - If the leaderboard is a Pro feature (GYM-49), the button still shows for everyone and opens the page with the Pro notice.
NEW: - The leaderboard is a Pro feature (GYM-94). The button still shows for everyone, and a Free user who opens it sees a locked card with a Go Pro button.
WHY: GYM-94 settles that leaderboards are Pro and describes the locked card. The old line cited GYM-49, the validation pass, where it meant the Pro ticket GYM-42.

### GYM-67 (line 906)
OLD: Every screen shows Home, Social, Workout, Leaderboard, Coach in the bottom bar
NEW: Every screen shows Home, Social, Workout, Leaderboard, AI coach in the bottom bar
WHY: GYM-79.

### GYM-67 (line 910)
OLD: can be reached from the Workout page, from Home and from the menu
NEW: can be reached from the Workout button, from Home and from the menu
WHY: GYM-81 removed the Workout tab page. The Workout button opens Pick exercises.

### GYM-67 (line 914)
OLD: side menu with Home, Social, Workout, Leaderboard, Coach, and
NEW: side menu with Home, Social, Workout, Leaderboard, AI coach, and
WHY: GYM-79.

### GYM-67 (line 916)
OLD: "Pick today's exercises" on the Workout page and an Exercises line in the menu
NEW: An Exercises line in the menu that opens Pick exercises (GYM-81)
WHY: GYM-81 removed the Workout tab page and its Pick today's exercises button.

### GYM-69 (line 919)
OLD: ## GYM-69 Screen order: the ten main screens are numbered 1 to 10
NEW: ## GYM-69 Screen order: the main screens are numbered 1 to 13
WHY: The list inside GYM-69 runs 1 to 13 (approved 2026-12-02). GYM-81 expects the same 1 to 13 order.

### GYM-69 (line 946)
OLD: - The mockup canvas already shows this order on phone, tablet and desktop: the ten screens sit left to right in the first row with these names, and every other board (sheets, Go Pro, ad, summary, developer panel, photos, repeat, Workout tab, menu, consent) follows unnumbered.
NEW: - The mockup canvas already shows this order on phone, tablet and desktop, and every board has a number (GYM-81).
WHY: GYM-81: every screen in the mockup now has a number, and the repeat and Workout tab boards are deleted.

### GYM-69 (line 949)
OLD: shows the ten screens with these numbers and names
NEW: shows screens 1 to 13 (with 2a, 4a, 7a, 8a and 9a) with these numbers and names
WHY: The GYM-69 list and GYM-81 (1 to 13).

### GYM-69 (line 953)
OLD: Use the 1 to 10 order and names
NEW: Use the 1 to 13 order and names
WHY: The GYM-69 list and GYM-81 (1 to 13).

### GYM-69 (line 954)
OLD: all show the same ten numbers and names
NEW: all show the same 1 to 13 numbers and names
WHY: The GYM-69 list and GYM-81 (1 to 13).

### GYM-70 (line 963)
OLD: (All muscle groups, Chest, Back, Shoulders, Arms, Legs, Glutes, Core)
NEW: (All muscle groups, Chest, Back, Shoulders, Arms, Legs, Glutes, Core, Cardio, Stretching)
WHY: Decision by Ryan on 2026-12-04: nine muscle groups (Chest, Back, Shoulders, Arms, Legs, Glutes, Core, Cardio, Stretching).

### GYM-75 (line 1016)
OLD: (locked Stats and Leaderboards, Remove ads on a banner, the menu)
NEW: (the locked card on every Pro feature in GYM-94, Remove ads on a banner, the menu)
WHY: GYM-94: six Pro features, each with a locked card and a Go Pro button.

### GYM-75 (line 1018)
OLD: In the mockup Yearly is chosen first and marked "Best value", and the prices are placeholders: the real monthly and yearly prices are still Ryan's decision.
NEW: In the mockup Yearly is chosen first. Monthly is 10 dollars a month and Yearly is 100 dollars a year, marked as two months free (GYM-94).
WHY: GYM-94 sets the prices (decided by Ryan on 2026-12-04).

### GYM-75 (line 1028)
OLD: - [ ] Ryan has set the monthly and yearly prices, and whether Yearly is chosen first.
NEW: - [ ] The prices shown are 10 dollars a month and 100 dollars a year (GYM-94), and Ryan has said whether Yearly is chosen first.
WHY: GYM-94 sets the prices. Only the Yearly first choice is still open.

### GYM-81 (line 1042)
OLD: - Everything that used to open one of the removed pages opens Pick exercises: Start workout on Home, the muscle group tiles on Home, and the Exercises line in the menu.
NEW: - Everything that used to open one of the removed pages opens Pick exercises: "Next: pick your exercises" on Home and the Exercises line in the menu. Tapping a muscle group tile on Home only selects it (GYM-86). Start workout on Home starts the workout and opens the Workout screen (GYM-92).
WHY: GYM-86: tiles only select, Next opens Pick exercises. GYM-92: Start workout on Home starts a workout in progress. The mockup opens the Workout screen.

### GYM-03 (line 1165)
OLD: - **Two-factor authentication (2FA):** users can turn on 2FA in Profile → Security with an authenticator app (time-based codes, via Supabase Auth MFA), with a phone text code as a backup option. 2FA is **required** for admin accounts (Ryan and the app team: moderation, suggestions, admin view).
NEW: - **Two-factor sign-in is not in the first build** (decided by Ryan on 2026-12-04). It comes back later as its own ticket.
WHY: Decision by Ryan on 2026-12-04: two-factor sign-in is not in the first build. GYM-66 already takes it off the Profile page.

### GYM-03 (line 1168)
OLD: a new user picks a profile name and #tag number, then
NEW: a new user picks a profile name and is given a #tag number (choosing the number needs Pro, GYM-94), then
WHY: GYM-94: the number is assigned at first login. Choosing it needs Pro.

### GYM-03 (line 1170)
OLD: A new user picks a name#tag and then lands on Home
NEW: A new user picks a profile name, is given a #tag number, and then lands on Home
WHY: GYM-94.

### GYM-03 (line 1175)
OLD: - [ ] A user can turn on 2FA with an authenticator app, sign in with a code, add a backup phone, and turn it off again; admin accounts can't reach the admin view without 2FA.
NEW: - [ ] The first build has no two-factor step at sign-in and no Security screen in Profile.
WHY: Decision by Ryan on 2026-12-04: two-factor sign-in is not in the first build. GYM-66 already takes it off the Profile page.

### GYM-03 (line 1182)
OLD: pick a profile name and #tag number, then straight to Home
NEW: pick a profile name, the #tag number is assigned (GYM-94.5), then straight to Home
WHY: GYM-94 and its task GYM-94.5.

### GYM-03 (line 1184)
OLD: - [ ] GYM-03.8 `skill:auth` Two-factor authentication: authenticator-app codes (Supabase Auth MFA) with a phone backup, required for admin accounts
NEW: - GYM-03.8 Not in the first build (decided 2026-12-04): two-factor authentication. Moves to the later two-factor ticket.
WHY: Decision by Ryan on 2026-12-04: two-factor sign-in is not in the first build. GYM-66 already takes it off the Profile page.

### GYM-03 (line 1185)
OLD: - [ ] GYM-03.9 `skill:expo-app` Security screen in Profile: turn 2FA on or off, scan the QR code, enter a code, manage backup phone
NEW: - GYM-03.9 Not in the first build (decided 2026-12-04): Security screen in Profile for two-factor. Moves to the later two-factor ticket.
WHY: Decision by Ryan on 2026-12-04: two-factor sign-in is not in the first build. GYM-66 already takes it off the Profile page.

### GYM-03 (line 1186)
OLD: OAuth flows, 2FA challenge, admin without 2FA blocked, sign-out on all devices
NEW: OAuth flows and sign-out on all devices (two-factor tests move to the later two-factor ticket)
WHY: Decision by Ryan on 2026-12-04: two-factor sign-in is not in the first build. GYM-66 already takes it off the Profile page.

### GYM-11 (line 1196)
OLD: followed by a 4-digit tag, shown as
NEW: followed by a tag number from 1 to 9999, shown as
WHY: GYM-66: the tag is a whole number from 1 to 9999 with no leading zeros (#1, #12, #777, #7777).

### GYM-11 (line 1196)
OLD: Users can **pick their own tag number** (0001 to 9999) if it's free for that name; otherwise the app suggests free numbers, or assigns a random one.
NEW: Every user is given a number at first login. A Pro user can **pick their own tag number** (1 to 9999) if it's free for that name, and a number chosen on Pro is kept on Free (GYM-94).
WHY: GYM-94: number assigned, choosing needs Pro, kept for good. GYM-66: 1 to 9999.

### GYM-11 (line 1204)
OLD: A user can pick a free tag number (e.g. 7777)
NEW: A Pro user can pick a free tag number (e.g. 7777)
WHY: GYM-94.

### GYM-08 (line 1228)
OLD: Marking a set done opens the next one.
NEW: Marking a set done closes it and keeps the numbers. No set is open until the user taps one (GYM-55).
WHY: GYM-55: pressing Set done closes the set, and no set opens by itself.

### GYM-08 (line 1234)
OLD: "Set N done" marks it and opens the next set.
NEW: "Set N done" marks it and closes it (GYM-55).
WHY: GYM-55.

### GYM-33 (line 1291)
OLD: across all exercises for 1 day, 7 days, 30 days, 90 days, 180 days, 275 days, 1 year, 2 years, 5 years and all time, with
NEW: across all exercises for 1 day, 7 days, 30 days, 90 days, 180 days, 275 days, 1 year, 2 years, 3 years, 4 years and 5 years (GYM-65), with
WHY: GYM-65: eleven stops, 3 years and 4 years added, all time removed.

### GYM-33 (line 1292)
OLD: **Stats page:** Week · Month · Quarter · Year tabs for each exercise.
NEW: **Stats page:** the eleven-stop time slider (GYM-65) for the total workout and for each exercise. The Week, Month, Quarter and Year buttons are removed.
WHY: GYM-65 removes the Week, Month, Quarter and Year buttons and says it wins over GYM-33.

### GYM-33 (line 1295)
OLD: match the logged sets for that week, month, quarter or year.
NEW: match the logged sets for the range chosen on the slider (GYM-65).
WHY: GYM-65.

### GYM-33 (line 1296)
OLD: Switching tabs updates the numbers
NEW: Moving the slider updates the numbers
WHY: GYM-65.

### GYM-33 (line 1297)
OLD: score shows for 1 day, 7 days, 30 days, 90 days, 180 days, 275 days, 1 year, 2 years, 5 years and all time and matches
NEW: score shows for 1 day, 7 days, 30 days, 90 days, 180 days, 275 days, 1 year, 2 years, 3 years, 4 years and 5 years and matches
WHY: GYM-65.

### GYM-33 (line 1302)
OLD: Week · Month · Quarter · Year tabs on the Stats page
NEW: The eleven-stop time slider on the Stats page, in place of the Week, Month, Quarter and Year tabs (GYM-65)
WHY: GYM-65.

### GYM-33 (line 1304)
OLD: score views for 1 day, 7 days, 30 days, 90 days, 180 days, 275 days, 1 year, 2 years, 5 years and all time (shared
NEW: score views for 1 day, 7 days, 30 days, 90 days, 180 days, 275 days, 1 year, 2 years, 3 years, 4 years and 5 years (shared
WHY: GYM-65.

### GYM-33 (line 1305)
OLD: Overall weight score panel with a range picker (30 days to all time)
NEW: Overall weight score panel that follows the time slider at the top of the Stats page (GYM-65)
WHY: GYM-65: the Overall weight score card no longer has its own slider.

### GYM-42 (line 1338)
OLD: the video ad before a workout
NEW: the video ad right after sign-in (2 Free plan ad)
WHY: GYM-74: the ad is step 2, right after sign-in.

### GYM-42 (line 1341)
OLD: - The app is close to free. **Free:** browse every muscle group and every exercise, create and save your own workouts, see how many sets and reps to do, and log sets. **Pro (paid):** statistics, leaderboards and the advanced features, with no ads at all. Which advanced features are Pro (for example AI coach, offline downloads, challenges) is Ryan's call before build.
NEW: - The app is close to free. **Free:** muscle groups, picking exercises, sets, reps and weight, every 3D model, and adding workouts. **Pro (paid):** stats, leaderboards, progress photo comparison, profile picture upload, the custom username number and the AI coach, with no ads at all (GYM-94).
WHY: GYM-94 settles exactly what is Free and what Pro unlocks. Nothing is left as Ryan's call.

### GYM-42 (line 1343)
OLD: shown when a free user is about to start: they cannot pick or start their first workout of the day until it has played. At most once a day per user.
NEW: shown right after sign-in, before Home (GYM-74). At most once a day per account.
WHY: GYM-74 says it changes this rule: the ad plays right after sign-in, once a day per account.

### GYM-42 (line 1346)
OLD: On Free, Stats and Leaderboards keep their tab and menu entries but show a locked card with "Go Pro" in place of the charts and rankings.
NEW: On Free, every Pro feature in GYM-94 keeps its tab and menu entry but shows a locked card that says what Pro adds, with a Go Pro button.
WHY: GYM-94: a Free user who opens any Pro feature sees a locked card with Go Pro.

### GYM-42 (line 1351)
OLD: sees the video ad before their first workout of the day and not again that day
NEW: sees the video ad right after their first sign-in or open of the day, before Home, and not again that day (GYM-74)
WHY: GYM-74.

### GYM-42 (line 1353)
OLD: and Stats and Leaderboards are unlocked on every device
NEW: and every Pro feature in GYM-94 is unlocked on every device
WHY: GYM-94.

### GYM-42 (line 1361)
OLD: The once-a-day video ad screen before the first workout, with the skip countdown and
NEW: The once-a-day video ad screen right after sign-in (GYM-74), with the 12 second countdown placeholder, the test-only Skip button (GYM-82) and
WHY: GYM-74 for the timing. GYM-82 for the countdown and the test-only Skip.

### GYM-42 (line 1362)
OLD: and the locked cards on Stats and Leaderboards
NEW: and the locked card on every Pro feature (GYM-94)
WHY: GYM-94.

### GYM-44 (line 1375)
OLD: - Repeat a recent workout: under the muscle group tiles, a list of the last 10 workouts (groups, date, number of exercises, time). Picking one opens Your workout with the same exercises already picked and the same sets, reps and weight filled in, marked "Loaded from" that day, for the user to review, edit, add to, or start.
NEW: - Repeat a recent workout: removed (GYM-81, confirmed by Ryan on 2026-12-04). Saved workouts open from the Saved workouts list at the top of Pick exercises.
WHY: GYM-81 and Ryan's answer on 2026-12-04: Repeat a recent workout stays out, saved workouts live inside Pick exercises.

### GYM-44 (line 1380)
OLD: - Exercises tab: all nine muscle group tiles with search. The user picks one group for the day, or two that go together (Chest and Back, Arms, Legs and Glutes). A "Today" bar shows the pick with a Clear button; tapping a tile again unselects it.
NEW: - Muscle groups: all nine muscle group tiles are on Home. The user picks any number of groups, a bar shows the pick with a Clear button, and tapping a tile again unselects it (GYM-86).
WHY: GYM-67 removed the Exercises tab. Decision 2026-11-30 evening and GYM-86: any number of groups, picked on Home.

### GYM-44 (line 1383)
OLD: Working muscles has a Change button back to the Exercises tab.
NEW: Working muscles has a Change button that opens the muscle group step inside Pick exercises (GYM-83).
WHY: GYM-67 removed the Exercises tab. GYM-83 says where Change goes.

### GYM-44 (line 1386)
OLD: - [ ] One or two groups can be picked and unpicked, and the list shows only those groups.
NEW: - [ ] Any number of groups can be picked and unpicked, and the list shows only those groups.
WHY: Decision 2026-11-30 evening (recorded in GYM-44 itself) and GYM-86: not limited to two.

### GYM-44 (line 1393)
OLD: Exercises tab tiles with one or two selections, the Today bar with Clear, and the tailored list with starred first, Add to today and the Picked for today band
NEW: Muscle group tiles on Home with any number of selections, the picked bar with Clear and Next (GYM-86), and the tailored list with starred first and the Picked for today band
WHY: GYM-86 for the tiles and bar. GYM-44's own pick bar update replaced the Add to today button.

### GYM-48 (line 1404)
OLD: and Previous, Skip and Finish.
NEW: and Previous, Next and Finish (GYM-52).
WHY: GYM-52: the buttons are Previous and Next, not Previous and Skip.

### GYM-48 (line 1405)
OLD: - Finish opens a Workout done summary: time, sets, weight moved, records, a note, and one Done button back to Home.
NEW: - Finish opens Stats for that workout with the finish-up card (GYM-76). The floating Done button there opens the Leaderboard (GYM-73). A Free user sees the short summary Ryan decided on 2026-12-04.
WHY: GYM-76 merged Workout done into Stats. GYM-73: Done opens the Leaderboard. Decision 2026-12-04 for Free users.

### GYM-48 (line 1406)
OLD: every other screen shows a bar with the current exercise, set and rest time, and a Resume button
NEW: every other screen except Home shows a bar with the current exercise and set, and a Resume button
WHY: GYM-85 removed the rest time from the bar. GYM-92: Home does not show the bar.

### GYM-48 (line 1410)
OLD: - [ ] Finish always reaches the summary, and Done always reaches Home.
NEW: - [ ] Finish always reaches Stats for that workout (GYM-76), and Done always reaches the Leaderboard (GYM-73).
WHY: GYM-76 and GYM-73.

### GYM-48 (line 1413)
OLD: Workout strip with Previous, Skip and Finish, and the Workout done summary screen
NEW: Workout strip with Previous, Next and Finish (GYM-52). The Workout done screen is merged into Stats (GYM-76)
WHY: GYM-52 and GYM-76.

### GYM-51 (line 1428)
OLD: - Repeat a recent workout: under the muscle group tiles, a list of the last 10 workouts with their muscle groups, date, number of exercises and time. Picking one opens Your workout with the same exercises already picked and the same sets, reps and weight filled in, marked "Loaded from" that day. The user reviews it, edits anything, adds or removes exercises, then starts.
NEW: - Repeat a recent workout: removed (GYM-81, confirmed by Ryan on 2026-12-04). Saved workouts open from the Saved workouts list at the top of Pick exercises, and picking one loads its exercises and numbers (GYM-81.4).
WHY: GYM-81 and Ryan's answer on 2026-12-04.

### GYM-51 (line 1441)
OLD: - [ ] The last 10 workouts are listed newest first, and picking one loads exactly that plan, which can then be edited before starting.
NEW: - [ ] There is no Repeat a recent workout list. A saved workout picked from the Saved workouts list on Pick exercises loads its exercises and numbers, which can then be edited before starting (GYM-81).
WHY: GYM-81 and Ryan's answer on 2026-12-04.

### GYM-51 (line 1446)
OLD: - [ ] GYM-51.4 `skill:expo-app` Repeat a recent workout: the last 10 workouts under the muscle group tiles, and the loaded plan on Your workout with the "Loaded from" banner
NEW: - GYM-51.4 Removed: Repeat a recent workout stays out (GYM-81, 2026-12-04). The Saved workouts list is built in GYM-81.4.
WHY: GYM-81 and Ryan's answer on 2026-12-04.

### GYM-51 (line 1448)
OLD: and confirm a repeated workout matches the original
NEW: and confirm a saved workout loaded on Pick exercises matches the original (GYM-81)
WHY: GYM-81.

### GYM-55 (line 1486)
OLD: - Every exercise in today's workout has its own sets, reps and weight, its own last-time numbers, its own rest timer, its own "Your last note" and its own "Note for next time". None of these are shared between exercises.
NEW: - Every exercise in today's workout has its own sets, reps and weight and its own last-time numbers. None of these are shared between exercises. The rest timer and the per-exercise notes were removed by GYM-85.
WHY: GYM-85 removed the rest timer, the per-exercise note and the Your last note line.

### GYM-43 (line 2073)
OLD: A Developer panel for Ryan only, for
NEW: A Developer panel for accounts with developer status, for
WHY: Decision 2026-11-30 (recorded at the top of GYM-43) and GYM-77: developer status, not only the owner.

### GYM-43 (line 2073)
OLD: shown only when the signed-in account is flagged as the owner
NEW: shown only when the signed-in account has developer status
WHY: Same decision, and GYM-77.

### GYM-43 (line 2079)
OLD: shows only for the owner account; other accounts
NEW: shows only for accounts with developer status; other accounts
WHY: Same decision, and GYM-77.

### GYM-43 (line 2085)
OLD: and the owner-only menu row
NEW: and the menu row shown only to accounts with developer status
WHY: Same decision, and GYM-77.

### GYM-49 (line 2101)
OLD: and has Home, Social, Workout, Exercises and Coach; the Exercises tab opens the nine tiles; tablet rail and desktop sidebar match (GYM-02)
NEW: and has Home, Social, Workout, Leaderboard and AI coach; Workout opens Pick exercises or the workout in progress; tablet rail and desktop sidebar match (GYM-02, GYM-67, GYM-81)
WHY: GYM-67 replaced Exercises with Leaderboard. GYM-79 names AI coach. GYM-81 says what Workout opens.

### GYM-49 (line 2103)
OLD: the ten time ranges on the slider from 1 day to all time
NEW: the eleven time ranges on the slider from 1 day to 5 years (GYM-65)
WHY: GYM-65.

### GYM-49 (line 2105)
OLD: one video ad a day before the first workout, banner ads only in their three spots, no ads for Pro, and the right screens locked (GYM-42)
NEW: one video ad a day right after sign-in, before Home, banner ads only in their three spots, no ads for Pro, and every Pro feature in GYM-94 locked on Free (GYM-42, GYM-74, GYM-94)
WHY: GYM-74 for the ad timing. GYM-94 for what is locked.

### GYM-20 (line 2294)
OLD: (on by default, can be turned off)
NEW: (off by default, the user turns it on)
WHY: GYM-66: every switch under What friends can see is off until the user turns it on, and Let people find me is one of those switches on the Profile mockup.

### GYM-20 (line 2337)
OLD: Users who turned off "Let people find me" never appear in contact matches.
NEW: Only users who turned on "Let people find me" appear in contact matches.
WHY: GYM-66: the switch is off by default.

### GYM-21 (line 2364)
OLD: Shown per exercise and overall, by week, month and all time.
NEW: Shown per exercise and overall, for the range chosen on the time slider (GYM-65).
WHY: GYM-65 removes all time. The update line at the top of GYM-21 says the eleven stops are the newer decision.

### GYM-21 (line 2367)
OLD: on every board: 1 day, 7 days, 30 days, 90 days, 180 days, 275 days, 1 year, 2 years, 5 years and all time.
NEW: on every board: 1 day, 7 days, 30 days, 90 days, 180 days, 275 days, 1 year, 2 years, 3 years, 4 years and 5 years (GYM-65).
WHY: GYM-65 and the 2026-12-02 update line in GYM-21.

### GYM-21 (line 2371)
OLD: with ten stops: 1 day, 7 days, 30 days, 90 days, 180 days, 275 days, 1 year, 2 years, 5 years and all time.
NEW: with eleven stops: 1 day, 7 days, 30 days, 90 days, 180 days, 275 days, 1 year, 2 years, 3 years, 4 years and 5 years (GYM-65).
WHY: GYM-65 and the 2026-12-02 update line in GYM-21.

### GYM-21 (line 2387)
OLD: has the ten stops from 1 day to all time
NEW: has the eleven stops from 1 day to 5 years
WHY: GYM-65.

### GYM-21 (line 2389)
OLD: Every board offers 1 day, 7 days, 30 days, 90 days, 180 days, 275 days, 1 year, 2 years, 5 years and all time, opens
NEW: Every board offers 1 day, 7 days, 30 days, 90 days, 180 days, 275 days, 1 year, 2 years, 3 years, 4 years and 5 years, opens
WHY: GYM-65.

### GYM-21 (line 2395)
OLD: an overall weight score for 1 day, 7 days, 30 days, 90 days, 180 days, 275 days, 1 year, 2 years, 5 years and all time
NEW: an overall weight score for 1 day, 7 days, 30 days, 90 days, 180 days, 275 days, 1 year, 2 years, 3 years, 4 years and 5 years
WHY: GYM-65.

### GYM-21 (line 2399)
OLD: (30 days to all time, default 90 days)
NEW: (the eleven stops from 1 day to 5 years, default 90 days)
WHY: GYM-65.

### GYM-34 (line 2507)
OLD: (a **Cardio** tile next to the seven muscle groups)
NEW: (the **Cardio** tile, one of the nine muscle group tiles)
WHY: Decision by Ryan on 2026-12-04: nine muscle groups (Chest, Back, Shoulders, Arms, Legs, Glutes, Core, Cardio, Stretching).

### GYM-34 (line 2512)
OLD: as everything else (30 days to all time)
NEW: as everything else (the eleven stops from 1 day to 5 years, GYM-65)
WHY: GYM-65: the same eleven stops everywhere, no all time.

### GYM-78 (line 2573)
OLD: ## GYM-78 Leaderboard after a workout: Finish or Ask AI for a critique, and a back button
NEW: ## GYM-78 Leaderboard after a workout: Finish or Ask the AI coach, and a back button
WHY: GYM-79: the button on the Leaderboard reads Ask the AI coach. The mockup matches.

### GYM-78 (line 2580)
OLD: "Finish" and "Ask AI for a critique".
NEW: "Finish" and "Ask the AI coach" (GYM-79).
WHY: GYM-79 and the mockup.

### GYM-78 (line 2582)
OLD: - Ask AI for a critique opens the AI coach
NEW: - Ask the AI coach opens the AI coach
WHY: GYM-79 and the mockup.

### GYM-78 (line 2583)
OLD: is saved and offered on Home and on the Workout tab the next time
NEW: is saved and offered on Home the next time
WHY: GYM-81 removed the Workout tab page.

### GYM-78 (line 2590)
OLD: - [ ] Ask AI for a critique opens the coach
NEW: - [ ] Ask the AI coach opens the AI coach
WHY: GYM-79 and the mockup.

### GYM-78 (line 2596)
OLD: floating Finish and Ask AI for a critique, back button
NEW: floating Finish and Ask the AI coach, back button
WHY: GYM-79 and the mockup.

### GYM-78 (line 2598)
OLD: is offered on Home and the Workout tab
NEW: is offered on Home
WHY: GYM-81 removed the Workout tab page.

## Part 2: 112 more items reported by the screen checks

These were written by the helpers who checked each screen. Many repeat Part 1. Apply the ones Part 1 does not already cover, and skip any that depends on an open question.

### From the check of screen 2 Free plan ad
- GYM-42: "Video ad: one short video, shown when a free user is about to start: they cannot pick or start their first workout of the day until it has played" and the acceptance line "A free user sees the video ad before their first workout of the day" -> The video ad plays right after sign-in, before Home, once a day (GYM-74).
- GYM-42 (storyboard step line): "the video ad before a workout" -> the video ad right after sign-in (step 2 Free plan ad).
- GYM-42.6: "The once-a-day video ad screen before the first workout, with the skip countdown" -> The once-a-day video ad screen right after sign-in (GYM-74), a 12 second countdown placeholder with a test-only Skip button (GYM-82).
- GYM-49.5: "one video ad a day before the first workout" -> one video ad a day right after sign-in, before Home (GYM-74).
- GYM-82: "(In the mockup the user taps "Continue to Home", and "Play the countdown again" reruns it.)" -> add: Neither button is built into the app.

### From the check of screen 2a Go Pro
- GYM-75: "Every other Go Pro button in the app (locked Stats and Leaderboards, Remove ads on a banner, the menu) opens the same page." -> Every other Go Pro button in the app (the locked card on each of the six Pro features in GYM-94, Remove ads on a banner, the menu) opens the same page.
- GYM-75: ""Stay on Free" and Back leave without buying." -> "Stay on Free" and Back (the "Home" button) leave without buying and open Home, whichever way the user came in.
- GYM-42: "On Free, Stats and Leaderboards keep their tab and menu entries but show a locked card with "Go Pro" in place of the charts and rankings." -> On Free, each of the six Pro features in GYM-94 keeps its tab or menu entry but shows a locked card with "Go Pro", and nothing is half shown.
- GYM-42.7: "Go Pro screen, purchase and restore flow, and the locked cards on Stats and Leaderboards" -> Go Pro screen, purchase and restore flow, and the locked cards on all six Pro features (GYM-94).
- GYM-42 (ad wording, also listed on 2 Free plan ad): "they cannot pick or start their first workout of the day until it has played" -> the video ad plays right after sign-in, before Home, once a day (GYM-74), as the Free card on this page already says.

### From the check of screen 3 Home
- GYM-81: "Everything that used to open one of the removed pages opens Pick exercises: Start workout on Home, the muscle group tiles on Home" -> Start workout on Home starts a workout in progress and opens the Workout screen (GYM-92). The muscle group tiles only select; Next opens Pick exercises (GYM-86). Only the Exercises line in the menu still opens Pick exercises directly.
- GYM-38: "This week's focus switch at the top of the Workout tab: one tap changes the goal for this week without opening settings" -> The focus is a tag on Home with a Change link that opens Settings, where the goal and style are picked (GYM-81). The Workout tab page is removed.
- GYM-38: "Workout settings in Profile, also reachable from the menu" as the place for goal and style -> Goal and style are picked in Settings, screen 11 (GYM-81). Which menu line lands there is GYM-95.
- GYM-02: "Workout: a This week's focus switch at the top ... With no workout running, it shows Start workout with today's suggested exercises" -> The Workout button opens Pick exercises, or the workout in progress (GYM-81). The focus tag and Start workout with today's suggested workout are on Home.
- GYM-13: "Tapping a muscle group opens its list (GYM-06)" -> The muscle group list page is removed (GYM-81). New text depends on the search question above.
- GYM-13: "An empty state says No matches and suggests the seven groups" -> suggests the nine groups.
- GYM-05: "Muscle group tiles: seven everyday groups ... Chest, Back, Shoulders, Arms, Legs, Glutes, Core" -> nine groups: Chest, Back, Shoulders, Arms, Legs, Glutes, Core, Cardio, Stretching.
- GYM-05: "Tapping a tile opens that group's list (GYM-06)" -> Tapping a tile only selects it; Next opens Pick exercises (GYM-86).
- GYM-05: "Tapping the stats snapshot opens Stats (GYM-10)" -> Still opens Stats, but a Free user sees the locked card with Go Pro there (GYM-94).

### From the check of screen 4 Pick exercises
- GYM-51: "There is no OK or close button; Start workout is the only confirm." -> Each open set has Close set at the top and Done with set at the bottom. Both only close the editor and keep the numbers. Start workout is still what starts the workout.
- GYM-51: "Repeat a recent workout: under the muscle group tiles, a list of the last 10 workouts" (and task GYM-51.4, and the "Loaded from" banner) -> Repeat a recent workout is out (GYM-81). A Saved workouts list sits at the top of Pick exercises in its place.
- GYM-53: "or loaded through Repeat a recent workout" -> "or loaded from a saved workout" (GYM-81).
- GYM-18: "A Download for offline button on each muscle group, on Favorites, and on My next workout" -> The separate muscle group page is gone (GYM-81). The button is on the exercise step of Pick exercises, below the ad (GYM-70).
- GYM-42: "Which advanced features are Pro (for example AI coach, offline downloads, challenges) is Ryan's call before build." -> Settled by GYM-94. Offline downloads are not on the Pro list, so Download for offline is free.
- GYM-34: "A Cardio tile next to the seven muscle groups" that opens its own catalog -> Cardio is one of nine groups. The tile is selected like the others and Next opens the exercise step (GYM-86).
- GYM-36: "a Stretching tile opens all stretches" -> Stretching is one of nine groups. The tile is selected like the others and Next opens the exercise step (GYM-86).
- GYM-06: "Every library exercise appears in exactly one of the seven groups" and "Stretches go in the group for the body area they stretch" -> There are nine groups, with Cardio and Stretching added (Ryan, 2026-12-04).
- GYM-18: "the seven muscle group tile images" -> nine tile images, with Cardio and Stretching.
- GYM-70: the Muscle groups drop-down on Search all exercises lists "All muscle groups, Chest, Back, Shoulders, Arms, Legs, Glutes, Core" -> It should also list Cardio and Stretching.

### From the check of screen 4a Search all exercises
- GYM-70: "a checkbox for each group (All muscle groups, Chest, Back, Shoulders, Arms, Legs, Glutes, Core)" -> a checkbox for All muscle groups and for each of the nine groups: Chest, Back, Shoulders, Arms, Legs, Glutes, Core, Cardio, Stretching.
- GYM-70: "Checking All muscle groups checks every group and shows the whole library; unchecking one group unchecks All." -> add: unchecking All unchecks every group, the button reads "No muscle group checked" and the empty message shows; checking the last group checks All.
- GYM-70: "If nothing matches, the sheet says so." -> the sheet shows "No exercise matches. Try another word or muscle group.", also when no group is checked.

### From the check of screen 5 Workout
- GYM-45: "with a link to the whole muscle group" -> the "All exercises" link opens Pick exercises (screen 4); the muscle group page was removed by GYM-81.
- GYM-45: "Tapping a suggestion opens that exercise." -> tapping a suggestion selects it, then Swap it in or Add it to today's workout (GYM-62).
- GYM-42: banner "low on the Exercise page (below Why it works)" -> below Watch it done (the videos) and above the suggestion box; Why it works moved up under Sets and reps in GYM-60.
- GYM-60: the phone order and the tablet and desktop columns do not list the ad banner -> add it after Watch it done (videos) on phone, and at the bottom of the left column on tablet and desktop, Free plan only.
- GYM-42: skill task GYM-42.8 "no ads mid-workout" -> no video ad in the middle of a workout; the banner on the Workout screen is allowed.
- GYM-40: "Ryan can add a video himself: an Add a YouTube link box on the Exercise page" and GYM-26: "users can add a YouTube link" -> the two disagree; replace both with Ryan's answer to the YouTube question above.
- GYM-87: "Reply starts a reply to that person" -> Reply puts @name in the comment box; the posted reply is a normal comment at the top of the list.
- GYM-08: "plus adds 5 lb or 1 rep, minus removes the same, never below zero" -> weight never below 0, reps never below 1.
- GYM-33 and GYM-61: the Your stats card in the player shows for every user -> Pro only; a Free user sees the locked card with Go Pro (GYM-94).
- GYM-19: storyboard line "also a Ask the coach button in the player" with no word on plans -> the button opens the AI coach, which is Pro only; a Free user sees the locked card (GYM-94).

### From the check of screen 6 Stats
- GYM-73: "The page itself ends with Back to the workout, Save as a workout and See all your stats." and "Back to the workout, Save as a workout and See all your stats still work and are not covered." -> Drop "See all your stats". The page is Stats now (GYM-76), and the finish-up card holds only the note, the Share switch, Back to the workout and Save as a workout.
- GYM-73: "One tap on Done opens the Leaderboard, not Home." -> True for Pro only. A Free user gets the short summary with a plain Done, and the Leaderboard shows there as a locked card (Ryan, 2026-12-04).
- GYM-76: "Every Finish on the Workout screen ... opens Stats, showing the workout just finished." -> For Pro, every Finish opens Stats. For Free, every Finish opens the short summary: sets done, Save as a workout, Done, and locked cards for the stats charts and the Leaderboard (Ryan, 2026-12-04).
- GYM-10: "GYM-10.3 Stats screen with exercise chips, set table and Where you left off" -> "exercise chips" should be the "Show stats for" drop-down (GYM-65).
- GYM-10: "The screen is reachable from Home, from the menu, and after ending a workout." -> Add that the menu means phone, tablet and the desktop side menu, and that a Free user sees a locked card from Home and the menu and the short summary after a workout (GYM-94).
- GYM-51: "Every finished workout is saved as a plan ... so it can appear in that list." -> The last 10 list (Repeat a recent workout) is removed (GYM-81). Saved plans are listed under Saved workouts at the top of Pick exercises.
- GYM-65: "The slider has eleven stops" -> Still right. Add that "Today" beside "Time range" is the chosen range in words, not a twelfth stop, and that the first stop is spoken as "Today".

### From the check of screen 7 Leaderboard
- GYM-21: "Users can sort the board by either column." and the acceptance line "The board sorts by either column." -> The list is always sorted by weight moved; the ratio is shown but is not a sort choice (GYM-68).
- GYM-21.2: "with Total weight moved and Strength ratio columns and sorting" -> with Total weight moved and Strength ratio columns, always sorted by weight moved (GYM-68).
- GYM-49.3: "the ten time ranges on the slider from 1 day to all time" -> the eleven time ranges on the slider from 1 day to 5 years: 1 day, 7 days, 30 days, 90 days, 180 days, 275 days, 1 year, 2 years, 3 years, 4 years and 5 years (GYM-65, GYM-68).
- GYM-21: "Time range is a slider with ten stops ... 5 years and all time", the "Time ranges on every board" line, and the two acceptance lines that list ten ranges ending in all time -> eleven stops from 1 day to 5 years, adding 3 years and 4 years and with no "All time" (GYM-65).
- GYM-21.1 and GYM-21.4: "5 years and all time" and "every time range (30 days to all time, default 90 days)" -> the eleven ranges from 1 day to 5 years, default 90 days (GYM-65).
- GYM-67: "If the leaderboard is a Pro feature (GYM-49), the button still shows for everyone and opens the page with the Pro notice." -> The Leaderboard is a Pro feature (GYM-94). The button still shows for everyone, and a Free user sees the locked card with Go Pro.
- GYM-42: "show a locked card with "Go Pro" in place of the charts and rankings" -> On Free the locked card takes the place of the whole Leaderboard page, not only the ranks (GYM-94: nothing is half shown).

### From the check of screen 7a Weight class
- GYM-21: "In the open drop-down each class has a star; starred classes are listed first" -> each class has a star; the list stays in weight order from 100 lb to 500 lb and opens at the user's class (GYM-71).
- GYM-21: acceptance line "starring a class keeps it at the top of the drop-down" -> starring a class turns its star on and saves it; the class stays in its place.
- GYM-21: the class list is 100 lb to 500 lb "plus All weight classes" (build line and acceptance line) -> there is no "All weight classes" entry; Select all ticks every class and Clear weight class shows everyone (GYM-71).
- GYM-21: starred classes "also show as on/off buttons under the leaderboard" and the acceptance words "and as a button under the leaderboard" -> keep or remove depending on the answer to the first question; the mockup does not show them.
- GYM-67: "The exercise picker and the weight class sheet open over the Leaderboard page" -> on phone it is a sheet over the Leaderboard; on tablet and desktop it is a pop-up in the middle of the dimmed Leaderboard (screen 7a, GYM-71).
- GYM-71: the title says "Weight class screen (6a)" -> 7a, as the ticket's own acceptance line and the screen order already say.

### From the check of screen 8 Social
- GYM-02: "Social: friends, friend activity, leaderboards and challenges" -> Social holds friends' activity, challenges and find friends, with one Leaderboard card that opens the Leaderboard page (GYM-67).
- GYM-21: skill task GYM-21.2 says "Leaderboard and challenge screens per the mockup" -> there is no challenge screen on the mockup. The challenge card sits on Social (screen 8) and Create a challenge has no board of its own.
- GYM-25: storyboard step names "Saved workouts" as its own place -> saved workouts live inside Pick exercises (screen 4), so a saved copy shows there.

### From the check of screen 8a Consent
- GYM-20: "You can turn this off anytime in Settings → Privacy." and "Change it anytime in Settings → Privacy." -> "in Profile, under Privacy" in both lines (GYM-95, GYM-46).
- GYM-20: "Settings → Privacy shows one plain list of everything the user has allowed" -> The Privacy part of Profile shows it. There is no separate Settings then Privacy page (GYM-95, GYM-66).
- GYM-20: "In Profile → Sharing, each user turns on exactly what friends can see" -> In Profile, under "What friends can see" (GYM-66).
- GYM-20: "Let people find me by phone or email (on by default, can be turned off)" -> Off until the user turns it on, like every switch under "What friends can see" (GYM-66).
- GYM-20: "{AppName}" in the consent lines -> gymbro.
- GYM-22: "the tab bar can become a left sidebar with the same four tabs" -> the same five buttons: Home, Social, Workout, Leaderboard, AI coach (GYM-67).
- GYM-46: "Storyboard step: Social" and the switches "under the ranking" -> The ranking and its three switches are on the Leaderboard page, not on Social (GYM-67).

### From the check of screen 9 Profile
- GYM-20: "Let people find me by phone or email" (on by default, can be turned off) -> off by default, the user turns it on (GYM-66).
- GYM-66: "Profile name and tag number: both can be edited" and the acceptance line that the tag number can be edited and saved -> the profile name can be edited by everyone; the tag number only on Pro, and on Free it shows the given number with a locked card (GYM-94).
- GYM-11: "Users can pick their own tag number (0001 to 9999)" and "Chosen at sign-up" -> the number is 1 to 9999 with no leading zeros, given by the app at first sign-in, and picking one needs Pro (GYM-66, GYM-94).
- GYM-11: "Upload a photo, crop it, save it" and "a default avatar until one is set" -> uploading needs Pro; on Free everyone sees the initial and the kept picture returns with Pro (GYM-94).
- GYM-87: Profile: "Change photo" opens the photo picker and shows the new photo -> that is for Pro; on Free it shows the locked card with Go Pro (GYM-94).
- GYM-12: the compare view is listed with no plan named -> the compare view and the "Compare with my last photo" button on Profile need Pro; adding and removing photos stay Free (GYM-94).
- GYM-03: "users can turn on 2FA in Profile, Security", the 2FA acceptance line, and tasks GYM-03.8, GYM-03.9 and the 2FA part of GYM-03.10 -> two-factor sign-in is not in the first build and there is no Security screen in Profile for now (GYM-66, decision of 2026-12-04).
- GYM-03: task GYM-03.6 "pick a profile name and #tag number" -> pick a profile name; the number is given by the app (GYM-94).

### From the check of screen 9a Progress photos
- GYM-87: "Progress photos: Front, Side and Back switch the angle" -> "Front, Side, Back and Flexed switch the pose, and the photos, outline and What changed card follow the chosen pose"
- GYM-87: function review line "Photo angle switch, take, delete, see all" covers three angles -> it should name all four poses, Flexed included
- GYM-01: the `ProgressPhoto` table lists user, date, image_url, body_weight_at_time and note -> it also needs the pose (front, side, back or flexed), or a photo cannot be matched to its pose button
- GYM-12: "A compare view: pick any two photos and see them side by side" reads as open to everyone -> it should say this view, like the What changed card, needs Pro (GYM-94), and is built only if Ryan says yes to the question above
- GYM-66: "Photos stay private unless the user turns on Progress photos under What friends can see" -> it should also name the "Post this comparison to friends" switch on screen 9a and say how the two fit, once Ryan answers the question above

### From the check of screen 10 AI coach
- GYM-78: "An accepted workout is saved and offered on Home and on the Workout tab the next time." (also skill task GYM-78.3, "offered on Home and the Workout tab") -> name the place Ryan picks in the first question; the Workout tab page was removed by GYM-81.
- GYM-79: "Use this next time, Change it, Undo, and Finish and go Home on the next-workout card work as described in GYM-78." -> GYM-78 never mentions Undo and does not say what tapping Change it does; point to the Change it and Undo lines above.
- GYM-19: "hold-to-talk microphone" and skill task GYM-19.4 "Hold-to-talk voice input" -> tap Talk to start listening, tap again to stop, words go into the message box (GYM-79).
- GYM-19: "Apply to workout" button, its acceptance line and skill task GYM-19.5 -> the button is "Add to today's workout" and adds the suggested exercises to today's workout, with undo (GYM-79).
- GYM-19 and GYM-47: no word on plans -> the AI coach is Pro only; a Free user sees the locked card with Go Pro (GYM-94).

### From the check of screen 11 Settings
- GYM-38: "This week's focus switch at the top of the Workout tab: one tap changes the goal for this week without opening settings" -> There is no Workout tab and no switch. The focus is the tag on Home, and Change opens Settings where the goal is picked (GYM-81).
- GYM-38: "Until a user picks, the app uses a balanced default (Muscle size, full body, straight sets) and Home shows a small 'Set your workout focus' card" -> Default goal is Muscle size and the default style is one pick (Question 1). Home stays exactly as the mockup, so there is no "Set your workout focus" card (decision 2026-12-04).
- GYM-38: acceptance "The Workout tab's focus switch changes the week's goal in one tap, and the suggestions update" -> Picking a goal in Settings changes the tag on Home, and the suggestions update.
- GYM-38.3: "workout_settings table (goal, style, weekly focus, when it was set)" -> goal, style, when it was set. No separate weekly focus.
- GYM-38.5: "This week's focus switch at the top of the Workout tab, and the 'Set your workout focus' card on Home" -> Both removed. The Home tag and Change stay (GYM-81).
- GYM-09: "this week's focus (or default goal) sets the rep and rest ranges" and "Changing this week's focus changes the next suggestions" -> "the goal picked in Settings" in both places.
- GYM-19: "goal, weekly focus and style" -> "goal and style".
- GYM-02: "Workout: a This week's focus switch at the top (GYM-38)" -> The Workout button opens Pick exercises or the workout in progress. No focus switch (GYM-81).
- GYM-55: "otherwise a starting suggestion from the workout focus (for example muscle size: 3 sets of 8 to 12)" -> otherwise the user's standard sets and reps, or empty when "Use my standard" is off (GYM-89). Revisit if Ryan picks the first option in Question 4.
- GYM-07: "A sets and reps picker, prefilled from the routine (e.g. a pyramid prefills 5 sets: 10/8/6/4/2)" -> Starting numbers follow GYM-89 and GYM-90. A pyramid prefills only if Ryan picks the first option in Question 4.

### From the check of screen 12 Developer panel
- GYM-43: "A Developer panel for Ryan only" and "shown only when the signed-in account is flagged as the owner" -> the panel and its menu row show for every account with developer status; only the owner gives and removes status (GYM-77).
- GYM-43: acceptance line "The Developer panel row shows only for the owner account" -> "shows only for accounts with developer status".
- GYM-43: task GYM-43.2 "the owner-only menu row" -> "the menu row for accounts with developer status".

### From the check of screen 13 Menu
- GYM-02: "Drawer items: Profile, Workout settings, Saved workouts, AI coach, Friends & challenges, Settings, Privacy." -> The list should also name Exercises (GYM-67, GYM-81), Stats (GYM-10), Go Pro for Free accounts (GYM-75) and the Developer panel for developer accounts (GYM-43).
- GYM-11: "The photo shows in the menu drawer header." -> The photo shows in the menu header on Pro; on Free the header shows the default picture (GYM-94). The header also shows the name, number and focus, and opens Profile.
- GYM-10: "The screen is reachable from Home, from the menu, and after ending a workout." -> Should add that the menu means phone, tablet and the desktop side menu, and that a Free user sees the locked card with Go Pro there (GYM-94).

### From the check of screen 1 Sign in
- GYM-03: the list of sign-in methods names email, Facebook and Apple only; Google appears only in the OAuth lines and has no setup task -> add Continue with Google to the list, with its own setup task and the same matching-email linking rule.
- GYM-03: "Facebook and Apple sign-in both work, and a matching email links to the existing account" -> Apple, Google and Facebook sign-in all work, and a matching email links to the existing account.
- GYM-03: "a new user picks a profile name and #tag number" (build, acceptance "picks a name#tag", and task GYM-03.6) -> a new user picks a profile name and the number is assigned; choosing the number needs Pro (GYM-94).
- GYM-03: a new user "then goes straight to Home" and "Returning users go straight to Home" -> on the Free plan the daily ad comes before Home, once a day; Pro goes straight to Home (GYM-74).
- GYM-03: the two-factor build line (Profile, Security, authenticator app, phone backup, required for admin accounts), the acceptance line about turning on 2FA and signing in with a code, tasks GYM-03.8 and GYM-03.9, and the 2FA parts of GYM-03.10 -> two-factor is not in the first build; all of these wait for a later ticket, including the admin rule.
- GYM-22: "Sign in with Apple and Facebook (GYM-03): available on all platforms" -> Sign in with Apple, Google and Facebook: available on all platforms.
