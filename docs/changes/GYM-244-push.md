# GYM-244: push notifications (device token, register at sign in, and the sends for GYM-200 and GYM-136)

**Ticket:** GYM-244 (new, MVP next ten item 7) · **Branch:** `mvp7-push` from origin/main (f03d88f) · **Date:** 2026-12-09

## What Ryan said
"Our focus should be delivering an MVP to what we've agreed upon." Push notifications serve two settled tickets: GYM-200 (an email and a phone notification 30, 14 and 3 days before a cancelled Pro ends, following the notification setting) and GYM-136 (a reply to a comment notifies the writer inside the app and on the phone, can be switched off on Profile, not sent for a reply to your own comment). expo-notifications is not approved yet, so the app half is written behind a guard and the server half is finished.

## Done now: the server sends
- **Reply pushes (GYM-136):** new worker job `pushes` (`services/crates/worker/src/jobs/pushes.rs`), every minute at second 45. It sends each new `comment_reply` notice to the writer's phones once. The notice itself is still made by the database (`exercise_comments_notify_reply`, 4050), which already skips replies to your own comment and blocked people.
  - Follows `notification_prefs`: `push_enabled` (master switch) and `comment_replies`. No row means every switch is on (Ryan, 2026-12-07).
  - Only fresh notices: under an hour old, not yet read in the app, and the reply still exists. So the first run after a deploy or downtime never pushes a pile of old notices, and a deleted reply pushes nothing.
  - Each notice is claimed in the new table `notification_pushes` before sending, so a restart or two workers at once never send twice. A failed send (Expo down, every token dead) gives the claim back and the next minute tries again. Dead tokens (`DeviceNotRegistered`) are removed.
  - The phone shows "Ana#12 replied to your comment" with the start of the reply (one line, at most 120 characters). The data carries `kind: comment_reply`, `exercise_id`, `comment_id` and `notification_id` for the tap.
- **Pro end pushes (GYM-200):** already in the `notices` job (30, 14 and 3 days, once each, following `push_enabled` and `pro_ending`; email always). Its sending code now shares `deliver` and `tokens_for` with the reply pushes (chunks of 100 for Expo, dead token removal). Behavior unchanged; its two tests still pass. The data carries `kind: pro_ending` for the tap.
- **Migration** `supabase/migrations/10800_notification_pushes.sql`: the service-only claim table (row level security on, no policy, all rights revoked from public, anon and authenticated, granted to service_role only), and a partial index on reply notices by time. No new function, so nothing to pin; sign out uses a plain delete allowed by "remove own push tokens" (1070). Not pushed to the dev project (the integrator does that).
- `gymbro-worker list` and `gymbro-worker once pushes` know the new job.

