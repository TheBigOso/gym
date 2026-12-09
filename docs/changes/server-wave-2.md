# Server wave 2: the app talks to the server (integration)

**Ticket:** GYM-221 (server wave 2 integration and validator fixes); Phase 0 is GYM-218. Added by the ticket audit GYM-211 on 2026-12-08. Pull request 835.

Branch `server2-integrate`, from Phase 0 `server2-contracts` (1cd189a). Not pushed. Plan: SERVER2-PLAN.md (written by
the planner on 2026-12-08). The switch stays OFF by default: with `EXPO_PUBLIC_USE_SERVER` empty the app behaves as
before and its bundle holds no Supabase code.

## What is in

All 12 stream branches merged with `--no-ff` in plan order, with no conflicts: server2-db, -deploy, -billing,
-coach-api, -dev-api, -auth-app, -training-app, -stats-app, -profile-app, -social-app, -coach-dev-app, -plan-app.

- Database (s1): 10000 workout settings use flags, 10010 `gymbro_service` login role, 10020 avatars bucket and
  rules, 10030 saved workout exercises removed with `deleted_at`; `push.sh` (sorts 10000 after 9990, which the
  Supabase CLI does not), `test-push.sh`, push order and shapes. s4 10200 coach `client_id`, s5 10300 developer
  panel (`dev_whoami`, ticket `client_id`).
- Rust api: RevenueCat webhook and billing refresh (s3), coach messages (s4), developer tickets, drafts and costs
  (s5), two-step sign in and developer check (s2), Dockerfile for both binaries, `fly.worker.toml`,
  `check-jwks.sh`, CI image builds (s2).
- App: sign in, sign up, email link, forgot password, OAuth buttons and two-step sign in (s6); picks, workout, sets,
  history and stars (s7); stats, saved workouts, workout settings (s8); profile, avatar, progress photos, Delete
  account (s9); social and leaderboard (s10); coach and developer panel (s11); Go Pro, plan facts and ads (s12).
  Each feature has a `server.ts` adapter loaded only in server builds, plus node unit tests against fakes.

## What the integrator changed

- `gate.ts` comment: stores must write `process.env.EXPO_PUBLIC_USE_SERVER === '1' ? require('./server') : null`
  inline. An imported `serverBuild` is not folded across files and leaks supabase-js into a switch-off bundle
  (found by s6). Two stale adapter comments fixed the same way.
