# GYM-20 and friends: social and quality schema (server stream 4)

Tickets: GYM-01.4, 15.1, 15.3, 16.1, 16.4, 20.1, 20.4, 21.3, 21.4, 46.1, 63.2, 68.1, 71.1, 136, 171, 175, 205, 207.

## What changed
Migrations `supabase/migrations/4000` to `4090`. Every table has row level security on, with the rules in plain words above them. The app never writes friendships, blocks, matches, invite codes, photo posts, leaderboard rows, coach rows or tickets directly: it calls the functions named below, or the service writes.

| File | Tables and functions | Replaces in gymbro/src |
|---|---|---|
| 4000 | Seams to the accounts stream: `social_is_pro`, `social_is_developer`, `social_app_team_ids`, `social_register_account_data` (they call `private.is_pro`, `private.is_developer`, `account_roles` and `private.account_data` from SHAPES.md) | |
| 4001 | `notifications` (in-app notices; one per event, retries ignored) | profile notices list |
| 4010 | `friendships` (requested, accepted, declined), `blocks`, `sharing_settings` (all off). `my_friends`, `send_friend_request`, `respond_friend_request`, `undo_decline` (1 minute), `remove_friend`, `block_user`, `unblock_user`, `friend_can_see(owner, kind)`, `friend_sharing(other)`, `social_findable_by_me(target)` | social/store.ts friends, incoming, sent, blocked; profile friends switches, letPeopleFindMe |
| 4020 | `findable_hashes` (service only), `contact_matches` (only matched ids), `contact_match_usage`, `invite_codes`. `match_contacts(hashes)` (2,000 a call, 10,000 a day), `delete_contact_matches`, `new_invite_code`, `redeem_invite_code` | social finders, inviteCode, profile qrVersion |
| 4030 | `progress_photos` (storage path only, owner only), `photo_analysis_consent`, `photo_comparison_posts` (no What changed column). `post_photo_comparison` (Pro, consent, same pose), `remove_photo_post`, `delete_all_my_photos` (returns paths), `photo_post_paths(viewer, post)` (service only, for signed links). Private bucket `progress-photos` and its rules, applied only where a storage schema exists | profile photos, posts, photoPermission |
| 4040 | `activity_posts` (record needs stats; workout, streak, shared need workouts), `kudos`. `activity_feed()` | social posts, kudos |
| 4050 | `exercise_comments` (500 characters, public, App team badge service only), `comment_likes`, `comment_reports` (never hide), `blocked_words` filter. Reply notice trigger (GYM-136), report notice to the owner. `exercise_comments_page(exercise, 'newest' or 'liked', 20, skip)` | workout/community.ts |
| 4060 | `exercise_feedback` (one per category per exercise per UTC day; status and reply service only; notices both ways) | profile suggestions |
| 4070 | `leaderboard_prefs` (world, class, ratio, age all off; ticked and starred classes; opening sort), `leaderboard_rows` (service only, nobody reads), `leaderboard(scope, exercise, range, classes, age group, sort, direction)`, `lift_hold_reasons(...)`, `lift_reviews` (owner sees Pending review) | leaderboard/data.ts rank, leaderboard/store.ts, profile world, leaderboardSort |
| 4080 | `coach_messages`, `coach_usage`. `coach_take_message(uid, day)` (service only; 30 a day on Pro, none on Free, safe under races), `coach_record_usage`, `coach_messages_left(day)` | coach/store.ts, coach/stand-in.ts |
| 4090 | `dev_tickets` (developers read, service writes) | developer/stand-in.ts, store.ts tickets |

Rules worth knowing:
- A declined request still reads as "sent" to the sender (never told); they can ask again after 30 days. The person who declined can send their own request any time.
- A block hides both people from each other everywhere: requests (silently dropped), search, contact matches, posts, kudos, comments, leaderboards, photo links.
- The leaderboard applies every switch when it is read, so turning one off hides the row at once. A Free caller gets no rows, not even their own. Your own row is always there for you, whatever the filters. A hidden ratio comes back as null with `ratio_hidden`; body weight, class and birth year never leave.
- A Free friend sees a Pro friend's photo post; posts stay up after the poster goes back to Free.

## How to test
`supabase/scripts/db-test.sh gym_v4` runs 6 test files (4100 to 4600): friendships and switches, contact matching and invites, posts and photos, comments and suggestions, leaderboard, coach cap and tickets (plus anon reads nothing and row level security is on for all 24 tables). Also checked together with stream 1's 1000 to 1090 migrations and tests in a scratch copy: 12 of 12 pass, including the 1090 delete account guard.

## What is left
- The ranks job (stream 6) fills `leaderboard_rows` (lb, held lifts left out and counted in `held_count`, GYM-151 set rules) and writes `lift_reviews` using `lift_hold_reasons`. `set_log_id` has no foreign key to the training stream's `set_logs`; the integrator can add one.
- The service keeps `findable_hashes` in step with the sign-in email and the Profile phone (hash rule in 4020), sends pushes respecting `notification_prefs`, signs photo links, removes Storage files, writes coach rows and tickets.
- Training stream rules for friends: `using (user_id = auth.uid() or public.friend_can_see(user_id, 'workouts'))` (kinds: workouts, stats, body_weight, photos, leaderboards).
- Friend search by name lives with the accounts stream (`profile_cards`); it should filter with `social_findable_by_me`.
- Challenges and favorites are not here (challenges are a future ticket, favorites are training).
- Hold limits in `lift_hold_reasons` and the blocked word list are starting values for Ryan to confirm.
