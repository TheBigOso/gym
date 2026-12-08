# gymbro server plan (planning only)

Revised 2026-12-08 against main at ec4e71e, after Ryan's answers of 2026-12-08. Nothing in the repo or in Supabase was changed to write it. Sources: CLAUDE.md, the 207 tickets in design-source/wire-diagram/data.json, every stand-in store in gymbro/src, the "Stand-ins" and "Not in this stream" parts of docs/changes, and /home/claude/audit/answers/walk-confirmed.md.

## Ryan's answers this plan follows (2026-12-08)
1. Free Supabase development project now in US West; paid Pro production project before real users.
2. RevenueCat for billing. 3. AdMob, non-personalized, on phones; web banners stay placeholders.
4. Rust services from the start in `services/` for everything that must not run in the app; Supabase is the database and sign-in.
5. AI coach uses the bigger Claude model for everything, with a daily cap and the cost of each message shown.
6. Resend for email on the app's domain once the name is chosen. 7. Two-factor left out for now.
8. Add a Delete account ticket. 9. Video form check is out of the first release.

## 1. What exists now

- Supabase: one organization, "TheBigOso's Org" (id knfpvrvjrabgegfsimta), and no projects. So there is no region, no tables, no extensions, no migrations and no advisor findings yet.
- Repo: no `supabase/` folder, no `services/` folder, no Supabase package in gymbro. The web build uses `"output": "server"` (see part 7).
- This cloud container, checked read-only today: Docker runs, but image pulls fail. Docker Hub is refused by the proxy, and public.ecr.aws and ghcr.io (where the Supabase CLI's images come from) cannot be reached. GitHub release downloads return 403, so the Supabase CLI binary and pgTAP cannot be fetched either. What works: crates.io and the npm registry; Rust 1.97 (cargo); PostgreSQL 16 server and psql are installed locally with citext and pg_trgm.
- So the local stack is: plain Postgres 16 in the container plus a small "Supabase shim" (the auth schema, auth.uid(), and the anon, authenticated and service_role roles) to run migrations and row level security tests offline. Fallback for anything the shim cannot prove (Auth emails, Storage, PostgREST): the free dev project, once Ryan approves pushing migrations to it.
- From the Supabase docs: the built-in auth email sender only reaches the org's team and is capped per hour, so Resend (through custom SMTP) is needed before real users. The wait between sign-in, confirm and reset emails is 60 seconds by default and can be changed (GYM-107 wants 20, to confirm in the dashboard). Free projects pause after 7 quiet days and have no downloadable backups.

## 2. Data model

Rules for every table: SQL migrations in `supabase/migrations`, row level security on, `timestamptz` times, ids made on the phone as UUIDs for anything written offline (a retry can never make a second row), `updated_at` and `deleted_at` on synced rows. Weights keep the value and unit as typed, one decimal (numeric 5,1); conversion is for display only (GYM-202). "Own rows" means the signed-in user reads and writes only rows with their own user_id. "Service only" means only the Rust services (service role) write it.

### Accounts and plan
| Table | Key | Row level security in plain words | Replaces |
|---|---|---|---|
| profiles | user_id | Own row, except tag number, picture and Pro fields, which only the service changes. Others see only name#tag and, while the owner is Pro, the picture, through a public view. First and last name, email, phone and birth year never leave the owner. Unique index on lower(profile_name) + tag_number (1 to 9999). | session.profileName, profile/store.ts |
| reserved_names | word | Service only. | auth/rules.ts word list |
| account_roles | user_id | Read own. Developers read the developer names list (GYM-185). Only the owner gives or removes status, through the service; the owner row can never be removed; the owner is set by hand in SQL. | session.isDeveloper, developer/store.ts list |
| entitlements | user_id | Read own. Service only writes: plan, monthly or yearly, where bought, renews, renews_at, ends_at, payment problem. | session.plan, proPeriod, proEndsInDays, plan-store.ts |
| pro_periods, billing_events | id | Service only. Each paid period (start, end) and every raw RevenueCat event, for audit and for stamping sets. | nothing (new) |
| ad_views | user_id + day | Read own, insert own for today (user's time zone). First day free comes from profiles.created_at. | plan-store adShownDay, session.noAdsToday |
| pro_end_notices | user + period end + point + channel | Service only (GYM-200 sends each once). | nothing (new) |
| push_tokens, notification_prefs | user_id + token | Own rows. | profile notices |

### Training (all own rows)
| Table | Notes | Replaces |
|---|---|---|
| workout_settings | Goal, style (six set styles, start Straight sets 4 x 10), standard sets and reps. | workout-settings/store.ts |
| workout_sessions (phone UUID) | Planned, in progress, finished or stopped; day, times, name, private note (GYM-140), share switch, logged_on_pro (service only). | session.workoutInProgress, unfinishedEarlier, pickedExercises, selectedGroups; today-workout.ts; stats notes |
| session_exercises | Order picked, swapped out flag. | today-workout picks, workout/store.ts swappedOut |
| set_logs (phone UUID) | Set number, target and done reps, weight, unit, half set, drop set, checked_at, held_for_review and logged_on_pro (both service only). Index (user_id, exercise_id, created_at). | today-workout sets, home/history.ts, stats/data.ts |
| favorites | Exercise or muscle group stars. | session.starredExercises, starredGroups |
| saved_workouts, saved_workout_exercises | removed_at for Recently removed (30 days, GYM-201); share link lives until removed_at + 90 days; one coach row. | pick/saved/saved-store.ts, profile restoredWorkouts, stats savedAs |
| body_weight_logs | Weigh-ins. | profile weighIns, stats standInBodyWeightKg |
| SQL functions | get_last_session, stats_exercise(range), stats_total(range), records (GYM-203). | stats/data.ts, workout lastTime |

### Catalog (read by everyone signed in, written only by the app team)
exercises (slug id, everyday group, equipment, muscles, model, preview and still paths, length, version), catalog_version, exercise_nicknames, exercise_steps, exercise_sources, exercise_youtube_videos (anyone adds a link as pending and only as themselves; shown after approval, GYM-135). Replaces src/data/exercise-index.json, exercise-groups.json, pick/library.ts and workout/stand-in.ts. Models go to a Storage bucket behind the CDN (GYM-54).

### Social, leaderboard and privacy
| Table | Rule in plain words | Replaces |
|---|---|---|
| friendships | Either person sees the row; only the addressee accepts or declines; declined rows keep a date for the 30 day rule and are hidden from the sender; block hides both ways. | social/store.ts friends, incoming, sent, blocked |
| sharing_settings | Own row, all off by default. Friend reads go through functions that check these switches. | profile friends switches |
| leaderboard_prefs | Own row: world, weight class, ratio, age group (all off), ticked and starred classes, opening sort. | leaderboard/store.ts, profile world |
| contact_matches, findable_hashes | Phone hashes contacts; only matched user ids are stored, never the contact list (GYM-20, GYM-162). | social finders |
| invite_codes | Own row; Make a new code turns the old one off. | social inviteCode, profile qrVersion |
| activity_posts, kudos | Accepted friends only, only the kinds the poster turned on. | social posts, kudos |
| photo_comparison_posts | Two photo ids and pose; no column for What changed. Photos reach friends only by short-lived signed links. | profile posts |
| leaderboard_rows | Service only, refreshed by the ranks job; read through a function that gives a Free caller no rows (GYM-150) and applies the privacy switches and held lifts. | leaderboard/data.ts |

### Photos, quality loop, coach, developer
- progress_photos (own rows) in a private bucket under the user id; delete one, delete all (GYM-207) and account delete remove files. photo_analysis_consent (own row). Replaces profile photos, photoPermission.
- avatars bucket: upload while Pro; shown only while Pro (GYM-94). Replaces profile hasPicture.
- exercise_comments, comment_likes, comment_reports (comments readable by everyone; App team badge set only by the service). Replaces workout/community.ts.
- exercise_feedback (write own, read own, app team reads all) and notifications (own). Replaces profile suggestions.
- coach_messages (own rows, suggested_plan JSONB) and coach_usage (user, day, messages, tokens in and out, cost in cents; service only writes, user reads own). Replaces coach/store.ts and coach/stand-in.ts.
- dev_tickets (developers read; service only writes). Replaces developer/stand-in.ts and store.ts.

## 3. Rust services

- Workspace `services/` (Cargo workspace): `crates/api` (axum HTTP service), `crates/worker` (scheduled jobs), `crates/auth` (token checks), `crates/db` (sqlx Postgres access), `crates/clients` (Claude, GitHub, RevenueCat, Resend, Expo push), `crates/common` (errors, config, money and time helpers). Migrations stay in `supabase/migrations`, not in Rust.
- What runs there: AI coach calls; RevenueCat webhook and entitlements; the ranks and leaderboard job; Pro status of logged sets; developer tickets to GitHub and the Claude ticket draft; account deletion; the Create account warning email (GYM-103) and the growing wait after 5 wrong passwords (through Supabase's password verification auth hook pointing at the service); the 30, 14 and 3 day notices (GYM-200); Pro expiry; removing unconfirmed accounts after 7 days; Recently removed clean-up after 30 days and share links after 90.
- Pro status of logged sets: the worker stamps each set's logged_on_pro by comparing its checked_at to pro_periods, so a set logged offline and synced days later is still judged by when it was lifted (GYM-151).
- How it checks the app's sign-in: the app sends its Supabase access token as `Authorization: Bearer`. The service turns on asymmetric JWT signing keys in the project and verifies each token against the project's public keys at `/auth/v1/.well-known/jwks.json` (cached no longer than 10 minutes), checking signature, issuer, audience `authenticated` and expiry, then takes the user id from `sub`. No shared JWT secret is used. Webhooks are checked instead by RevenueCat's configured authorization header (constant-time compare); the auth hook by Supabase's hook signature.
- Database access: sqlx over the Supabase connection pooler with a dedicated `gymbro_service` role, not the postgres superuser. Work done for a user runs inside a transaction that sets the role to authenticated and the user's claims, so row level security still applies; only jobs and webhooks use the service role.
- Hosting (decision 1 in part 10): recommended Fly.io in San Jose (sjc), next to a US West Supabase project: one small api machine and one small worker machine, roughly 5 to 15 dollars a month at low traffic. Secrets in Fly secrets.

## 4. Sign in, accounts and developer status

- Methods (GYM-03, GYM-97, GYM-102 to GYM-110): email and password (12 characters, a letter, a number, a symbol; the server repeats the check), emailed sign-in link that makes the account when opened, Apple, Google and Facebook through Supabase Auth OAuth with PKCE, matching emails linked. Confirm email on; links last 1 hour, 20 seconds between emails, open the app when installed and the browser when not; one message for wrong email or password; 5 wrong tries then a wait from 1 to 15 minutes, never a full lock; Forgot password signs out other devices. Email goes through Resend once the domain exists.
- First login: the profile name step creates the profiles row; the service gives the number.
- Developer status: account_roles, checked by the service on every developer endpoint (GYM-43.1, GYM-77.1, 77.8, 77.9). The panel route renders nothing unless the service confirms.
- Two-factor: left out for now (Ryan, 2026-12-08). This conflicts with the CLAUDE.md guardrail "Admin accounts must use two-factor authentication". Ryan must confirm, then CLAUDE.md is changed to say "two-factor comes after the first release, including for admin accounts", or keep the rule for admins only.
- Delete account (new ticket, proposed GYM-208): a Delete account button in Profile settings that asks first and cannot be undone; the service deletes progress photos and avatars from Storage, removes every row of the user, takes down posts, frees name#tag at once (GYM-197), cancels nothing in the store but tells the person to cancel there, and signs out every device. Check task: delete 10 test accounts on phone, tablet and web and confirm nothing of theirs is left in any table or bucket.

## 5. Syncing the app's stores

- Today every store is in memory and resets on reload. Step one is a local database on the device (expo-sqlite; on the web its web build or IndexedDB) with the same shapes as the server tables. Screens keep reading local data.
- Writes go to the local table and an outbox in one step. A sync worker sends the outbox in order when there is a connection, on coming to the front and on a timer, with waits of 2, 4, 8 seconds up to 5 minutes, never giving up. Each write is an upsert by the phone-made id, so retries never duplicate (GYM-18.6, 08.3, 63.3, 89.5, 92.3, GYM-194 retry).
- Conflicts: sets, comments, weigh-ins and photos are add-only. Settings, picks, saved workouts and the workout in progress use last write wins per row by change time, deletes as tombstones. Server facts (plan, developer status, logged_on_pro, held lifts, ranks, ad record) are read only for the app and always win.
- Pulls: on launch and coming to the front, rows changed since the last pull, plus the catalog version check (GYM-18.3). No offline video downloads in the first build (GYM-124).
- Online only: sign in, purchases, restore, ranks, friend search, coach (draft kept), tickets, account delete.

## 6. Payments and ads

- RevenueCat sells Pro monthly (10 dollars) and yearly (100 dollars) through the App Store and Google Play, and on the web through RevenueCat Web Billing (Stripe underneath). The app never trusts its own receipt: RevenueCat calls the Rust webhook, which updates entitlements and pro_periods (GYM-42.3, GYM-117). Restore purchases asks RevenueCat and then reads the server (GYM-114). Manage subscription and Switch plan open the store where it was bought (GYM-115, GYM-116). Cancel runs to the period end; a failed payment turns Pro off at once and back on when paid (GYM-117).
- Tickets: GYM-42.2 to 42.4, 74.1, 75.1, 94.2, 94.5, 114 to 117, 151, 197, 199, 200.
- Ads: AdMob on phones, non-personalized by default (so the iPhone tracking question can be skipped unless personalized ads are added later); the once-a-day video ad recorded per account and day (GYM-74.1), none on the first day (GYM-111), banners in three spots; web banners stay placeholders. AdMob needs a development build, not Expo Go.

## 7. AI coach and photos

- AI coach (GYM-19, 78, 79, 133, 177, 178, 196): the api service calls the Claude API with the key in server secrets, reads the user's data on the server, answers in text only (GYM-179), suggests library exercises only, adds the pain and not-medical-advice lines. Model: the bigger model for everything, Claude Sonnet 5 at the list price noted on 2026-12-05 (2 dollars per million tokens in, 10 out; check before launch). Cost per message: about 3,000 tokens of the user's data in and 300 out is about 0.9 cents. Each reply's real token counts and cost are saved in coach_usage and shown in the Developer panel, and per day per user. Daily cap: recommended 30 messages a day on Pro, a worst case of about 27 cents per user per day.
- Talk: speech to text on the device; no audio reaches our servers. Video form check: out of the first release; the stand-in stays hidden in production builds.
- Photo comparison: Ryan's rule stands (no training, kept 30 days at most for abuse checks) and the service is picked after the app is built. Photo storage and consent are built earlier.

## 8. Security and release gates

- Secrets never in the app: only the Supabase URL and publishable key ship. The service key, Claude key, GitHub token, RevenueCat secrets, Resend key and webhook secrets live in Fly secrets (and Supabase settings where Supabase needs them). The release check scans every bundle (web client, web server, iPhone, Android) for key patterns and fails on a hit (GYM-43).
- GYM-93.3 server bundle test code: a production web export still carries the test-only sign-in box in dist/server render.js behind a runtime check. Fix: a build-time constant so the code is removed from every bundle (or a static web export), then the release check searches dist/client, dist/server and the native bundles for test strings and test ids (sign-in test box, ad Skip, stand-in switches, `?plan=` style address overrides) and fails the release if any remain.
- GYM-80: the release step refuses tickets whose check task is not closed and validated, writes docs/reviews/release-date.md, then the production recheck. Every row level security rule has a test (user A cannot read B's sets, photos or suggestions; comments are public); every Rust endpoint has tests, including a forged or expired token being refused.
- Before launch: advisors clean, Resend sender, MFA on the Supabase and Fly accounts, backups (Pro plan), Facebook review for user_friends, Google verification for contacts, Apple universal links.

## 9. Build order

Each stream owns its folders; migration numbers are split by range so streams never collide. Every stream ends with its check task (GYM-80).

### Wave 1: start now, no outside accounts, nothing hosted, no cost
All streams agree a shared shape file on day one: `supabase/SHAPES.md` (owned by stream 1, read by all). Database streams test on the local Postgres 16: `supabase/scripts/db-test.sh <database>` makes a fresh database, loads the auth stand-in `supabase/tests/auth-stub.sql` (`select test_as('<uuid>')` acts as a signed-in user), applies every `supabase/migrations/<number>_<what>.sql` in order, loads the catalog seed, then runs every `supabase/tests/<number>_<what>.test.sql` (a test fails by raising an exception). Outside services are mocked. Migration ranges: 1000 accounts, 2000 training, 3000 catalog, 4000 social and quality, 9000 integrator joins. The order for a real project is in `supabase/scripts/push-order.md`.

| Stream | Tickets | Owns | First deliverable | Packages to install |
|---|---|---|---|---|
| 1 Local stack and accounts schema | GYM-01.1, 01.5, 11.6, 38.3, 43.1, 77.1, 42.2, 75.1, 74.1, 94.2 | supabase/config.toml, migrations 1000 to 1999, tests 1xxx_*.test.sql, SHAPES.md | Migrations 1000 to 1090 (profiles, reserved_names, account_roles, entitlements, pro_periods, ad_views, workout_settings) with row level security tests passing on local Postgres | Supabase CLI as a repo-root npm dev dependency (`supabase`; its binary comes from GitHub releases, blocked here, so the local test path must work without it); pgTAP if it can be fetched, else a small SQL assert helper (no install) |
| 2 Training schema | GYM-01.2, 01.6, 08.2, 44.1, 55.3, 83.1, 89.4, 192, 201, 10.1, 33.1, 33.5, 61.1, 65.2, 203 | migrations 2000 to 2999, tests 2xxx_*.test.sql | Sessions, exercises, set_logs, saved workouts, get_last_session, with tests | none |
| 3 Catalog | GYM-01.7, 18.1, 54.3, 13.1, 70.1, 96.2, 40.1, 135 | migrations 3000 to 3999, tests 3xxx_*.test.sql, supabase/scripts/catalog/ | exercises table, catalog version function, nicknames search, seed script from src/exercises (dry run, prints counts) | none (Python standard library) |
| 4 Social and quality schema | GYM-01.4, 20.1, 20.4, 46.1, 21.3, 21.4, 68.1, 71.1, 15.1, 15.3, 16.1, 16.4, 63.2, 136, 171, 175, 205, 207 | migrations 4000 to 4999, tests 4xxx_*.test.sql | friendships, sharing_settings, contact match function, comments with tests proving hidden data never leaves | none |
| 5 Rust core and auth | GYM-100 (services layout), part of GYM-42.3, account delete (GYM-208) | services/Cargo.toml, crates/common, crates/auth, crates/db, crates/api | Workspace builds; api has /health and /v1/me; auth verifies ES256 tokens from a test key set and refuses forged, expired and wrong-issuer tokens; Dockerfile and fly.toml drafted, not deployed | Rust crates: axum, tokio, tower, tower-http, serde, serde_json, sqlx (postgres, runtime-tokio, tls-rustls, uuid, time), jsonwebtoken, reqwest (rustls), uuid, time, thiserror, anyhow, tracing, tracing-subscriber, subtle; for tests: wiremock |
| 6 Rust jobs and outside clients | GYM-151 stamping, 68.1 ranks job, 117 expiry, 200 notices, 102 cleanup, 201 clean-up, 43.3 and 77.3 tickets, 19.1 coach, 42.3 webhook | crates/worker, crates/clients | Worker with tested jobs against local Postgres (stamp logged_on_pro from pro_periods, refresh leaderboard_rows, expire Pro); clients for Claude, GitHub, RevenueCat webhook parsing and Resend, all tested with recorded fixtures | Same crates as stream 5, plus tokio-cron-scheduler |
| 7 App data layer and sync | GYM-18.6, 08.3, 44.2, 89.5, 92.3, 63.3 | gymbro/src/server/, gymbro/src/sync/ | Local database and outbox behind a switch (stand-ins stay the default), with retry and no-duplicate tests on web | @supabase/supabase-js, expo-sqlite, @react-native-community/netinfo, @react-native-async-storage/async-storage (session storage). `npx expo install` failed in this container before; use npm install at the versions Expo 58 expects |
| 8 Release gates and CI | GYM-80.1, 80.2, 93.3, 82.3, 22.4 | scripts/release/, .github/workflows/ | Release check that fails on test code or secrets in any bundle (and proves the current render.js leak is caught); CI running lint, tsc, cargo test and the database tests | none locally; CI uses GitHub Actions for Rust and Postgres |
| Integrator (database) | joins streams 1 to 4 | migrations 9000 to 9999, tests 9xxx_*.test.sql, supabase/scripts/db-test.sh, supabase/scripts/push-order.md | Training tables in Delete account, foreign keys to exercises and set_logs, friend reads, friend search, combined tests | none |

Links between wave 1 streams: 2 and 4 need only the profiles key from 1 (day one). 6 needs the workspace from 5 (day one) and the tables from 1 and 2 for job tests. 7 needs the shapes file.

### Wave 2: needs the dev project created and migrations pushed (Ryan approves), Fly account, Apple, Google and Meta developer accounts
Real sign in (GYM-97.1, 97.2, 102 to 110, 03.2, 03.3, 03.7, 94.5, 66.5, 167); connect screens to the server, one stream each for training, profile and photo storage (GYM-11.3, 11.4, 12.2), social (GYM-157 to 164, 204), leaderboard (GYM-148, 191); developer panel live (GYM-77.2 to 77.9); catalog upload to Storage with 20 helpers (GYM-54.2, 18.2) and catalog reads (GYM-18.3); deploy the services to Fly.

### Wave 3: needs RevenueCat, AdMob, Claude and Resend accounts and the app domain
Billing live (GYM-42.4, 114 to 117, 199, 200); ads (GYM-42.5, 42.6, 74.2); AI coach live with cap and cost display (GYM-19.2, 79.2, 78.2); daily feedback report (GYM-17); Delete account on the screen (GYM-208).

### Wave 4: last
Photo AI (GYM-12.4), then the GYM-77 and GYM-80 production checks; the Pro production project before real users. Video form check (GYM-47) after the first release.

## 10. Decisions still open for Ryan
1. Where the Rust services run. Recommended: Fly.io in San Jose, about 5 to 15 dollars a month.
2. The coach daily cap. Recommended: 30 messages a day on Pro (worst case about 27 cents per user per day).
3. Two-factor and CLAUDE.md. Recommended: change the CLAUDE.md guardrail to "two-factor comes after the first release, including admin accounts", since the admin view runs through the server's developer check.
4. Approve the Delete account ticket text above as GYM-208.
5. Approve installing the wave 1 packages listed above (npm in gymbro and at the repo root; crates in services/).
6. Approve creating the free dev project and pushing migrations to it, needed when the local shim is not enough (Auth emails, Storage, the real API).
7. App name, which decides the domain for Resend and the sign-in links (still open from CLAUDE.md).
