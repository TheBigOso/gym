# GYM-01 accounts schema (server wave 1, stream 1)

**Tickets:** GYM-01.1, GYM-01.5, GYM-11.6, GYM-38.3, GYM-43.1, GYM-77.1, GYM-42.2, GYM-75.1, GYM-74.1, GYM-94.2, and the data side of GYM-208 (Delete account) · **Skill lane:** `skill:postgres` · **Branch:** server1-accounts
**Date:** 2026-12-08

## What changed
The database now has the accounts part of the server: profiles with name#tag, what other people see of a person, owner and developer status, the Free or Pro plan, the once-a-day ad record, workout settings, notification settings and phone tokens, and the data side of Delete account. Nothing was pushed to Supabase; the integrator does that.

## Why
These replace the app's stand-in stores for the session plan, profile name, developer list, plan and ad record, and workout settings (`gymbro/src/state/session.ts`, `profile/store.ts`, `developer/store.ts`, `plan/plan-store.ts`, `workout-settings/store.ts`), and every other server stream builds on `profiles`.

## The rules, in plain words
- **Profiles:** a person reads and changes only their own row, and only the private fields (first and last name, phone, birth year, height, time zone). The name, number and picture change only through the server calls. Nobody else reads the table. The login email stays in Supabase Auth.
- **Name#tag (GYM-11.6, GYM-97, GYM-169, GYM-170, GYM-197):** 1 to 24 characters, letters, numbers, spaces and underscores; reserved names (admin, support, gymbro and others) and offensive words refused. Name and number are unique together, ignoring capitals. The server gives the number at the first login; choosing it needs Pro and is kept for good on Free. A Free person renaming into a taken pair gets a new number; a Pro person is asked to pick another. One change every 30 days, except the first number choice after buying Pro.
- **Profile cards:** every signed-in person sees name#tag, and the picture only while its owner is Pro. Signed-out visitors see nothing.
- **Plan (GYM-42.2, GYM-75.1, GYM-94.2, GYM-117):** a person reads their own plan; only the service writes it, through one function that also opens and closes paid periods. Nobody can make themselves Pro. Cancelled Pro runs to its end date; a failed payment turns Pro off with a flag.
- **Developer status (GYM-43.1, GYM-77, GYM-185):** only the owner, signed in with two-factor, gives and removes it. The owner row is set by hand in SQL and can never be removed, even by the service. Developers read the list; others read nothing.
- **Ads (GYM-74.1, GYM-111):** one call answers whether to play today's video ad and show banners, and whether the account is Pro. Pro: no ads. A new person's whole first day: no ads. The day is counted in the person's own time zone. A person can record only today's ad, only for themselves.
- **Workout settings (GYM-38.3, GYM-180, GYM-183, GYM-195):** own row only. One goal of five, one style of six; starts at Muscle size, Straight sets, 4 sets of 10, pounds. A new style fills the standard sets and reps.
- **Delete account (GYM-208):** a service-only function removes the person's rows from every registered table and returns the Storage files to remove. name#tag is free at once. The owner cannot be deleted. Other streams hook in by adding their tables to `private.account_data` (see `supabase/SHAPES.md`); a guard test fails if any table could keep a person's rows.

## How it was tested
`supabase/scripts/db-test.sh gym_v1` on the local PostgreSQL 16 with the auth stand-in. Six test files, about 210 checks, each file rolled back at the end. Run 10 times in a row:

```
     10 migrations ok, tests passed 6, failed 0
```

Sample, as user A making a profile and then user B trying to read it and to make themselves Pro:

```
 profile_name | tag_number |      time_zone
 TheBigOso    |        617 | America/Los_Angeles
 show_video_ad | show_banners | is_pro |   today
 f             | f            | f      | 2026-12-08      (first day: no ads)
 profiles_b_can_read
                   0
ERROR:  permission denied for table entitlements
```

What the tests prove: no cross-user reads of profiles, plans, settings, notices, ad days, tokens or roles; no self-promotion to Pro (update, insert, delete, the service function, fake billing events, paid periods, the feature list); no self-promotion to developer or owner; the owner cannot be removed; name rules and clashes; the 30 day limit; the Pro-only number and picture; ad days in the person's time zone; workout settings limits; delete account leaves nothing.

## Files touched
- `supabase/SHAPES.md`: shared names for the other streams, and the delete account hook.
- `supabase/migrations/1000_accounts_base.sql` to `1090_delete_account.sql`: ten migrations.
- `supabase/tests/1000_profiles.test.sql`, `1010_name_tag`, `1020_plan`, `1030_roles`, `1040_ads_settings`, `1090_delete_account`.
- `supabase/config.toml`: draft CLI settings (not checked with the CLI).

## Not done / follow-ups
- Not checked on a real Supabase project (PostgREST, real JWTs with `aal`, Supabase's default grants). The integrator runs it there and the advisors.
- Owner row: set by hand after Ryan's account exists (snippet in `1040_account_roles.sql`).
- The friends-only rule for giving developer status is left to the app and service until the friendships table exists.
- The full offensive word list is Ryan's to give; the service adds it to `reserved_names`.
- `config.toml` was written without the CLI (its download is blocked); fix any key it refuses.

## How to undo
Delete the ten `supabase/migrations/1*.sql` files and the six `supabase/tests/1*.test.sql` files. Nothing was pushed anywhere.
