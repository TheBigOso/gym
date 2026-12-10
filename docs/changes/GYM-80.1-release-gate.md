# GYM-80.1 and the GYM-93.3 follow-up: the release gate, and a release check of what really ships

**Ticket:** GYM-80 (Release gate) and GYM-93 (production builds without test code) · **Skill lane:** `skill:devops` · **Branch:** `mvp3-release-gate`
**Date:** 2026-12-09

## What changed
- A release step now reads `frontend-tickets.md` and refuses the release while any MVP ticket's check task (GYM-n.1) or function review (GYM-n.2) is still open. It lists each one and writes `docs/reviews/release-<date>.md`.
- `release-check.sh` now also builds and scans the app the way it really ships: the server switch on and the 3D models coming from Storage. It can also build and scan the iPhone and Android bundles (`--native`), and this run did that.
- Both are in CI. A normal pull request only gets a preview that never blocks it. A real release (run by hand, or a `release-*` tag) runs both as hard checks.

## Why
GYM-80 says nothing goes to production until its check has passed, and the release step must stop and name each ticket that is not ready (GYM-80.1). The GYM-93.3 check only scanned the switch-off build, which is not the build that ships.

## How it works
`scripts/release/release.sh` is the release step:
1. `release_gate.py` reads the tickets. For each ticket in the release it finds:
   - the check task. This is the follow-up validation sub-task: GYM-n.1 in the current ticket format, or the last `skill:qa` follow-up in older tickets.
   - the function review sub-task (GYM-n.2). Older tickets keep their function review as a section with no sub-task, so for those the check task covers it.
   An open box refuses the release, and so does a missing check task. Every blocking ticket is printed, and the release file is written marked REFUSED. It then stops before any build.
2. If every ticket is ready, `release-check.sh --native` builds and scans the switch-off web build, the ship web build, and the iPhone and Android ship bundles.
3. The release file is written again with the release check result. It has the ready tickets with their validation report from `docs/validation` (who and when, from git), a production recheck section that GYM-80.3 fills in later, and every ticket left out of scope with its reason.

**Which tickets count as MVP:** every ticket except:
- the process tickets that GYM-80 puts outside the rule (GYM-00, 23, 24, 30, 31, 32, 37)
- Layer 5 (Future)
- tickets whose title or layer says "after the MVP", "built last" or "done later". Today that is GYM-243, GYM-34 and GYM-36.

`--only GYM-07,GYM-241` limits a release to named tickets.

**Ship mode in `release-check.sh`:** `--mode off|ship|both` (default both). Ship mode builds with `EXPO_PUBLIC_USE_SERVER=1` and `EXPO_PUBLIC_MODEL_SOURCE=storage`. The Supabase address and publishable key come from the shell when set. Otherwise it uses placeholders (`https://release-check.invalid`). On top of the scan, a ship build must:
- hold no bundled .glb model
- contain the address it was built with. This proves the switch reached the build. Without that check, the scan would prove nothing about what ships.

Each mode sets its switches in the shell, which wins over any `gymbro/.env` file. Native exports run in ship mode, or in off mode when only off is asked for.

**The script never ticks a box and never commits the release file.** Today's real run was refused (218 tickets in the release, 1 ready, 217 not ready, 17 left out). The output is in `media/GYM-80.1-release-gate/release-2026-12-09-sample.md` as proof. It is not in `docs/reviews/`, because a refused run is not a release.

## CI
- `.github/workflows/server-ci.yml`, release-check job (pull requests):
  - Blocking, as before: the scanner self-test, the new gate tests and the switch-off export (`--mode off`).
  - Report only: the ship mode web build (`continue-on-error`), and a release gate preview that goes into the run summary and never fails.
- `.github/workflows/release.yml` (new): runs on workflow_dispatch (with `only` and `native` inputs) or on a pushed `release-*` tag. It runs the tests and then `release.sh` with the iPhone and Android bundles. It fails on any refusal or hit. The release file is uploaded as an artifact and shown in the run summary. It never deploys or pushes.

## How it was tested
- `python3 -I scripts/release/test_release_gate.py`: 28 tests, OK. They cover:
  - an open check task, an open function review and both open, with every open ticket listed
  - a missing check task, older-format tickets, and a follow-up whose text mentions "function review"
  - a combined function review and follow-up task, bold ids and capital X
  - sub-tasks of other tickets quoted inside a ticket
  - the scope rules, `--only` with an unknown ticket, and the release file content (refused and ready)
  - matching validation reports, `--no-write`, `--out`, no section symbol or dashes, and that the tickets file is never changed
  - bad usage, the shell options, and that the release step stops at the gate before any build
  - the real tickets file: every MVP ticket has a check task
  Output: `media/GYM-80.1-release-gate/gate-tests.txt`.
- `bash scripts/release/test-scan.sh`: 17 passed, 0 failed.
- `scripts/release/release-check.sh --native` (both modes, iPhone and Android in ship mode): PASSED. Switch-off web 386 files (50 .glb, as expected), ship web 336 files, ship iPhone 308 files, ship Android 312 files, all with 0 .glb; 742 files scanned, 0 hits. Output: `media/GYM-80.1-release-gate/release-check-native.txt`. The four exports took about 35 minutes on the shared machine, most of it waiting for the lock.
- `npx tsc --noEmit` and `npx eslint . --max-warnings 0`: clean (no app code changed).
- `check-sync.py 3 --bundle` on the fresh switch-off release export: 697 checks, 117 unit tests, 3 runs, bundle checked, 0 failed.
- No screen changed, so there are no screenshots or screen checks. The proof is the text output in `media/GYM-80.1-release-gate/`.

## Files touched
- `scripts/release/release_gate.py` (new): the gate.
- `scripts/release/release.sh` (new): the release step.
- `scripts/release/test_release_gate.py` (new): the tests.
- `scripts/release/release-check.sh`: adds `--mode`, the ship build, the ship mode checks and native in ship mode.
- `.github/workflows/server-ci.yml`: the release-check job gets the gate tests and two report-only steps.
- `.github/workflows/release.yml` (new).

## Waits on Ryan
- **Confirm the MVP scope** above (everything except the process tickets, Layer 5 and the "after the MVP" tickets), or give a list.
- **The `validated` label on GitHub.** The gate reads the ticked boxes in `frontend-tickets.md`. It does not read GitHub issues or labels, because no ticket-to-issue map is in the repo. Checking the label as well needs that map and a token in CI. The validation report is shown in the release file, but a missing report does not refuse the release yet. Say if it should.
- **The real Supabase address and publishable key for the ship build in CI.** Without them, CI uses the placeholders, which is enough for the scan. When prod Supabase exists (MVP item 9), they can be set as repository variables. They are not secrets.
- **GYM-80.3**, the production recheck. It needs the app to be live.

## Not done / follow-ups
- GYM-80.2 (create-issues.sh warning) and GYM-80.3/80.4 are separate sub-tasks. No ticket boxes were ticked.
- No package was installed.

## How to undo
Revert the commits on `mvp3-release-gate`. `release-check.sh --mode off` is the old check. The one difference is that it now forces the server switch and model source off, even when a `gymbro/.env` file turns them on.
