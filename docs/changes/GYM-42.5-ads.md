# GYM-42.5, GYM-42.6, GYM-82: real AdMob ads, ready behind the ad interface

Branch `mvp5-ads`. Ryan's answer of 2026-12-08: AdMob on phones, non-personalized only; web banners stay
placeholders. The package `react-native-google-mobile-ads` is NOT approved yet, so nothing was installed. The whole
AdMob service is written and tested against a fake ads module, in files that are only loaded when the package is
present. Today every build behaves as before: placeholder boxes everywhere.

## What is done

**The ad interface** (`gymbro/src/plan/ads-core.ts`, no React Native in it, so Node tests run it):
`AdService` has `ready`, `request(placement)`, `Banner` (the real banner view or null) and `playVideo(request)`,
which returns the outcome (`shown` or `failed`) and a `cancel()`. The rules live here too: every request carries
`requestNonPersonalizedAdsOnly: true`; the web always gets the placeholder service; banner sizes; Pro and first day
rules; when screen 2 skips the ad; when it plays the real ad or the 12 second stand-in.

**The AdMob service** (`gymbro/src/plan/admob-core.ts`): written against the small part of the package it uses,
so it type checks now.
- The SDK starts once, on the first ad (not at app start), set to rated PG at most and not child-directed.
  If it cannot start, that ad fails (Home opens) and the next ad tries again.
- The once-a-day video is an interstitial: it shows as soon as it loads. Closed after playing: `shown`. Error,
  cannot show (v17 rejects `show()`), or not loaded within 8 seconds: `failed`. A cancelled ad (Go Pro tapped,
  screen left) never shows, even if it loads later. Every listener is removed and the ad freed (`destroy()` on
  v17, skipped on older versions).
