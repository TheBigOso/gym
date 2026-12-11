# r04-similar-free-apps: free and open-source gym trackers similar to openGym

Researcher: r04-similar-free-apps, 2026-12-11. Website, app store and review pages only (no GitHub repo of openGym looked at). Prices are US list prices as the pages showed them. Some sources are competitors' own blogs, marked where so.

Already in research/competitor-matrix.md (not repeated here): Hevy, Strong, Fitbod, JEFIT, MuscleWiki, Strava, Nike Training Club. Hevy and Strong get only a short update below, because their free tiers matter for Ryan's "near free" goal.

## 1. What I found

### wger (open source, free)
- Free, open-source workout, nutrition and body weight tracker. Code AGPL-3.0; exercise and food data under Creative Commons (per entry); docs CC-BY-SA. Source: https://raw.githubusercontent.com/wger-project/wger/master/README.md
- Custom routines with automatic weight progression rules, body weight and measurements, progress photo gallery, a community-edited exercise wiki, REST API, Android, iOS, F-Droid, Flathub. Same source.
- Hosting: free public server at wger.de, or self-host with one `docker compose up -d`. Same source.
- App: "Gym Mode" walks you through a workout and logs weights with one tap; about 200 exercises in the catalog; weight statistics; 78,000+ foods. Source: https://f-droid.org/en/packages/de.wger.flutter/
- Cost model: donations and volunteers; no paid tier.
- Workout ideas: weak (you build your own routines). History: logs plus weight charts.

### Liftosaur (open source, freemium)
- Free plan: logging, full history, measurements, program editor, import and export, Apple Health and Health Connect sync, 61 built-in editable programs (GZCLP, nSuns, Starting Strength, Texas Method, PHUL, PHAT and others), no routine or history cap. Source: https://www.sensai.fit/blog/liftosaur-review (a competitor's blog)
- Premium: 4.99 dollars a month, 39.99 a year, 99.99 lifetime; adds graphs, muscle views, week insights, Apple Watch, API and MCP access for AI assistants. Same source.
- Progression rules are written in a small scripting language (Liftoscript); steep learning curve is the main complaint. Same source.
- Architecture: whole app is a roughly 200 KB Preact PWA, offline-first through a service worker, backend on AWS Lambda, DynamoDB and S3 ("pretty cheap"). Programs can be turned into a link and imported on another phone. Source: https://github.com/astashov/liftosaur (Liftosaur's own repo, not openGym's)
- Workout ideas: strong (61 classic programs, clone and edit). History: free, but graphs are paid.

### FitNotes (Android, free) and FitNotes 2 (iPhone, separate developer)
- Android FitNotes: completely free, no ads, no subscription, no account, works offline, all data stored on the phone; library by muscle group; every session listed per exercise with personal bests highlighted; volume per muscle group; body weight trend. Weak points: Android only, no cloud sync, manual backups. Source: https://www.whistleout.com/CellPhones/Apps/fitnotes-app-review
- FitNotes 2 (iPhone): free download, all features free, only limit is 12 saved workouts; one-time unlocks 1.99, 14.99 or 44.99 "Forever". Calendar with workout counts, charts with trend lines and moving averages, automatic records for weight, reps and distance, templates with training max percentages, automatic iCloud backup, CSV and Excel export, no account needed. 4.6 stars (582 ratings). Source: https://apps.apple.com/us/app/fitnotes-2-gym-workout-log/id1538896016
- Workout ideas: weak. History: excellent and free.

### Boostcamp (freemium, program library)
- Free tier: 14,000+ program library (99 of 132 coach-written programs free, the rest community-published), full tracker, exercise demos, RPE, rest timer, PR boards, a free Weekly Report, unlimited custom programs, no time limit. Source: https://www.boostcamp.app/is-boostcamp-free (Boostcamp's own page)
- Pro: 59.99 dollars a year or 14.99 a month; adds personalized programs, auto progression, exercise analytics, estimated 1RM charts. History is kept if Pro is cancelled ("Nothing is deleted"). Same source.
- Browse filters: goal, experience level, equipment, days per week. Users can copy and edit any community program and publish their own. Weekly Report: last week's workouts, time, weight lifted, new PRs, muscles trained, week streak. Source: https://www.boostcamp.app/features
- Workout ideas: the strongest of all (this is the product). History: free basics, charts paid.

