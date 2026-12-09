# Server wave 1: everything joined (integrator)

**Ticket:** GYM-217 (server wave 1 full join), with GYM-214 for migrations 9100 to 9120; the streams joined here are GYM-215, GYM-216, GYM-18.6 and GYM-93.3. Added by the ticket audit GYM-211 on 2026-12-08. Pull request 834.

Branch `server1-integrate`. The database streams were joined and pushed to the dev project earlier (see `server-wave-1-database.md`). This step joins the other four streams on top, adds three migrations the services need, and runs every check. Nothing new was pushed to Supabase.

## What is in
| Stream | What it brings | Change doc |
|---|---|---|
| 5, Rust core | `services/crates/common`, `auth` (Supabase token checks against JWKS), `db` (row level security transactions as the signed-in user), `api` (`/health`, `/v1/me`, `DELETE /v1/account`); Dockerfile and `fly.toml` drafts for San Jose (not deployed) | `GYM-100-rust-core.md` |
| 6, Rust jobs | `services/crates/clients` (Claude for the AI coach, GitHub tickets, RevenueCat webhook parsing, Resend, Expo push) and `services/crates/worker` (stamp, ranks, expire, notices, hashes, cleanup on a schedule) | `GYM-151-rust-jobs.md` |
| 7, app sync | `gymbro/src/sync` and `gymbro/src/server`: local store, outbox, retries, Supabase client, all behind the off-by-default switch `EXPO_PUBLIC_USE_SERVER` | `GYM-18-app-sync.md` |
| 8, release gates | `scripts/release/` bundle scan for test code and secrets, `.github/workflows/server-ci.yml` | `GYM-93-release-gates.md` |

Joining work:
- `services/Cargo.toml`: one `[workspace.dependencies]` list for all six crates (stream 5's list plus `tokio-cron-scheduler` 0.15, reqwest `query`, sqlx `json` and `macros`, time `formatting` and `macros`, tokio `sync`). Stream 6's crates now take every version from it. `services/Cargo.lock` regenerated and committed; `cargo fmt` run on the jobs crates so the CI format check passes.
- App sync matched to the real schema: `TABLES` and a new `SHAPES` list in `gymbro/src/sync/rules.ts` (each table's key, the columns the app is granted, the time column pulls page by), real column names in `domain.ts`. Today's picks are the person's `planned` row in `workout_sessions` with the exercises in `session_exercises`; every set row is a `set_logs` row; comments go to `exercise_comments`, suggestions to `exercise_feedback`, likes to `comment_likes` keyed by the comment. `gymbro/.env` is git ignored. This worktree's `gymbro/node_modules` is a private copy of stream 7's.
- GYM-93.3 fix applied (`gymbro/babel.config.js`, `gymbro/build-tools/inline-test-flag.js`, StandInSwitches loaded by `require`), so release bundles carry no test code. `continue-on-error` removed from the release check job; clippy and test in CI run `--locked`.
- New migrations, each with a test:
  - `9100_fix_exercises_no_delete_search_path.sql`: pins `search_path` on `public.exercises_no_delete` (security advisor warning). Test 9120 also checks that no function in public or private is left without a fixed search_path.
  - `9110_coach_message_usage.sql`: `coach_messages.model`, `tokens_in`, `tokens_out`, `cost_cents numeric(10, 4)`, written by the service only. Test 9130.
  - `9120_body_weight_logs.sql`: `body_weight_logs(id, user_id, weight, unit, logged_at)`, row level security (own rows; friends only with the Body weight sharing switch on), registered in `private.account_data` for Delete account. Test 9140.
  - `supabase/tests/auth-stub.sql`: `auth.users.email_confirmed_at`.
- `supabase/SHAPES.md` lists `body_weight_logs`; `supabase/scripts/push-order.md` lists the three new files and how to push them to the dev project.

## How to test (results on 2026-12-08)
- `supabase/scripts/db-test.sh gym_vi`, 3 times: `migrations ok, tests passed 32, failed 0` each time.
- `cd services; CARGO_TARGET_DIR=... flock -o /tmp/gym-heavy.lock cargo test --locked --workspace`: 78 passed, 0 failed. `cargo clippy --locked --all-targets -- -D warnings` clean, `cargo fmt --all --check` clean.
- Worker smoke on the database built by db-test.sh: every job ran once (`gymbro-worker once <job>`); stamp found 18 new sets and held 5, ranks wrote 44 rows, hashes added 22. With a weigh-in of 90 kg in `body_weight_logs`, ranks copied 198.4 lb and weight class 200.
- `gymbro`: `python3 scripts/check-sync.py 3` (620 checks, 84 unit test passes), `npx tsc --noEmit` clean, `npx eslint . --max-warnings 0` clean.
- Fresh test export served on port 8160: check-home 177, check-pick 85, check-shell 402, check-joining 59 checks at phone size, 0 fails.
- `scripts/release/release-check.sh`: 51 files scanned, 0 hits. `scripts/release/test-scan.sh`: 17 passed.

## What is left
- API routes in `services/crates/api`: the RevenueCat webhook (`billing::apply_revenuecat_event` and `WebhookAuth` are ready in the worker and clients crates), the AI coach endpoint (`coach::Coach::ask`), and the developer panel calls (ticket drafts and Approve through the GitHub client, coach cost from `coach_usage`).
- Fly.io deploy (San Jose): `fly launch --no-deploy`, secrets, first deploy, after Ryan's go ahead. Also needed first: a migration that makes the `gymbro_service` login role with `grant authenticated to gymbro_service`, a check that the dev project signs tokens with asymmetric keys (JWKS), and a `services/.dockerignore`.
- Storage: the `avatars` bucket and its file rules (`set_avatar` already checks the path).
- App screens wired to the server: the screens still use their stand-in stores; turning the switch on needs each screen to call `getSync()` and the domain calls. A set row needs its exercise in `session_exercises` first.
- "Use last time" and "Use standard" (GYM-89.5) have no columns in `workout_settings`, so they stay on the phone until a migration adds them.
- Push 9100, 9110 and 9120 to the dev project (they sort before the applied 9990, so `supabase db push --include-all` or psql, see `push-order.md`).
- Release gates: run `release-check.sh --native` before the first store build; the rest of GYM-80.1 waits for the ticket data source.
