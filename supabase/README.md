# Supabase (database, sign in, storage)

Dev project: `gymbro-dev` (ref nxoizixzlerzxqfoaosx, US West, Free plan; pauses after 7 quiet days). A paid production project comes before real users (Ryan, 2026-12-08).

## Migrations
One SQL file per change in `migrations/`, named `<number>_<what>.sql`. Each server stream has its own number range so files never clash:

| Range | Stream |
|---|---|
| 1000 to 1999 | Accounts, plan, developer status |
| 2000 to 2999 | Training: workouts, sets, saved workouts, settings |
| 3000 to 3999 | Exercise catalog |
| 4000 to 4999 | Social, leaderboard, photos, comments, coach, tickets |
| 9000 to 9999 | Integrator: joins between the streams (run after every stream) |

Every table has row level security on, with its rules written in plain words in a comment above them.

## Testing locally
The real Supabase stack cannot run in the cloud workspace (its images cannot be downloaded), so tests run on the local PostgreSQL 16 with `tests/auth-stub.sql`, a small stand-in for Supabase's `auth` schema and roles. `supabase/scripts/db-test.sh <database>` makes a fresh database, loads the stub, applies every migration in order, loads the catalog seed (`scripts/catalog/seed.sql`; `SKIP_SEED=1` leaves it out), then runs every `tests/*.test.sql` file. The order for a real project is in `scripts/push-order.md`. A test file fails the run by raising an exception.
