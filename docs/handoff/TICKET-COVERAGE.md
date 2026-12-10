# Ticket and wire diagram coverage (first pass, 2026-12-09)

Made by a script from `frontend-tickets.md` (this branch) and `design-source/wire-diagram/data.json` (main). It only counts tick boxes and ticket tags. It does not prove a ticket is really built: that is step 1 of GYM-271, done by checkers against the code.

## Totals

- Tickets in `frontend-tickets.md`: 251
- Every box ticked: 1
- Some boxes ticked: 19
- No box ticked: 231
- Tickets tagged on at least one control in the wire diagram: 186
- Tickets NOT on any control in the wire diagram: 65
- Controls in the diagram: 689

## Tickets not attached to the wire diagram

These need a home on the diagram: a control on a screen, the new back end layer, or a "process and tools" lane for tickets that are not a feature.

| Ticket | Title | Boxes ticked | Boxes open |
|---|---|---|---|
| GYM-00 | Step 2: create the GitHub issues | 0 | 4 |
| GYM-01 | Postgres data model (Supabase) | 0 | 12 |
| GYM-17 | Daily AI feedback report | 0 | 8 |
| GYM-23 | Research other fitness apps and bring back ideas | 0 | 5 |
| GYM-24 | Set up the skills before any build work | 0 | 21 |
| GYM-27 | 360° walkaround video turns into a new exercise (future) | 0 | 6 |
| GYM-28 | Independent validation and a daily full-app walkthrough | 0 | 15 |
| GYM-29 | Steve, the project manager | 0 | 11 |
| GYM-30 | Step 1: update Claude and every Claude plugin | 0 | 5 |
| GYM-31 | Step 3: update the tickets | 0 | 6 |
| GYM-32 | Step 5: review and approve the flow and mockups before building | 0 | 7 |
| GYM-37 | Daily team meetup: ideas, storyboards and deeper research | 0 | 9 |
| GYM-41 | Recurring app walkthrough from different perspectives (future) | 0 | 8 |
| GYM-49 | Validation pass for the 2026-11-30 decisions | 0 | 8 |
| GYM-50 | Bring your own AI account for photos and videos (future idea) | 0 | 6 |
| GYM-54 | Bring in all the 3D models | 0 | 10 |
| GYM-59 | Missed-ticket review as part of the build | 0 | 8 |
| GYM-64 | Review ACSM as our main reference source (later in the project) | 0 | 9 |
| GYM-80 | Release gate: nothing goes to production until its check has passed | 0 | 9 |
| GYM-100 | Foundation: the stack, how every ticket is written and tested, and the wire diagram | 10 | 0 |
| GYM-193 | 100 exercise model test: seven strength groups now, Cardio and Stretching later | 0 | 5 |
| GYM-208 | Delete account: a button in Profile that asks twice, removes everything and signs out | 0 | 6 |
| GYM-211 | Ticket audit: every merged pull request and commit is attached to a ticket | 0 | 5 |
| GYM-212 | Parallel build process: twelve app screens built side by side, one tap approves the batch | 1 | 3 |
| GYM-213 | Joining pass: the wave 1 screens talk to each other, and the final validation fixes | 1 | 3 |
| GYM-214 | Server base and the wave 1 database join, pushed to gymbro-dev | 1 | 3 |
| GYM-215 | Rust api core: token checks, database access as the user, /health, /v1/me, Delete account  | 1 | 3 |
| GYM-216 | Rust worker and outside clients: scheduled jobs, Claude, GitHub, RevenueCat, Resend, Expo  | 1 | 3 |
| GYM-217 | Server wave 1 full join: one Rust workspace, secrets kept out of git, server CI on main | 1 | 3 |
| GYM-218 | Server wave 2 Phase 0: the contracts every stream builds against | 1 | 3 |
| GYM-219 | Deploy prep for the Rust services (no deploy): two-step developer check, images, worker co | 1 | 3 |
| GYM-220 | push.sh: migrations pushed in the right order, each with its version record | 1 | 3 |
| GYM-221 | Server wave 2 integration and validator fixes | 1 | 3 |
| GYM-222 | Local switch-on end to end: the app, the Rust api and Postgres running together on one mac | 0 | 5 |
| GYM-223 | Developer panel: creating a ticket is safe to send twice and never holds the database whil | 0 | 4 |
| GYM-224 | AI coach: suggestions can come from the whole exercise library, not only the first 400 | 0 | 4 |
| GYM-225 | Leaderboard weight class from the person's logged body weight | 0 | 5 |
| GYM-226 | Records and the comparison with last time show on screen when the server is on | 0 | 5 |
| GYM-227 | Create account opens its own screen | 1 | 5 |
| GYM-228 | Forgot password opens its own screen | 1 | 5 |
| GYM-235 | The top 50 exercises go into the app first | 1 | 5 |
| GYM-236 | Muscle group pictures on the group tiles | 1 | 5 |
| GYM-237 | A still picture of each top 50 exercise | 1 | 5 |
| GYM-238 | The 3D model player in the app | 1 | 5 |
| GYM-239 | Research and test each of the top 50 | 0 | 5 |
| GYM-240 | The next 200 exercises (the top 250) | 1 | 5 |
| GYM-241 | Exercise models from Supabase Storage, downloaded and saved for offline use | 1 | 6 |
| GYM-242 | Research and test each of the next 200 | 0 | 5 |
| GYM-243 | Thumbs and fists close fully on held bars, dumbbells and handles (after the MVP) | 0 | 5 |
| GYM-256 | Signing in brings back everything you did before | 0 | 7 |
| GYM-257 | Everything you do is saved on the phone | 0 | 6 |
| GYM-258 | Coming back to an unfinished workout | 0 | 6 |
| GYM-259 | Research: how other apps handle an unfinished workout | 0 | 2 |
| GYM-260 | Developer and admin roles on the back end, and a Developer panel that really works | 0 | 8 |
| GYM-261 | Back end and sessions group: research first, Ryan signs off, then build | 0 | 6 |
| GYM-262 | Paying on a computer, with plan and payment history on the profile | 0 | 8 |
| GYM-263 | Testing everything from the 2026-12-09 session | 0 | 5 |
| GYM-264 | Production database, separate from the test one | 0 | 4 |
| GYM-265 | Email service for sign-up, reset and notice emails | 0 | 4 |
| GYM-266 | 3D model storage and upload | 0 | 4 |
| GYM-267 | Sign in with Apple, Google and Facebook | 0 | 4 |
| GYM-268 | Push notification keys and sending | 0 | 4 |
| GYM-269 | Backups, error tracking and monitoring | 0 | 4 |
| GYM-270 | Abuse limits and photo checks | 0 | 4 |
| GYM-271 | Rework the wire diagram to include the back end and everything from 2026-12-09 | 0 | 7 |

