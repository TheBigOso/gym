# GYM-97.1: Sign in, session and two-factor (server wave 2, stream s6)

## What changed
With the server switch OFF (the default) nothing changes: the Sign in screen, the session stand-in and the test
address overrides behave as before, and none of the new code is in the bundle.

With the switch ON (`EXPO_PUBLIC_USE_SERVER=1` plus the Supabase address and publishable key):
- `src/auth/server.ts` (new): the auth adapter. `createAuthServer(parts)` takes every outside piece as a part
  (client, redirect address, browser, sync store), so it is unit tested against a fake Supabase auth;
  `authServer()` is the app's one instance. It keeps one snapshot: `signed-out`, `needs-profile`,
  `needs-two-factor`, `ready`, with the account facts read from `profiles`, `entitlements`, `account_roles` and
  `ad_status()`. `onAuthStateChange` keeps it current.
- Sign in screen (`src/app/sign-in.tsx`): email and password sign in and Create account; Email me a sign-in link
  (`signInWithOtp`); Forgot password (`resetPasswordForEmail`) and a Set a new password step after the link
  (`src/auth/new-password.tsx`); Apple, Google and Facebook through `signInWithOAuth` with PKCE (web: whole page
  redirect, finished by `detectSessionInUrl`; phones: `expo-web-browser` `openAuthSessionAsync`, then
  `exchangeCodeForSession`). One message for a wrong email or password: "Wrong email or password." The step shown
  comes from the server: profile name (live check through `name_problem`, save through `create_profile`, the server
  gives the number), two-factor, new password. Once through, the screen sends the person on (Home on Pro or on a
  no-ads day, else the ad). The Test only box is hidden.
- Two-factor (`src/auth/mfa.tsx`): the owner or a developer at aal1 must pass it before anything else. First time:
  QR code plus the key in groups of 4, then the 6 digit code (`mfa.enroll`, `challengeAndVerify`); after that just
  the code. Half-finished authenticators are removed before a new one is added. `isDeveloper` is true only at
  aal2, so the Developer panel stays hidden until then.
- `src/state/session.ts`: `signedIn`, `profileName`, `plan`, `proPeriod`, `proEndsInDays`, `isDeveloper` and
  `noAdsToday` come from the server; the address overrides for them are ignored. Setting `signedIn` false (the
  Menu's Sign out) also signs out of Supabase. Signing out or a different person clears the last person's facts.
- `src/server/auth.ts`: `useAuth()`, `currentUserId()` (from the cached session, no wait), `signOut()` (sends the
  outbox for up to 5 seconds, signs out of Supabase on this device, clears the local sync store) are real. New:
  `useAuthReady()` and `twoFactorPath` ('/sign-in?step=mfa', for needs_two_factor).
- `src/app/_layout.tsx`: the splash also waits for the stored sign-in to be read (auth gate only).
- `src/server/client.ts`: `flowType: 'pkce'`.

## How to test
- `python3 scripts/check-auth-server.py 3` (20 unit tests per run against a fake Supabase auth).
- `npx tsc --noEmit`, `npx eslint . --max-warnings 0`, `python3 scripts/check-sync.py 3 --bundle dist`.
- Switch off: `check-sign-in.py` at phone, tablet, desktop, same results as main.

## Checks (switch off)
- check-auth-server.py: 20 of 20 unit tests, 3 runs, 0 failed.
- check-sync.py 3 --bundle dist: 540 checks, 0 failed, and the bundle has no "supabase" or "gotrue".
- check-sign-in.py: phone 105, tablet 106, desktop 106 checks, 0 failed.
- tsc and eslint clean.

## Bundle note (for every stream)
`serverBuild ? require('./server') : null` with serverBuild imported from @/server/gate does NOT drop the require:
the build folds only a literal condition in the same file, before it collects require() calls. The first export of
this stream had supabase-js in the switch-off bundle for that reason. This stream writes the condition in place:
`process.env.EXPO_PUBLIC_USE_SERVER === '1' ? require('...') : null`.

## Left for Ryan and others
- Supabase dashboard (Ryan): TOTP MFA on, Site URL, redirect URLs `gymbro://sign-in` and `<site>/sign-in`, email
  confirm on or off, Apple, Google and Facebook providers. Until a provider is on, its button says it is not set up.
- Phones come back to `gymbro://sign-in` (not `gymbro://auth-callback` as the plan said), so the existing Sign in
  route takes the code and no new route file is needed.
- PKCE: an email link must be opened on the same phone or browser that asked for it; the screen says so otherwise.
- With no signal at start, a stored sign-in lets the person in with what the device knew; developer status is
  never assumed.
