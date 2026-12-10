# Release 2026-12-09

**Result:** REFUSED. Nothing in this release goes to production until every ticket below is ready.

- Written by `scripts/release/release_gate.py` (GYM-80.1) on 2026-12-09 from commit `f03d88f`.
- Tickets read from `frontend-tickets.md`.
- Release scope: every MVP ticket (all tickets except the left-out list at the end).
- Tickets in the release: 218; ready 1; not ready 217.
- Release check (`scripts/release/release-check.sh`): see the change note.

## Not ready (the release is stopped by these)

| Ticket | Title | Check task | Function review | Why |
|---|---|---|---|---|
| GYM-38 | Workout settings and weekly focus switch | GYM-38.6 open | none (older format) | check task GYM-38.6 open |
| GYM-29 | Steve, the project manager | GYM-29.6 open | none (older format) | check task GYM-29.6 open |
| GYM-01 | Postgres data model (Supabase) | GYM-01.8 open | none (older format) | check task GYM-01.8 open |
| GYM-22 | One app on every device (do right after GYM-01) | GYM-22.5 open | none (older format) | check task GYM-22.5 open |
| GYM-28 | Independent validation and a daily full-app walkthrough | GYM-28.1 open | none (older format) | check task GYM-28.1 open |
| GYM-59 | Missed-ticket review as part of the build | GYM-59.4 open | none (older format) | check task GYM-59.4 open |
| GYM-99 | Ticket clean-up: fix older ticket text that newer tickets and decisions have overtaken | GYM-99.4 open | none (older format) | check task GYM-99.4 open |
| GYM-211 | Ticket audit: every merged pull request and commit is attached to a ticket | GYM-211.1 open | GYM-211.2 open | check task GYM-211.1 open; function review GYM-211.2 open |
| GYM-212 | Parallel build process: twelve app screens built side by side, one tap approves the batch | GYM-212.1 open | GYM-212.2 open | check task GYM-212.1 open; function review GYM-212.2 open |
| GYM-213 | Joining pass: the wave 1 screens talk to each other, and the final validation fixes | GYM-213.1 open | GYM-213.2 open | check task GYM-213.1 open; function review GYM-213.2 open |
| GYM-214 | Server base and the wave 1 database join, pushed to gymbro-dev | GYM-214.1 open | GYM-214.2 open | check task GYM-214.1 open; function review GYM-214.2 open |
| GYM-215 | Rust api core: token checks, database access as the user, /health, /v1/me, Delete account route | GYM-215.1 open | GYM-215.2 open | check task GYM-215.1 open; function review GYM-215.2 open |
| GYM-216 | Rust worker and outside clients: scheduled jobs, Claude, GitHub, RevenueCat, Resend, Expo push | GYM-216.1 open | GYM-216.2 open | check task GYM-216.1 open; function review GYM-216.2 open |
| GYM-217 | Server wave 1 full join: one Rust workspace, secrets kept out of git, server CI on main | GYM-217.1 open | GYM-217.2 open | check task GYM-217.1 open; function review GYM-217.2 open |
| GYM-218 | Server wave 2 Phase 0: the contracts every stream builds against | GYM-218.1 open | GYM-218.2 open | check task GYM-218.1 open; function review GYM-218.2 open |
| GYM-219 | Deploy prep for the Rust services (no deploy): two-step developer check, images, worker config, key check | GYM-219.1 open | GYM-219.2 open | check task GYM-219.1 open; function review GYM-219.2 open |
| GYM-220 | push.sh: migrations pushed in the right order, each with its version record | GYM-220.1 open | GYM-220.2 open | check task GYM-220.1 open; function review GYM-220.2 open |
| GYM-221 | Server wave 2 integration and validator fixes | GYM-221.1 open | GYM-221.2 open | check task GYM-221.1 open; function review GYM-221.2 open |
| GYM-222 | Local switch-on end to end: the app, the Rust api and Postgres running together on one machine | GYM-222.1 open | GYM-222.2 open | check task GYM-222.1 open; function review GYM-222.2 open |
| GYM-02 | App shell: the bottom bar, the tablet rail, the computer side menu, the Menu and the routes | GYM-02.4 open | GYM-02.5 open | check task GYM-02.4 open; function review GYM-02.5 open |
| GYM-18 | Exercises from your server, with offline downloads | GYM-18.8 open | none (older format) | check task GYM-18.8 open |
| GYM-05 | Home endless scroll | GYM-05.5 open | none (older format) | check task GYM-05.5 open |
| GYM-06 | Muscle group exercise list | GYM-06.4 open | none (older format) | check task GYM-06.4 open |
| GYM-07 | Exercise page (the player) | GYM-07.5 open | none (older format) | check task GYM-07.5 open |
| GYM-13 | Search bar on Home | GYM-13.4 open | none (older format) | check task GYM-13.4 open |
| GYM-35 | Exercise guide: step-by-step instructions and the science behind it | GYM-35.5 open | none (older format) | check task GYM-35.5 open |
| GYM-39 | Research links for every exercise: studies, journals and websites | GYM-39.5 open | none (older format) | check task GYM-39.5 open |
| GYM-40 | YouTube videos for every exercise: find and match | GYM-40.7 open | none (older format) | check task GYM-40.7 open |
| GYM-45 | Easier, harder and similar exercises | GYM-45.3 open | none (older format) | check task GYM-45.3 open |
| GYM-53 | Download 3D models ahead of time for favorites and today's picks | GYM-53.4 open | none (older format) | check task GYM-53.4 open |
| GYM-54 | Bring in all the 3D models | GYM-54.6 open | none (older format) | check task GYM-54.6 open |
| GYM-56 | YouTube built into the Exercise page, with thumbnails and two creators per exercise | GYM-56.5 open | none (older format) | check task GYM-56.5 open |
| GYM-57 | How to do it, collapsed, under the exercise tiles | GYM-57.3 open | none (older format) | check task GYM-57.3 open |
| GYM-58 | Cited references for the four demo exercises | GYM-58.5 open | none (older format) | check task GYM-58.5 open |
| GYM-60 | Exercise page order: why it works under sets and reps, comments at the very bottom | GYM-60.3 open | none (older format) | check task GYM-60.3 open |
| GYM-62 | Easier, harder and similar exercises that can be selected | GYM-62.5 open | none (older format) | check task GYM-62.5 open |
| GYM-66 | Profile page: every control works, with a function review | GYM-66.7 open | GYM-66.7 open | check task GYM-66.7 open |
| GYM-67 | Bottom bar: Leaderboard replaces Exercises | GYM-67.5 open | none (older format) | check task GYM-67.5 open |
| GYM-69 | Screen order: the ten main screens are numbered 1 to 10 | GYM-69.2 open | none (older format) | check task GYM-69.2 open |
| GYM-70 | Pick exercises: a "Search all exercises" button that opens the whole library | GYM-70.4 open | none (older format) | check task GYM-70.4 open |
| GYM-74 | Free plan ad is step 2: right after sign-in, once a day, gone when you pay | GYM-74.3 open | none (older format) | check task GYM-74.3 open |
| GYM-75 | Go Pro page is step 2a: opens from the ad, and you choose your subscription | GYM-75.3 open | none (older format) | check task GYM-75.3 open |
| GYM-81 | Fewer screens: Workout tab, separate muscle group page and Repeat a recent workout removed | GYM-81.5 open | none (older format) | check task GYM-81.5 open |
| GYM-82 | Free plan ad: 12 second countdown placeholder and a test-only Skip button | GYM-82.4 open | none (older format) | check task GYM-82.4 open |
| GYM-86 | Home: tapping a muscle group selects it, and Next opens Pick exercises | GYM-86.3 open | none (older format) | check task GYM-86.3 open |
| GYM-87 | Every button does something: wire up the buttons the walkthrough found dead | GYM-87.4 open | none (older format) | check task GYM-87.4 open |
| GYM-95 | Navigation on every screen: the gymbro name, the profile button, the account chip, and where Settings, Privacy and Sign out lead | GYM-95.3 open | none (older format) | check task GYM-95.3 open |
| GYM-96 | Search on every screen: the top search box on tablet and computer, and where each result opens | GYM-96.3 open | none (older format) | check task GYM-96.3 open |
| GYM-98 | Every button the ticket check found without a clear ticket, screen by screen | GYM-98.19 open | none (older format) | check task GYM-98.19 open |
| GYM-03 | Sign in | GYM-03.10 open | none (older format) | check task GYM-03.10 open |
| GYM-11 | Profile screen | GYM-11.7 open | none (older format) | check task GYM-11.7 open |
| GYM-08 | Set logging | GYM-08.4 open | none (older format) | check task GYM-08.4 open |
| GYM-09 | Routine sequencer (next exercise) | GYM-09.4 open | none (older format) | check task GYM-09.4 open |
| GYM-10 | Stats and progress | GYM-10.4 open | none (older format) | check task GYM-10.4 open |
| GYM-33 | Exercise stats by week, month, quarter and year | GYM-33.8 open | none (older format) | check task GYM-33.8 open |
| GYM-14 | Favorites (stars) | GYM-14.3 open | none (older format) | check task GYM-14.3 open |
| GYM-42 | Free plan with ads, and the paid Pro plan | GYM-42.8 open | none (older format) | check task GYM-42.8 open |
| GYM-44 | Group for the day and Picked for today | GYM-44.5 open | none (older format) | check task GYM-44.5 open |
| GYM-48 | Workout flow fixes from the 2026-11-30 review | GYM-48.4 open | none (older format) | check task GYM-48.4 open |
| GYM-51 | Workout pick flow improvements (2026-12-01 walkthrough) | GYM-51.6 open | none (older format) | check task GYM-51.6 open |
| GYM-52 | Exercise page: moving 3D model, Previous and Next (2026-12-01 walkthrough) | GYM-52.5 open | none (older format) | check task GYM-52.5 open |
| GYM-55 | Sets and reps tailored to each exercise in the workout | GYM-55.5 open | none (older format) | check task GYM-55.5 open |
| GYM-61 | Live stats for the current exercise, with the time slider | GYM-61.6 open | none (older format) | check task GYM-61.6 open |
| GYM-65 | Stats page: total workout or one exercise from a drop-down, with the time slider | GYM-65.6 open | none (older format) | check task GYM-65.6 open |
| GYM-72 | Workout screen: a big floating "Finish workout" button that is always ready | GYM-72.3 open | none (older format) | check task GYM-72.3 open |
| GYM-73 | Workout done: a floating Done button that opens the Leaderboard | GYM-73.2 open | none (older format) | check task GYM-73.2 open |
| GYM-76 | Workout done is merged into Stats (6): Finish lands on Stats | GYM-76.3 open | none (older format) | check task GYM-76.3 open |
| GYM-83 | Picks and numbers are remembered, back button says Exercises, every muscle group lists its exercises | GYM-83.5 open | none (older format) | check task GYM-83.5 open |
| GYM-84 | Your stats chart: bars for pounds with a line for reps on top | GYM-84.3 open | none (older format) | check task GYM-84.3 open |
| GYM-85 | Workout screen: rest timer and per-exercise notes removed | GYM-85.3 open | none (older format) | check task GYM-85.3 open |
| GYM-88 | Workout: every set starts unchecked when you first start | GYM-88.2 open | none (older format) | check task GYM-88.2 open |
| GYM-89 | Standard sets and reps (gear on "Your workout"), up to 10 sets, and per-set weights remembered | GYM-89.6 open | none (older format) | check task GYM-89.6 open |
| GYM-90 | Edit every set on "Your workout", and the same standard settings gear on the Workout screen | GYM-90.4 open | none (older format) | check task GYM-90.4 open |
| GYM-91 | Workout: add or remove a set, and a removed set comes back with its lift | GYM-91.2 open | none (older format) | check task GYM-91.2 open |
| GYM-92 | Home with a workout in progress: Resume, Stop workout, groups already selected | GYM-92.4 open | none (older format) | check task GYM-92.4 open |
| GYM-93 | Test-only sign-in buttons (new session, current session), and an unfinished workout from an earlier day | GYM-93.4 open | none (older format) | check task GYM-93.4 open |
| GYM-94 | Pro plan: 10 dollars a month or 100 a year, and exactly what Pro unlocks | GYM-94.6 open | none (older format) | check task GYM-94.6 open |
| GYM-97 | Sign in: every button on the screen, new accounts, the email link, and what happens when sign-in fails | GYM-97.4 open | none (older format) | check task GYM-97.4 open |
| GYM-101 | Password rule on Create account: 12 characters, a letter of any case, a number and a symbol | GYM-101.1 open | GYM-101.2 open | check task GYM-101.1 open; function review GYM-101.2 open |
| GYM-102 | New accounts must confirm their email before using the app | GYM-102.1 open | GYM-102.2 open | check task GYM-102.1 open; function review GYM-102.2 open |
| GYM-103 | Create account with an email that already has an account, with a warning email to the owner on a wrong password | GYM-103.1 open | GYM-103.2 open | check task GYM-103.1 open; function review GYM-103.2 open |
| GYM-104 | Emailed sign-in link for an email with no account makes the account when opened | GYM-104.1 open | GYM-104.2 open | check task GYM-104.1 open; function review GYM-104.2 open |
| GYM-105 | The emailed sign-in link opens the gymbro app on a phone, or the browser when the app is not installed | GYM-105.1 open | GYM-105.2 open | check task GYM-105.1 open; function review GYM-105.2 open |
| GYM-106 | Sign-in link works for 1 hour | GYM-106.1 open | GYM-106.2 open | check task GYM-106.1 open; function review GYM-106.2 open |
| GYM-107 | Another sign-in link can be sent after 20 seconds | GYM-107.1 open | GYM-107.2 open | check task GYM-107.1 open; function review GYM-107.2 open |
| GYM-108 | One message when the email or password is wrong | GYM-108.1 open | GYM-108.2 open | check task GYM-108.1 open; function review GYM-108.2 open |
| GYM-109 | Sign-in problems: short plain messages, and no message when the person backs out | GYM-109.1 open | GYM-109.2 open | check task GYM-109.1 open; function review GYM-109.2 open |
| GYM-110 | Add a "Forgot password?" link to Sign in | GYM-110.1 open | GYM-110.2 open | check task GYM-110.1 open; function review GYM-110.2 open |
| GYM-111 | New Free user: profile name, then Home, no ad on the very first sign-in | GYM-111.1 open | GYM-111.2 open | check task GYM-111.1 open; function review GYM-111.2 open |
| GYM-112 | Go Pro from the ad, then leave without paying: Home, and today's ad counts as shown | GYM-112.1 open | GYM-112.2 open | check task GYM-112.1 open; function review GYM-112.2 open |
| GYM-113 | Go Pro page: Stay on Free and Back open Home, and the ad does not return that day | GYM-113.1 open | GYM-113.2 open | check task GYM-113.1 open; function review GYM-113.2 open |
| GYM-114 | Restore purchases link on the Go Pro page | GYM-114.1 open | GYM-114.2 open | check task GYM-114.1 open; function review GYM-114.2 open |
| GYM-115 | Manage subscription button in the settings part of Profile | GYM-115.1 open | GYM-115.2 open | check task GYM-115.1 open; function review GYM-115.2 open |
| GYM-116 | Go Pro page for an account that is already Pro: plan and renewal date | GYM-116.1 open | GYM-116.2 open | check task GYM-116.1 open; function review GYM-116.2 open |
| GYM-117 | Cancelled Pro runs to the end of the paid period, with the end date and days left shown | GYM-117.1 open | GYM-117.2 open | check task GYM-117.1 open; function review GYM-117.2 open |
| GYM-118 | Home: Start workout uses the exercises picked today, or the card's plan if nothing is picked | GYM-118.1 open | GYM-118.2 open | check task GYM-118.1 open; function review GYM-118.2 open |
| GYM-119 | Home: Start workout asks first when muscle group tiles are selected | GYM-119.1 open | GYM-119.2 open | check task GYM-119.1 open; function review GYM-119.2 open |
| GYM-120 | Home search: a muscle group result opens Pick exercises with that group selected | GYM-120.1 open | GYM-120.2 open | check task GYM-120.1 open; function review GYM-120.2 open |
| GYM-121 | Home: the Last session card is a locked card with Go Pro on the Free plan | GYM-121.1 open | GYM-121.2 open | check task GYM-121.1 open; function review GYM-121.2 open |
| GYM-122 | Phone search box on Pick exercises works like the main search | GYM-122.1 open | GYM-122.2 open | check task GYM-122.1 open; function review GYM-122.2 open |
| GYM-123 | Pick exercises: Cardio and Stretching show Coming soon until their lists are built | GYM-123.1 open | GYM-123.2 open | check task GYM-123.1 open; function review GYM-123.2 open |
| GYM-124 | Remove the Download for offline button from Pick exercises | GYM-124.1 open | GYM-124.2 open | check task GYM-124.1 open; function review GYM-124.2 open |
| GYM-125 | Loading a saved workout asks first, then replaces today's picks | GYM-125.1 open | GYM-125.2 open | check task GYM-125.1 open; function review GYM-125.2 open |
| GYM-126 | Loading a saved workout opens Your workout | GYM-126.1 open | GYM-126.2 open | check task GYM-126.1 open; function review GYM-126.2 open |
| GYM-127 | Remove button on each saved workout, with a question first | GYM-127.1 open | GYM-127.2 open | check task GYM-127.1 open; function review GYM-127.2 open |
| GYM-128 | Saved workouts list: show how to save one when it is empty | GYM-128.1 open | GYM-128.2 open | check task GYM-128.1 open; function review GYM-128.2 open |
| GYM-129 | Search all exercises: Recent is every exercise done in the last 30 days, newest first | GYM-129.1 open | GYM-129.2 open | check task GYM-129.1 open; function review GYM-129.2 open |
| GYM-130 | Sheets cover the navigation until they are closed | GYM-130.1 open | GYM-130.2 open | check task GYM-130.1 open; function review GYM-130.2 open |
| GYM-131 | Search all exercises: a star on every row that never covers the name | GYM-131.1 open | GYM-131.2 open | check task GYM-131.1 open; function review GYM-131.2 open |
| GYM-132 | Leaderboard "Pick an exercise": search box and list only | GYM-132.1 open | GYM-132.2 open | check task GYM-132.1 open; function review GYM-132.2 open |
| GYM-133 | Ask the coach opens with "About (exercise name): " in the message box | GYM-133.1 open | GYM-133.2 open | check task GYM-133.1 open; function review GYM-133.2 open |
| GYM-134 | All exercises link opens Pick exercises on this exercise's muscle group | GYM-134.1 open | GYM-134.2 open | check task GYM-134.1 open; function review GYM-134.2 open |
| GYM-135 | Any user can add a YouTube link, and it shows after the app team approves it | GYM-135.1 open | GYM-135.2 open | check task GYM-135.1 open; function review GYM-135.2 open |
| GYM-136 | A reply to a comment notifies the person who wrote it | GYM-136.1 open | GYM-136.2 open | check task GYM-136.1 open; function review GYM-136.2 open |
| GYM-137 | Set limits: reps up to 999, weight up to 9,999 lb | GYM-137.1 open | GYM-137.2 open | check task GYM-137.1 open; function review GYM-137.2 open |
| GYM-138 | New ticket: typed decimals on weight, reps and the count of sets, with a "half set" last row | GYM-138.1 open | GYM-138.2 open | check task GYM-138.1 open; function review GYM-138.2 open |
| GYM-139 | Share on Stats shares that one workout even when "Workouts done" is off | GYM-139.1 open | GYM-139.2 open | check task GYM-139.1 open; function review GYM-139.2 open |
| GYM-140 | The workout note on Stats is private and never shown to friends | GYM-140.1 open | GYM-140.2 open | check task GYM-140.1 open; function review GYM-140.2 open |
| GYM-141 | Stats: Save as a workout saves and stays on Stats | GYM-141.1 open | GYM-141.2 open | check task GYM-141.1 open; function review GYM-141.2 open |
| GYM-142 | "Where you left off" on Stats shows only while sets are unchecked | GYM-142.1 open | GYM-142.2 open | check task GYM-142.1 open; function review GYM-142.2 open |
| GYM-143 | Favorites row shows "Not done in N days" when the exercise was not done in the last 7 days | GYM-143.1 open | GYM-143.2 open | check task GYM-143.1 open; function review GYM-143.2 open |
| GYM-144 | Stats from the menu shows the last finished workout when there is no workout today | GYM-144.1 open | GYM-144.2 open | check task GYM-144.1 open; function review GYM-144.2 open |
| GYM-145 | Free summary: Done opens the Leaderboard with its locked card | GYM-145.1 open | GYM-145.2 open | check task GYM-145.1 open; function review GYM-145.2 open |
| GYM-146 | Free summary: add Back to the workout | GYM-146.1 open | GYM-146.2 open | check task GYM-146.1 open; function review GYM-146.2 open |
| GYM-165 | Profile, Body section: height saves with a Save button and also on leaving | GYM-165.1 open | GYM-165.2 open | check task GYM-165.1 open; function review GYM-165.2 open |
| GYM-166 | Profile: height allowed from 3 ft 0 to 8 ft 11 (91 to 272 cm) | GYM-166.1 open | GYM-166.2 open | check task GYM-166.1 open; function review GYM-166.2 open |
| GYM-167 | Disconnect Facebook when it is the only sign-in: set an email and password first | GYM-167.1 open | GYM-167.2 open | check task GYM-167.1 open; function review GYM-167.2 open |
| GYM-168 | Disconnect Facebook keeps friends already added | GYM-168.1 open | GYM-168.2 open | check task GYM-168.1 open; function review GYM-168.2 open |
| GYM-169 | Free user renames into a taken name and number: the app gives a new number | GYM-169.1 open | GYM-169.2 open | check task GYM-169.1 open; function review GYM-169.2 open |
| GYM-170 | Name or number can change once every 30 days | GYM-170.1 open | GYM-170.2 open | check task GYM-170.1 open; function review GYM-170.2 open |
| GYM-180 | Workout settings: Style is one pick out of ten, default Full body | GYM-180.1 open | GYM-180.2 open | check task GYM-180.1 open; function review GYM-180.2 open |
| GYM-181 | Workout settings: Save button, and leaving with Back also saves | GYM-181.1 open | GYM-181.2 open | check task GYM-181.1 open; function review GYM-181.2 open |
| GYM-182 | Workout settings: Save goes back to where the user came from | GYM-182.1 open | GYM-182.2 open | check task GYM-182.1 open; function review GYM-182.2 open |
| GYM-183 | The picked style sets the gear's standard sets and reps, with a line on the gear that says so | GYM-183.1 open | GYM-183.2 open | check task GYM-183.1 open; function review GYM-183.2 open |
| GYM-186 | Menu: the "New" tag on AI coach goes away after the first open | GYM-186.1 open | GYM-186.2 open | check task GYM-186.1 open; function review GYM-186.2 open |
| GYM-187 | Menu: a Pro user sees their plan on the full line where Free users see Go Pro | GYM-187.1 open | GYM-187.2 open | check task GYM-187.1 open; function review GYM-187.2 open |
| GYM-188 | Menu: Go Pro is a full line, the first line under the header | GYM-188.1 open | GYM-188.2 open | check task GYM-188.1 open; function review GYM-188.2 open |
| GYM-189 | Menu: Saved workouts line shows no number until a workout is saved | GYM-189.1 open | GYM-189.2 open | check task GYM-189.1 open; function review GYM-189.2 open |
| GYM-190 | Menu: Exercises is the first line on phone and tablet, above Profile | GYM-190.1 open | GYM-190.2 open | check task GYM-190.1 open; function review GYM-190.2 open |
| GYM-191 | Leaderboard: sort by either column, opens on weight moved, opening sort is a setting | GYM-191.1 open | GYM-191.2 open | check task GYM-191.1 open; function review GYM-191.2 open |
| GYM-192 | Saved workouts: a finished workout is saved only when the user taps Save as a workout | GYM-192.1 open | GYM-192.2 open | check task GYM-192.1 open; function review GYM-192.2 open |
| GYM-193 | 100 exercise model test: seven strength groups now, Cardio and Stretching later | GYM-193.1 open | GYM-193.2 open | check task GYM-193.1 open; function review GYM-193.2 open |
| GYM-194 | Screen 11 is one screen called Workout settings | GYM-194.1 open | GYM-194.2 open | check task GYM-194.1 open; function review GYM-194.2 open |
| GYM-195 | One goal only, shown as the focus tag on Home | GYM-195.1 open | GYM-195.2 open | check task GYM-195.1 open; function review GYM-195.2 open |
| GYM-196 | AI coach: one button, Add to today's workout | GYM-196.1 open | GYM-196.2 open | check task GYM-196.1 open; function review GYM-196.2 open |
| GYM-197 | A number chosen on Pro is held for good, and others with the same name are told it is taken (add to GYM-94) | GYM-197.1 open | GYM-197.2 open | check task GYM-197.1 open; function review GYM-197.2 open |
| GYM-199 | Home: a "Pro ends" card in the last 14 days of a cancelled Pro | GYM-199.1 open | GYM-199.2 open | check task GYM-199.1 open; function review GYM-199.2 open |
| GYM-200 | Email and phone notification 30, 14 and 3 days before a cancelled Pro ends | GYM-200.1 open | GYM-200.2 open | check task GYM-200.1 open; function review GYM-200.2 open |
| GYM-201 | Recently removed workouts: a removed saved workout can be restored for 30 days | GYM-201.1 open | GYM-201.2 open | check task GYM-201.1 open; function review GYM-201.2 open |
| GYM-202 | Switching lb and kg converts past workouts, stats and the Leaderboard | GYM-202.1 open | GYM-202.2 open | check task GYM-202.1 open; function review GYM-202.2 open |
| GYM-203 | Record celebration when a set beats a record | GYM-203.1 open | GYM-203.2 open | check task GYM-203.1 open; function review GYM-203.2 open |
| GYM-206 | Pick exercises: a Starred only switch on phone, tablet and computer | GYM-206.1 open | GYM-206.2 open | check task GYM-206.1 open; function review GYM-206.2 open |
| GYM-208 | Delete account: a button in Profile that asks twice, removes everything and signs out | GYM-208.1 open | GYM-208.2 open | check task GYM-208.1 open; function review GYM-208.2 open |
| GYM-226 | Records and the comparison with last time show on screen when the server is on | GYM-226.1 open | GYM-226.2 open | check task GYM-226.1 open; function review GYM-226.2 open |
| GYM-227 | Create account opens its own screen | GYM-227.1 open | GYM-227.2 open | check task GYM-227.1 open; function review GYM-227.2 open |
| GYM-228 | Forgot password opens its own screen | GYM-228.1 open | GYM-228.2 open | check task GYM-228.1 open; function review GYM-228.2 open |
| GYM-235 | The top 50 exercises go into the app first | GYM-235.1 open | GYM-235.2 open | check task GYM-235.1 open; function review GYM-235.2 open |
| GYM-236 | Muscle group pictures on the group tiles | GYM-236.1 open | GYM-236.2 open | check task GYM-236.1 open; function review GYM-236.2 open |
| GYM-237 | A still picture of each top 50 exercise | GYM-237.1 open | GYM-237.2 open | check task GYM-237.1 open; function review GYM-237.2 open |
| GYM-238 | The 3D model player in the app | GYM-238.1 open | GYM-238.2 open | check task GYM-238.1 open; function review GYM-238.2 open |
| GYM-239 | Research and test each of the top 50 | GYM-239.1 open | GYM-239.2 open | check task GYM-239.1 open; function review GYM-239.2 open |
| GYM-240 | The next 200 exercises (the top 250) | GYM-240.1 open | GYM-240.2 open | check task GYM-240.1 open; function review GYM-240.2 open |
| GYM-241 | Exercise models from Supabase Storage, downloaded and saved for offline use | GYM-241.1 open | GYM-241.2 open | check task GYM-241.1 open; function review GYM-241.2 open |
| GYM-242 | Research and test each of the next 200 | GYM-242.1 open | GYM-242.2 open | check task GYM-242.1 open; function review GYM-242.2 open |
| GYM-16 | Suggestion box on every exercise | GYM-16.5 open | none (older format) | check task GYM-16.5 open |
| GYM-17 | Daily AI feedback report | GYM-17.4 open | none (older format) | check task GYM-17.4 open |
| GYM-15 | Open comments on every exercise | GYM-15.5 open | none (older format) | check task GYM-15.5 open |
| GYM-41 | Recurring app walkthrough from different perspectives (future) | GYM-41.1 open | none (older format) | check task GYM-41.1 open |
| GYM-43 | Developer panel (hidden, developer status) | GYM-43.4 open | none (older format) | check task GYM-43.4 open |
| GYM-49 | Validation pass for the 2026-11-30 decisions | GYM-49.1 open | none (older format) | check task GYM-49.1 open |
| GYM-63 | Comments that work: add a comment on an exercise | GYM-63.4 open | none (older format) | check task GYM-63.4 open |
| GYM-68 | Leaderboard page: every control works, with a function review | GYM-68.5 open | GYM-68.5 open | check task GYM-68.5 open |
| GYM-71 | Weight class screen (6a): tick any class, Select all, and a clear Confirm | GYM-71.4 open | none (older format) | check task GYM-71.4 open |
| GYM-77 | Developer panel is step 12: every function works and is verified in production | GYM-77.10 open | none (older format) | check task GYM-77.10 open |
| GYM-80 | Release gate: nothing goes to production until its check has passed | GYM-80.4 open | none (older format) | check task GYM-80.4 open |
| GYM-184 | Developer panel: Edit first fills "What should happen?" with Claude's draft | GYM-184.1 open | GYM-184.2 open | check task GYM-184.1 open; function review GYM-184.2 open |
| GYM-185 | Developer panel: other developers see the list of names, with no Remove and no Give | GYM-185.1 open | GYM-185.2 open | check task GYM-185.1 open; function review GYM-185.2 open |
| GYM-223 | Developer panel: creating a ticket is safe to send twice and never holds the database while GitHub works | GYM-223.1 open | GYM-223.2 open | check task GYM-223.1 open; function review GYM-223.2 open |
| GYM-12 | Progress photo tracker | GYM-12.5 open | none (older format) | check task GYM-12.5 open |
| GYM-20 | Friends and opt-in stat sharing | GYM-20.7 open | none (older format) | check task GYM-20.7 open |
| GYM-21 | Competitions with friends | GYM-21.7 open | none (older format) | check task GYM-21.7 open |
| GYM-19 | AI coach | GYM-19.6 open | none (older format) | check task GYM-19.6 open |
| GYM-25 | Share workouts, routines and rep schemes | GYM-25.4 open | none (older format) | check task GYM-25.4 open |
| GYM-26 | User form videos and YouTube links on each exercise | GYM-26.4 open | none (older format) | check task GYM-26.4 open |
| GYM-46 | Leaderboard privacy switches | GYM-46.3 open | none (older format) | check task GYM-46.3 open |
| GYM-47 | AI coach: talk and video form check | GYM-47.4 open | none (older format) | check task GYM-47.4 open |
| GYM-78 | Leaderboard after a workout: Finish or Ask AI for a critique, and a back button | GYM-78.4 open | none (older format) | check task GYM-78.4 open |
| GYM-79 | AI coach: the name everywhere, and every button on the page works | GYM-79.6 open | GYM-79.6 open | check task GYM-79.6 open |
| GYM-147 | Leaderboard: no Report button in the first build | GYM-147.1 open | GYM-147.2 open | check task GYM-147.1 open; function review GYM-147.2 open |
| GYM-148 | World ranking: age group picker with ten groups by decade, and year of birth in Profile | GYM-148.1 open | GYM-148.2 open | check task GYM-148.1 open; function review GYM-148.2 open |
| GYM-149 | Leaderboard: no video proof on held lifts in the first build | GYM-149.1 open | GYM-149.2 open | check task GYM-149.1 open; function review GYM-149.2 open |
| GYM-150 | Leaderboard on Free: locked card only, no numbers | GYM-150.1 open | GYM-150.2 open | check task GYM-150.1 open; function review GYM-150.2 open |
| GYM-151 | Leaderboard: lifts logged on Pro stay after cancelling, lifts logged on Free show only once Pro is paid again | GYM-151.1 open | GYM-151.2 open | check task GYM-151.1 open; function review GYM-151.2 open |
| GYM-152 | Weight class stars: a saved marker on the 7a list only, nothing on the Leaderboard | GYM-152.1 open | GYM-152.2 open | check task GYM-152.1 open; function review GYM-152.2 open |
| GYM-157 | Social: From Facebook shows for everyone and connects their Facebook account | GYM-157.1 open | GYM-157.2 open | check task GYM-157.1 open; function review GYM-157.2 open |
| GYM-158 | Social page: friend search box, Friend requests list and My friends list | GYM-158.1 open | GYM-158.2 open | check task GYM-158.1 open; function review GYM-158.2 open |
| GYM-159 | Friend requests: add a Decline button next to Accept | GYM-159.1 open | GYM-159.2 open | check task GYM-159.1 open; function review GYM-159.2 open |
| GYM-160 | "Show my QR code" button for adding friends, on Social and on Profile | GYM-160.1 open | GYM-160.2 open | check task GYM-160.1 open; function review GYM-160.2 open |
| GYM-161 | Friends' activity: a friend's name opens their profile | GYM-161.1 open | GYM-161.2 open | check task GYM-161.1 open; function review GYM-161.2 open |
| GYM-162 | Find friends in a web browser: keep From your contacts with a short note, and From Google and From Facebook | GYM-162.1 open | GYM-162.2 open | check task GYM-162.1 open; function review GYM-162.2 open |
| GYM-163 | Consent screens: mockup wording with headings and the Profile line | GYM-163.1 open | GYM-163.2 open | check task GYM-163.1 open; function review GYM-163.2 open |
| GYM-164 | Profile: new "Contacts" card with the contacts switch and "Delete my contact matches" | GYM-164.1 open | GYM-164.2 open | check task GYM-164.1 open; function review GYM-164.2 open |
| GYM-171 | Posted photo comparison shows friends just the two photos; the What changed text stays private | GYM-171.1 open | GYM-171.2 open | check task GYM-171.1 open; function review GYM-171.2 open |
| GYM-172 | Post this comparison and the Profile Progress photos switch are two separate settings | GYM-172.1 open | GYM-172.2 open | check task GYM-172.1 open; function review GYM-172.2 open |
| GYM-173 | Progress photos: last time against today only, no pick-any-two in the first build | GYM-173.1 open | GYM-173.2 open | check task GYM-173.1 open; function review GYM-173.2 open |
| GYM-174 | Progress photo date is fixed to the day it was added | GYM-174.1 open | GYM-174.2 open | check task GYM-174.1 open; function review GYM-174.2 open |
| GYM-175 | Ask permission before the first photo comparison | GYM-175.1 open | GYM-175.2 open | check task GYM-175.1 open; function review GYM-175.2 open |
| GYM-176 | Free plan: the side by side photo view is locked, not only the What changed card | GYM-176.1 open | GYM-176.2 open | check task GYM-176.1 open; function review GYM-176.2 open |
| GYM-177 | Accepted AI coach workout shows at the top of Saved workouts in Pick exercises | GYM-177.1 open | GYM-177.2 open | check task GYM-177.1 open; function review GYM-177.2 open |
| GYM-178 | Change it updates the "Your next workout" card at the top | GYM-178.1 open | GYM-178.2 open | check task GYM-178.1 open; function review GYM-178.2 open |
| GYM-179 | AI coach replies are text only in the first build | GYM-179.1 open | GYM-179.2 open | check task GYM-179.1 open; function review GYM-179.2 open |
| GYM-198 | A Free friend can see a Pro friend's posted photo comparison | GYM-198.1 open | GYM-198.2 open | check task GYM-198.1 open; function review GYM-198.2 open |
| GYM-204 | Declined friend request: 10 second Undo and the 30 day rule | GYM-204.1 open | GYM-204.2 open | check task GYM-204.1 open; function review GYM-204.2 open |
| GYM-205 | Remove button takes down a posted photo comparison | GYM-205.1 open | GYM-205.2 open | check task GYM-205.1 open; function review GYM-205.2 open |
| GYM-207 | Delete all my photos button on the All my photos list | GYM-207.1 open | GYM-207.2 open | check task GYM-207.1 open; function review GYM-207.2 open |
| GYM-224 | AI coach: suggestions can come from the whole exercise library, not only the first 400 | GYM-224.1 open | GYM-224.2 open | check task GYM-224.1 open; function review GYM-224.2 open |
| GYM-225 | Leaderboard weight class from the person's logged body weight | GYM-225.1 open | GYM-225.2 open | check task GYM-225.1 open; function review GYM-225.2 open |