### OpenLift (open backend, closed app, beta)
- Logging, progression playbooks, charts for strength, volume and muscle groups, PRs, photos, nutrition. Source: https://openliftapp-landing.pages.dev/features
- Funding: no venture money; paid "OpenLift Cloud" subscriptions pay for servers and keep the free version free. Free tier has complete workout tracking and self-hosting. Backend AGPL v3, mobile app closed source. Gyms need a commercial licence. No prices published. Source: https://openlift-app-website-stage.pages.dev/docs/overview/sustainability

### workout.lol (open source, donation-funded)
- "A small web application to create workouts based on your available equipment and the muscles you want to train." MIT licence, Next.js and MongoDB, self-hostable, funded by Ko-fi donations with a public cost breakdown sheet. No history tracking described. Source: https://github.com/Vincenius/workout-lol
- Workout ideas: this is the whole product, a one-tap generator. History: none.

### Hevy and Strong (update to the matrix)
- Hevy: free to use; Pro needed for more than 4 routines and more than 7 custom exercises; prices 2.99 a month, 23.99 a year, 74.99 lifetime (as of October 14 2026). Source: https://www.hevyapp.com/hevy-pricing-comparison/ (Hevy's own page)
- Another review says free routines are capped at seven and graph history at three months (Pro 4.99 a month). The two sources disagree on the cap; Hevy's own page says 4. Source: https://cellphoneplans.androidauthority.com/CellPhones/Guides/hevy-app-review
- Not confirmed on any page I read: whether Hevy's Explore library of ready-made routines is free.

## 2. Comparison with gymbro

### What these apps have that gymbro lacks
- **A list of ready-made workouts to browse when bored.** Boostcamp (14,000+), Liftosaur (61 classics), Hevy (Explore). gymbro has Saved workouts (only your own), the AI coach (costs money per call) and Easier, harder, similar swaps (GYM-62), but no browsable list of workouts. This is exactly Ryan's number one goal and the biggest gap.
- **A one-tap "make me a workout" generator with no AI.** workout.lol picks exercises from muscles plus equipment. gymbro's only generator is the AI coach (GYM-19, GYM-78.2), which needs server-side Claude calls and daily limits.
- **Free, complete history.** FitNotes, FitNotes 2, wger, Liftosaur and Boostcamp keep all history free (Liftosaur and Boostcamp charge only for charts). gymbro's GYM-121 locks the Home "Last session" card behind Pro on the Free plan, which works against goal number two.
- **No-account, on-device logging with export.** FitNotes and FitNotes 2 need no account and back up to iCloud or a file; FitNotes 2 exports CSV and Excel. gymbro needs sign-in (GYM-97, GYM-102 email confirmation) and has no export ticket (only IDEA-09, still waiting for approval).
- **A free weekly recap.** Boostcamp's Weekly Report (workouts, weight lifted, PRs, muscles trained, streak).
- **Cheap monetization.** One-time unlocks (FitNotes 2 1.99 to 44.99, Liftosaur 99.99 lifetime, Hevy 74.99 lifetime) versus gymbro's 10 dollars a month (GYM-94), which is 2 to 3 times Hevy and Liftosaur.

### What they do better in flow
- Boostcamp: browse, filter (goal, days per week, equipment), copy, edit, start. Three taps from "bored" to a new plan.
- Liftosaur: share a program as a link that imports on another phone, no account round trip.
- FitNotes: open app, pick date, add exercise, type weight and reps. No sign-in, no ad, no network.

### What gymbro does better
- 2,871+ 3D animations with working muscles highlighted; the biggest library here is Boostcamp's demos and wger's roughly 200 exercises. A browsable workout list would show this library off.
- Quick weight entry prefilled from last time, Easier, harder and similar swaps, and an everyday-name muscle group search are friendlier than Liftosaur's scripting.
- One codebase on web, iPhone, Android and tablets (only Liftosaur matches this, as a PWA).

