# tools/batch: the batch-building kit

The tools used to build batches 7 and 8 (1,400+ exercises with 20 helper agents at once), saved from the sandbox scratch folders so they survive. How to run a whole batch is in `skills.md` at the repo root; the lessons learned are in `memory.md`.

Conventions: the repo clone is `/home/claude/gym`, helper worktrees are `/home/claude/wt-<package>`, package lists and notes live in `/home/claude/batch`, and stills and clips go to `/home/claude/batch/media` (`RR_MEDIA`). Run tools from a worktree root as `tools/batch/<tool>`.

| File | What it does |
| --- | --- |
| `briefs/TRIAGE.md` | Brief for triage helpers: classify catalog names as KEEP, DUP or SKIP against the library, name-only. |
| `briefs/HELPER.md` | Brief every builder helper reads: ground rules, what to skip, the order of work, the short report format. |
| `briefs/AUTHORING.md` | Authoring rules, rig v2 numbers, equipment use, meta and checks, models to copy (the deep reference HELPER.md points to). |
| `briefs/GEAR_PLUGINS.md` | How to use the gear plug-ins (smith, lever machines, benches, bands, rings, sled and the rest). |
| `briefs/GEAR_PACK.md` | How to add a new gear plug-in (`src/gear/<package>-<thing>.js`) without touching shared files. |
| `briefs/QA.md` | Brief for QA helpers: look at every still, fix clear problems, re-export, re-render, amend. |
| `heavy` | Runs a browser-heavy command in one of N shared slots (lock files), so 20 helpers never start 20 Chromes. `RR_HEAVY_SLOTS` sets N (default 2). |
| `mkwt` | Creates a sparse helper worktree on its own branch (no existing GLBs, node_modules linked). Commit there with `git add -A --sparse`. |
| `vids.mjs` | Fast scoped verify: runs the per-exercise checks from `test/verify.mjs` (schema, contacts, floor, joint limits, measures, GLB present) for given ids only, no browser. |
| `clip.mjs` | Renders review media from a worktree's `player.html`: one still per exercise at peak effort, one 800x600 15 fps H.264 clip per package. Run through `heavy`. |
| `grid.mjs` | Quick multi-frame screenshot grid of one exercise, for checking a pose by eye. |
| `integrate.py` | Merges helper branches into an integration branch and appends their new authors to `build/authors.txt`. |
| `sheets.py` | Contact sheets: 30 stills per page, numbered and named. |
| `review.py` | Builds the self-contained review page (per-package notes, shared-file changes, QA lines, contact sheets). |
| `PUSH.md` | The bundle flow for pushing through Ryan's Windows PC, opening the PR and merging. |
| `local/` | Windows scripts that run exports, verify and video renders in parallel on Ryan's PC (see `local/README.md`). |
