# forward-hops (Cardio, rank 11)

**Verdict: fix needed (half the clip hops backward; still picture is a landing)**

## Name check
"Forward Hops" is the GymVisual name (#3667). Correct.

## Movement check (frames/forward-hops/side.png, threeQuarter.png, front.png; bones every 0.1 s)
- Right: small two foot hops on the balls of the feet, feet together, arms bent in front of the chest, about 32 cm per hop, feet 8 cm off the floor, about 2 hops per second.
- Wrong: the clip is two hops forward (0 to 1.0 s) then two hops backward (1.0 to 2.0 s) while still facing forward, and repeats. Half of what the user sees is backward hopping, which is a different drill from forward hops. The author did this on purpose so the loop returns to the start.
- Small: knees barely bend on landing (pelvis 0.95 m vs 0.98 m standing) and the arms do not swing; a pogo style hop, acceptable.

## Muscles
- Main: Calves, Quads. Helpers: Glutes, Hamstrings, Hip flexors (library).
- Motra (lateral hops, same two foot hop engine): primary calves and quadriceps, then glutes and hamstrings (https://motra.com/exercises/lateralHops). NASM jumping jack, a similar low hop: primary quads and glutes, secondary calves and hamstrings (https://www.nasm.org/resource-center/exercise-library/jumping-jacks). No ACSM or NSCA page found for this drill.
- Verdict: correct.

## Group
Cardio (library group today: Legs). Correct.

## Still picture
Weak. Three quarter at 2.0 s is the standing landing at the start; no hop shows.

## Framing issues
None.

## Fix suggestion
- Data change in gymbro/src/data/top250-next.json, forward-hops: "stillAt": 2.0 to 2.25 (in flight going forward).
- Model fix prompt: in build/author-forward-hops.js change SEQ so every hop goes forward (for example three forward hops), then return to the start with the player's root motion reset or a short walk back, so no frame hops backward. If a backward return must stay, rename the clip "Forward and back hops" and update the cues. Rebuild exports/forward-hops.glb.