## 3. Ideas (judged against: ideas when bored, track over time, near-free to run)

| # | Idea | Seen in | Value for core goal | Cost to build | Cost to run | Status |
|---|---|---|---|---|---|---|
| 1 | **Workout ideas list**: 50 to 100 ready-made workouts (push-pull-legs, upper/lower, full body, 5x5, bro split days, one per muscle group), filterable by muscle group, style, time and equipment; tap to copy into today's workout. Shipped as one static JSON file in the exercise catalog on the CDN, so no database rows and no server work. Each card shows the 3D previews. | Boostcamp, Liftosaur, Hevy Explore | High (goal 1) | Medium (writing the workouts is Kate's lane; the screen reuses Saved workouts) | Low (static file on CDN) | NEW. Nearest: GYM-25 sharing, GYM-125/126 loading saved workouts, GYM-180 styles. |
| 2 | **"Surprise me" button** on Pick exercises: picks 4 to 6 exercises from the selected muscle groups, skipping ones done in the last 14 days and favoring ones not done in a while; reshuffle with one tap; lock any you like. Runs on the phone from the cached catalog and local log, no AI call. | workout.lol | High (goal 1) | Low | Zero | NEW. Nearest: GYM-62 swaps one exercise; AI coach GYM-19 does it at a per-call cost. |
| 3 | **"Haven't done in a while" row**: exercises from the whole library (not only favorites) you have done before but not in 30+ days, sorted oldest first. | FitNotes per-exercise history | Medium (goals 1 and 2) | Low | Zero (local query) | Partly COVERED by GYM-143 (favorites only, 7 days); extend it. |
| 4 | **Keep history free**: per-exercise history, the Last session card and the week strip stay on Free; Pro only for charts or extras. Every free competitor here gives full history away. | FitNotes, wger, Liftosaur, Boostcamp | High (goal 2) | Low (remove a lock) | Low | Conflicts with GYM-121 (Last session locked on Free) and GYM-94. Decision for Ryan. |
| 5 | **Export my workouts to CSV** (and import from Strong or Hevy). Lets Ryan keep his own history safe without paying for backups. | FitNotes 2, Liftosaur | Medium (goal 2) | Low | Zero (built on the phone) | NEW as a GYM ticket; waiting as IDEA-09 in research/idea-tickets.md. |
| 6 | **Free weekly recap card** on Home or Stats: workouts this week, weight moved, new records, muscle groups trained, streak. Computed on the phone from the local log. Pairs with the GYM-272 week strip (it could be the line under the strip). | Boostcamp Weekly Report | Medium (goal 2) | Low | Zero | NEW; builds on GYM-272, GYM-10, GYM-203. |
| 7 | **Share a workout as a link that carries the workout in the address** (exercise ids, sets, reps), so no `shared_items` table or save counts are needed. | Liftosaur | Low to medium | Low | Lower than GYM-25.1's table | COVERED by GYM-25; this is a cheaper way to build it. |
| 8 | **Local-first logging without an account** (log on the device, sign in only for friends, leaderboard or backup). Cuts Supabase usage and sign-in friction to near zero for a solo user. | FitNotes, FitNotes 2 | Medium | Medium to high (sign-in flow and sync rules change) | Lowest possible | NEW; touches GYM-97, GYM-102, GYM-18.6. Big decision, flag only. |
| 9 | **One-time "lifetime" unlock** next to or instead of 10 dollars a month. | FitNotes 2, Liftosaur, Hevy | Low (not the core goal) | Low | Lower store and support load | Relates to GYM-94 (pricing still an open question in CLAUDE.md). |

On GYM-272 (week strip): FitNotes 2's calendar with workout counts and a Today button is the same idea at month size; it supports GYM-272's option C (history calendar behind the strip) at no extra running cost.

Not recommended: wger's exercise data (gymbro's own library is far bigger), Liftosaur-style scripting (too hard for most users), OpenLift-style self-hosting (Ryan wants simple, not a server product).
