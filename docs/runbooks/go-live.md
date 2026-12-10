# Go-live runbook: production Supabase, Rust api and worker on Fly, Resend email, server switch on

**Ticket:** GYM-246. Written 2026-12-09. Nothing in this runbook has been run: every step waits for Ryan.

Follow the parts in order. Each part ends with a check; do not start the next part until it passes. Keep a copy of
this page open and tick the boxes in your own notes (not in the repo).

**Where values live (the one rule):** keys, passwords and tokens go only in a password manager, Fly secrets, the
GitHub secret `FLY_API_TOKEN`, the Supabase dashboard and the EAS environment. Never in a file in the repo, never in
a chat, never on a command line that gets saved (type `export NAME='...'` with a space first, or use `read -rs`).
The app holds only three public values: the Supabase address, the publishable key and the api address.

| Part | What | Who |
| --- | --- | --- |
| 1 | Production Supabase project (paid) | Ryan, dashboard |
| 2 | Auth settings: ES256 keys, MFA, Site URL, redirect URLs | Ryan, dashboard |
| 3 | Database: push.sh, catalog seed, models bucket, gymbro_service password, checks | Ryan, terminal |
| 4 | Resend: domain records, SMTP in Supabase Auth, worker key | Ryan, Resend, DNS, dashboard |
| 5 | Fly apps and secrets | Ryan, terminal |
| 6 | First deploy (GitHub workflow or by hand) | Ryan |
| 7 | App release builds: EAS profile, polyfill decision | Ryan |
| 8 | Smoke tests after every deploy | anyone |
| 9 | Rollback | anyone |

Decisions Ryan makes before starting (write the answers in the GYM-246 ticket):
- The email domain for sign-in mail (for example `mail.<your domain>`), and the sender name.
- The web address of the web build, if there is one at launch (Site URL and CORS); without one, the Site URL can be
  the store page or a simple landing page.
