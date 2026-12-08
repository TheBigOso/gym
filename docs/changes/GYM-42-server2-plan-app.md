# GYM-42 server wave 2, stream s12: Go Pro, plan and ads (server2-plan-app)

## What changed
- `gymbro/src/plan/server.ts` (new): the plan adapter. `readPlan()` reads the account's own `entitlements` row (plan, billing period, store, renews, ends) and works out the Pro ends days (last 14 days of a cancelled Pro, GYM-199; Pro past its end time counts as Free, like `private.is_pro`). `buy()` and `restore()` run the store step, then `POST /v1/billing/refresh`, then read the row again: Pro shows only when the row says Pro, never on the receipt alone. A refresh that fails or has not seen the purchase yet answers `checking`. `adStatus()` and `recordAdShown(how)` call `ad_status()` and `record_ad_shown()`.
- `gymbro/src/plan/purchases.ts` (new): the purchase interface and a RevenueCat stub (`available: false`) with the steps to fill once react-native-purchases is approved; `manageSubscriptionUrl(store)` for the App Store and Google Play subscription pages.
- `gymbro/src/plan/ads.ts` (new) and `ads-test-ids.ts` (new, test builds only): the ad interface for AdMob non-personalized (`requestNonPersonalizedAdsOnly: true`), placeholder service today, Google's published test unit ids only in test builds, no unit id on the web.
- `plan-store.ts`: loads `./server` behind `process.env.EXPO_PUBLIC_USE_SERVER === '1'`; `refreshPlanFacts()`, `serverVideoAdToday()`, `refreshBannerRule()`, `buyPro()`, `restorePro()` put the server facts into the session (`plan`, `proPeriod`, `proEndsInDays` via `setSession`) and this store (`proKind`, `renewsAt`, `store`, `bannersOff`). `markAdShown(how)` also writes `record_ad_shown`.
- Go Pro: real buy and restore when a purchase module exists and the server is on (busy label, messages for checking, failed, signed out); otherwise the test stand-in as before, and non-test server builds say "Purchases are not set up in this build". Switch plan opens the billing store's page when known.
- Ad screen: in server builds waits for `ad_status()` (blank until it answers, a failed call skips the ad, GYM-98); Go Pro tap records `go_pro`.
- Home banner: hidden when `ad_status()` says no banners today. Pro ends card: reads the plan on mount; Keep Pro opens the store page when known.

## Switch off
No change: `live` is null, the server code is not in the bundle (check-sync step 4 passes), and every stand-in, address switch and message is as before.

## Found while building (for the integrator)
`gate.ts` documents `serverBuild ? require('./server') : null`, but that does NOT keep server code out: Metro collects `require()` before minifying and only folds a literal condition. My first export with that pattern put supabase and gotrue in the bundle. Use `process.env.EXPO_PUBLIC_USE_SERVER === '1' ? require('./server') : null` (inlined by inline-test-flag.js). The gate.ts comment and other streams' stores should follow.

## Checks
- `python3 scripts/check-plan-server.py 3` (new): 22 node unit tests per run, 70 checks, 0 failed.
- tsc, eslint clean; `check-sync.py 3 --bundle dist`: 542 checks, 0 failed.
- check-plan.py with the switch off (test build): phone 208, tablet 194, desktop 194 checks, 0 failed. check-shell.py phone: 402 checks, 0 failed. release-check.sh: passed (0 hits).

## Needs Ryan
react-native-purchases and react-native-google-mobile-ads; public RevenueCat keys and AdMob app and unit ids; a web billing page for Keep Pro and Switch plan on web.
