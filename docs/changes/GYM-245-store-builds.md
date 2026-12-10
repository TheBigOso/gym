# GYM-245 Store builds: EAS profiles, app ids, permission wording, dev client

Branch `mvp8-store-builds`. Finishes the EAS part of GYM-22.4. A draft: nothing has been built on EAS yet, no package
was installed, and no account was touched.

## What is done

| File | What it holds |
| --- | --- |
| `gymbro/eas.json` | Build profiles development, development-simulator, preview, production, and a production submit profile |
| `gymbro/app.json` | PLACEHOLDER app name, bundleIdentifier and package; version and build numbers; permission reasons; iPad support |
| `gymbro/build-tools/check-store-config.js` | The guard EAS runs before every build (also `npm run check:store`) |
| `gymbro/package.json` | Two scripts only: `check:store` and `eas-build-pre-install` (no new packages) |
| `gymbro/.gitignore` | Ignores `google-service-account*.json` (the Play upload key) |
| `.easignore` | EAS uploads only gymbro/ (78 MB) instead of the 4.7 GB repository |
| `.github/workflows/eas-build.yml` | Config checks on every pull request; EAS builds only when an EXPO_TOKEN secret exists |
| `frontend-tickets.md` | New ticket GYM-245; a note on GYM-22.4 |

### Build profiles (`gymbro/eas.json`)

| Profile | Who it is for | Test flag | Server switch | Models | Output |
| --- | --- | --- | --- | --- | --- |
| development | Ryan's phone, with live reload | on | off | bundled (as today) | development client, internal (APK on Android) |
| development-simulator | iOS simulator | on | off | bundled | simulator build |
| preview | Testers, like today's test builds | on | off | bundled | internal (APK on Android, ad hoc on iPhone) |
| production | The stores | never set | on (`EXPO_PUBLIC_USE_SERVER=1`) | storage (`EXPO_PUBLIC_MODEL_SOURCE=storage`) | store (AAB on Android), build number counted up by EAS |

- Each profile also loads the EAS environment with the same name (`"environment"`). The Supabase address, the
  publishable key and the api address go there with `eas env:create`, not in any file. The app may hold only the
  Supabase address and the publishable key, never a service key; the guard fails on any env name that looks like a
  secret.
- With the switch off (development and preview) the app behaves exactly as today. Production is the only profile with
  the server on.
- Version numbers: `appVersionSource` is `remote`, so EAS keeps the build numbers. The values in app.json (version
  1.0.0, iOS build 1, Android version code 1) seed EAS on the first build; after that `autoIncrement` counts up for
  each production build. The version people see (1.0.0) is still changed by hand in app.json for each release.

### App ids and the name (`gymbro/app.json`)

Clearly marked placeholders, because Ryan has not chosen the name:

| Field | Now | Ryan's choice goes here |
| --- | --- | --- |
| `expo.name` | `PLACEHOLDER App Name` | The name under the icon and in the stores |
| `expo.ios.bundleIdentifier` | `com.placeholder.appname` | For example `com.<your domain>.<app>`. Cannot be changed after the first App Store upload |
| `expo.android.package` | `com.placeholder.appname` | Usually the same as the iOS id. Cannot be changed after the first Play upload |
| `eas.json` `submit.production.ios.ascAppId` | `PLACEHOLDER_APP_STORE_CONNECT_APP_ID` | The number App Store Connect gives the app |

Kept as is on purpose: `slug` `gymbro`, `owner` `thebigosos-team` and `extra.eas.projectId` (set by `eas init`;
changing them breaks the link, and the guard checks them). The `scheme` stays `gymbro` until the name is chosen.

On the web the name shows nowhere today (the app sets no page title and has no web manifest); it only sits in the
embedded config. The guard refuses a production build while any PLACEHOLDER is left, so a placeholder can never reach a store. A
preview build with the placeholder ids works for testing on Android; on iPhone it would register the placeholder id
with Apple, so set the real id before the first iOS build.

### Permission wording

iOS shows these words in its permission box (`ios.infoPlist`):

| Permission | Words |
| --- | --- |
| Camera | Lets you take a progress photo or a profile picture. Photos stay private unless you choose to share them. |
| Photos (pick) | Lets you pick a progress photo or a profile picture from your photos. Only the photo you pick is used. |
| Photos (save) | Lets you save a progress photo to your photos when you ask to. |
| Contacts | Lets you find friends who already use the app. Your contacts are scrambled on your phone first, and your contact list is never uploaded or kept. |