- Whether `REVENUECAT_ALLOW_SANDBOX` stays `true` in production until App Review is done (App Review buys with
  sandbox accounts; with `false` a reviewer's purchase does not turn on Pro). fly.toml says `true` today.
- react-native-url-polyfill: approve it, or test a phone build without it (part 7).

---

## 1. Create the production Supabase project

1. supabase.com, the organization: upgrade it to the **Pro** plan (Billing). The free plan pauses after a week of
   no traffic and has no daily backups to restore from.
2. New project:
   - Name `gymbro-prod`. Region **West US (North California)**, the same as gymbro-dev and next to Fly San Jose.
   - Database password: let the dashboard make one, save it in the password manager as "gymbro-prod postgres".
     It is used only by you for push.sh (part 3), never by the services.
   - Compute: the smallest size is fine to start.
3. When the project is ready, write down (password manager, "gymbro-prod"):
   - Project ref (`Project Settings, General`), and the address `https://<ref>.supabase.co`.
   - Publishable key (`Project Settings, API Keys`, starts `sb_publishable_`). Public: the app gets it.
   - Secret key: create one named `gymbro-api` (starts `sb_secret_`). Server only: Fly secret `SUPABASE_SECRET_KEY`.
     Never in the app, never in EAS.
4. `Project Settings, Data API`: exposed schemas only `public` (not `private`).
5. `Database, Backups`: daily backups are on with Pro. Point in time recovery is a paid add-on; decide later.

Check: the project shows Healthy, and you have the ref, publishable key and secret key saved.

## 2. Auth settings

### 2.1 Asymmetric signing keys (ES256)
The api only accepts tokens signed with ES256 or RS256 keys from the project's JWKS. With only the old shared
secret every signed-in request gets 503.
1. `Project Settings, JWT Keys`. If it offers "Migrate JWT secret", do that first (it moves the legacy secret into
   the new keys system without changing anything).
2. Create a standby key of type **ECC (P-256)**, then **Rotate keys** so it becomes the current key. The legacy
   secret stays as "previously used" until you revoke it later; tokens signed by the ES256 key are what the api checks.
3. From a terminal at the repo root:
   ```
   services/scripts/check-jwks.sh https://<ref>.supabase.co
   ```
   Check: it prints PASS.

### 2.2 Two-factor (MFA)
1. `Authentication, Multi-Factor`: **TOTP (App Authenticator)** enabled. Phone MFA off.
2. Owner and developer accounts must use it (Ryan, 2026-12-08); the api refuses developer routes without `aal2`.
   Everyone else may skip it.

### 2.3 Sign up, Site URL and redirect URLs
1. `Authentication, Sign In / Providers, Email`: Email on. Confirm email: **on** (people confirm with the link from
   Resend, part 4). Secure email change on.
2. `Authentication, URL Configuration`:
   - Site URL: the web build address if there is one, else the landing page.
   - Redirect URLs (add each):
     - `gymbro://sign-in` (phone builds: email links, password reset, Apple, Google, Facebook)
     - `<web address>/sign-in` (the web build, if there is one)
   - Do not add `exp://` addresses to production (those are Expo Go, dev only).
3. Apple, Google and Facebook providers are their own tickets; each needs its own developer console setup. They can
   go live after email sign in.
4. `Authentication, Rate Limits`: leave the defaults until Resend is on (part 4), then raise "emails sent per hour"
   to what Resend's plan allows.

Check: `Authentication, URL Configuration` lists `gymbro://sign-in`; MFA shows TOTP enabled.

## 3. Database

Use the direct connection or the session pooler as `postgres` (from `Connect` in the dashboard). Type it in the
shell only:

```
read -rs PGPASS_PROD   # paste the gymbro-prod postgres password, then Enter (nothing shows)
export DATABASE_URL="postgresql://postgres:${PGPASS_PROD}@db.<ref>.supabase.co:5432/postgres?sslmode=require"
```

If the direct address does not connect from home (it is IPv6 only without the IPv4 add-on), use the session pooler
address from `Connect` instead (user `postgres.<ref>`, port 5432).

### 3.1 Migrations with push.sh (never `supabase db push`)
On a fresh project there is nothing to baseline. Full details: `supabase/scripts/push-order.md`.
```
supabase/scripts/push.sh --dry-run    # lists every file in order; changes nothing
supabase/scripts/push.sh              # applies them, each in its own transaction
supabase/scripts/push.sh --dry-run    # again: must say nothing is left to apply
```
Watch the output for `WARNING` lines from 10010 (a grant postgres could not give): run each named statement by hand
in the SQL editor.

### 3.2 Catalog seed and exercise models
```
psql "$DATABASE_URL" -X -q -v ON_ERROR_STOP=1 -f supabase/scripts/catalog/seed.sql
psql "$DATABASE_URL" -X -Atc "select count(*) from public.exercises where removed_at is null; select public.catalog_version();"
```
Expect 2871 live exercises. Then upload the exercise models to the `exercise-models` bucket (made by 10700) with
`scripts/storage/upload-models.ps1 -ProjectUrl https://<ref>.supabase.co` on your PC (it asks for the secret key in
a hidden prompt). Run it with `-DryRun` first.

### 3.3 The service login (gymbro_service)
1. Make a long random password in the password manager ("gymbro-prod gymbro_service"), 32 characters or more,
   letters and digits only (no characters that need escaping in an address).
2. SQL editor (dashboard), typed there only:
   ```
   alter role gymbro_service with password '<paste here>';
   ```
3. Build the services' `DATABASE_URL` (it becomes a Fly secret in part 5; do not save it anywhere else):
   - Direct (Fly has IPv6, so this works from Fly): `postgresql://gymbro_service:<password>@db.<ref>.supabase.co:5432/postgres?sslmode=require`
   - Or the session pooler (port **5432**, never the transaction pooler 6543):
     `postgresql://gymbro_service.<ref>:<password>@<pooler host from Connect>:5432/postgres?sslmode=require`
4. Check, logged in as gymbro_service (psql with that address):
   ```
   select pg_has_role('gymbro_service', 'authenticated', 'member') as can_act_as_user,
          pg_has_role('gymbro_service', 'service_role', 'member') as can_act_as_service,
          has_table_privilege('gymbro_service', 'auth.users', 'delete') as can_delete_login;
   begin; set local role authenticated; select current_user; rollback;
   ```
   All three true, and `current_user` reads `authenticated`.

### 3.4 After the push (from push-order.md, part 5)
1. `Advisors`: Security and Performance. Fix anything they raise before go-live.
2. Only catalog tables readable by `anon`:
   ```
   psql "$DATABASE_URL" -X -c "select table_name, privilege_type from information_schema.role_table_grants where table_schema = 'public' and grantee = 'anon' order by 1;"
   ```
   Expect only `exercises`, `muscle_groups`, `muscle_group_nicknames`, `catalog_state` and the approved YouTube links.
3. `Storage`: `progress-photos` and `avatars` private, `exercise-models` public read.
4. Owner row: after Ryan's own account is made in the production app (part 8), set it once in the SQL editor with
   the snippet at the top of `supabase/migrations/1040_account_roles.sql`, then enrol TOTP in the app.

Finish with `unset DATABASE_URL PGPASS_PROD`.

## 4. Resend: sign-in email from your own domain

Supabase's own mail server is for testing only (a few emails an hour, team addresses only). Production sign up,
email links and password reset go through Resend over SMTP.

### 4.1 Domain
1. resend.com, `Domains, Add domain`: use a subdomain such as `mail.<your domain>`, region **us-east-1** (default).
2. Add the records Resend shows at your DNS host, exactly as shown (copy each value from Resend; the names below are
   what to expect):

   | Type | Name | Value | Why |
   | --- | --- | --- | --- |
   | TXT | `resend._domainkey.mail` | the DKIM key Resend shows (starts `p=`) | proves the mail is yours (DKIM) |
   | MX | `send.mail` | `feedback-smtp.us-east-1.amazonses.com`, priority 10 | bounces come back (return path) |
   | TXT | `send.mail` | `v=spf1 include:amazonses.com ~all` | who may send (SPF) |
   | TXT | `_dmarc.mail` (or `_dmarc` on the root) | `v=DMARC1; p=none;` to start | what receivers do with failures (DMARC) |

   Many DNS hosts add the root domain to the name by themselves: enter `resend._domainkey.mail`, not the full name.
3. Wait until Resend shows the domain as **Verified** (minutes to a few hours).

### 4.2 Keys (two, each with sending access only)
- `gymbro-supabase-smtp`: sending access, limited to the domain. Goes only into the Supabase SMTP password box.
- `gymbro-worker`: sending access, limited to the domain. Goes only into the Fly secret `RESEND_API_KEY` (part 5).
Two keys, so either can be revoked without breaking the other.

### 4.3 SMTP in Supabase Auth
`Authentication, Emails, SMTP Settings`, turn on **Enable custom SMTP**:

| Field | Value |
| --- | --- |
| Sender email | `no-reply@mail.<your domain>` |
| Sender name | `gymbro` |
| Host | `smtp.resend.com` |
| Port | `465` |
| Username | `resend` |
| Password | the `gymbro-supabase-smtp` key |
| Minimum interval between emails | 60 seconds (default) |

Then `Authentication, Rate Limits`: raise emails per hour to fit Resend's plan.

### 4.4 Email templates
`Authentication, Emails, Templates`: keep `{{ .ConfirmationURL }}` in Confirm sign up, Magic link and Reset password
(the app uses PKCE: the link comes back to `gymbro://sign-in?code=...` and the app swaps the code). Change the words
and subject lines to gymbro's voice if wanted; never remove the link.

Check: from `Authentication, Users, Add user, Send invitation` (or a sign up in a production build), an email arrives
from `no-reply@mail.<your domain>` within a minute, and Resend's `Emails` page shows it delivered. In the mail
client, "show original" says SPF pass, DKIM pass.

## 5. Fly apps and secrets

Install flyctl and sign in once: `fly auth login`. Make a Fly organization just for gymbro (for example `gymbro`), so
the deploy token can reach only these two apps.

```
cd services
fly apps create gymbro-api --org gymbro
fly apps create gymbro-worker --org gymbro
```

Set secrets with `fly secrets set --stage --app <app> NAME=value` typed in the shell (staged, so nothing restarts
before the first deploy), or better, paste them into `fly secrets import --stage --app <app>` (reads lines
`NAME=value` from the keyboard until Ctrl+D; nothing lands in shell history).

### 5.1 gymbro-api

| Secret | Required | Where the value comes from |
| --- | --- | --- |
| `SUPABASE_URL` | yes | `https://<ref>.supabase.co` (part 1) |
| `DATABASE_URL` | yes | the gymbro_service address (part 3.3) |
| `SUPABASE_SECRET_KEY` | for Delete account with files | Supabase `API Keys`, the `gymbro-api` secret key (part 1) |
| `ANTHROPIC_API_KEY` | for the coach and ticket drafts | console.anthropic.com, a key named `gymbro-api-prod`, with a monthly spend limit set |
| `GITHUB_TOKEN` | for developer tickets | GitHub, fine-grained token, only the tickets repository, Contents: read and write |
| `GITHUB_REPO` | with GITHUB_TOKEN | `owner/name` of the tickets repository |
| `REVENUECAT_WEBHOOK_AUTH` | for the RevenueCat webhook | a random value of 32 characters or more you make; put the same value in RevenueCat, `Integrations, Webhooks`, Authorization header |
| `REVENUECAT_SECRET_KEY` | for billing refresh | RevenueCat, `API keys`, a secret key (v2) for the project |
| `CORS_ALLOWED_ORIGINS` | only with a web build | the web build address, for example `https://app.<your domain>` (not secret, but kept with the rest) |

Already in `fly.toml` (not secrets): `PORT`, `RUST_LOG`, `SUPABASE_JWT_AUDIENCE`, `JWKS_CACHE_SECONDS`,
`JWT_LEEWAY_SECONDS`, `DB_MAX_CONNECTIONS`, `COACH_MODEL`, `REVENUECAT_ENTITLEMENT`, `REVENUECAT_ALLOW_SANDBOX`,
`API_PUBLIC_URL`. Change `REVENUECAT_ALLOW_SANDBOX` in fly.toml (by a pull request) once Ryan decides.

The RevenueCat webhook address is `https://gymbro-api.fly.dev/v1/webhooks/revenuecat`.

### 5.2 gymbro-worker

| Secret | Required | Where the value comes from |
| --- | --- | --- |
| `DATABASE_URL` | yes | the same gymbro_service address as the api |
| `RESEND_API_KEY` | for Pro end emails | Resend, the `gymbro-worker` key (part 4.2) |
| `EMAIL_FROM` | with RESEND_API_KEY | for example `gymbro <no-reply@mail.<your domain>>` |
| `EXPO_ACCESS_TOKEN` | only if Expo enhanced push security is on | expo.dev, `Access tokens` |
| `KEEP_PRO_WEB_URL` | when web billing exists | the Keep Pro web page address |

Check: `fly secrets list --app gymbro-api` shows at least `SUPABASE_URL` and `DATABASE_URL`;
`fly secrets list --app gymbro-worker` shows `DATABASE_URL`. (The list shows names and digests, never values.)

## 6. First deploy

### 6.1 The GitHub token
```
fly tokens create org --org gymbro --name "github deploy" --expiry 2160h
```
(90 days; renew before it runs out.) Copy the whole output, including `FlyV1 `. GitHub, the repository,
`Settings, Secrets and variables, Actions, New repository secret`: name `FLY_API_TOKEN`, paste. Optional and
recommended: `Settings, Environments, production`, add Ryan as a required reviewer, so every deploy waits for an
Approve.

### 6.2 Deploy
Merge the release to `main` with Server CI green. Then `Actions, Deploy services to Fly, Run workflow`: branch
`main`, target `api-and-worker`, confirm `deploy`. The workflow (`.github/workflows/deploy-services.yml`):
1. stops unless `FLY_API_TOKEN` is set, the branch is main and the confirm box says `deploy`;
2. checks each app has its required secret names;
3. deploys the api (rolling, waits for `/health`) and runs `services/scripts/smoke-api.sh https://gymbro-api.fly.dev`;
4. deploys the worker and makes sure exactly one worker machine runs.

By hand instead (same result), from `services/`:
```
fly deploy --config fly.toml --app gymbro-api --remote-only
bash scripts/smoke-api.sh https://gymbro-api.fly.dev
fly deploy --config fly.worker.toml --app gymbro-worker --remote-only
fly scale count 1 --config fly.worker.toml --app gymbro-worker --yes
```

Check: `fly logs --app gymbro-api` shows "signing keys loaded" and one line per outside client (configured or not);
`fly logs --app gymbro-worker` shows the scheduler started and its jobs listed; `fly status --app gymbro-worker`
shows one machine.

## 7. App release builds (server switch on)

`gymbro/eas.json` sets the server settings per build profile:

| Profile | Server switch | `EXPO_PUBLIC_API_URL` | Supabase address and key |
| --- | --- | --- | --- |
| `development` | off (stand-ins, as today) | empty | not used |
| `preview` | off (stand-ins, as today) | empty | not used |
| `production` | **on** | `https://gymbro-api.fly.dev` | from the EAS `production` environment |

1. Put the two public Supabase values in the EAS production environment (plain text: they are public, and this keeps
   them out of the repo so the same file works for any project):
   ```
   cd gymbro
   eas env:set --environment production --visibility plaintext --name EXPO_PUBLIC_SUPABASE_URL --value https://<ref>.supabase.co
   eas env:set --environment production --visibility plaintext --name EXPO_PUBLIC_SUPABASE_ANON_KEY --value <the sb_publishable_ key>
   ```
   Never the secret key: `scripts/check-release-env.js` stops the build if it sees one.
2. **react-native-url-polyfill (NOT approved yet).** Supabase's React Native guide loads it before supabase-js on
   phones. When Ryan approves it:
   - `npx expo install react-native-url-polyfill` in `gymbro`;
   - add `import 'react-native-url-polyfill/auto';` as the very first line of `gymbro/src/server/client.ts`
     (the comment at the top of that file marks the place). That file is only in server builds, so switch-off
     builds and the web bundle checks stay as they are.
   Until then, every EAS build with the switch on stops in `eas-build-pre-install` with a clear message. The other
   way: make one build with `GYMBRO_ALLOW_NO_URL_POLYFILL=1` (EAS env, preview environment, switch on by hand),
   test sign up, sign in, the email link and a coach message on a real iPhone and Android phone, and only then set
   it for production.
3. Build: `eas build --profile production --platform all`. The pre-install step prints the profile, the Supabase
   host and the api host (never a key) and fails on anything missing.
4. Before submitting: `scripts/release/release-check.sh --native` (no test code, no secret in any bundle).

## 8. Smoke tests after a deploy

### 8.1 The api (every deploy and every rollback)
```
services/scripts/smoke-api.sh https://gymbro-api.fly.dev
```
No sign in needed. It checks `/health`, that every signed-in route answers 401 with no token or a broken token,
that the api loaded the project's signing keys (a well formed token with an unknown key gets 401, not 503), the
RevenueCat webhook refuses a call with no Authorization, and an unknown address is 404.

With a real test account (typed in the shell only; the script never prints them):
```
read -rs SMOKE_PASSWORD; export SMOKE_PASSWORD
SMOKE_EMAIL=<test account email> SUPABASE_URL=https://<ref>.supabase.co SUPABASE_PUBLISHABLE_KEY=<sb_publishable_ key> \
  services/scripts/smoke-api.sh https://gymbro-api.fly.dev
unset SMOKE_PASSWORD
```
This adds: `/v1/me` answers 200 with the account's own id, and a developer route answers 403 `needs_two_factor`
for a one-step sign in. With a web build: add `SMOKE_WEB_ORIGIN=<web address>` to check CORS.

### 8.2 By hand, once, after the first deploy (production build on a phone)
1. Sign up with a new email: the confirm email comes from your domain; the link opens the app signed in.
2. Forgot password: the reset email arrives and the new password works.
3. Pick exercises, log a set, finish a workout; sign out and in again: the workout is in History.
4. Ryan's account: set the owner row (part 3.4), enrol TOTP, sign in with the code; the developer panel opens.
5. Coach (Pro test account): one message gets an answer; `/v1/dev/costs` shows the cost.
6. Delete account on a throwaway account: it is gone from `Authentication, Users`, and its files are gone.
7. Worker: `fly logs --app gymbro-worker` shows each job running on its schedule, no errors.
8. Supabase `Advisors` again, and `Logs, Auth` shows no email errors.

## 9. Rollback

### 9.1 Api or worker (a bad deploy)
```
fly releases --app gymbro-api --image          # newest first; find the last good version and its image
fly deploy --app gymbro-api --image <last good image> --config services/fly.toml
services/scripts/smoke-api.sh https://gymbro-api.fly.dev
```
The same for the worker with `--app gymbro-worker --config services/fly.worker.toml`, then
`fly scale count 1 --config services/fly.worker.toml --app gymbro-worker --yes`.
To stop the worker at once (for example it is sending wrong emails): `fly scale count 0 --app gymbro-worker --yes`;
nothing else depends on it in the moment. Bring it back with count 1.

### 9.2 A secret was wrong or leaked
`fly secrets set --app <app> NAME=<new value>` (restarts the machines with it). For a leak, revoke the old value at
its source first (Supabase API Keys, Resend, Anthropic, GitHub, RevenueCat, or the gymbro_service password with
`alter role`), then set the new one. A leaked Fly token: `fly tokens list`, `fly tokens revoke <id>`, make a new one,
update `FLY_API_TOKEN`.

### 9.3 Database
Migrations only go forward: fix a bad migration with a new numbered one through push.sh, never by editing an
applied file. For lost or damaged data: `Database, Backups`, restore the last daily backup (Pro keeps 7 days; the
restore replaces the whole database and takes the project offline while it runs, so stop the worker first with
count 0).

### 9.4 Email
If Resend mail fails: turn off custom SMTP in `Authentication, Emails, SMTP Settings`. Supabase's own sender takes
over at once, but it only sends a few emails an hour, so fix the Resend domain or key and turn it back on.

### 9.5 The app
A store build cannot be pulled back on phones that have it. If the server must go away for a while, keep the api up
with `/health` answering and fix forward; for a broken build, submit the previous build number again (App Store
Connect and Google Play keep every build).
