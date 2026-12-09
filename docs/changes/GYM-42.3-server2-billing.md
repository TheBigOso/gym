# GYM-42.3, GYM-114, GYM-117: billing routes (server wave 2, stream s3)

## What changed

- `POST /v1/webhooks/revenuecat` (services/crates/api/src/routes/billing.rs). No user token. RevenueCat's Authorization header is compared with `REVENUECAT_WEBHOOK_AUTH` in constant time (with or without "Bearer "); wrong, empty or missing is 401. A server without the value answers 503 `not_configured`. A body that is not a RevenueCat event is 400; over 64 KB is 413. The event is applied in one transaction as `service_role` and the answer is `{"ok": true, "outcome": "applied" | "duplicate" | "ignored"}`. "ignored" covers TEST events, events for other entitlements, sandbox events while sandbox is off, out of date events and events for an id with no profile (kept in billing_events with processed_at empty). A database failure is 500, so RevenueCat sends the event again.
- `POST /v1/billing/refresh` (signed in). Reads the subscriber from RevenueCat's REST api (`GET /v1/subscribers/{app_user_id}`, app_user_id = the Supabase user id, `REVENUECAT_SECRET_KEY` on the server only), applies it as `service_role` and answers the Entitlement `{plan, billing_period, store, will_renew, renews_at, ends_at, payment_problem}` (times are ISO 8601 text). One call per user per 10 seconds, else 429 `rate_limited`. RevenueCat down is 503 `unavailable` and nothing changes.
- Refresh rules (services/crates/worker/src/billing.rs, `apply_subscriber_in`): Pro while the Pro entitlement has not expired (no end date is a lifetime purchase); a failed renewal payment turns Pro off at once with payment_problem, the same as the webhook; a refund or a sandbox purchase while sandbox is off gives no Pro; Pro given by hand (Pro with no store, for example the owner) is never taken away by a refresh; a user RevenueCat does not know, or with no profile yet, is Free and nothing is written.
- The worker's event apply is split: `apply_revenuecat_event_in` works inside the caller's transaction (the api, as service_role); `apply_revenuecat_event` keeps its pool form for the worker and its tests. Both share `read_plan` and `write_change`, so plans still change only through `public.service_set_entitlement`.
- RevenueCat REST client (services/crates/clients/src/revenuecat.rs): `RevenueCatApi::subscriber`, with `Subscriber`, `EntitlementInfo`, `SubscriptionInfo`. A 404 is read as an empty subscriber. The key is never printed.
- No migrations were needed.

## How to test

From services/: `cargo test --locked -p gymbro-api --test billing` (local PostgreSQL 16 on localhost:5432, user claude). The test builds database `gym_w2s3_api` the way db-test.sh does (auth stand-in, every migration in sort -V order, no catalog seed) and uses wiremock for RevenueCat. `GYMBRO_SKIP_DB_TESTS=1` skips the database tests.

What the tests prove: every RevenueCat fixture through the route (applied or ignored, then duplicate, repeat changes nothing); wrong, empty, missing auth 401; no settings 503; bad body 400; big body 413; database down 500; cancel keeps Pro to the period end; refund and expiry end Pro and close the Pro period; unknown users ignored; refresh turns a purchase into Pro before the webhook; refresh twice in 10 seconds is 429 with one RevenueCat call; unknown user (201 empty or 404) is Free; refresh ends Pro on expiry, refund and failed payment but keeps Pro given by hand; RevenueCat down is 503 and changes nothing.

## What is left

- Ryan: RevenueCat project, products, the webhook Authorization value (`REVENUECAT_WEBHOOK_AUTH`, 32 characters or more) and the secret key (`REVENUECAT_SECRET_KEY`). Until then the routes answer 503 `not_configured`.
- `rate_limited` (429) is a new error code for the app's contracts.ts.
- The rate limit is per api machine (one machine runs); with more machines it would need a shared store.
- RevenueCat REST dates are read with the time crate's `parsing` feature, which the workspace gets through sqlx today; adding `parsing` to the workspace time features would make that explicit.