## Ready

| Ticket | Title | Check task | Function review | Validation report (who, when) |
|---|---|---|---|---|
| GYM-100 | Foundation: the stack, how every ticket is written and tested, and the wire diagram | GYM-100.5 done | none (older format) | no report in docs/validation |

## Production recheck (GYM-80.3)

Not done yet. After the release is live, each function above is checked once more in the live app and the result is added here.

## Left out of the MVP release

| Ticket | Title | Reason |
|---|---|---|
| GYM-30 | Step 1: update Claude and every Claude plugin | process ticket (outside the rule, GYM-80) |
| GYM-00 | Step 2: create the GitHub issues | process ticket (outside the rule, GYM-80) |
| GYM-31 | Step 3: update the tickets | process ticket (outside the rule, GYM-80) |
| GYM-32 | Step 5: review and approve the flow and mockups before building | process ticket (outside the rule, GYM-80) |
| GYM-24 | Set up the skills before any build work | process ticket (outside the rule, GYM-80) |
| GYM-23 | Research other fitness apps and bring back ideas | process ticket (outside the rule, GYM-80) |
| GYM-37 | Daily team meetup: ideas, storyboards and deeper research | process ticket (outside the rule, GYM-80) |
| GYM-243 | Thumbs and fists close fully on held bars, dumbbells and handles (after the MVP) | marked "after the MVP" |
| GYM-36 | Stretching and mobility | marked "done later" |
| GYM-34 | Cardio: running, StairMaster, bikes and more | marked "built last" |
| GYM-50 | Bring your own AI account for photos and videos (future idea) | Layer 5 (Future) |
| GYM-27 | 360° walkaround video turns into a new exercise (future) | Layer 5 (Future) |
| GYM-64 | Review ACSM as our main reference source (later in the project) | Layer 5 (Future) |
| GYM-153 | Challenges move to a future layer, and the challenge card and button are hidden in the first build | Layer 5 (Future) |
| GYM-154 | What a challenge measures: put off with challenges, question kept open | Layer 5 (Future) |
| GYM-155 | Joining a challenge: put off with challenges, question kept open | Layer 5 (Future) |
| GYM-156 | Challenges on Free or Pro: put off with challenges, question kept open | Layer 5 (Future) |
