# Wave 1: twelve screens built in parallel

Approved by Ryan on 2026-12-07 (voice): "Approve, run all 12". Plan made in the role of Steve, the project manager.

## Streams
| # | Stream | Screens | Owns (folder, route files) |
|---|---|---|---|
| 1 | Pick exercises list | 4 (exercise step) | `src/pick/` (done, branch gym-06-pick-list) |
| 2 | Your workout and Standard sets and reps | 4 (step 3) | `src/pick/your-workout/` |
| 3 | Saved workouts and Search all exercises | 4 (saved list), 4a | `src/pick/saved/`, `src/search-all/`, `(workout)/search-exercises.tsx` |
| 4 | Workout | 5 | `src/workout/`, `(workout)/workout.tsx` |
| 5 | Stats | 6 | `src/stats/`, `app/stats.tsx` |
| 6 | Leaderboard and Weight class | 7, 7a | `src/leaderboard/`, `(leaderboard)/*` |
| 7 | Social and Consent | 8, 8a | `src/social/`, `(social)/*` |
| 8 | Profile and Progress photos | 9, 9a | `src/profile/`, `app/profile.tsx`, `app/progress-photos.tsx` |
| 9 | AI coach | 10 | `src/coach/`, `(coach)/ai-coach.tsx` |
| 10 | Workout settings | 11 | `src/workout-settings/`, `app/workout-settings.tsx` |
| 11 | Developer panel | 12 | `src/developer/`, `app/developer.tsx` |
| 12 | Free plan ad and Go Pro | 2, 2a | `src/plan/`, `app/ad.tsx`, `app/go-pro.tsx` |

Left out: Sign in (waits for the server), Menu (waits on Ryan's three open answers).

## Rules every builder follows
- Write only in the files your stream owns, plus your own `scripts/check-<stream>.py` and your docs. New state goes in a store file inside your own folder, never in `src/state/session.ts`.
- Shared files (`src/state/*`, `src/shell/*`, `src/components/*`, `src/constants/*`, `src/home/*`, other streams' folders, existing check scripts) are read-only. If you truly need a change there, do not make it: list it in your report and the integrator makes it.
- Today's workout (picks, sets, checked sets, name, standard sets and reps, finished workouts) is `src/state/today-workout.ts`. Picks themselves are `session.pickedExercises`. Read and write those; do not make a copy.
- Keep test-only buttons that the shell checks use (`open-<number>` ids, gated by `__DEV__ || process.env.EXPO_PUBLIC_TEST_BUILD === '1'`), and keep `testID="screen-<number>"` on the screen root.
- The heavy steps share one machine (2 CPUs, 7 GB). Run every `expo export` and every browser check under `flock /tmp/gym-heavy.lock`, and serve on your own port.
- Proof as in CLAUDE.md: screenshots at phone, tablet and desktop, a phone recording, `docs/changes/<ticket>-<stream>.md`. A separate checker validates before Ryan sees it.
- House style: never the section symbol, no em or en dashes, plain words.

## Approvals (Ryan, 2026-12-07, voice)
"One tap for the batch": every stream that passes its own checks and a separate checker is brought to Ryan together. One Approve opens and merges the whole batch. Ryan tries the merged app on his Pixel afterward. The release gate (GYM-80) is unchanged.
