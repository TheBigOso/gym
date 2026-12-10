# GYM-42.7, GYM-114, GYM-115, GYM-116, GYM-117: real Pro purchase (mvp4-purchases)

MVP item 4. Everything for buying, restoring and managing Pro is built and tested, except the store package itself:
react-native-purchases is not approved yet, so the RevenueCat layer is written in full but sits behind a build flag
and is compiled out of every build until Ryan says yes. No package was installed.

## What is done

- **RevenueCat layer, written and tested, not in any build** (`gymbro/src/plan/purchases-revenuecat.ts`). Configure once
  with the Supabase user id as RevenueCat's app_user_id, switch accounts with `logIn` (never an anonymous id), buy the
  current offering's monthly or annual package, restore, the management page from customer info, and every SDK error
  mapped to a reason the screen explains. `purchases.ts` loads it only when `EXPO_PUBLIC_PURCHASES=revenuecat`. That flag
  is now inlined at build time (`build-tools/inline-test-flag.js`), so with the flag unset the require and the file are
  folded out of the bundle. The package is loaded inside a try block, which Metro treats as optional, so a flagged build
  without the package still bundles and just reports "not set up". `check-plan-server.py --bundle dist` checks the export
  has no `react-native-purchases` or `purchasePackage`.
- **One flow for buy, restore and refresh** (`plan/flow.ts`, used by `plan/server.ts`). The store answers, then
  `POST /v1/billing/refresh`, then the account's own entitlements row decides. The app never shows Pro on the receipt
  alone.
- **Plan rules in one place** (`plan/facts.ts`). A cancelled Pro stays Pro until the end of the paid period and carries
  its end time. A failed renewal payment is Free with `payment_problem`, and the store is kept so the app can say where
  to fix it. Before this change, Free rows dropped both.
- **Go Pro** (`go-pro-screen.tsx`):
  - Every store answer has its own message: waiting for approval (Ask to Buy), no connection, store not answering,
    purchases turned off on the device, already owned (go to Restore), owned by another gymbro account, plan not in the
    store, and anything else.
  - "We are checking your purchase" now has a **Check again** button.
  - A restore that works says "Pro was restored".
  - A failed payment shows **Your payment did not go through** with "Fix payment in the App Store / Google Play".
  - The Pro view shows a cancelled plan's end date and days left the whole time, not only in the last 14 days, and never
    shows a buy button.
- **Manage subscription** (Profile, GYM-115), **Switch plan** (GYM-116), **Keep Pro** (Home, GYM-199) and the payment fix
  all follow one set of rules (`plan/manage.ts`):
  - On a phone, the store that billed the plan opens (RevenueCat's own management page first, when there is one).
  - If the plan was billed by the other store, a note says where it was bought and how to cancel there.
  - If the plan was billed on the web, a note says web billing is not ready.
  - If the store is not known, today's "Billing is not connected yet" note shows.
  - When the app comes back to the front after the store page, it refreshes and reads the plan again
    (`refreshAfterStore`). That is how a cancel shows "Pro ends on ...", and a fixed payment turns Pro back on, without
    signing in again.
- **Web:** Keep Pro and Switch plan keep the existing note, because Ryan has not chosen web billing. On the web, Manage
  subscription and the payment fix explain where the plan was bought. For Google Play they also offer a link to its
  subscriptions page, which works in a browser.
- **Profile:** Manage subscription for Pro, with the end line the whole time for a cancelled plan. A Free account with a
  failed payment sees the payment card in place of the button.
- **Home:** the failed payment card shows where the Pro ends card sits, at the bottom, so it never covers anything.
- **Test builds only** (`plan/purchases-test.ts`, not in release builds): a fake store and a fake entitlements row
  behind the real flow. You turn it on with address switches: `?buy=ok|checking|cancel|pending|offline|store|not-allowed|owned|not-found|unknown`,
  `?restore=found|none|offline|other-account|checking`, `?store=app_store|play_store|web`, `?paymentProblem=1`,
  `?endsIn=N` (with `?plan=pro`). Without `?buy=` or `?restore=`, Go Pro keeps its old stand-in, so switch off behavior
  is unchanged.

## Switch off

Nothing changes. With the server switch off and no address switches, every screen, message and stand-in is the same as
before. check-plan, check-profile, check-home and check-shell all pass unchanged.

## Waits on Ryan

1. **Approve react-native-purchases.** Then follow the steps below.
2. **App Store and Google Play accounts and products** (MVP item 8). This needs app ids and a dev client, because
   react-native-purchases is native code and does not run in Expo Go.
3. **Decide whether a purchase moves between accounts** (GYM-114 open point, set in RevenueCat). I recommend **Keep with
   original App User ID**: a restore on a different gymbro account is refused, and the app says "This purchase belongs to
   another gymbro account". With RevenueCat's default, Transfer, the purchase moves. But the worker does not act on
   TRANSFER events yet (`services/crates/worker/src/billing.rs` maps them to no change), so the old account would stay
   Pro until its next refresh. If Ryan picks Transfer, the worker needs a TRANSFER rule first (server follow-up).
4. **Prices:** the stores sell at their own price points. $10 and $100 are usually $9.99 and $99.99. Copy still says
   $10 and $100.
5. **Web billing** (not chosen). Keep Pro and Switch plan on the web keep the note until then.

## Install and config steps (once react-native-purchases is approved)

1. In `gymbro/`: `npx expo install react-native-purchases`. This picks the version that matches the SDK and needs no
   config plugin. It also needs the expo-dev-client build from MVP item 8, because Expo Go cannot load it.
2. RevenueCat dashboard, project "gymbro":
   - Add the App Store app (bundle id, and the App Store Connect in-app purchase key).
   - Add the Play Store app (package name, and the Google Play service account JSON).
3. Products (the ids must contain "month" or "year": the server reads the billing period from the product id in
   `BillingPeriod::from_product`):
   - **App Store Connect:** subscription group "gymbro Pro" with `gymbro_pro_monthly` and `gymbro_pro_yearly`.
   - **Google Play:** subscription `gymbro_pro` with base plans `monthly` and `yearly`. RevenueCat names them
     `gymbro_pro:monthly` and `gymbro_pro:yearly`.
4. RevenueCat entitlement `pro`, attached to all four products. It must match the server's `REVENUECAT_ENTITLEMENT`
   (default pro) and the app's `EXPO_PUBLIC_REVENUECAT_ENTITLEMENT` (empty means pro).
5. Offering `default`, set as current, with the packages `$rc_monthly` and `$rc_annual`. The app buys exactly those two.
6. Project settings, restore behavior: Ryan's choice from "Waits on Ryan" point 3.
7. Integrations, webhook: URL `https://<api address>/v1/webhooks/revenuecat`, with the Authorization header value equal
   to the server's `REVENUECAT_WEBHOOK_AUTH`. Put the secret REST key in `REVENUECAT_SECRET_KEY` (Fly secret, server
   only). Both are already in `services/.env.example`.
