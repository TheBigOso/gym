# Server wave 2, stream s2: deploy prep (no deploy)

**Ticket:** GYM-219 (deploy prep for the Rust services, no deploy), added by the ticket audit GYM-211 on 2026-12-08. Pull request 835.

Branch server2-deploy. Nothing was deployed, pushed or written to Supabase.

## What changed

- Two-step sign in guards (services/crates/api/src/extract.rs):
  - `RequireAal2`: a valid token whose `aal` claim is exactly `aal2`, else 403 `needs_two_factor`. A token without `aal` counts as aal1.
  - `TwoFactorDeveloper`: `RequireAal2` first (no database call for aal1), then `public.dev_whoami()` as the user through `begin_as_user` (read only, rolled back). `is_developer` true lets the request through; false, null or no row is 403 `not_developer`. Function missing (before 10300) is 501, database down is 503. The owner passes only if `dev_whoami` says `is_developer`.
  - Contract for stream s5 (migration 10300): `public.dev_whoami() returns table (is_developer boolean, is_owner boolean)`, security definer, answers for `auth.uid()` only, execute for authenticated only (revoked from public and anon).
- Auth (services/crates/auth): a JWKS with no ES256 or RS256 key (for example only an `oct` shared secret key) is now `KeysUnavailable` (503) with an error log that says to turn on asymmetric JWT signing keys, instead of a silent "unknown key" 401. The empty set is cached, so Supabase is asked again at most every 30 seconds.
- main.rs builds the Phase 0 AppState clients from the environment: Claude (and the coach from the same client), GitHub, RevenueCat webhook auth, RevenueCat REST, billing settings. A missing setting logs one warning and leaves the client out (its routes answer 503 `not_configured`); a bad one logs an error and does the same. Values are never logged.
- Config: optional `API_PUBLIC_URL` (https, or http for localhost only).
- services/Dockerfile: build argument `BIN=gymbro-api|gymbro-worker` (anything else stops the build); the binary is copied to `/usr/local/bin/service`, run as user gymbro. New services/.dockerignore (no target, no .env files, no keys).
- services/fly.toml: `[build.args] BIN = "gymbro-api"`, coach model, billing defaults, `API_PUBLIC_URL`. New services/fly.worker.toml: app gymbro-worker, sjc, no http_service, SIGINT stop (the worker stops on Ctrl+C), restart always, one machine (`fly scale count 1`).
- New services/scripts/check-jwks.sh SUPABASE_URL: passes only when the project's JWKS has an EC P-256 (ES256) or RSA (RS256) key with a kid; otherwise fails with what to change. New scripts/test-check-jwks.sh self-test (11 cases, fresh openssl keys, file:// addresses).
- .github/workflows/server-ci.yml: new `images` job, docker build of both binaries (matrix), no login, no push; checks the image runs as gymbro. The rust job also runs the JWKS script self-test.
- services/README.md: crates, checks, guards, every setting, images, and the deploy steps for when Ryan says go.

## How to test

From services (heavy steps under `flock -o /tmp/gym-heavy.lock`):

```
cargo fmt --all --check
cargo clippy --locked --all-targets -- -D warnings
cargo test --locked --workspace
bash scripts/test-check-jwks.sh
```

New tests: crates/api/tests/two_factor.rs (6: aal1, missing aal and "AAL2" refused before any database call; aal2 with no database 503; /health with no outside keys and every missing client 503 `not_configured`; aal2 developer passes, the same developer at aal1, a non-developer, the owner without the developer flag and an account with no row all refused; the check follows the verified `sub` only; missing dev_whoami 501), using a test-only stand-in of `public.dev_whoami()`. crates/auth/tests/verify.rs: only an `oct` key gives KeysUnavailable with the clear message and one fetch for 5 requests. crates/common config: API_PUBLIC_URL. api main.rs: missing or bad settings leave a client out.

## What is left

- Docker cannot run here (no daemon), so the image builds are left to CI.
- check-jwks.sh against gymbro-dev could not be run from this machine (the proxy answered 403). Ryan: turn on asymmetric JWT signing keys on gymbro-dev, then run it.
- crates/api/tests/http.rs (Phase 0 file): the wave 2 route test now expects 503 for aal2 with no database, since aal2 goes on to the developer check.
- Wanted in files this stream does not own: `pub use extract::RequireAal2` (and `DeveloperRoles`, `developer_roles`) in api lib.rs; `API_PUBLIC_URL`, `ANTHROPIC_API_KEY`, `GITHUB_TOKEN`, `GITHUB_REPO`, `REVENUECAT_WEBHOOK_AUTH`, `REVENUECAT_SECRET_KEY` lines in services/.env.example.
- The first Fly deploy, Fly secrets and the gymbro_service password wait for Ryan.