- Contacts wording matches the consent screen Ryan settled in GYM-163 ("scrambled on your phone first", "never upload or
  keep").
- Notifications: neither iPhone nor Android lets an app change the words in the system box. The reason goes in the
  app's own ask just before it. Suggested words for that ask (for the push stream, GYM MVP item 7): "Get a reminder on
  your workout days and know when a friend accepts your request. You can turn these off in Settings."
- Android permissions: camera, contacts and notifications only. The broad photo, video, storage and microphone
  permissions are blocked, because the system photo picker needs no permission and Google Play limits the broad photo
  permission.
- When expo-image-picker and expo-notifications are approved, their plugin options in app.json (`photosPermission`,
  `cameraPermission`) should use the same words as above, or be left out so these stay.
- `ITSAppUsesNonExemptEncryption` is false: the app uses only standard HTTPS, so App Store Connect stops asking the
  export question on every upload.

### The guard (`gymbro/build-tools/check-store-config.js`)

Runs on EAS before every build (`eas-build-pre-install`), on every pull request, and by hand with `npm run check:store`
or `node build-tools/check-store-config.js --profile production`.
- Always: development and preview have the test flag and the switch off; production has no test flag, the switch on
  and models from storage; every permission reason is filled in, with no em dash, en dash or section symbol; the EAS
  link is unchanged; version and build numbers are well formed; no env name looks like a secret.
- Production: no PLACEHOLDER in the name or ids; no test flag in the build environment; on EAS, the Supabase address,
  publishable key and api address must be set in the EAS production environment.
- Development: refused until expo-dev-client is installed, with a message that points here.

### The workflow (`.github/workflows/eas-build.yml`)

- Every pull request that touches gymbro/: installs, runs the guard, reports the production guard as a notice, and
  checks the app config resolves. No Expo account needed.
- If the repository has an `EXPO_TOKEN` secret: queues an Android preview build on each such pull request (iOS waits
  for the Apple account). Without the secret the build job is skipped with a notice and the workflow still passes.
- By hand (Actions tab, EAS build, Run workflow): pick the profile and the platform.
- Builds are queued with `--no-wait`; follow them on expo.dev. Each build uses EAS build minutes (Ryan's plan limits
  apply).

### Where expo-dev-client goes

Not approved yet, so not installed. When Ryan approves it: in gymbro/, run `npx expo install expo-dev-client` and
commit package.json and package-lock.json. Nothing else changes: the development profile already sets
`developmentClient: true`, and the guard stops refusing development builds once the package is in package.json.

## What waits on Ryan

1. **App name.** Choose the name, then the bundle id and package (usually `com.<domain>.<app>`). Replace the three
   PLACEHOLDER values in app.json. These ids cannot change after the first store upload.
2. **Expo / EAS account.** Already linked: `eas init` set owner `thebigosos-team` and the project id. Still to do:
   - Create an access token at expo.dev (Account settings, Access tokens) and add it to GitHub as the repository
     secret `EXPO_TOKEN` (Settings, Secrets and variables, Actions). Until then the workflow skips builds.
   - Add the production values to the EAS production environment: `eas env:create --environment production` for
     `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY` and `EXPO_PUBLIC_API_URL` (not secrets, but they
     belong to the production go-live, MVP item 9).
   - Run the first build of each platform once from your PC (`npx eas-cli@latest build -p android --profile preview`)
     so EAS can create the signing key with your OK. After that CI can build without questions.
3. **Apple Developer.** Join the Apple Developer Program (99 dollars a year), then create the app in App Store Connect
   with the chosen bundle id and put its number in `eas.json` (`ascAppId`). EAS can then make the certificates
   (`eas credentials`). For ad hoc preview builds, register test iPhones with `eas device:create`.
4. **Google Play.** Create the Play Console account (25 dollars once), create the app with the chosen package, and
   make a service account with release rights. Save its key as `gymbro/google-service-account.json` on your PC only
   (git ignores it), or upload it to EAS. The first Android upload to Play must be done by hand in the console; after
   that `eas submit` can upload to the internal track.
5. **Package approval.** expo-dev-client (see above).
6. **Question.** app.json locks the app to portrait, but GYM-22 says tablets work in portrait and landscape. Keep
   portrait for the first release, or turn on rotation for tablets?

## Checks

- `npx tsc --noEmit`: clean. `npx eslint . --max-warnings 0`: clean.
- Guard: passes on the committed config; production guard fails with the three PLACEHOLDER lines, as it should;
  development guard fails on the missing expo-dev-client, as it should.
- `npx expo config --type public` resolves the new name, ids, build numbers and permission reasons.
- `.easignore`: tested with git's own ignore rules against the tracked files: 651 files of gymbro/ (78 MB) kept, the
  other 12,957 left out.
- `check-sync.py 3 --bundle dist` on a fresh switch off export (test flag on): 697 checks, 117 unit tests, bundle checked, 0 failed.
- `check-shell.py phone 1` against that export: 402 checks, 0 failed.
- `scripts/release/release-check.sh` (web): 386 files exported, 61 bundles scanned, 0 hits, RELEASE CHECK PASSED.
- Not run here: a real EAS build (needs the EXPO_TOKEN and Ryan's OK on build minutes) and the workflow on GitHub (runs
  on the first pull request).

## Screenshots

No screen changed in this ticket (config and CI only), so there is nothing new to show at phone, tablet or desktop.
The shell check at phone confirms the app still opens and moves around the same as before.
