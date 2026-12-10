# dumbbell-front-squat (Legs, rank 10)

**Verdict: fix needed** (dumbbell hold)

## Name
"Dumbbell Front Squat" is the standard name (NASM, https://www.nasm.org/resource-center/exercise-library/dumbbell-front-squat; ACE, https://www.acefitness.org/exerciselibrary/22/dumbbell-front-squat). Correct.

## Movement vs frames (frames/dumbbell-front-squat/side.png, front.png, threeQuarter.png, zoom.png, zoom2.png)
- Right: feet about shoulder width, toes slightly out, hips back and down to about parallel (bottom near 3.0 s), heels down, trunk fairly upright, stands up. Legs and path are smooth and even.
- Wrong: the dumbbells are not racked on the shoulders. Each one is held beside the head with the elbows pointing down (a hammer curl top), the rear plate up at the jaw and cheek (zoom.png, t=0 and every standing frame) and the handles outside shoulder width. NASM: dumbbells at shoulder height, palms in, elbows kept high; ACE: dumbbells rest on the front edge of the shoulders or just in front of them.
- Hands close on the handles (zoom2.png): OK.

## Muscles
- Main: Quads, Glutes. Helpers: Inner thighs, Hamstrings, Calves (library).
- NASM: primary quadriceps, glutes, core; secondary upper back, front delts, hamstrings, adductors, calves (URL above). Correct.

## Group
Legs: correct.

## Still and framing
Three quarter at 3.8 s (rising) reads fine once the hold is fixed. No framing problem.

## Fix
Model fix prompt: "In build/author-dumbbell-front-squat.js pass rackArms (build/families/b4-squats2.js) an override so each dumbbell rests on the front of its shoulder: rear plate on the front deltoid about 6 to 8 cm lower than now and clear of the jaw and neck, handles about level and inside shoulder width, palms facing in, elbows lifted forward to about chest height (upper arm about 45 to 60 degrees forward of the trunk), not pointing down. Keep it for every key, standing and bottom. The default RACK in b4-squats2.js is shared with the thrusters and dumbbell-wide-squat, so either override here only or fix RACK and re-check those clips."