## Every ticket

| Ticket | Title | Ticked | Open | On diagram |
|---|---|---|---|---|
| GYM-00 | Step 2: create the GitHub issues | 0 | 4 | NO |
| GYM-01 | Postgres data model (Supabase) | 0 | 12 | NO |
| GYM-02 | App shell: the bottom bar, the tablet rail, the computer side menu, the Menu and | 3 | 9 | yes |
| GYM-03 | Sign in | 0 | 16 | yes |
| GYM-05 | Home endless scroll | 0 | 9 | yes |
| GYM-06 | Muscle group exercise list | 0 | 8 | yes |
| GYM-07 | Exercise page (the player) | 0 | 9 | yes |
| GYM-08 | Set logging | 0 | 8 | yes |
| GYM-09 | Routine sequencer (next exercise) | 0 | 8 | yes |
| GYM-10 | Stats and progress | 0 | 7 | yes |
| GYM-11 | Profile screen | 0 | 14 | yes |
| GYM-12 | Progress photo tracker | 0 | 9 | yes |
| GYM-13 | Search bar on Home | 0 | 8 | yes |
| GYM-14 | Favorites (stars) | 0 | 7 | yes |
| GYM-15 | Open comments on every exercise | 0 | 11 | yes |
| GYM-16 | Suggestion box on every exercise | 0 | 10 | yes |
| GYM-17 | Daily AI feedback report | 0 | 8 | NO |
| GYM-18 | Exercises from your server, with offline downloads | 0 | 13 | yes |
| GYM-19 | AI coach | 0 | 11 | yes |
| GYM-20 | Friends and opt-in stat sharing | 0 | 16 | yes |
| GYM-21 | Competitions with friends | 0 | 21 | yes |
| GYM-22 | One app on every device (do right after GYM-01) | 0 | 11 | yes |
| GYM-23 | Research other fitness apps and bring back ideas | 0 | 5 | NO |
| GYM-24 | Set up the skills before any build work | 0 | 21 | NO |
| GYM-25 | Share workouts, routines and rep schemes | 0 | 8 | yes |
| GYM-26 | User form videos and YouTube links on each exercise | 0 | 7 | yes |
| GYM-27 | 360° walkaround video turns into a new exercise (future) | 0 | 6 | NO |
| GYM-28 | Independent validation and a daily full-app walkthrough | 0 | 15 | NO |
| GYM-29 | Steve, the project manager | 0 | 11 | NO |
| GYM-30 | Step 1: update Claude and every Claude plugin | 0 | 5 | NO |
| GYM-31 | Step 3: update the tickets | 0 | 6 | NO |
| GYM-32 | Step 5: review and approve the flow and mockups before building | 0 | 7 | NO |
| GYM-33 | Exercise stats by week, month, quarter and year | 0 | 12 | yes |
| GYM-34 | Cardio: running, StairMaster, bikes and more | 0 | 13 | yes |
| GYM-35 | Exercise guide: step-by-step instructions and the science behind it | 0 | 10 | yes |
| GYM-36 | Stretching and mobility | 0 | 10 | yes |
| GYM-37 | Daily team meetup: ideas, storyboards and deeper research | 0 | 9 | NO |
| GYM-38 | Workout settings and weekly focus switch | 0 | 11 | yes |
| GYM-39 | Research links for every exercise: studies, journals and websites | 0 | 10 | yes |
| GYM-40 | YouTube videos for every exercise: find and match | 0 | 12 | yes |
| GYM-41 | Recurring app walkthrough from different perspectives (future) | 0 | 8 | NO |
| GYM-42 | Free plan with ads, and the paid Pro plan | 0 | 13 | yes |
| GYM-43 | Developer panel (hidden, developer status) | 0 | 8 | yes |
| GYM-44 | Group for the day and Picked for today | 0 | 9 | yes |
| GYM-45 | Easier, harder and similar exercises | 0 | 6 | yes |
| GYM-46 | Leaderboard privacy switches | 0 | 7 | yes |
| GYM-47 | AI coach: talk and video form check | 0 | 7 | yes |
| GYM-48 | Workout flow fixes from the 2026-11-30 review | 0 | 7 | yes |
| GYM-49 | Validation pass for the 2026-11-30 decisions | 0 | 8 | NO |
| GYM-50 | Bring your own AI account for photos and videos (future idea) | 0 | 6 | NO |
| GYM-51 | Workout pick flow improvements (2026-12-01 walkthrough) | 0 | 14 | yes |
| GYM-52 | Exercise page: moving 3D model, Previous and Next (2026-12-01 walkthrough) | 0 | 13 | yes |
| GYM-53 | Download 3D models ahead of time for favorites and today's picks | 0 | 9 | yes |
| GYM-54 | Bring in all the 3D models | 0 | 10 | NO |
| GYM-55 | Sets and reps tailored to each exercise in the workout | 0 | 12 | yes |
| GYM-56 | YouTube built into the Exercise page, with thumbnails and two creators per exerc | 0 | 11 | yes |
| GYM-57 | How to do it, collapsed, under the exercise tiles | 0 | 8 | yes |
| GYM-58 | Cited references for the four demo exercises | 0 | 10 | yes |
| GYM-59 | Missed-ticket review as part of the build | 0 | 8 | NO |
| GYM-60 | Exercise page order: why it works under sets and reps, comments at the very bott | 0 | 7 | yes |
| GYM-61 | Live stats for the current exercise, with the time slider | 0 | 12 | yes |
| GYM-62 | Easier, harder and similar exercises that can be selected | 0 | 10 | yes |
| GYM-63 | Comments that work: add a comment on an exercise | 0 | 11 | yes |
| GYM-64 | Review ACSM as our main reference source (later in the project) | 0 | 9 | NO |
| GYM-65 | Stats page: total workout or one exercise from a drop-down, with the time slider | 0 | 12 | yes |
| GYM-66 | Profile page: every control works, with a function review | 0 | 16 | yes |
| GYM-67 | Bottom bar: Leaderboard replaces Exercises | 0 | 11 | yes |
| GYM-68 | Leaderboard page: every control works, with a function review | 0 | 13 | yes |
| GYM-69 | Screen order: the ten main screens are numbered 1 to 10 | 0 | 5 | yes |
| GYM-70 | Pick exercises: a "Search all exercises" button that opens the whole library | 0 | 11 | yes |
| GYM-71 | Weight class screen (6a): tick any class, Select all, and a clear Confirm | 0 | 10 | yes |
| GYM-72 | Workout screen: a big floating "Finish workout" button that is always ready | 0 | 9 | yes |
| GYM-73 | Workout done: a floating Done button that opens the Leaderboard | 0 | 7 | yes |
| GYM-74 | Free plan ad is step 2: right after sign-in, once a day, gone when you pay | 0 | 9 | yes |
| GYM-75 | Go Pro page is step 2a: opens from the ad, and you choose your subscription | 0 | 9 | yes |
| GYM-76 | Workout done is merged into Stats (6): Finish lands on Stats | 0 | 9 | yes |
| GYM-77 | Developer panel is step 12: every function works and is verified in production | 0 | 15 | yes |
| GYM-78 | Leaderboard after a workout: Finish or Ask AI for a critique, and a back button | 0 | 11 | yes |
| GYM-79 | AI coach: the name everywhere, and every button on the page works | 0 | 13 | yes |
| GYM-80 | Release gate: nothing goes to production until its check has passed | 0 | 9 | NO |
| GYM-81 | Fewer screens: Workout tab, separate muscle group page and Repeat a recent worko | 0 | 12 | yes |
| GYM-82 | Free plan ad: 12 second countdown placeholder and a test-only Skip button | 0 | 9 | yes |
| GYM-83 | Picks and numbers are remembered, back button says Exercises, every muscle group | 0 | 10 | yes |
| GYM-84 | Your stats chart: bars for pounds with a line for reps on top | 0 | 9 | yes |
| GYM-85 | Workout screen: rest timer and per-exercise notes removed | 0 | 8 | yes |
| GYM-86 | Home: tapping a muscle group selects it, and Next opens Pick exercises | 0 | 9 | yes |
| GYM-87 | Every button does something: wire up the buttons the walkthrough found dead | 0 | 8 | yes |
| GYM-88 | Workout: every set starts unchecked when you first start | 0 | 7 | yes |
| GYM-89 | Standard sets and reps (gear on "Your workout"), up to 10 sets, and per-set weig | 0 | 12 | yes |
| GYM-90 | Edit every set on "Your workout", and the same standard settings gear on the Wor | 0 | 9 | yes |
| GYM-91 | Workout: add or remove a set, and a removed set comes back with its lift | 0 | 6 | yes |
| GYM-92 | Home with a workout in progress: Resume, Stop workout, groups already selected | 0 | 10 | yes |
| GYM-93 | Test-only sign-in buttons (new session, current session), and an unfinished work | 0 | 8 | yes |
| GYM-94 | Pro plan: 10 dollars a month or 100 a year, and exactly what Pro unlocks | 0 | 12 | yes |
| GYM-95 | Navigation on every screen: the gymbro name, the profile button, the account chi | 0 | 7 | yes |
| GYM-96 | Search on every screen: the top search box on tablet and computer, and where eac | 0 | 7 | yes |
| GYM-97 | Sign in: every button on the screen, new accounts, the email link, and what happ | 0 | 9 | yes |
| GYM-98 | Every button the ticket check found without a clear ticket, screen by screen | 0 | 23 | yes |
| GYM-99 | Ticket clean-up: fix older ticket text that newer tickets and decisions have ove | 0 | 7 | yes |
| GYM-100 | Foundation: the stack, how every ticket is written and tested, and the wire diag | 10 | 0 | NO |
| GYM-101 | Password rule on Create account: 12 characters, a letter of any case, a number a | 0 | 5 | yes |
| GYM-102 | New accounts must confirm their email before using the app | 0 | 5 | yes |
| GYM-103 | Create account with an email that already has an account, with a warning email t | 0 | 5 | yes |
| GYM-104 | Emailed sign-in link for an email with no account makes the account when opened | 0 | 5 | yes |
| GYM-105 | The emailed sign-in link opens the gymbro app on a phone, or the browser when th | 0 | 5 | yes |
| GYM-106 | Sign-in link works for 1 hour | 0 | 5 | yes |
| GYM-107 | Another sign-in link can be sent after 20 seconds | 0 | 5 | yes |
| GYM-108 | One message when the email or password is wrong | 0 | 5 | yes |
| GYM-109 | Sign-in problems: short plain messages, and no message when the person backs out | 0 | 5 | yes |
| GYM-110 | Add a "Forgot password?" link to Sign in | 0 | 5 | yes |
| GYM-111 | New Free user: profile name, then Home, no ad on the very first sign-in | 0 | 5 | yes |
| GYM-112 | Go Pro from the ad, then leave without paying: Home, and today's ad counts as sh | 0 | 5 | yes |
| GYM-113 | Go Pro page: Stay on Free and Back open Home, and the ad does not return that da | 0 | 5 | yes |
| GYM-114 | Restore purchases link on the Go Pro page | 0 | 5 | yes |
| GYM-115 | Manage subscription button in the settings part of Profile | 0 | 5 | yes |
| GYM-116 | Go Pro page for an account that is already Pro: plan and renewal date | 0 | 5 | yes |
| GYM-117 | Cancelled Pro runs to the end of the paid period, with the end date and days lef | 0 | 5 | yes |
| GYM-118 | Home: Start workout uses the exercises picked today, or the card's plan if nothi | 0 | 5 | yes |
| GYM-119 | Home: Start workout asks first when muscle group tiles are selected | 0 | 5 | yes |
| GYM-120 | Home search: a muscle group result opens Pick exercises with that group selected | 0 | 5 | yes |
| GYM-121 | Home: the Last session card is a locked card with Go Pro on the Free plan | 0 | 5 | yes |
| GYM-122 | Phone search box on Pick exercises works like the main search | 0 | 5 | yes |
| GYM-123 | Pick exercises: Cardio and Stretching show Coming soon until their lists are bui | 0 | 5 | yes |
| GYM-124 | Remove the Download for offline button from Pick exercises | 0 | 5 | yes |
| GYM-125 | Loading a saved workout asks first, then replaces today's picks | 0 | 5 | yes |
| GYM-126 | Loading a saved workout opens Your workout | 0 | 5 | yes |
| GYM-127 | Remove button on each saved workout, with a question first | 0 | 5 | yes |
| GYM-128 | Saved workouts list: show how to save one when it is empty | 0 | 5 | yes |
| GYM-129 | Search all exercises: Recent is every exercise done in the last 30 days, newest  | 0 | 5 | yes |
| GYM-130 | Sheets cover the navigation until they are closed | 0 | 5 | yes |
| GYM-131 | Search all exercises: a star on every row that never covers the name | 0 | 5 | yes |
| GYM-132 | Leaderboard "Pick an exercise": search box and list only | 0 | 5 | yes |
| GYM-133 | Ask the coach opens with "About (exercise name): " in the message box | 0 | 5 | yes |
| GYM-134 | All exercises link opens Pick exercises on this exercise's muscle group | 0 | 5 | yes |
| GYM-135 | Any user can add a YouTube link, and it shows after the app team approves it | 0 | 5 | yes |
| GYM-136 | A reply to a comment notifies the person who wrote it | 0 | 5 | yes |
| GYM-137 | Set limits: reps up to 999, weight up to 9,999 lb | 0 | 5 | yes |
| GYM-138 | New ticket: typed decimals on weight, reps and the count of sets, with a "half s | 0 | 5 | yes |
| GYM-139 | Share on Stats shares that one workout even when "Workouts done" is off | 0 | 5 | yes |
| GYM-140 | The workout note on Stats is private and never shown to friends | 0 | 5 | yes |
| GYM-141 | Stats: Save as a workout saves and stays on Stats | 0 | 5 | yes |
| GYM-142 | "Where you left off" on Stats shows only while sets are unchecked | 0 | 5 | yes |
| GYM-143 | Favorites row shows "Not done in N days" when the exercise was not done in the l | 0 | 5 | yes |
| GYM-144 | Stats from the menu shows the last finished workout when there is no workout tod | 0 | 5 | yes |
| GYM-145 | Free summary: Done opens the Leaderboard with its locked card | 0 | 5 | yes |
| GYM-146 | Free summary: add Back to the workout | 0 | 5 | yes |
| GYM-147 | Leaderboard: no Report button in the first build | 0 | 5 | yes |
| GYM-148 | World ranking: age group picker with ten groups by decade, and year of birth in  | 0 | 5 | yes |
| GYM-149 | Leaderboard: no video proof on held lifts in the first build | 0 | 5 | yes |
| GYM-150 | Leaderboard on Free: locked card only, no numbers | 0 | 5 | yes |
| GYM-151 | Leaderboard: lifts logged on Pro stay after cancelling, lifts logged on Free sho | 0 | 5 | yes |
| GYM-152 | Weight class stars: a saved marker on the 7a list only, nothing on the Leaderboa | 0 | 5 | yes |
| GYM-153 | Challenges move to a future layer, and the challenge card and button are hidden  | 0 | 5 | yes |
| GYM-154 | What a challenge measures: put off with challenges, question kept open | 0 | 5 | yes |
| GYM-155 | Joining a challenge: put off with challenges, question kept open | 0 | 5 | yes |
| GYM-156 | Challenges on Free or Pro: put off with challenges, question kept open | 0 | 5 | yes |
| GYM-157 | Social: From Facebook shows for everyone and connects their Facebook account | 0 | 5 | yes |
| GYM-158 | Social page: friend search box, Friend requests list and My friends list | 0 | 5 | yes |
| GYM-159 | Friend requests: add a Decline button next to Accept | 0 | 5 | yes |
| GYM-160 | "Show my QR code" button for adding friends, on Social and on Profile | 0 | 5 | yes |
| GYM-161 | Friends' activity: a friend's name opens their profile | 0 | 5 | yes |
| GYM-162 | Find friends in a web browser: keep From your contacts with a short note, and Fr | 0 | 5 | yes |
| GYM-163 | Consent screens: mockup wording with headings and the Profile line | 0 | 5 | yes |
| GYM-164 | Profile: new "Contacts" card with the contacts switch and "Delete my contact mat | 0 | 5 | yes |
| GYM-165 | Profile, Body section: height saves with a Save button and also on leaving | 0 | 5 | yes |
| GYM-166 | Profile: height allowed from 3 ft 0 to 8 ft 11 (91 to 272 cm) | 0 | 5 | yes |
| GYM-167 | Disconnect Facebook when it is the only sign-in: set an email and password first | 0 | 5 | yes |
| GYM-168 | Disconnect Facebook keeps friends already added | 0 | 5 | yes |
| GYM-169 | Free user renames into a taken name and number: the app gives a new number | 0 | 5 | yes |
| GYM-170 | Name or number can change once every 30 days | 0 | 5 | yes |
| GYM-171 | Posted photo comparison shows friends just the two photos; the What changed text | 0 | 5 | yes |
| GYM-172 | Post this comparison and the Profile Progress photos switch are two separate set | 0 | 5 | yes |
| GYM-173 | Progress photos: last time against today only, no pick-any-two in the first buil | 0 | 5 | yes |
| GYM-174 | Progress photo date is fixed to the day it was added | 0 | 5 | yes |
| GYM-175 | Ask permission before the first photo comparison | 0 | 5 | yes |
| GYM-176 | Free plan: the side by side photo view is locked, not only the What changed card | 0 | 5 | yes |
| GYM-177 | Accepted AI coach workout shows at the top of Saved workouts in Pick exercises | 0 | 5 | yes |
| GYM-178 | Change it updates the "Your next workout" card at the top | 0 | 5 | yes |
| GYM-179 | AI coach replies are text only in the first build | 0 | 5 | yes |
| GYM-180 | Workout settings: Style is one pick out of ten, default Full body | 0 | 5 | yes |
| GYM-181 | Workout settings: Save button, and leaving with Back also saves | 0 | 5 | yes |
| GYM-182 | Workout settings: Save goes back to where the user came from | 0 | 5 | yes |
| GYM-183 | The picked style sets the gear's standard sets and reps, with a line on the gear | 0 | 5 | yes |
| GYM-184 | Developer panel: Edit first fills "What should happen?" with Claude's draft | 0 | 5 | yes |
| GYM-185 | Developer panel: other developers see the list of names, with no Remove and no G | 0 | 5 | yes |
| GYM-186 | Menu: the "New" tag on AI coach goes away after the first open | 0 | 5 | yes |
| GYM-187 | Menu: a Pro user sees their plan on the full line where Free users see Go Pro | 0 | 5 | yes |
| GYM-188 | Menu: Go Pro is a full line, the first line under the header | 0 | 5 | yes |
| GYM-189 | Menu: Saved workouts line shows no number until a workout is saved | 0 | 5 | yes |
| GYM-190 | Menu: Exercises is the first line on phone and tablet, above Profile | 0 | 5 | yes |
| GYM-191 | Leaderboard: sort by either column, opens on weight moved, opening sort is a set | 0 | 5 | yes |
| GYM-192 | Saved workouts: a finished workout is saved only when the user taps Save as a wo | 0 | 5 | yes |
| GYM-193 | 100 exercise model test: seven strength groups now, Cardio and Stretching later | 0 | 5 | NO |
| GYM-194 | Screen 11 is one screen called Workout settings | 0 | 5 | yes |
| GYM-195 | One goal only, shown as the focus tag on Home | 0 | 5 | yes |
| GYM-196 | AI coach: one button, Add to today's workout | 0 | 5 | yes |
| GYM-197 | A number chosen on Pro is held for good, and others with the same name are told  | 0 | 5 | yes |
| GYM-198 | A Free friend can see a Pro friend's posted photo comparison | 0 | 5 | yes |
| GYM-199 | Home: a "Pro ends" card in the last 14 days of a cancelled Pro | 0 | 6 | yes |
| GYM-200 | Email and phone notification 30, 14 and 3 days before a cancelled Pro ends | 0 | 6 | yes |
| GYM-201 | Recently removed workouts: a removed saved workout can be restored for 30 days | 0 | 6 | yes |
| GYM-202 | Switching lb and kg converts past workouts, stats and the Leaderboard | 0 | 6 | yes |
| GYM-203 | Record celebration when a set beats a record | 0 | 6 | yes |
| GYM-204 | Declined friend request: 10 second Undo and the 30 day rule | 0 | 6 | yes |
| GYM-205 | Remove button takes down a posted photo comparison | 0 | 6 | yes |
| GYM-206 | Pick exercises: a Starred only switch on phone, tablet and computer | 0 | 6 | yes |
| GYM-207 | Delete all my photos button on the All my photos list | 0 | 6 | yes |
| GYM-208 | Delete account: a button in Profile that asks twice, removes everything and sign | 0 | 6 | NO |
| GYM-211 | Ticket audit: every merged pull request and commit is attached to a ticket | 0 | 5 | NO |
| GYM-212 | Parallel build process: twelve app screens built side by side, one tap approves  | 1 | 3 | NO |
| GYM-213 | Joining pass: the wave 1 screens talk to each other, and the final validation fi | 1 | 3 | NO |
| GYM-214 | Server base and the wave 1 database join, pushed to gymbro-dev | 1 | 3 | NO |
| GYM-215 | Rust api core: token checks, database access as the user, /health, /v1/me, Delet | 1 | 3 | NO |
| GYM-216 | Rust worker and outside clients: scheduled jobs, Claude, GitHub, RevenueCat, Res | 1 | 3 | NO |
| GYM-217 | Server wave 1 full join: one Rust workspace, secrets kept out of git, server CI  | 1 | 3 | NO |
| GYM-218 | Server wave 2 Phase 0: the contracts every stream builds against | 1 | 3 | NO |
| GYM-219 | Deploy prep for the Rust services (no deploy): two-step developer check, images, | 1 | 3 | NO |
| GYM-220 | push.sh: migrations pushed in the right order, each with its version record | 1 | 3 | NO |
| GYM-221 | Server wave 2 integration and validator fixes | 1 | 3 | NO |
| GYM-222 | Local switch-on end to end: the app, the Rust api and Postgres running together  | 0 | 5 | NO |
| GYM-223 | Developer panel: creating a ticket is safe to send twice and never holds the dat | 0 | 4 | NO |
| GYM-224 | AI coach: suggestions can come from the whole exercise library, not only the fir | 0 | 4 | NO |
| GYM-225 | Leaderboard weight class from the person's logged body weight | 0 | 5 | NO |
| GYM-226 | Records and the comparison with last time show on screen when the server is on | 0 | 5 | NO |
| GYM-227 | Create account opens its own screen | 1 | 5 | NO |
| GYM-228 | Forgot password opens its own screen | 1 | 5 | NO |
| GYM-235 | The top 50 exercises go into the app first | 1 | 5 | NO |
| GYM-236 | Muscle group pictures on the group tiles | 1 | 5 | NO |
| GYM-237 | A still picture of each top 50 exercise | 1 | 5 | NO |
| GYM-238 | The 3D model player in the app | 1 | 5 | NO |
| GYM-239 | Research and test each of the top 50 | 0 | 5 | NO |
| GYM-240 | The next 200 exercises (the top 250) | 1 | 5 | NO |
| GYM-241 | Exercise models from Supabase Storage, downloaded and saved for offline use | 1 | 6 | NO |
| GYM-242 | Research and test each of the next 200 | 0 | 5 | NO |
| GYM-243 | Thumbs and fists close fully on held bars, dumbbells and handles (after the MVP) | 0 | 5 | NO |
| GYM-256 | Signing in brings back everything you did before | 0 | 7 | NO |
| GYM-257 | Everything you do is saved on the phone | 0 | 6 | NO |
| GYM-258 | Coming back to an unfinished workout | 0 | 6 | NO |
| GYM-259 | Research: how other apps handle an unfinished workout | 0 | 2 | NO |
| GYM-260 | Developer and admin roles on the back end, and a Developer panel that really wor | 0 | 8 | NO |
| GYM-261 | Back end and sessions group: research first, Ryan signs off, then build | 0 | 6 | NO |
| GYM-262 | Paying on a computer, with plan and payment history on the profile | 0 | 8 | NO |
| GYM-263 | Testing everything from the 2026-12-09 session | 0 | 5 | NO |
| GYM-264 | Production database, separate from the test one | 0 | 4 | NO |
| GYM-265 | Email service for sign-up, reset and notice emails | 0 | 4 | NO |
| GYM-266 | 3D model storage and upload | 0 | 4 | NO |
| GYM-267 | Sign in with Apple, Google and Facebook | 0 | 4 | NO |
| GYM-268 | Push notification keys and sending | 0 | 4 | NO |
| GYM-269 | Backups, error tracking and monitoring | 0 | 4 | NO |
| GYM-270 | Abuse limits and photo checks | 0 | 4 | NO |
| GYM-271 | Rework the wire diagram to include the back end and everything from 2026-12-09 | 0 | 7 | NO |