- `sync/rules.ts`: `deleted_at` in the `saved_workout_exercises` columns (s1 10030, s8 uses it).
- `server/transport.ts`: pulls of `set_logs`, `session_exercises`, `workout_sessions`, `progress_photos`,
  `body_weight_logs`, `favorites`, `saved_workouts`, `saved_workout_exercises` are filtered to the signed-in
  user id (from the client's own session). Friends may read some of these rows, and they must never land in the
  person's device copy as if they were their own sets. New unit test in `sync.test.ts`.
- `state/session.ts`: exports `subscribeSession`; s7's training sync listens to it instead of a 700 ms poll. The
  account facts from sign in are copied only when they are a fresh read, so a token refresh no longer undoes a
  newer `refreshPlanFacts` (plan, proPeriod, proEndsInDays).
- Training sign in also calls `loadWorkoutSettings(userId)`, so Home shows the saved goal at once.
- Menu Sign out calls `signOut()` from `@/server/auth` (then the stand-in session flag, as before).
- `developer/store.ts` re-exports `twoFactorPath` from `@/server/auth` (no second literal).
- Profile: the world switches and the leaderboard opening sort call `saveLeaderboardPrefs()`; Progress photos post
  and remove go through `postPhotoComparison` and `removePost` in the social store when the server is on.
- Rust: `lib.rs` re-exports `RequireAal2`, `DeveloperRoles`, `developer_roles`; the coach route has its own 60 second
  timeout (every other route keeps 20); the unused Phase 0 `not_ready` helper is gone (clippy). Workspace `time`
  gets the `parsing` feature (RevenueCat dates).
- `contracts.ts`: `rate_limited` (429 from billing refresh).
- `services/.env.example`: API_PUBLIC_URL, ANTHROPIC_API_KEY, GITHUB_TOKEN, GITHUB_REPO, REVENUECAT_WEBHOOK_AUTH,
  REVENUECAT_SECRET_KEY (empty values) plus the optional ones.
- `check-sync.py` step 2 exempts `*.test.ts` (node tests are never bundled).

Checked and left as is:
- s2's http.rs test change (an aal2 token with no database answers 503, never let through): correct.
- s2's `TwoFactorDeveloper` reads `select is_developer, is_owner from public.dev_whoami()`; s5's 10300 returns
  exactly that one row (both false for anyone without a role). They match.
- `gymbro_service` (noinherit, member of authenticated and service_role) can `set role service_role` and
  `set role authenticated` on a db-test.sh database (tried with a temporary password, then removed).
- The PostgREST hints `set_logs!set_logs_session_id_user_id_fkey` and
  `session_exercises!session_exercises_session_id_user_id_fkey` are real constraint names.

## Checks (on the final commit)

| Check | Result |
| --- | --- |
| supabase/scripts/db-test.sh gym_int, 3 runs | 38 passed, 0 failed each run |
| supabase/scripts/test-push.sh | 5 of 5 ok (49 files, 10000 after 9990, second run applies 0) |
| cargo fmt --all --check | clean |
| cargo clippy --locked --workspace --all-targets -D warnings | clean (fresh target dir) |
| cargo test --locked --workspace | 132 passed, 0 failed (database tests on local Postgres) |
| npx tsc --noEmit, npx eslint . --max-warnings 0 | clean |
| check-sync.py 3 --bundle dist (switch-off test export) | 630 checks, 105 unit tests over 3 runs, bundle has no supabase, 0 failed |
| check-auth-server / coach-dev-server / plan-server / profile-server / social-server / stats-server | 28 / 25 / 24 / 25 / 20 / 25 checks, 0 failed |
| scripts/release/release-check.sh | passed (51 files scanned, 0 hits) |
| Switch-ON export (dummy URL and key) | builds; app opens at /sign-in with the Sign in screen, no page errors |

Browser checks, switch-off test export, 1 rep each (checks per size, all 0 failed):

| Script | phone | tablet | desktop |
| --- | --- | --- | --- |
| check-sign-in.py | 105 | 106 | 106 |
| check-home.py | 177 | 182 | 182 |
| check-pick.py | 85 | 85 | 85 |
| check-your-workout.py | 155 | 155 | 155 |
| check-workout.py | 187 | 187 | 187 |
| check-saved-search.py | 124 | 124 | 124 |
| check-stats.py | 193 | 178 | 182 |
| check-workout-settings.py | 88 | 93 | 94 |
| check-profile.py | 272 | 273 | 273 |
| check-social.py | 169 | 167 | 170 |
| check-leaderboard.py | 186 | 185 | 185 |
| check-coach.py | 159 | 161 | 161 |
| check-developer.py | 94 | 94 | 94 |
| check-plan.py | 208 | 194 | 194 |
| check-joining.py | 75 | 80 | 79 |
| check-shell.py | 402 | 396 | 321 |

## Needs Ryan

- Push 10000 to 10300 to gymbro-dev with `supabase/scripts/push.sh` (never `supabase db push`): first
  `DATABASE_URL=... supabase/scripts/push.sh --dry-run`; if the wave 1 versions were never recorded, add
  `--baseline 9120` (see `supabase/scripts/push-order.md`). Then load the catalog seed if not loaded.
- Set the `gymbro_service` password by hand on gymbro-dev; its connection string goes in Fly secrets as DATABASE_URL.
- Supabase dashboard: asymmetric JWT signing keys (ES256), then run `services/scripts/check-jwks.sh`; TOTP MFA on;
  Site URL; redirect URLs `gymbro://sign-in` and `<site>/sign-in`; email confirm on or off; Apple, Google and
  Facebook providers.
- Packages (not installed): react-native-purchases, react-native-google-mobile-ads, expo-image-picker (and
  react-native-url-polyfill before the switch goes on for phones). Hooks and stand-ins are ready.
- Public ids in the app: RevenueCat public keys, AdMob app and unit ids (test builds use Google test ids only).
- Keys at deploy (Fly secrets): ANTHROPIC_API_KEY, GITHUB_TOKEN and GITHUB_REPO, REVENUECAT_WEBHOOK_AUTH,
  REVENUECAT_SECRET_KEY, SUPABASE_SECRET_KEY. RevenueCat project, products and webhook value.
- Fly go-ahead (api and worker, San Jose). Docker images could not be built here (no image pulls); CI builds them.
- Goal keys: app goals without a database key (fat loss, general; database hiit, one_rep_max) send muscle_size
  and log it for now.

## Open questions

- Avatar delete is allowed on any plan (s1 deviation); upload stays Pro only.
- Web billing destination for Keep Pro and Switch plan; invite link domain and an `/invite/<code>` route.
- Coach model: claude-sonnet-5-5 as settled, 30 a day.
- With the server on: My suggestions starts empty (no read path yet); the developer list has no per-person ticket
  count; the leaderboard weight class still uses the stand-in body weight; the coach prompt lists only the first
  400 library ids; the billing refresh rate limit is in memory per machine.
- A cleared coach row now goes to Recently removed; 0.00 ratio with no body weight: prompt to log one?
- Posted photo comparisons are kept on the device list after posting; they are not read back from the feed into
  Progress photos on another device yet.