8. Failed payments (Ryan, 2026-12-05: Pro turns off at once and comes back when the payment goes through):
   - App Store Connect: leave Billing Grace Period off.
   - Google Play: set the base plans' grace period to the shortest the console allows, and keep account hold on, so the
     store keeps retrying.
   - The worker already turns Pro off as soon as RevenueCat reports a billing issue, and back on at the next renewal.
9. App settings, in `gymbro/.env.local` (or as EAS environment variables for store builds). See `gymbro/.env.example`:
   - `EXPO_PUBLIC_PURCHASES=revenuecat`
   - `EXPO_PUBLIC_REVENUECAT_IOS_KEY=appl_...` and `EXPO_PUBLIC_REVENUECAT_ANDROID_KEY=goog_...` (public SDK keys, made to
     ship in apps; never the secret key)
   - the server switch and api address as for any server build
10. Sandbox: use Apple sandbox testers and Play license testers. Set `REVENUECAT_ALLOW_SANDBOX=true` on the dev project
    only.
11. Check:
    - `python3 scripts/check-plan-server.py 3`
    - A flagged export DOES contain the layer: `EXPO_PUBLIC_PURCHASES=revenuecat npx expo export -p ios`, then grep for
      `purchasePackage`.
    - An unflagged export does not: `check-plan-server.py --bundle dist`.
    - Then GYM-114.1, 115.1, 116.1 and 117.1 on real devices.

## Checks

Status: work in progress (paused for the flow and design batch).
- tsc and eslint clean. check-plan-server.py 3 --bundle dist: 205 checks, 0 failed (58 node unit tests a run, the RevenueCat layer is not in the switch off export). check-sync.py 3 --bundle dist: 718 checks, 0 failed.
- check-purchases.py (new): phone, tablet and desktop 129 checks each, 1 failure each (the Google Play popup hit the sandbox proxy; the check now stubs store pages, rerun pending).
- check-plan phone 208, check-profile phone 272, check-home phone 177, check-shell phone 402: all 0 failed. release-check.sh: passed (0 hits).
- Still to do: rerun check-purchases at three sizes and check-profile after the last Profile link tweak, copy screenshots to docs/changes/media/GYM-42.7-purchases/.

## Files

- New: `gymbro/src/plan/facts.ts`, `flow.ts`, `manage.ts`, `purchases-revenuecat.ts`, `purchases-test.ts`,
  `subscription-ui.tsx`, `purchases.test.ts`, and `gymbro/scripts/check-purchases.py`.
- Changed: `purchases.ts`, `server.ts`, `server.test.ts`, `plan-store.ts`, `copy.ts`, `go-pro-screen.tsx`,
  `home/pro-ends-card.tsx`, `profile/settings-card.tsx`, `build-tools/inline-test-flag.js`, `.env.example` (empty
  values), and `scripts/check-plan-server.py`.
