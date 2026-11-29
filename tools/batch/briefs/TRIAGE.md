# Batch 8 triage: which catalog entries are still worth building?

You get about 147 GymVisual catalog entries in /home/claude/batch/triage-NN.md. Each row has a name, a link, the body part, and an automatic "closest library id" with a name-similarity score. The score is only a hint and is often wrong.

The library is /home/claude/batch/library.tsv, 1,460 rows (id, name, aliases, equipment). Search it with grep for key words. Don't fetch the GymVisual pages: they are blocked, and this is name-only triage.

## Classify every row as exactly one of:
- **KEEP**: a distinct strength or conditioning exercise that the library does not have. Different equipment, grip, stance, bench angle, single- vs double-arm, or a distinctly different movement all count as distinct.
- **DUP**: the same movement as an existing library entry, shown on a female model, renamed, or a "version 2". Give the library id it duplicates.
- **SKIP**: anything not worth building. Give one of these reasons:
  - not strength (stretch, mobility, massage, unloaded seated foot or arm taps, breathing, pure balance);
  - needs a rig feature we don't have (finger joints, ankle inversion/eversion, toe curls);
  - needs gear far beyond our set (chains, sliders, battle ropes, balance board, partner);
  - the name is too unclear to animate faithfully.
- Also KEEP-dedupe within your own list: if two of your rows are the same movement, keep one and mark the other DUP with `list:<row #>`.

Be decisive and quick: about 2–4 seconds of judgement per row. Ask yourself whether a gym user would see it as a separate exercise in the app.

## Output
Write a JSON array to /home/claude/batch/triage-NN.json (same NN as your list), one object per row, in the same order:
`{"name": "...", "link": "...", "body": "...", "verdict": "KEEP|DUP|SKIP", "dup_of": "<library id or list:#>", "reason": "<few words>", "equipment": "<main equipment for KEEP rows>"}`

Never use the section-sign symbol (U+00A7).

## Report: 3 lines
`triage-NN: KEEP k, DUP d, SKIP s`, plus any pattern worth knowing.
