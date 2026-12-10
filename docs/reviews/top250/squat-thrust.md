# squat-thrust (Cardio, rank 1)

**Verdict: fix needed (hands lift off the floor and the feet kick too high in the jump back and in)**

## Name check
"Squat Thrust" is the standard name for the half burpee (no push-up, no jump). Correct.

## Movement check (frames/squat-thrust/side.png, threeQuarter.png, side_fine.png; bones every 0.1 s)
- Right: stand, fold down and plant the hands ahead of the feet (1.0 s), feet back to a straight high plank (1.4 to 1.6 s, hands under the shoulders), feet back in (2.0 s), stand (2.7 s). Matches NASM squat thrust burpee steps without the push-up and jump: hands on the floor just outside the feet, jump the feet back to push-up position, jump them back toward the hands (https://www.nasm.org/resource-center/exercise-library/squat-thrust-burpees).
- Wrong: at the "tuck" keys (1.2 s and 1.8 s) the pelvis rises to 0.84 m (standing is 0.98) and the feet fly 0.48 m off the floor, a donkey kick arc. The hands lift 12 cm off the floor at the same moment (hand y 0.03 to 0.15), so the planted hands visibly hop. In side.png at 1.12 s and 1.88 s the hips are well above the head.
- Small: the "squat" at 1.0 s is more a forward fold (pelvis 0.58 m, head 0.39 m) than a squat; acceptable for a fast tempo.

## Muscles
- Main: Quads, Glutes, Hip flexors. Helpers: Hamstrings, Calves, Chest, Triceps, Front shoulders (library).
- NASM (burpee version): primary quadriceps, pectoralis major, glutes; secondary triceps, deltoids, core, hip flexors (URL above). Without the push-up the chest moves to a helper, as the library has it.
- Verdict: correct. Optional: add Abs as a helper (plank hold).

## Group
Cardio (library group today: Legs). Correct for the Cardio list.

## Still picture
OK. Three quarter at 1.4 s, in the plank.

## Framing issues
None.

## Fix suggestion
Model fix prompt: in build/author-squat-thrust.js, the tuck pose lifts the root by TU = 24 cm, which the planted hands cannot follow. Set the default TU to about 6 (process.env.TU || 6) so the hips stay below about 0.62 m and the feet clear the floor by only 10 to 15 cm, and confirm hand y stays at C.HAND_Y from 1.0 s to 2.0 s. Rebuild exports/squat-thrust.glb and re-check the hand and foot heights at 1.2 s and 1.8 s.
