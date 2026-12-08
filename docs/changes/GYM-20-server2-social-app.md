# GYM-20, GYM-68.1: Social and Leaderboard on the server (server wave 2, stream s10)

## What changed
- `gymbro/src/social/server.ts` (new): the Social adapter. Friends and requests (`my_friends`), search (`find_people`),
  `send_friend_request`, `respond_friend_request`, `undo_decline`, `remove_friend`, `block_user`, `unblock_user`,
  own blocks (`blocks`), a friend's page (`friend_sharing`, `friend_workouts`), the feed (`activity_feed`), kudos
  (insert or delete a `kudos` row), Remove (`remove_photo_post`, or `activity_posts.removed_at`), invite codes
  (`invite_codes`, `new_invite_code`, `redeem_invite_code`), `post_photo_comparison`. Names come from `profile_cards`.
  Every refusal becomes plain words (for example "That request is no longer there."), no signal becomes
  "No connection. Try again when you have a signal."
- `gymbro/src/leaderboard/server.ts` (new): `public.leaderboard(...)` mapped to the Ranking shape (names from
  `profile_cards`, own row named with the session name, a hidden ratio is a dash, held lifts only on the own row).
  Free never asks and gets no rows (GYM-150). The `leaderboard_prefs` row (world switches, ticked and starred
  classes, opening sort) is read once and written through the sync engine.
- `social/store.ts`: with the switch on, every button changes the screen at once and sends the change; a refusal
  puts it back and says why. `refreshSocial()` runs each time Social opens. New store functions: `requestSearch`,
  `loadFriendPage`, `friendPage`, `unblockPerson`, `redeemInvite`, `postPhotoComparison`.
- `leaderboard/store.ts`: `useRanking()` (stand-in ranks with the switch off, the server's answer with it on, newest
  question wins), `loadLeaderboardPrefs()`, `saveLeaderboardPrefs()` (on a privacy switch, a class tick or star,
  and on each opening of the Leaderboard to send changes made on Profile).
- Screens: `find-friends.tsx` asks the server as you type; `sheets.tsx` friend page reads `friendPage`;
  `social-screen.tsx` refreshes on focus; `leaderboard-screen.tsx` uses `useRanking` and shows a load error line.
- No migrations were needed (block 10500 to 10590 unused).

## Switch off
Nothing changes: stores load `./server` only behind `process.env.EXPO_PUBLIC_USE_SERVER === '1' ? require('./server') : null` (written inline so the minifier drops it), and every new path
checks the switch and a signed-in id at run time. check-social and check-leaderboard results match main.

## Stand-ins kept
- Contacts, Facebook and Google matching: with the switch on they find nobody yet (stand-in people are not real
  accounts, and `match_contacts` waits for the phone build); invite links still work.
- QR code drawing, the invite link domain (`gymbro.example`), the body weight used for "your class" on the
  Leaderboard (`standInMe.bodyWeight`; stream s8 owns body weight).
- The friend page lines for Stats and Body weight say "Shared" (no friend stats call is wired yet).

## How to test
- `python3 scripts/check-social-server.py` (18 node unit tests against a fake Supabase: row mapping, Free gets no
  rows, a blocked user disappears from friends, feed, search and the board, kudos columns, Remove, invite codes,
  plain words for refusals and no signal, leaderboard_prefs row shape).
- `npx tsc --noEmit`, `npx eslint . --max-warnings 0`, `python3 scripts/check-sync.py 3`.
- `check-social.py` and `check-leaderboard.py` at phone, tablet, desktop with the switch off.

## Left for others
- Profile (s9): the world switches and "Leaderboard opens sorted by" are saved when the Leaderboard next opens; for
  an immediate save, call `saveLeaderboardPrefs()` from `@/leaderboard/store` after those `setProfile` changes.
  Progress photos (s9): call `postPhotoComparison(lastId, todayId)` from `@/social/store` to post with the switch on.
- No screen redeems an invite code yet (deep link `/invite/<code>`): `redeemInvite(code)` is ready.
- `src/server/auth.ts` is still the Phase 0 stub (null user), so the server paths stay idle until s6 lands.