## Written, waits on the package: the app half
All in `gymbro/src/push/`:
- `core.ts`: the rules with every phone and server call passed in (node tested).
  - **Sign in:** after the account facts load with a profile (`src/auth/server.ts`), the phone's Expo push token is saved with `register_push_token` only if the phone already allows notices. Nothing is asked at sign in or at launch. Repeated account refreshes save it once. Signing in as someone else moves the token (the database call does that).
  - **The right moment to ask:** after the person posts a comment (a reply would notify them), once per phone; and whenever they switch a notice on under Profile, Notices. If the phone said no for good, it is never asked again.
  - **Sign out:** this phone's token row is deleted while the session still works (before Supabase sign out, 3 second limit), so the next person on the phone gets nothing meant for the last one.
  - **Tap:** a reply opens that exercise on Workout and scrolls to Comments (`/workout?jump=comments`; an exercise that is one of today's picks becomes the one on screen, any other is shown to view, as from search). A Pro end notice opens Go Pro. A tap that opened the app before sign in waits and opens after it. Unknown data just opens the app.
  - Phones only: the web and simulators do nothing.
- `native.ts`: binds core to expo-notifications (foreground banners, the Android "Notices" channel, permission, `getExpoPushTokenAsync` with the EAS project id from app.json, tap and token change listeners), expo-device, AsyncStorage and the router.
- `server.ts`: the two Supabase calls (`register_push_token`, delete own `push_tokens` row).
- `index.ts`: `askForPush(moment)`, the one call screens make (Comments Post in `src/workout/sections.tsx`, the Notices switches in `src/profile/settings-card.tsx`).
- **Compiled out until the package is there:** `build-tools/inline-test-flag.js` writes `EXPO_PUBLIC_PUSH_PACKAGE` as `'1'` only when `gymbro/node_modules/expo-notifications/package.json` exists (and `babel.config.js` caches by it). `src/push/index.ts` and `src/auth/server.ts` test it inline, so without the package the build drops their `require()` of `native.ts` and no push code is in any bundle (`check-push.py --bundle` proves it). `index.ts` also needs the server switch. expo-notifications is loaded with `require()` and typed by a small local type, so `tsc` and eslint pass without it. `EXPO_PUBLIC_PUSH_PACKAGE=0` turns it off even with the package.
- **Workout screen:** reads `?jump=comments`, scrolls to Comments once the exercise is on screen, then drops the word from the address (so Back and reload do not jump again). This is the only visible change, and only when that address is opened.

## What waits on Ryan
1. **Approve expo-notifications.** Then, in `gymbro/`: `npx expo install expo-notifications` and add `"expo-notifications"` to `plugins` in `app.json` (optionally `["expo-notifications", { "color": "#FF6B00" }]` and a small white notification icon). Nothing else in the code changes: the next export compiles `src/push/native.ts` in by itself.
2. **Push keys (Expo push service):**
   - iOS: an Apple Push Notifications key (.p8) from the Apple Developer account (Certificates, Identifiers and Profiles, Keys, enable APNs). `eas credentials` (iOS, production) can make and upload it, or upload the .p8 there.
   - Android: a Firebase project for the app id, the `google-services.json` file (referenced from `app.json` `android.googleServicesFile`), and the FCM V1 service account key uploaded with `eas credentials` (Android, Google Service Account, push notifications).
   - Optional: turn on Expo "enhanced push security" and set `EXPO_ACCESS_TOKEN` for the worker (Fly secret; `.env.example` already lists it). Without it the worker sends with no token, which Expo accepts.
3. **A development build** (`expo-dev-client`, MVP item 8): push does not work in Expo Go on Android or in any simulator. Then GYM-244.1 on real iOS and Android phones.
4. The worker already sends once deployed with `DATABASE_URL` (MVP item 9); until phones register tokens there is simply nobody to send to.

## Open points (simplest safe choice taken)
- A notice switched off and then on again within the hour: a reply that came while off is pushed late (within the hour). Ryan has not said; harmless.
- Friend request and request accepted notices are not pushed yet (their switches exist in notification_prefs). Adding them is one line each in `pushes.rs` (kind and switch); no ticket asks for phone pushes of those yet.
- Reply pushes need the reply still to exist: a reply deleted before the minute passes sends nothing.

## Checks run
- `cargo test -p gymbro-worker -p gymbro-clients` (local Postgres): worker 3 unit and 14 database tests pass, including the two new ones (a reply pushes once with two workers at once and four later runs; replies off, phone notifications off, no phone, read, older than an hour and deleted replies push nothing; the message names the sender, flattens the reply and carries the tap data; Expo down gives the claim back; a dead token is removed and nothing more is tried; a new phone within the hour gets it once). The two GYM-200 notice tests still pass on the shared sending code. Clients 15 and 15 pass. `cargo clippy --all-targets -D warnings` and `cargo fmt --check` clean.
- `supabase/scripts/db-test.sh gym_mvp7`: every migration including 10800, tests passed 42, failed 0. The new `10800_notification_pushes.test.sql`: row level security on, no policy, nobody but the service reads, claims or removes claims, a claim happens once, deleting the notice removes its claim; register moves a token between accounts, a person removes only their own token, visitors cannot register. `9990_fix_function_grants` still passes.
- `python3 scripts/check-push.py 10 --bundle dist` (from gymbro/): 10 unit tests, 10 runs, 100 passed; the build flag is '' without the package and with `EXPO_PUBLIC_PUSH_PACKAGE=0`; no push code in a fresh switch-off export.
- `check-push.py --screen` on a fresh switch-off test export (port 8860): phone, tablet and desktop 7 checks each, 0 failed (Comments below the fold before; after opening `/workout?jump=comments` Comments is at the top, the word is gone from the address, no sideways scroll, no page errors). Screenshots: `media/GYM-244-push/jump-comments-phone.png`, `-tablet.png`, `-desktop.png`.
- `check-auth-server.py`: 25 unit tests pass, including two new ones (ready after sign in with a profile; the token removal runs before Supabase sign out; a removal that hangs holds sign out for at most 3 seconds).
- `check-sync.py 3 --bundle dist` on the fresh switch-off export: 707 checks, 0 failed.
- `check-workout.py phone 1`: 197 checks, 0 failed. `check-profile.py phone 1`: 272 checks, 0 failed.
- `npx tsc --noEmit` and `npx eslint . --max-warnings 0`: clean.
- `scripts/release/release-check.sh`: RELEASE CHECK PASSED.
- Proof that installing the package turns the code on: with a throwaway stand-in `node_modules/expo-notifications` (removed right after, never committed), a server web export holds `getExpoPushTokenAsync` (3 files), `register_push_token` (2) and `addNotificationResponseReceivedListener` (3); without it, `check-push.py --bundle` finds none.
- Not run: native exports (`release-check.sh --native`), because the package is not installed. The phone behavior needs real devices after the install (GYM-244.1).
