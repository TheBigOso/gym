# GYM-151 and friends: Rust worker jobs and outside clients (server stream 6)

Tickets: GYM-151 (stamping), 68.1 (ranks job), 117 (expiry), 200 (notices), 102 (unconfirmed accounts), 201 (removed workouts), 43.3 and 77.3 (developer tickets), 19.1 (coach), 42.3 (RevenueCat webhook).

## What changed
Two crates in `services/crates`, both joining the workspace through `members = ["crates/*"]`.

| Crate | What it holds |
|---|---|
| `gymbro-clients` (`crates/clients`) | Claude client (model id and price from config), the AI coach (`coach::Coach::ask`), GitHub tickets (`github::GitHubClient::create_ticket`, `recent_issues`), RevenueCat webhook parsing and header check (`revenuecat::Event`, `WebhookAuth`), Resend email, Expo push |
| `gymbro-worker` (`crates/worker`) | The `gymbro-worker` binary (tokio-cron-scheduler), the jobs, and `billing::apply_revenuecat_event` for the api's webhook route |

### Jobs (times in UTC; `gymbro-worker list` prints them)
| Job | When | What |
|---|---|---|
| stamp | every 5 minutes | New checked sets: `lift_hold_reasons` decides holds (held_for_review plus a `lift_reviews` row), then `logged_on_pro` from `pro_periods` by `logged_at` (start counts, end does not). Already stamped sets are stamped again when a period changes (refund, failed payment). Sessions are stamped by `started_at`. |
| ranks | every 15 minutes | Stamp, then rebuild `leaderboard_rows` in one transaction: eleven ranges 1d to 5y, per exercise and `all`, weights in lb, held lifts left out and counted in `held_count`, body weight, weight class and birth year copied. A set counts when logged on Pro or its owner is Pro now (GYM-151), so Free-time lifts show again after paying and hide again after a second cancel; nothing is deleted. |
| expire | every minute | Plans with `ends_at` passed go to Free through `service_set_entitlement`, closing the period at `ends_at`. |
| notices | hourly | 30, 14 and 3 day email and push before a cancelled Pro ends. Only points still ahead at cancel time (latest CANCELLATION billing event), only the current point (never an old one late), each claimed in `pro_end_notices` before sending; a failed send gives the claim back. Push follows `notification_prefs`; dead tokens are removed. |
| hashes | hourly | `findable_hashes` in step: SHA-256 hex of the trimmed lower-case sign-in email, and of the profile phone in E.164 (spaces, dashes and brackets removed first). |
| cleanup | daily 10:23 | `purge_removed_saved_workouts()` (90 days after removal; the 30 day restore rule is the training stream's) and email accounts not confirmed within 7 days (no profile). |

### Clients
- Claude: `COACH_MODEL` defaults to `claude-sonnet-5-5` (the newest Sonnet, 2 dollars in and 10 out per million tokens on 2026-12-08, the price the plan used); price in `COACH_PRICE_IN_CENTS_PER_MTOK` and `COACH_PRICE_OUT_CENTS_PER_MTOK`. Retries 429, 500, 503 and 529 twice. Cost is worked out from the real token counts (cache tokens counted as input) and rounded up.
- Coach: `coach_take_message` before each call (30 a day on Pro, none on Free, safe under races), the day from `private.today_for`, a failed call gives its message back, `coach_record_usage` after. Both turns go in `coach_messages`; the coach row keeps its own model, tokens and cost. The prompt carries goal, style, body weight, starred exercises, the last 30 days of sets and the library ids; plan exercises not in `exercises` are dropped.
- GitHub: Approve writes the next GYM number into `frontend-tickets.md` through the contents API with the file's sha (two at once cannot take the same number; the loser retries), then opens the issue "GYM-N: title". Labels: bug, change or needs-approval, plus developer-panel.
- RevenueCat: the Authorization header is compared in constant time with `REVENUECAT_WEBHOOK_AUTH` (32 characters or more). Events are stored in `billing_events` by id (repeats do nothing). Purchase, renewal, uncancel: Pro. Cancel: Pro to the period end. Refund (CUSTOMER_SUPPORT): Free now. Billing issue: Free now with payment_problem, back on the next renewal. Expiry: Free (stale ones ignored). Out of date purchases, TEST, other entitlements and sandbox (when off) are recorded only. An event for a user with no profile yet is kept unprocessed and applied when sent again.
- Keys only from environment variables; `services/crates/worker/.env.example` lists them with empty values. Debug output never prints a key.

## How to test
Local Postgres on localhost:5432 (user claude). Under the shared lock:
```
cd services
CARGO_TARGET_DIR=/home/claude/cargo-target-v6 flock -o /tmp/gym-heavy.lock cargo test -p gymbro-clients -p gymbro-worker
CARGO_TARGET_DIR=/home/claude/cargo-target-v6 flock -o /tmp/gym-heavy.lock cargo clippy -p gymbro-clients -p gymbro-worker --all-targets -- -D warnings
```
Results on 2026-12-08: 39 tests pass (8 unit, 15 client tests with wiremock and recorded answers, 5 coach tests and 11 job tests on the database), clippy clean. The tests rebuild a fixture schema (`crates/worker/tests/fixture/schema.sql`) in databases `gym_v6` and `gym_v6_coach`, one test at a time. No test reaches the network.

Also run once against the real merged migrations 1000 to 4090 (integration tree, database `gym_v6_real`, auth stub plus `email_confirmed_at`): every job ran; with a Pro user and two sets, stamp held the 250 lb set (over_previous_best), ranks wrote 20 rows and `leaderboard()` returned the user's row with held_count 1.

## Tables, columns and functions the code relies on
- auth.users: id, email, email_confirmed_at, created_at
- profiles: id, phone, birth_year, time_zone
- entitlements: user_id, plan, store, will_renew, renews_at, ends_at, payment_problem, updated_at
- pro_periods: user_id, started_at, ended_at
- billing_events: id, user_id, kind, payload, received_at, processed_at
- pro_end_notices: user_id, period_ends_at, days_before, channel
- notification_prefs: user_id, push_enabled, pro_ending; push_tokens: token, user_id
- workout_sessions: id, user_id, status, started_at, deleted_at, logged_on_pro
- session_exercises: session_id, exercise_id, deleted_at
- set_logs: id, user_id, session_id, exercise_id, weight, unit, reps, done, logged_at, logged_on_pro, held_for_review, deleted_at
- favorites: user_id, exercise_id, deleted_at; workout_settings: user_id, goal, style; exercises: id
- saved_workouts via purge_removed_saved_workouts()
- leaderboard_rows (all columns), lift_reviews: set_log_id, user_id, exercise_id, reasons; findable_hashes: user_id, kind, hash
- coach_messages: id, user_id, role, body, suggested_plan, created_at, plus model, tokens_in, tokens_out, cost_cents (not yet in 4080); coach_usage: user_id, day, messages
- Functions: private.is_pro, private.today_for, service_set_entitlement, training_convert, lift_hold_reasons, coach_take_message, coach_record_usage, purge_removed_saved_workouts
- Optional: body_weight_logs(user_id, weight, unit, logged_at), read only when the table exists.

## What is left
- Stream 4: add `model text, tokens_in integer, tokens_out integer, cost_cents numeric(10, 4)` to `coach_messages`.
- `training_done_sets` shows only the caller's sets (it filters on auth.uid()), so the jobs apply its rules directly; keep the two in step.
- The auth stub needs `email_confirmed_at` (real Supabase has it). Deleting from auth.users needs that grant for the service role; the Auth admin API is the other way.
- No body weight table yet: until one exists, ratio, weight class and the body weight jump check are empty.
- The api (stream 5) wires the webhook route, the coach endpoint and the developer panel calls to these functions. A set edited after it was stamped is not checked for holds again.
- Open for Ryan: the coach model. The plan names Sonnet 5; Sonnet 5.5 is newer at the same price, and "bigger" could also mean Opus 5.5 (4 and 20 dollars per million). One setting changes it.
