# GYM-94.4 and GYM-12: photo picking for the profile picture and progress photos

Branch mvp6-photos (from origin/main f03d88f). App only: no migration, no new package.

## What is done
- **Web photo picking works now, with no package.** A plain file input opens the computer's file window (a phone browser offers its own camera and photo library from the same input). The picture is opened by the browser, which follows the photo's rotation, and then:
  - a profile picture is cropped to the middle square and saved at 512 by 512;
  - a progress photo keeps its shape and its longer side is at most 1600 pixels;
  - it is saved as a JPEG, lower quality and then smaller each round, until it is under the limit: 2 MB for a profile picture (the avatars bucket's own limit, migration 10020) and 4 MB for a progress photo (an app choice, see below). Re-drawing also drops the location and camera details a photo file can carry.
- **Profile, Change photo (Pro):** camera or library (phones only), then a review of the square crop in a circle with Save picture, Choose another and Cancel. Nothing is sent before Save picture. Free still gets the locked card and the initial (GYM-94).
- **Progress photos (screen 9a) and the Profile card:** Take today's photo, or Add a progress photo and a pose, then camera or library. The Today frame shows the photo with "Getting it ready..." and then "Uploading..." until it is saved: "Today's Front photo saved for 9 Dec 2026. Only you can see it." (the words from the 09a spec).
- **Compare flow (Pro, GYM-173):** View side by side opens last time and today large, with their dates and weights, "28 days apart" and "Body weight change: -2.8 lb" in the person's units. It runs on the phone only and sends nothing. Escape or Close shuts it. It is not shown on Free (GYM-176) or while a photo is uploading. The What changed card and its permission question are unchanged.
- **Upload states and errors in plain words:** choosing, getting ready, review, uploading, saved, failed. Every failure has its own line: closed without a photo ("No profile picture chosen. Nothing changed."), camera refused ("Allow the camera when gymbro asks" or, when the phone will not ask again, "Turn on Camera for gymbro in your phone's settings"), with "Choose from library instead"; no camera on the device; not a picture; still too big; picker broken; no picker in this build. A failed upload (no connection, server error) keeps the ready photo and Try again sends it again without picking again. Refusals that sending again cannot fix (needs Pro, not a picture, too big) show no Try again.
- **Server on:** `server.ts` changeAvatar and addPhoto now take the ready photo; `server-core.ts` refuses a file over the limit before anything is sent (codes `too_big`, `bad_image`).
- **Phone picker written, not in any build yet:** `src/profile/picker-native.ts` with expo-image-picker (camera permission prompt, denied and "will not ask again" states, the picker's own square crop box for avatars, no library permission needed on iOS 14+ and Android 13+) and expo-image-manipulator when it is there (crop, shrink and compress under the limit with the same rules as the web). `build-tools/optional-packages.js` sets `EXPO_PUBLIC_IMAGE_PICKER` and `EXPO_PUBLIC_IMAGE_MANIPULATOR` to '1' only when that package is installed, `inline-test-flag.js` writes the value into every bundle, and `picker.ts` loads the file only behind `process.env.EXPO_PUBLIC_IMAGE_PICKER === '1'`, so Metro drops the require today (the test export built with the package absent, which it could not do if the require were kept). The file types the calls it makes itself, so tsc and eslint stay clean without the package.

## Files
- New: `gymbro/src/profile/photo-core.ts` (crop, size, compress loop, the upload state machine, plain words, change summary; no run time imports), `picker-web.ts`, `picker-native.ts`, `picker-fake.ts`, `photo-actions.ts` (server upload, or the local test upload), `photo-upload.tsx` (the hook and the panel), `photo.test.ts`, `gymbro/build-tools/optional-packages.js`, `gymbro/scripts/check-photos.py`.
- Changed: `picker.ts` (which picker), `server.ts`, `server-core.ts`, `name-card.tsx`, `photos-card.tsx`, `progress-photos-screen.tsx`, `babel.config.js` (cache key), `inline-test-flag.js`, `scripts/check-profile-server.py` (runs photo.test.ts too; allows server-core's one import of photo-core, which itself imports nothing).

## Switch off
Nothing changes without `?picker=` in the address: Change photo still sets the stand-in "Photo" circle and Take today's photo still adds a stand-in tile, with the same words. The picker code is loaded only behind the server switch or the test flag, so a switch-off release bundle has none of it (release-check below).

Test builds only, for checks and for trying it in a browser with the switch off: `?picker=web` (the real file input), `fake`, `denied`, `denied-final`, `no-camera`, `canceled`, `bad`, `big`, `failed`, `none`, and `?upload=slow|offline-once|offline|failed|needs-pro`. With these the photo is kept on the device only, and the saved line says so.

## Checks
- `npx tsc --noEmit` and `npx eslint . --max-warnings 0`: clean.
- `python3 scripts/check-profile-server.py 3`: 42 node tests per run (22 server adapter, 20 photo flow with the fake picker), 0 failed.
- `scripts/check-photos.py` (new, real Chrome, real files made with Pillow: a 12 megapixel 11 MB JPEG, a 19 MB PNG, a text file): RESULTS_PHOTOS
- `scripts/check-profile.py` (unchanged behaviour with the switch off): RESULTS_PROFILE
- `check-sync.py 3 --bundle dist` on a fresh switch-off test export: RESULTS_SYNC
- `scripts/release/release-check.sh`: RESULTS_RELEASE

## Proof
Screenshots in `docs/changes/media/GYM-94.4-photo-picking/`: phone avatar camera or library, avatar review (square crop), avatar saved, camera refused for good, upload offline with Try again, 9a uploading, 9a saved, 9a side by side, Profile card with a real photo; tablet and desktop for the side by side and the review; a short phone recording `phone-flow.mp4`.

## Waits on Ryan
1. **Approve expo-image-picker** (and, recommended, expo-image-manipulator, which shrinks and compresses on the phone the same way the web does; without it the picker's own compression is used and a picture still over the limit is refused in plain words). Then:
   1. `cd gymbro && npx expo install expo-image-picker expo-image-manipulator`
   2. Add the permission text to `gymbro/app.json` under `expo.plugins` (the words are a suggestion, Ryan to approve):
      ```json
      ["expo-image-picker", {
        "cameraPermission": "gymbro uses the camera so you can take a profile picture or a progress photo. Photos stay private unless you share them.",
        "photosPermission": "gymbro opens your photos so you can pick a profile picture or a progress photo. Only the photo you pick is used.",
        "microphonePermission": false
      }]
      ```
      On iOS these become NSCameraUsageDescription and NSPhotoLibraryUsageDescription. On Android the camera permission is added; the system photo picker needs no storage permission, so if the merged manifest lists READ_MEDIA_IMAGES, READ_MEDIA_VIDEO or RECORD_AUDIO, add them to `expo.android.blockedPermissions` (Play review asks about them).
   3. Make a new development build (the package has native code), for example `npx expo run:ios` or an EAS development build. Nothing else changes in the code: `node -e "const o=require('./build-tools/optional-packages');console.log(Object.keys(o.OPTIONAL).map(o.optionalFlag))"` prints `[ '1', '1' ]` once both are installed, and picker-native.ts is in the phone bundles. Set `EXPO_PUBLIC_IMAGE_PICKER=0` to leave it out of a build anyway.
   4. Try on a phone: Change photo (Pro), Take a photo, say Don't Allow (the line and Choose from library instead), allow it in Settings, take one, crop it, Save picture; Progress photos, Take today's photo from the library.
2. **Progress photo size limit:** the progress-photos bucket (migration 4030) has no file_size_limit or allowed types. The app keeps photos under 4 MB at 1600 pixels; a migration could set `file_size_limit = 4194304` and `allowed_mime_types = {image/jpeg,image/png,image/webp}` like the avatars bucket. Not done here (not my range); say if 4 MB and 1600 pixels are right.
3. **Permission words** above, and the review line "This is how your picture will look. Save it?".
4. Still open from the tickets, unchanged: which clock decides "today" near midnight (GYM-174; the app still sends its own day), and whether Free sees the outline of the last photo while taking today's (GYM-176).
5. The phone path cannot be run here (no package, no device); it is written against expo-image-picker 17 and expo-image-manipulator 14 (SDK 58) and checked only by tsc and eslint.
