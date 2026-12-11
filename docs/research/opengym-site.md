# gymbro vs openGym (opengym.ch): what to copy, what to drop, what we do better

Ticket: GitHub issue 847 ("Research: compare gymbro with the openGym website"). Week calendar split out as GYM-272 (issue 846).
Date: 2026-12-11. Method: 20 agents in parallel, 10 analysts (flow, screens, workout ideas, logging, history, onboarding, pricing and cost, design, code cross-check, scope and roll-back) and 10 researchers (feature list, reviews, press, similar free apps, praise and complaints, recovery, templates, privacy, platforms, exercise library). Each agent's full notes, with the URL behind every fact, are in `docs/research/opengym-site/`.
Sources: opengym.ch (home, docs, routines, about, privacy, brand), the App Store listing, AlternativeTo, press and review sites. The openGym GitHub repo was left to a separate ticket. Some openGym screenshots and the browser demo could not be read (script-only pages), so tap counts for openGym are estimates.

Judged against Ryan's goal of 2026-12-11: keep the app as cheap as possible, basically free; number one, go through a list of workouts for ideas when bored of the routine; number two, track what he has done over time.

## The short version
- openGym is a one-person, free, open-source (AGPL) app from Switzerland. No account, no ads, no server: everything lives on the phone, backup is one JSON file, and sync is optional through a server you run yourself. It costs its developer close to nothing at any number of users.
- Its strongest pieces for Ryan's goals are cheap: a web page of 21 ready-made workouts with filters that load in one tap, a Home card that says what to train today, a "your back hasn't had any work in a while" style nudge, and free, editable history.
- gymbro's biggest gaps for the same goals: no list of ready workouts to browse (only your own saved ones, or the paid AI coach), no list of past workouts, history and the Last session card locked behind Pro, and an account required before anything works.
- One reality check from the code: with the server switch off (the default build), gymbro keeps nothing between launches. The on-phone SQLite store and sync queue are written but only run with the server and a sign-in.
- gymbro is clearly ahead on its own 2,871 3D animations with working muscles highlighted (openGym licenses flat animations from a third party and ships a 317 to 761 MB app), the easier, harder and similar swaps, nickname search, Undo after Finish, the Resume bar, and tablet and desktop layouts.

## Ideas, ranked by value for the core goal and cost
Value is for Ryan's two goals. Cost is build cost and running cost. "Decision" means it changes something Ryan already decided, so it needs his word.

| # | Idea | Value | Build / run cost | Status |
|---|---|---|---|---|
| 1 | **Workout ideas list:** 20 to 40 ready-made workouts in one static file (full body, upper, lower, push, pull, dumbbells only, hotel room, 20 minutes...), filters for equipment, minutes and muscle group, one tap loads it into Your workout. Copies openGym's routines page. | High (goal 1) | Low / none | NEW. Names like "Push day" need Ryan's OK after the 2026-12-05 call to drop day labels (GYM-118). |
| 2 | **Surprise me:** on Pick exercises, pick 3 to 5 exercises at random for the chosen groups and equipment, favouring ones not done lately or never tried, with a re-roll on each row. Runs on the phone. | High (goal 1) | Low / none | NEW (GYM-62 swaps one exercise only) |
| 3 | **New to you and Not done lately filters** across the whole library, plus a sort that puts them first. | High (goal 1) | Low / none | NEW, extends GYM-143 |
| 4 | **Due for a turn:** "Back: 8 days since you trained it" on each muscle group tile, or a small card with the 1 to 3 longest gaps that opens Pick for that group. Based on ACSM's "every major group at least twice a week"; no made-up recovery percentages. | High (both) | Low / none | NEW (related to IDEA-03, which stays parked) |
| 5 | **Workout history list:** every past workout, newest first, tap to see sets; plus the last 10 sessions on each exercise page. Uses data the app already loads. | High (goal 2) | Low / none | NEW (charts are GYM-33 and GYM-61; pairs with GYM-272) |
| 6 | **Keep your own history free:** lift the Pro lock on the Last session card and basic stats; keep charts, leaderboards and the coach on Pro if Pro stays. | High (goal 2) | None | Decision: changes GYM-94 and GYM-121 |
| 7 | **Use it without an account:** open straight to Home, save the log in the existing on-phone SQLite store, ask for sign-in only for sync, Social, Leaderboard or Pro, and merge what was logged before. | High (both, and cuts running cost) | Medium / near zero | Decision: changes sign-in as step 1 (GYM-03, GYM-102) |
| 8 | **Backup, export and import:** one-file backup and restore, CSV export, and import from Strong and Hevy with a preview and no duplicates. | Medium-high (goal 2) | Low to medium / none | Backup NEW; import and CSV are IDEA-09, waiting for approval |
| 9 | **Edit a finished workout, or log a missed one.** | Medium-high (goal 2) | Medium / none | NEW (GYM-90 only edits the workout in progress) |
| 10 | **Faster logging:** per-set prefill from last time ("40, 45, 50, 50, 50"), tick a set with one tap on its circle, open the next set after Done, keep the screen awake during a workout. | Medium | Low / none | Per-set prefill is GYM-89.3 and 89.4 (not built yet); the rest NEW |
| 11 | **Cut the 3D library's hosting bill:** about 79 percent of each model file is the same Studio clay body. Ship the body once in the app and download only the animation and equipment, compressed: roughly 4 GB down to 0.3 to 0.6 GB. Host on Cloudflare R2 (10 GB free, no download charges) instead of Supabase Storage. Still pictures for all 2,871 exercises in the app (about 12 MB) so browsing costs nothing; animate only the one you open. | Medium (cost) | Medium / near zero | Body split is GYM-54.1 (Tom must confirm highlights still work); R2 and still pictures NEW (extends GYM-237) |
| 12 | **Cheaper servers:** let the Fly.io machines stop when idle (or skip the Rust services for the first release), host the web version as static files (no API routes need a server). | Medium (cost) | Low / saves about 5 to 15 dollars a month | Decision: reverses the 2026-12-08 Rust-from-the-start call |
| 13 | **AI coach cost:** make it optional, switch it to a cheaper model, or let users bring their own key. | Medium (cost) | Low | Decision: own key conflicts with the "AI only from server-side functions" guardrail |
| 14 | **Yearly heatmap and weekly streak** ("trained 6 weeks in a row"), could be the Year view of GYM-272 option C. | Medium (goal 2) | Low / none | NEW |
| 15 | **Small body picture on each workout card** showing the groups it hits, built from the GYM-236 group pictures. | Medium | Low / none | NEW |
| 16 | **Save workouts and weigh-ins to Apple Health and Health Connect; a home-screen widget for this week.** | Low-medium | Medium / none | NEW |

