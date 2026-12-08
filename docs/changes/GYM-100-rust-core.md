# GYM-100 services layout, part of GYM-42.3, GYM-208: the Rust core (api, token checks, database access)

**Tickets:** GYM-100 (services layout), part of GYM-42.3 (the server checks who is calling), GYM-208 (Delete account, the server side) · **Stream:** server wave 1, stream 5 "Rust core and auth" · **Branch:** `server1-rust-core`
**Date:** 2026-12-08

## What changed
The Rust workspace in `services/` now has four crates and builds:

| Crate | What it does |
|---|---|
| `crates/common` (gymbro-common) | Settings read from environment variables (`Config`), and the one error type (`AppError`) with a fixed HTTP status and a short public message. The database address is never printed. |
| `crates/auth` (gymbro-auth) | Checks the Supabase access token the app sends as `Authorization: Bearer <token>`. |
| `crates/db` (gymbro-db) | sqlx Postgres pool, and `begin_as_user`, a transaction that acts as the signed-in user so row level security applies. `delete_account` calls the database function. |
| `crates/api` (gymbro-api) | The axum HTTP service: `GET /health`, `GET /v1/me`, `DELETE /v1/account`. |

Also added: `services/Dockerfile` and `services/fly.toml` (drafts, not deployed; app in San Jose, region `sjc`), `services/.env.example` (every setting, all empty), and shared crate versions in `[workspace.dependencies]` of `services/Cargo.toml` (stream 6 uses the same list).

### How a token is checked
1. The header must be `Bearer <token>`; anything else is a 401.
2. The token's algorithm must be ES256 (new Supabase projects) or RS256 (older ones). HS256 (the old shared secret style, including the anon key) and `none` are always refused.
3. The token must name a key id (`kid`) that the project publishes at `<SUPABASE_URL>/auth/v1/.well-known/jwks.json`, and the token's algorithm must match that key. A token naming an ES256 key but signed RS256 is refused.
4. The signature, issuer (`<SUPABASE_URL>/auth/v1`), audience (`authenticated`), expiry and not-before are checked with a 30 second allowance for clock difference (60 at most, whatever the setting). A token issued in the future beyond the allowance is refused. `exp`, `iss`, `aud` and `sub` must be present.
5. The role must be `authenticated` and `sub` must be a user id.
6. Keys are kept for at most 10 minutes. A token naming a key we do not have makes the service fetch again (so key rotation works), but no more than once every 30 seconds, so made up key ids cannot flood Supabase. If the keys cannot be fetched and the cached ones are older than 10 minutes, the answer is 503 "busy", never a silent pass.
7. The caller only ever sees "Sign in again to continue." The real reason goes to the logs.

### How the database keeps users apart
The service connects as its own role (`gymbro_service`). For work done for a user, `begin_as_user` starts a transaction, sets `request.jwt.claims` (and `request.jwt.claim.sub`) to the verified token claims with `set_config(..., true)`, and runs `set local role authenticated`. That is what Supabase's own API does, so `auth.uid()` returns the caller and every row level security rule applies. The role is always `authenticated` whatever the token's `role` claim says. Both settings end with the transaction, so a pooled connection never carries one user into the next request (tested).

### Delete account (GYM-208), server side
`DELETE /v1/account` with the body `{"confirm": true}`:
- needs a valid token (401 without one) and the confirm flag (400 without it), so a stray call can never delete an account;
- runs `select public.delete_account()` inside `begin_as_user`, so it can only ever act on the caller;
- answers `{"deleted": true}`, or 501 "This is not ready yet." while the function does not exist (Postgres code 42883), or 403 if the database refuses (42501).

`public.delete_account()` is stream 1's (accounts) to write. This stream assumes: no arguments, works on `auth.uid()`, `security definer` with `set search_path = ''`, execute granted to `authenticated` only, and it deletes the `auth.users` row (which in Supabase also ends every session, so every device is signed out) and every row of the user (cascades or explicit deletes), takes down posts and frees name#tag at once (GYM-197). The tests use a small stand-in shaped this way.

