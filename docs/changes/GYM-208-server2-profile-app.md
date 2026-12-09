# GYM-208 and server wave 2 stream s9: Profile, avatar, progress photos and Delete account

Branch server2-profile-app (from server2-contracts 1cd189a). App only: no migrations were needed (10400 to 10490 unused).

## What changed
- `gymbro/src/profile/server-core.ts` (new): the adapter logic with every outside part passed in, type-only imports, so node can test it.
  - Load: own `profiles` row (name and number, private details, height, last name change), `profile_cards.avatar_path` (signed link), `body_weight_logs`, `sharing_settings`, `notification_prefs` (no row means every notice on), `progress_photos` (signed links), `photo_analysis_consent`. Every read is filtered to the signed-in person.
  - Name: `change_profile_name(name, new_tag)` and `choose_tag`; the database's plain words are shown for `bad_name`, `tag_taken`, `too_soon`, `needs_pro`, `name_full`, `bad_tag`; anything else gets one plain line (or the no connection line).
  - Picture (GYM-94): Free is refused before anything is sent ("Uploading a profile picture needs Pro. Free shows your initial."). Pro uploads to `avatars/<user id>/<uuid>.<ext>` (jpg, png, webp only), then `set_avatar(path)`; if the bucket or `set_avatar` refuses, the file is removed again and the same needs_pro words show. `remove_avatar()` on any plan.
  - Private details: update of the granted `profiles` columns; a new email goes through `supabase.auth.updateUser` (confirm link).
  - Body: height on `profiles`, weigh-ins to `body_weight_logs` (queued offline through the sync engine, no user_id sent).
  - What friends can see, Let people find me and Notices: own rows in `sharing_settings` and `notification_prefs`, queued offline through the sync engine (device id is the user id).
  - Progress photos: upload to `progress-photos/<user id>/<uuid>.<ext>` then the row (file removed again if the row is refused); today's photo of the same pose is replaced; Delete removes rows and files; Delete all calls `delete_all_my_photos()` and removes every file it names; permission rows in `photo_analysis_consent`.
  - Delete my contact matches: `delete_contact_matches()`.
  - Delete account: `DELETE /v1/account {"confirm": true}` through fetchApi; success signs out (`@/server/auth` signOut clears the sync store); `owner_protected`, `offline`, `unauthorized` and other failures each give a plain line and delete nothing on the device.
- `gymbro/src/profile/server.ts` (new): the real parts (supabase-js, sync engine, fetchApi, `currentUserId()` from `@/server/auth`). Every call answers null when the server is not usable now, and the store keeps its stand-in.
- `gymbro/src/profile/picker.ts` (new): pluggable picker hook `setImagePicker()`. No expo-image-picker yet; test builds pick the bundled `assets/images/favicon.png`, other builds say "Choosing a photo is not set up in this build yet." Loaded only by server.ts.
- `gymbro/src/profile/store.ts`: `live = serverBuild ? require('./server') : null`, `liveProfile()`, `refreshProfile()` (Profile and Progress photos call it on focus), `resetProfile()`, and small helpers `setSharing`, `setNotices`, `setHeight`, `addWeighIn`, `setPhotoPermission` that save on the server when it is on. `ProgressPhoto` gains optional `path` and `url`, `Profile` gains optional `avatarUrl`.
- Cards: name card (server name save, picture upload, Remove photo shown only with the server on), details, body, sharing (incl. Delete my contact matches), notices, photos card and Progress photos screen (add, delete, Delete all, permission) take the server path when live and keep the stand-in otherwise. Photo tiles and the avatar show the real picture when a link exists.
- `gymbro/src/profile/delete-account-card.tsx` (new, GYM-208): Delete account on Profile, asks twice ("Delete your account?" then "Are you sure? This is the last question."), Pro is told first to cancel the store subscription. Switch off: "Not deleted. This build is not connected to the server, so there is no account to delete yet." (nothing deleted, nobody signed out).

## Tests
- `gymbro/src/profile/server.test.ts` with `python3 scripts/check-profile-server.py [times]`: 22 node tests against a fake database and a fake api (paths start with the user id; Free cannot set a picture; bucket and set_avatar refusals clean up; name refusals in plain words; queued rows have the real columns; Delete all removes every named file; load reads only own rows; Delete account sends confirm and signs out; owner_protected, offline and server failure delete nothing).
- `scripts/check-profile.py`: new section 14a for Delete account (both questions, both cancels, stand-in message, stays on Profile, Pro subscription line) and the card in the card list.
- Switch off: tsc and eslint clean; check-sync.py 3 --bundle dist 540 checks, 0 failed (no "supabase" or "gotrue" in the export); check-profile.py phone 272, tablet 273, desktop 273 checks, 0 failed; check-profile-server.py 2 runs, 44 tests passed.

## Not in this stream / left
- Posting and removing a photo comparison (`post_photo_comparison`, `remove_photo_post`) belong to s10 (social/server.ts); Progress photos keeps the stand-in post until the integrator joins them.
- World ranking switches and Leaderboard opening sort are `leaderboard_prefs` (s10). Sign-in ways, Disconnect Facebook and the sign out navigation stay with s6; the profile load fills email and sign-in ways from the Supabase session.
- My suggestions stays a stand-in list with the switch off; with the server on the list starts empty (no read of exercise_feedback planned in this wave).
- The QR code and invite codes stay stand-ins (s10 owns `new_invite_code`).
- The photo comparison AI service is not connected.
- Needs Ryan: expo-image-picker approval (hook ready in picker.ts); the avatars bucket comes from s1's 10020.