Not recommended for now: watch apps, more languages, light theme, custom exercises with uploads, weekday plans and rotations (they reopen the 2026-12-05 decision), progression rules, recovery percentages.

## Possible roll-backs (Ryan said he may roll back)
For a near-free app focused on ideas and tracking, these cost money or effort without serving the two goals. Listed for Ryan to choose from, not as a recommendation to cut all of them:
- Daily video ad before the first workout (GYM-42, GYM-74): the moment lifters complain about most.
- Facebook sign-in and the extra sign-in methods (GYM-03.3, GYM-97, GYM-101 to GYM-110).
- Leaderboards, friends and Social (GYM-20, GYM-21, GYM-46, GYM-67, GYM-147 to GYM-164).
- Progress photos (GYM-12, GYM-171 to GYM-176), comments and suggestion box (GYM-15, GYM-16, GYM-63), user video (GYM-26).
- AI coach and the daily AI report (GYM-17, GYM-19 and related), or keep it optional.
- openGym's "optional modules" pattern is a gentle middle path: switches that hide a feature without deleting data.

## What openGym does better in flow
- Home already names today's workout with one Start button and a "Choose a different workout" link. A planned day of 4 exercises x 3 sets is roughly 15 taps over 3 screens in openGym against about 39 taps over 6 screens or steps in gymbro (estimate).
- No sign-in, no ad, no setup questions before the first workout.
- History is free and editable; you can log a workout done on paper.
- One accent colour, calm layout, tabular digits for weights and reps.

## What gymbro does better
- Owns its 3D Studio clay library with working muscles highlighted; openGym licenses its animations and cannot reuse them freely.
- 50 MB install budget against openGym's 425 MB iPhone app.
- Easier, harder and similar swaps; nickname search (OHP, RDL, pecs); Undo after Finish; Resume bar on every screen; "last time" on every set row.
- Phone, tablet and desktop layouts from one codebase; stats by week, month, quarter and year.

## Things for Steve to tidy
- GYM-272 reverses the 2026-12-05 line in `docs/decisions.md` ("no weekly row of days", GYM-81) and the GYM-81.5 check that tests for it. Ryan's newer word (2026-12-11) wins; logged in decisions.md on this branch.
- CLAUDE.md "Look" says Space Grotesk and Inter, #0A0A0A and white lettering on orange; the design agent reports the built app uses Barlow, #000000 and black lettering on orange. Worth checking which is current.
- The Equipment drop-down in `exercise-step.tsx` hides "Other", so 681 exercises (kettlebells, bands and so on) cannot be filtered to.
- Name clash: an unrelated F-Droid workout app is already called "Gymbro". Worth weighing when the app name is chosen.

## openGym facts (for reference)
- Made by Duarte Santos (Switzerland), built largely with Claude Code. Open-sourced 20 July 2026; App Store 23 October 2026; ships every one to two weeks (1.4.6 around 24 November).
- iPhone and iPad (5.0 stars from 47 ratings in the US listing read; about 150 ratings across six countries, around 4.9); Android from the website, Google Play in closed testing; browser demo; self-hosted web.
- 5,632 licensed exercises (the About page says 1,324) bundled in the app; filters by body part, type and equipment owned; typo-tolerant search.
- Five screens: Home, Workout, Stats, Plan, Library. Starter plans (PPL, Upper/Lower, Full Body, 5x5) and 21 routines on the website.
- Body map with Balance, Fatigue and Strength views; year heatmap; streaks in weeks; per-exercise last 10 sessions and records; warm-up sets excluded from records.
- Imports from Strong, Hevy, FitNotes, Gravl and CSV; JSON and CSV export.
- No telemetry, ads or crash reporting ("Data Not Collected"); AI coach off by default, on the user's own key.
- Funded by Ko-fi and Buy Me a Coffee tips. Reviews praise free, no ads, no account, the library and a fast-responding developer; complaints are mild (learning curve, 425 MB size).
