# GYM-241 finish: Download all for saved workouts, Wi-Fi only downloads, resume when the network comes back

**Ticket:** GYM-241 (finish of GYM-241.0, `skill:expo-app`, `skill:offline-sync`) · **Branch:** `mvp2-predownload` from origin/main (f03d88f) · **Date:** 2026-12-09

The first part (`GYM-241-model-storage.md`) left three ticket lines open: Download all for a saved workout, Wi-Fi only unless the person turns on mobile data, and a resumed download when the connection comes back. All three are done here with `@react-native-community/netinfo`, which is already installed (the sync engine uses it). No new package.

## What changed
- **Wi-Fi only rule** (`gymbro/src/exercises/model-core.ts`): `downloadGate(connection, wifiOnly)` returns ok, offline or wifi-only. Only mobile data waits for Wi-Fi; ethernet, unknown and the like download, so a laptop on the web never waits. Only a known "no connection" counts as offline (an unknown state still tries). A saved model plays on mobile data as always: the rule only applies to downloads.
  - An unsaved model on mobile data with Wi-Fi only on is not requested at all; the player shows **Waiting for Wi-Fi** with "This phone is on mobile data and downloads use Wi-Fi only. It downloads by itself on Wi-Fi, or turn off Wi-Fi only downloads in Profile, Settings." and Try again.
  - A download running when the phone moves from Wi-Fi to mobile data (or loses the connection) is stopped; its temporary file is thrown away, so nothing half saved is kept.
  - The first download after the app opens waits for netinfo's first answer and the saved setting (at most 2 seconds), so it never slips out on mobile data before they are known.
- **Resume when the network comes back:** the model source tells `onBack` listeners when downloads may start again (connection back, Wi-Fi back, or Wi-Fi only turned off). The player tries again by itself (no Try again press needed), and a stopped Save for offline or Download all goes on by itself; models already saved are skipped. A stopped download starts again from the beginning (never a half file), which the ticket allows ("resumes or restarts").
- **Network facts** (`gymbro/src/exercises/model-network.ts`): netinfo's `isConnected` and `type` only. `isInternetReachable` is left out on purpose: a failed reachability check must not stop downloads that would work. Started only in builds that download models, so test builds and switch-off builds add no listener and no timer.
- **Wi-Fi only downloads switch** on Profile, in the Settings card under Downloaded exercises (`gymbro/src/profile/downloads-line.tsx`): on by default; off reads "Off: 3D animations also download on mobile data, which may count against your data plan." Kept on the device (`model-prefs.ts`: a small file in the document folder on phones, beside the models folder so Clear does not reset it; `model-prefs.web.ts`: localStorage in the browser).
- **Download all for a saved workout** (`gymbro/src/pick/saved/download-all.tsx`, under each row of Saved workouts on Pick exercises): "1 of 4 3D animations saved on this device" with Download all, then "Saving 2 of 4, 40% of 1.4 MB" with a progress bar, then "All 4 3D animations are saved. They play with no signal." (the button turns to Saved). Notes for a stop: "Saved 1 of 4. Waiting for Wi-Fi: ..." or "Saved 1 of 4. Paused: no connection. Saving goes on by itself when the connection is back."
  - It shares one downloads state with Save for offline on the Workout screen (`gymbro/src/exercises/use-offline-batch.ts`), so only one batch runs at a time and each control shows only its own progress and note. Save for offline now uses the same hook (no change in what it shows).
- **Bundled 50 stay in test builds:** unchanged code (the inline flag in `model-source.ts`); a new unit test reads that exact condition from the file and checks it: test builds (switch on or off) and switch-off builds bundle the 50, a release server build and the storage-mode check build bundle none, `EXPO_PUBLIC_MODEL_SOURCE=bundle` forces them in.

Switch off (no server) and test builds look and behave as before: the model source bundles the 50, Download all, Save for offline, the switch and the network listener do not appear.

## Checks run
- `python3 scripts/check-model-source.py 10`: 21 unit tests, 10 runs, 210 passed, 0 failed. New: the Wi-Fi only rule and netinfo type mapping; mobile data waits with no request while a saved model still plays; `onBack` heard on connection back, Wi-Fi back and mobile data allowed, not otherwise; a download interrupted 10 times (5 by leaving Wi-Fi, 5 by losing the connection) never leaves half a file and saves the whole file when back; Download all waits on mobile data and then skips the saved ones; the first download waits until the network is known; test builds keep the bundled 50. Mutation checks: with the gate test removed from `get`, 2 tests fail; with the stop on network change removed, the interruption test fails.
- `check-model-storage.py` (storage-mode test build against the Storage stand-in, ports 8810 and 8811), now 97 checks a size. New sections: on mobile data an unsaved exercise shows Waiting for Wi-Fi with no request, and plays by itself on Wi-Fi; the switch is a 44 px switch, on by default, stays off after a reload, mobile data then downloads, and it turns back on; Download all on Push day is stopped mid-download by leaving Wi-Fi (Waiting for Wi-Fi note) and finishes by itself on Wi-Fi; Download all on Back, Legs, Glutes is stopped mid-download by losing the connection (Paused note) and finishes by itself when it is back; Profile then shows exactly the 3 models at their manifest size (every file whole) and they play offline; no sideways scroll. The network kind is faked in the page through `navigator.connection`, which netinfo reads on the web.
  - phone 97 checks, tablet 97, desktop 97: 0 failed.
- `scripts/release/release-check.sh`: passed (61 files scanned, 0 hits).
- Not run yet (paused for the flow and design batch): `check-sync.py 3 --bundle` and `check-saved-search.py phone 1` (it has a new check that Download all never shows in a test build) on a fresh switch-off test export.
- `npx tsc --noEmit`, `npx eslint . --max-warnings 0`: clean.

## Screenshots
`media/GYM-241-predownload/`: `wifi-only-<size>.png` (player waiting for Wi-Fi), `wifi-switch-<size>.png` (Profile switch off), `saved-download-waiting-<size>.png` (Download all stopped on mobile data), `saved-download-done-<size>.png` (Push day all saved), at phone, tablet and desktop.

## What waits on Ryan
- Nothing new to approve: netinfo was already installed and expo-file-system was approved on 2026-12-09.
- Decision (simplest safe choice made): the switch shows on the web too, where only Android Chrome reports mobile data; on a laptop it changes nothing. Hide it on the web instead?
- Decision: a stopped download restarts from the beginning when the network is back (the models are 1.3 to 2.1 MB). A byte range resume could come later if Ryan wants it.
- Still from the first part: the upload to Ryan's project and the 10700 migration push (his Approve), and GYM-241.1 on Ryan's Pixel through Expo Go (the phone file and netinfo paths are type checked but have not run on a phone here).

## How to undo
Revert the GYM-241 commit on `mvp2-predownload`.
