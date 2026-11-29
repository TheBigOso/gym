# Batch records

Plain-text records of how batches 7 and 8 were planned and built. Nothing here is read by the build.

- `batch7/lists/`, `batch8/lists/`: the package list each helper got (id, name, GymVisual link, body part, triage note).
- `batch7/notes.md`, `batch8/notes.md`: the integrator's digest of every helper and QA report (counts, skips, judgement calls).
- `batch7/candidates.json`, `batch7/notbuilt.json`: the batch 7 candidate set and what was left over.
- `batch8/triage/triage-NN.json`: the 20 triage helpers' KEEP / DUP / SKIP verdicts; `batch8/keep.json` is the merged KEEP list (1,503) and `packages.json` the 8a / 8b split.
- `batch8/skipped.json` and `skipped-categories.py`: the 92 names not built and the script that groups them (duplicates, rig or gear feature needed, could not stage, not strength).

The big review media (stills, clips, review pages) stay out of Git. They are zipped in `C:\Users\ryanr\OneDrive\Documents\gym-archive` (batch7-scratch.zip, batch8-scratch.zip).
