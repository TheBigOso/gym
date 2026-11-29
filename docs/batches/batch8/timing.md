# Batch 8 timing (reconstructed)

Batch 8 had no timing log; these figures come from agent durations, the CI API and the session record. About 20 hours end to end for 1,411 exercises. Use the table in `skills.md` (Agent playbook, Timing log) for the next batch.

| Phase | Time | Notes |
| --- | --- | --- |
| Triage (20 helpers) | under 30 min | Name-only, no browser. |
| Build, 65 packages (20 helpers at a time) | about 9 to 10 h of wall time | Each package 50 to 160 min (helper durations about 4,600 to 9,900 s). Chrome steps queued through 2 slots on 2 CPUs. Two server restarts stopped and resumed helpers. |
| QA (about 20 QA helpers) | 2 to 25 min each | Overlapped with building. |
| Integrate 8a (re-run 616 authors, verify) | about 3 h | Serial re-run first (7 per minute on a loaded box), then 3 chunks in parallel; full verify about 50 min. |
| Integrate 8b (795 authors twice, verify) | about 3 h | The ordered re-run alone took about 1.5 h. |
| CI, PR #101 (8a) | 2 h 30 min | Build step 143 min (every author and every GLB in sequence), verify 6 min. An earlier run was cancelled at 2 h 12 min to raise the timeout. |
| CI, PR #102 (8b) | 2 min, then 2 h 56 min, then 2 h 51 min | Run 1: the 128 KB shell limit. Run 2: 7 citation titles out of date. Run 3 passed. |

The fixes for the next batch: exports and renders on Ryan's PC (`tools/batch/local/`), the sharded incremental CI (`build/ci.mjs`), and re-running new authors in `authors.txt` order before the first CI run.

## CI after the split (same 2,871 exercises, full run)

| Run | Shape | Wall time |
| --- | --- | --- |
| PR #102 run 3 (before) | 1 job: every author, every GLB, verify | 2 h 51 min |
| ci-test run 46291581085 | 10 contiguous shards + verify | 56 min (slowest shard 47 min) |
| ci-test run 46297169999 | 16 round-robin shards + verify | 30 min (shards 8 to 21 min, verify 9 min) |

A batch PR that only adds exercises runs in incremental mode (its own authors and GLBs only), so it should finish well under the full-run time.
