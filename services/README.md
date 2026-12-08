# gymbro server services (Rust)

Rust from the start (Ryan, 2026-12-08), hosted on Fly.io in San Jose. Supabase stays the database and sign in. Every crate lives in `crates/` and joins the workspace on its own. See docs/plans/server-plan.md.

Nothing here is deployed yet. The first deploy waits for Ryan's go-ahead.

## Crates

- `api` (binary `gymbro-api`): the HTTP api (axum). Routes are listed at the top of `crates/api/src/lib.rs`.
- `worker` (binary `gymbro-worker`): the scheduled jobs. `gymbro-worker list` shows them.
- `auth`: checks Supabase access tokens against the project's public signing keys (ES256 or RS256 only).
- `db`: the Postgres pool and `begin_as_user` (acts as the signed-in user, so row level security applies).
- `clients`: Claude, the coach, GitHub, RevenueCat, Resend, Expo push.
- `common`: settings (`Config`) and the one error type (`AppError`).

## Checks

Run from this folder (on the shared build machine, under `flock -o /tmp/gym-heavy.lock`):

```
cargo fmt --all --check
cargo clippy --locked --all-targets -- -D warnings
cargo test --locked --workspace        # needs local Postgres 16 and openssl; GYMBRO_SKIP_DB_TESTS=1 skips the database tests
bash scripts/test-check-jwks.sh        # self-test of the JWKS check
```

CI (`.github/workflows/server-ci.yml`) runs the same, plus a `docker build` of both images (never pushed).

## Who may call what

- Every `/v1` route except the RevenueCat webhook needs `Authorization: Bearer <Supabase access token>`.
- Owner and developers must use two-factor (Ryan, 2026-12-08). Guards in `crates/api/src/extract.rs`:
  - `AuthUser`: a valid token, else 401.
  - `RequireAal2`: plus the token's `aal` claim is `aal2`, else 403 `needs_two_factor`.
  - `TwoFactorDeveloper` (every `/v1/dev` route): plus the account is a developer, else 403 `not_developer`. The check runs as the user and calls `public.dev_whoami()`, which returns `(is_developer boolean, is_owner boolean)` for `auth.uid()` (migration 10300, stream s5). Until that function exists the developer routes answer 501, and with no database they answer 503; nobody is let through by mistake.

## Settings

Read from environment variables only. In production they are Fly secrets (`fly secrets set NAME=value`), never files. `.env.example` and `crates/worker/.env.example` list them with empty values.

Required by the api: `SUPABASE_URL`, `DATABASE_URL` (the `gymbro_service` role; session pooler or direct address with `?sslmode=require`).

Optional for the api (each missing one is logged once at start; only the routes that need it answer 503 `not_configured`, and `/health` and everything else keep working):

| Setting | Used for |
| --- | --- |
| `SUPABASE_SECRET_KEY` | deleting a deleted account's Storage files |
| `ANTHROPIC_API_KEY` (plus `ANTHROPIC_BASE_URL`, `COACH_MODEL`, `COACH_PRICE_IN_CENTS_PER_MTOK`, `COACH_PRICE_OUT_CENTS_PER_MTOK`) | the coach and developer ticket drafts |
| `GITHUB_TOKEN`, `GITHUB_REPO` (plus `GITHUB_BRANCH`, `GITHUB_TICKETS_PATH`, `GITHUB_API_URL`) | developer tickets |
| `REVENUECAT_WEBHOOK_AUTH` (32 characters or more) | the RevenueCat webhook |
| `REVENUECAT_SECRET_KEY` (plus `REVENUECAT_API_URL`) | `POST /v1/billing/refresh` |
| `REVENUECAT_ENTITLEMENT` (default `pro`), `REVENUECAT_ALLOW_SANDBOX` (default false) | billing settings |
| `API_PUBLIC_URL` | this api's own address, for example `https://gymbro-api.fly.dev` (https, or http only for localhost) |
| `SUPABASE_JWKS_URL`, `SUPABASE_JWT_ISSUER`, `SUPABASE_JWT_AUDIENCE`, `JWKS_CACHE_SECONDS`, `JWT_LEEWAY_SECONDS`, `PORT`, `DB_MAX_CONNECTIONS`, `CORS_ALLOWED_ORIGINS`, `RUST_LOG` | defaults in `crates/common/src/config.rs` |

The app never holds any of these. It holds only the Supabase URL, the publishable key and the api address.

## Images

One `Dockerfile` builds either binary with the `BIN` build argument; `.dockerignore` keeps `target/` and every `.env` file out of the build.

```
docker build -t gymbro-api .
docker build --build-arg BIN=gymbro-worker -t gymbro-worker .
```

The image is Debian slim with only the binary at `/usr/local/bin/service`, run as user `gymbro` (uid 10001).

## Deploy steps (for when Ryan says go; none of this has been run)

1. Supabase gymbro-dev: turn on asymmetric JWT signing keys (Project Settings, JWT Keys). Then `scripts/check-jwks.sh https://<ref>.supabase.co` must print PASS. With only the old shared secret it fails and says so, and the api would answer 503 to every signed-in request (it logs the same reason at start).
2. Set the `gymbro_service` password by hand (migration 10010) and build `DATABASE_URL` from it.
3. Api: `fly apps create gymbro-api`, `fly secrets set --app gymbro-api SUPABASE_URL=... DATABASE_URL=...` (plus the optional keys above), `fly deploy` (uses `fly.toml`, region sjc, one machine always on, health check `/health`).
4. Worker: `fly apps create gymbro-worker`, `fly secrets set --app gymbro-worker DATABASE_URL=...`, `fly deploy --config fly.worker.toml`, then `fly scale count 1 --config fly.worker.toml`. Exactly one worker machine: two would run every job twice. It serves no HTTP.
5. Check: `curl https://gymbro-api.fly.dev/health` answers `{"status":"ok"}`; `fly logs` shows "signing keys loaded" and one line per outside client (configured or not configured).
