# What the app keeps, and where each fact comes from (GYM-247)

DRAFT, 2026-12-09, for Ryan and a lawyer. This is the factual base for the privacy policy (`gymbro/src/legal/text.ts`), the deletion page (`gymbro/public/delete-account.html`) and the store answers (`privacy-labels.md`). If the app or the database changes, change this file first, then the others.

Sources: the database migrations in `supabase/migrations/` (main, f03d88f), `docs/decisions.md`, `CLAUDE.md`, GYM-208 and GYM-148 in `frontend-tickets.md`, and the app code in `gymbro/src/`.

| Data | Where it lives | Who can see it | Why it is kept | Source |
|---|---|---|---|---|
| Email, password (hashed by Supabase Auth), sign-in provider id (Apple, Google, Facebook) | Supabase Auth (`auth.users`) | The person | Sign in | CLAUDE.md (Sign in), `src/auth/server.ts` |
| Profile name and #tag | `public.profiles` | Friends, leaderboards the person joins, comment readers | Shown name | `1010_profiles.sql` |
| First name, last name, phone (optional) | `public.profiles` | The person only | Private details | `1010_profiles.sql`, CLAUDE.md (Profile) |
| Year of birth (optional) | `public.profiles.birth_year` | Used only for age groups on the World ranking | Age group filter | `1010_profiles.sql`, walk-confirmed OP1b |
| Height (optional) | `public.profiles` | The person | Profile | `1010_profiles.sql` |
| Time zone | `public.profiles.time_zone` | Nobody else | Daily ad day, days left on Pro | `1010_profiles.sql` |
| Profile picture | Storage bucket `avatars` | Others where the name shows (Pro to upload) | Profile | `10020_avatars_bucket.sql`, GYM-94 |
| "I am 13 or older" tick | Checked at Create account; not stored as its own field (to confirm) | n/a | Age rule | GYM-148, `src/app/sign-in.tsx` |
| Workouts: sessions, exercises, sets, reps, weights, dates | `workout_sessions`, `session_exercises`, `set_logs` | The person; friends only for what sharing allows | Logging, stats, records | `2010_workout_sessions.sql` |
| Saved workouts, favorites, starred groups, workout settings | `saved_workouts`, `saved_workout_exercises`, `favorites`, `starred_groups`, `workout_settings` | The person | Planning | `2020`, `2030`, `1060` |
| Body weight log | `body_weight_logs` | The person; leaderboards use the weight class only | Trend chart, strength for body weight | `9120_body_weight_logs.sql` |
| Progress photos (pose, date, optional body weight) | `progress_photos` + private Storage | The person only (row rule: own rows) | Timeline and compare | `4030_progress_photos.sql` |
| Permission for AI photo comparison | `photo_analysis_consent` | The person | Ask before the first comparison | `4030_progress_photos.sql`, GYM-175 |
| Posted photo comparisons | `photo_comparison_posts` | Friends | Posting (Pro) | GYM-171, GYM-198 |
| AI coach messages and replies | `coach_messages` | The person | Chat history; sent to Anthropic to answer | `4080_coach.sql`, GYM-19 |
| Coach messages per day | `coach_usage` | Nobody else | 30 a day limit | `9110_coach_message_usage.sql` |
| Friends, requests, blocks | `friendships`, `blocks` | The two people | Social | `4010_friendships.sql` |
| Sharing choices | `sharing_settings`, `leaderboard_prefs` | The person | Off by default | `4010`, `4070`, CLAUDE.md |
| Hashes of the person's own email and phone ("let people find me") | `findable_hashes` | Matching only | Friend finding, off by default | `4020_contacts_and_invites.sql`, GYM-158 |
| Contact matches | `contact_matches`, `contact_match_usage` | The person | Friends from contacts | `4020_contacts_and_invites.sql` |
| Invite codes | `invite_codes` | Link holders | Invite links and QR | `4020` |
| Activity posts, kudos | `activity_posts`, `kudos` | Friends | Friends' activity | `4040_activity_posts.sql` |
| Exercise comments, likes, reports | `exercise_comments`, `comment_likes`, `comment_reports` | Everyone (comments); app team (reports) | Open comments | `4050_exercise_comments.sql` |
| Suggestions | `exercise_feedback` | App team | Suggestion box | `4060_exercise_feedback.sql` |
| YouTube links | `exercise_youtube_videos` | Everyone | Form videos | `3020_exercise_youtube_videos.sql` |
| Leaderboard rows, held lifts | `leaderboard_rows`, `lift_reviews` | Opted-in boards | Leaderboards, 20 lb review | `4070_leaderboard.sql` |
| Plan, Pro periods, store events | `entitlements`, `pro_periods`, `billing_events`, `pro_end_notices` | The person | Pro on and off, reminders | `1020_plan.sql`, GYM-42, GYM-117 |
| Daily ad seen (day and reason) | `ad_views` | Nobody else | Ad once a day | `1050_ad_views.sql` |
| Push token, notice settings, notices | `push_tokens`, `notification_prefs`, `notifications` | The person | Notifications | `1070_notifications.sql`, `4001_notifications.sql` |
| Developer tickets (developer accounts only) | `dev_tickets`, `dev_ticket_creates` | Developers | Developer panel | `4090`, `10300`, `10600` |
| Logs on the device (offline queue) | The phone (SQLite, AsyncStorage) | The person | Offline logging | `src/sync/` |

Deletion: `private.account_data` lists every table that holds a person's rows; `public.delete_account()` and `DELETE /v1/account` remove the rows, the Storage files and the login in one transaction, and a guard test fails if a table could keep a person's rows (GYM-208). Comments: the policy says comments are deleted with the account; confirm `exercise_comments` is in the list (GYM-208.1 checks every table).

Services that handle data (from the decisions log): Supabase (US West dev, paid production before real users, GYM-214), Fly.io San Jose (GYM-215), Anthropic Claude Sonnet 5.5 for the coach (GYM-19), RevenueCat (GYM-42), Google AdMob non-personalized on phones (GYM-42), Resend email (GYM-216), Apple, Google and Facebook sign-in (GYM-03), YouTube playback (GYM-40). Not yet chosen: the photo comparison AI service (GYM-175). Planned but not installed: Sentry crash reports (GYM-24.15), push notifications (MVP item 7). If either is added, the policy and both store forms change.
