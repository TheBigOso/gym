# jack-step (Cardio, rank 3)

**Verdict: OK (one optional path tweak)**

## Name check
"Jack Step" is the library name; the common name is step jack or step-out jack (PureGym "Step Jacks", https://www.puregym.com/exercises/cardio/jumping-jack/step-jacks/). Suggest adding "Step jack" to the aliases if not there.

## Movement check (frames/jack-step/front.png, side.png, threeQuarter.png; bones every 0.15 s)
- Right: stand, step the right foot about 40 cm out to the side while both arms sweep overhead, hold, step back in as the arms lower; repeat with the left. The weight shifts to the middle of the stance (pelvis x 0.2 m). Matches PureGym: step one foot out to the side and raise both arms overhead, then bring the feet together and alternate. NASM lists "step-out jacks (stepping instead of jumping)" as the low impact jumping jack (https://www.nasm.org/resource-center/exercise-library/jumping-jacks).
- Small: the swinging foot travels back 35 cm behind the standing foot (z 0.13 to -0.22) with the knee bent, so in Side at 2.25 s it looks like a back kick. A step jack taps straight out to the side.

## Muscles
- Main: Side glutes, Side shoulders. Helpers: Inner thighs, Upper traps, Quads, Calves (library).
- PureGym: quads, hip adductors and abductors and calves for the step; deltoids, traps and lats for the arms (URL above). NASM (jumping jack): primary quads and glutes, secondary hamstrings, calves, shoulder stabilizers (URL above); the step version has no jump, so hip abductors and deltoids lead.
- Verdict: correct.

## Group
Cardio (library group today: Legs). Correct.

## Still picture
OK. Three quarter at 0.88 s, right foot out, arms overhead.

## Framing issues
None. Arms overhead make the frame tall (2.2 m) so the body is a little smaller; acceptable.

## Fix suggestion
Optional model tweak in build/author-jack-step.js: keep the swing foot within 8 cm of its start depth (z) on the way out and back, so it travels sideways instead of sweeping behind.
