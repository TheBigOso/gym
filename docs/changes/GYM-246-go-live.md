# GYM-246: production go-live, written (nothing deployed)

**Ticket:** GYM-246 (new, in frontend-tickets.md). Branch `mvp9-go-live`, from origin/main f03d88f. Not pushed.

Nothing was deployed, no account was made, no Supabase tool was used, no package was installed. No key, token or
password is in any file.

## What is done

| File | What |
| --- | --- |
| `.github/workflows/deploy-services.yml` | Manual only (`workflow_dispatch`). A preflight job stops the run unless the secret `FLY_API_TOKEN` is set, the run is on `main` and the confirm box says `deploy`. Then: api job (checks the app has the Fly secret names `SUPABASE_URL` and `DATABASE_URL`, warns for each optional one, `flyctl deploy --config fly.toml --remote-only --strategy rolling`, then `smoke-api.sh https://gymbro-api.fly.dev`, prints the rollback command on failure); worker job (checks `DATABASE_URL`, deploys with `fly.worker.toml`, `fly scale count 1`, fails unless exactly one machine runs). Target choice: api-and-worker, api, worker. Both jobs use the GitHub environment `production`, so Ryan can add himself as a required reviewer. |
| `docs/runbooks/go-live.md` | Step by step, 9 parts: production Supabase project on Pro (gymbro-prod, West US), ES256 signing keys and check-jwks.sh, TOTP MFA, email confirm, Site URL and redirect URLs (`gymbro://sign-in`, `<web>/sign-in`), push.sh against production (dry run, apply, dry run), catalog seed, models upload, the gymbro_service password and its checks, advisors and grants; Resend domain records (DKIM, return path MX, SPF, DMARC), two sending-only keys, SMTP settings in Supabase Auth (smtp.resend.com, 465, user resend); Fly org, apps and a table of every secret with where its value comes from; FLY_API_TOKEN (org token, 90 days); first deploy by workflow or by hand; EAS production variables; smoke tests (script and a manual list); rollback for api, worker, secrets, database, email and the app. |
| `services/scripts/smoke-api.sh` | Read only checks of a deployed api (described at the top of the file). Values for the optional signed-in checks come from the environment and are never printed; the Authorization header goes to curl through stdin, not the command line. |
| `gymbro/eas.json` (new) | Build profiles: `development` and `preview` keep the switch off (as today); `production` turns it on with `EXPO_PUBLIC_API_URL=https://gymbro-api.fly.dev` and reads the Supabase address and publishable key from the EAS `production` environment. `EXPO_PUBLIC_TEST_BUILD` empty in every profile. |
| `gymbro/scripts/check-release-env.js` (new) and `package.json` script `eas-build-pre-install` | Runs on every EAS build. With the switch on it needs an https Supabase address, a publishable key (refuses `sb_secret_` and legacy service_role keys), an https api address, and react-native-url-polyfill (or `GYMBRO_ALLOW_NO_URL_POLYFILL=1`). The production profile must have the switch on and no test flag. Prints hosts only, never keys. No new package. |
| `gymbro/src/server/api.ts` | `apiBaseUrl()`: the api address is used only when it is https (plain http only for localhost, 127.0.0.1, 10.0.2.2 and local network addresses, which the local e2e stack uses). Anything else is `not_configured` and nothing is sent, so a sign-in token is never sent in the clear. |
| `gymbro/src/server/client.ts` | Comment only: where react-native-url-polyfill goes once approved (first line of the file). |
| `gymbro/.env.example` | Notes on the per profile api address and the EAS variables (values still empty). |
| `gymbro/src/sync/sync.test.ts` | Unit test for `apiBaseUrl` and that an http production address is never called and the token never read. |
| `frontend-tickets.md` | GYM-246, after GYM-243. |

## What waits on Ryan

- **Package:** react-native-url-polyfill (not approved). Place: first line of `gymbro/src/server/client.ts`,
  `import 'react-native-url-polyfill/auto';`. Until then, a switch-on EAS build stops at pre-install with a message.
- **Accounts:** Supabase Pro plan and the gymbro-prod project; Resend account, a verified sending domain and two keys;
  Fly organization, apps gymbro-api and gymbro-worker, their secrets; `FLY_API_TOKEN` in GitHub; EAS production
  variables `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`.
- **Keys at deploy (Fly secrets):** SUPABASE_URL, DATABASE_URL (gymbro_service), SUPABASE_SECRET_KEY,
  ANTHROPIC_API_KEY, GITHUB_TOKEN, GITHUB_REPO, REVENUECAT_WEBHOOK_AUTH, REVENUECAT_SECRET_KEY, CORS_ALLOWED_ORIGINS
  (web only); worker DATABASE_URL, RESEND_API_KEY, EMAIL_FROM.
- **Decisions:** the email domain and sender name; the web build address (Site URL, CORS); whether
  `REVENUECAT_ALLOW_SANDBOX` stays `true` in production through App Review (fly.toml and fly.worker.toml say `true`;
  left unchanged); a required reviewer on the GitHub `production` environment.
- The deploy workflow uses `superfly/flyctl-actions/setup-flyctl@master` (Fly's documented form); pin it to a commit
  SHA if the repository's action policy asks for it (the GitHub API was not reachable from here to look it up).

## Checks

| Check | Result |
| --- | --- |
| smoke-api.sh against a local stand-in of the api (port 8880, same answers as the real routes) | 14 checks, 0 failed, 1 warning (webhook not configured); with a signed-in token 15 checks, 0 failed |
| smoke-api.sh against a stand-in with no signing keys (8881) | fails on the key check, exit 1 |
| smoke-api.sh against a broken stand-in (8882) | 4 failed, exit 1 |
| smoke-api.sh with a plain http address that is not local | refused, exit 2 |
| check-release-env.js: production good with polyfill waived / no polyfill / nothing set / secret key + http api + test flag / legacy service_role JWT / preview switch off | ok / fail / fail / 3 fails / fail / ok |
| deploy-services.yml | parses as YAML; jobs preflight, api, worker (actionlint is not on this machine; GitHub checks it on the first push) |
| npx tsc --noEmit, npx eslint . --max-warnings 0 | clean |
| check-coach-dev-server.py, check-plan-server.py (use createApi) | 25 and 24 checks, 0 failed |
| check-sync.py 3 --bundle dist (fresh switch-off export) | 700 checks, 120 unit test passes over 3 runs, bundle checked (no supabase), 0 failed |
| scripts/release/release-check.sh | passed (61 files scanned, 0 hits) |

No screen changed, so there are no screenshots: the switch-off app is the same as before (the bundle check above
proves no server code is in it).