Validation fix: the endpoint now does the whole delete in one transaction: `public.delete_account()` as the user (rows), then the login (`delete from auth.users` with the service's own login, which ends every session), then the reported Storage files through the Storage API with `SUPABASE_SECRET_KEY`, then commit. If Storage fails or the key is missing while files exist, nothing is committed and the answer is 503. The owner account gets 403 (hint `owner_protected`). Still to do for GYM-208: the Delete account button on Profile that asks twice, and the "cancel your subscription in the store" message.

## How to test
Needs the local PostgreSQL 16 (user claude, password claude) and the `openssl` command (it makes throwaway test keys in memory; no real key is used or stored).

```
cd services
export CARGO_TARGET_DIR=/home/claude/cargo-target-v5
flock -o /tmp/gym-heavy.lock cargo build --workspace
flock -o /tmp/gym-heavy.lock cargo test --workspace
flock -o /tmp/gym-heavy.lock cargo clippy --workspace --all-targets -- -D warnings
```

Results on 2026-12-08: build ok; 39 tests passed, 0 failed (common 6, auth 1 + 19, db 5, api 8); clippy clean with `-D warnings`.

The tests make their own databases named `gym_v5_db_*` and `gym_v5_api_*`. Set `GYMBRO_SKIP_DB_TESTS=1` to skip the database tests where no Postgres runs.

What the tests prove:
- Good ES256 and RS256 tokens pass; refused: a token signed by another key with the same key id (forged), a tampered body, `alg: none`, HS256 signed with the public key, a key id that is not published or is empty, an RS256 token naming an ES256 key, expired (beyond the allowance; within it passes), no `exp`, issued in the future, not yet valid, wrong or missing issuer, wrong or missing audience, role other than `authenticated`, `sub` not a user id, and garbage.
- Keys are fetched once and reused; made up key ids do not cause extra fetches; a rotated key is picked up; keys are not trusted past the cache time; odd entries in the key set are skipped.
- In the database, a user transaction sees only that user's rows, cannot read, change, delete or add rows in another user's name, cannot raise its rights with `role: service_role`, and leaves no identity on the pooled connection afterwards.
- Over HTTP: `/health` answers with no token and no database; `/v1/me` returns the user; missing, forged, expired, wrong issuer and wrong audience tokens get 401 with `WWW-Authenticate`; unreachable keys give 503; CORS allows only the listed web address; Delete account needs the token and the confirm flag, gives 501 before the function exists, and afterwards deletes only the caller's data while a forged token naming another user is refused.

Run it by hand: `SUPABASE_URL=https://<ref>.supabase.co DATABASE_URL=... cargo run -p gymbro-api`, then `curl localhost:8080/health`.

## What is left
- Supabase dev project: check that asymmetric JWT signing keys (ES256) are on, so the JWKS has a key (the dev project's JWKS address could not be reached from this workspace to check). If the project still signs with the legacy shared secret (HS256), every token is refused until the setting is changed in the dashboard (JWT signing keys).
- Database role: a migration (accounts range or the integrator's 9000 range) must create the `gymbro_service` login role and `grant authenticated to gymbro_service`, or `set local role authenticated` fails. Its password goes into Fly secrets only.
- First deploy to Fly.io (`fly launch --no-deploy`, `fly secrets set`, `fly deploy`) waits for Ryan's go ahead. The Docker image was not built here (Docker Hub cannot be reached from this workspace).
- A `.dockerignore` in `services/` (not owned by this stream) would keep local build output out of the image context.
- `/v1/me` returns what the token says; profile details (name#tag, plan, developer status) join once stream 1's tables land.
- Open question for Ryan: should Delete account also need a recent sign-in (for example within the last 10 minutes), so a phone left unlocked cannot delete the account? Today it needs a valid token and the double ask in the app.