- `gymbro/src/plan/ads-admob.tsx` is the ONLY file that imports the package. It builds the banner view from
  `BannerAd` (the frame's size key, the non-personalized request; a failed banner removes itself) and hands the
  package to the service.

**The guard (compiled out while the package is missing):**
- `build-tools/inline-test-flag.js` sets `process.env.GYM_ADMOB_PACKAGE` to `'1'` only when the package is in
  `node_modules` (not read from the environment). `src/plan/ads-native.ts` requires `ads-admob.tsx` only then, so
  the minifier drops it from release bundles. `babel.config.js` keys its cache on it.
- `src/plan/ads-native.web.ts`: the web never loads the ad module, whatever is installed.
- `metro.config.js`: while the package is missing it resolves to an empty module, so a development bundle (which
  keeps the dead require) still builds; `ads-admob.tsx` then reports no module and the placeholders stay.
- `tsc` and `eslint` are clean today: the one import line carries `@ts-ignore` and `import/no-unresolved` off.

**Banners (GYM-42.5)** (`gymbro/src/home/banner-ad.tsx`, used with a `spot` prop):
- Three spots, as before: Home after the muscle groups (`home`), the exercise list on Pick exercises
  (`exercise-list`), low on the Exercise page below Why it works (`exercise-page`). Never in the set logger, never
  over the tab bar.
- Sizes: standard AdMob sizes chosen from the screen size and the width the spot really has (measured):
  phone 320 by 50 (BANNER); tablet and desktop the widest that fits: 728 by 90 (LEADERBOARD), else 468 by 60
  (FULL_BANNER), else 320 by 50. The frame never goes wider than its spot (no sideways scroll at 320 wide).
- "Ad" label and "Remove ads" (opens Go Pro, 44 px tall) above the frame.
- Pro, a new account's first day, and the server's ad_status saying no: no banner at all.
- The web and phones without the module: the placeholder box ("An ad shows here.") in the same frame.
  A real banner that fails to load removes the whole banner (no empty box).

**The video ad screen (GYM-42.6, GYM-82)** (`gymbro/src/plan/ad-screen.tsx`):
- Still gated exactly as before: skipped at once for Pro, a first day, a workout in progress, a failed ad, or
  today's ad already shown; in a server build `ad_status()` decides and `record_ad_shown()` counts it.
- With the module ready and a unit id: a "Loading a short ad" card (with Go Pro, no ads, Why am I seeing this, and
  the test-only Skip in test builds) while the AdMob video loads and plays full screen. When it closes, Home opens
  and today's ad counts as shown. If it fails or is too slow, Home opens at once and it does not count.
- Otherwise (the web always, phones today): the 12 second stand-in countdown, unchanged.

**Tests** (fake ads module): `gymbro/src/plan/ads.test.ts`, run by `python3 scripts/check-ads.py [times]`:
21 unit tests (requests, ids, web never gets the module, sizes, Pro and first day, skip rules, every video path
against a fake `react-native-google-mobile-ads`) plus guard checks (only one file imports the package, the web
file never loads it, the babel flag follows the install, metro stands in, the three spots).
Screen check on the web: `scripts/check-ads-screens.py <phone|narrow|tablet|desktop> 1`.

## Checks run (2026-12-09)

- `npx tsc --noEmit` and `npx eslint . --max-warnings 0`: clean.
- `python3 scripts/check-ads.py 3`: 0 failed (21 unit tests per run against the fake ads module, plus guard checks).
- `scripts/check-ads-screens.py`: phone 53, narrow (320) 53, tablet (768) 53, desktop (1440) 53 checks, 0 failed.
- Existing checks on the switch-off test export, phone, 1 rep: check-home 177, check-plan 208, check-pick 85,
  check-workout 197, all 0 failed. `check-plan-server.py`: 24, 0 failed.
- `check-sync.py 3 --bundle dist` on the fresh switch-off export: 709 checks, 0 failed.
- Release: `release-check.sh` web export scanned clean (61 files, 0 hits). Android release export
  (`NODE_ENV=production expo export -p android`) builds without the package and scans clean (0 hits); it
  contains none of the AdMob code (`createForAdRequest`, `tagForUnderAgeOfConsent` absent), proving the file is
  compiled out. The iOS export was not rerun after the last change (same bundler path as Android).

## Screenshots

`docs/changes/media/GYM-42.5-ads/`: `home-`, `exercise-list-`, `exercise-page-` and `ad-screen-` at `phone`
(390 by 844), `narrow` (320 by 700), `tablet` (768 by 1024) and `desktop` (1440 by 900). Phone frames are
320 by 50; the tablet exercise list and the desktop Home pick 468 by 60 or 728 by 90 by the spot's width; the
desktop Exercise page column picks 468 by 60.

## What waits on Ryan

1. **Approve the package** `react-native-google-mobile-ads` (v17 needs React Native 0.86+ with the New
   Architecture, iOS 15.1, Android API 24; the app has RN 0.88, iOS 16+, Android 8+). It does not run in Expo Go:
   it needs a development build (the dev client is ticket 8 of MVP next ten).
2. **An AdMob account** with the app registered for iOS and Android, giving two app ids (`ca-app-pub-...~...`) and
   two unit ids per phone system (one banner, one interstitial video).
3. **Agree to put the unit ids in the app.** They are public ids, not secrets.

## Steps once the package is approved

1. In `gymbro/`: `npx expo install react-native-google-mobile-ads` (and `npx expo install expo-dev-client` if the
   dev client is not in yet).
2. `app.json`, under `expo.plugins`, add (Google's test app ids until Ryan's account exists):

   ```json
   ["react-native-google-mobile-ads", {
     "androidAppId": "ca-app-pub-3940256099942544~3347511713",
     "iosAppId": "ca-app-pub-3940256099942544~1458002511"
   }]
   ```

   Do not also add the old top-level `react-native-google-mobile-ads` block. No `userTrackingUsageDescription`:
   ads are non-personalized, so there is no tracking prompt. Add Google's `skAdNetworkItems` list for iOS when
   going live. Rebuild (`npx expo prebuild` or an EAS development build) after any change here.
3. In `src/plan/ads-admob.tsx`, remove the `@ts-ignore` line and the two `eslint` comments around the import,
   then run `npx tsc --noEmit` and `npx eslint .`.
4. Test ids: test and developer builds already use Google's published test unit ids
   (`src/plan/ads-test-ids.ts`, loaded only in those builds). Nothing to change for testing.
5. Production unit ids: add Ryan's ids as a release id map next to `testIds` in `src/plan/ads.ts` (a release
   build has no unit id today, so even with the package it keeps the placeholders until this step).
   Swap the two app ids in `app.json` for Ryan's at the same time.
6. Check on a phone: Home, the exercise list and the Exercise page show a test banner; screen 2 plays a test
   video once a day; Pro shows none; airplane mode opens Home at once.
7. Note: the package itself contains Google's test ids (its `TestIds` export), so do not add that publisher id to
   the release scanner.

## Open questions (simplest safe choice made)

- A failed banner hides the whole banner (not an empty placeholder). Ryan may prefer the placeholder.
- The video ad gives up after 8 seconds of loading and opens Home without counting it, so the next open that day
  tries again.
- "Loading a short ad" and its line are placeholder words for Ryan to rewrite (listed in `copy.ts`).
- Test-only Skip on the real-ad loading card still counts today's ad as shown (same as on the stand-in).
