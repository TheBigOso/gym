# nordic-hamstring-curl: Nordic Hamstring Curl

Verdict: Fix needed (model: bottom position and lowering speed)

## Name
"Nordic Hamstring Curl" (also Nordic hamstring exercise, NHE) is correct. Keep.

## Movement vs frames (frames/nordic-hamstring-curl/side.png, threeQuarter.png)
- Right: kneeling on a pad, ankles under a roller, body upright with arms crossed, leans forward from the knees with the hips mostly straight, then curls back up to upright.
- Wrong 1: the body goes all the way to the floor with the arms still crossed and the chest and face at pad level (side.png t=3.2 to 4.0), then rises from flat with no help. Standard coaching and most demos release the arms and catch in a push-up position once the lifter can no longer control the fall, then push off lightly to start the curl. As drawn it reads as a face plant, and a full unassisted return from flat is elite level.
- Wrong 2: the lowering is fast (about 1.6 s from upright to flat, t=1.6 to 3.2), while the exercise is an eccentric one ("lean forward slowly", cue c2). Lowering should take about 3 s.

## Muscles
- Data: main Hamstrings; helpers Glutes, Calves. Hamstrings correct: in the standard NHE semitendinosus reached about 107 percent MVC and biceps femoris about 100 percent; lateral gastrocnemius was active; gluteus maximus activity was "relatively low during all variations" (Sarabon et al. 2019, PLOS ONE, https://pmc.ncbi.nlm.nih.gov/articles/PMC6808554).
- Suggest: drop Glutes from helpers (keep Calves), or keep it only as a stabilizer.

## Group
Legs. Correct.

## Framing
Side and three quarter are clear; the low pad hides nothing. Still at 2.48 s (mid lean) is good.

## Fix
Model fix in build/families/g3-benches.js, nordic() (called from build/author-nordic-hamstring-curl.js with kmin: 24). Prompt: "nordic-hamstring-curl: slow the lowering to about 3 s with the knee-hip-shoulder line held. Near the bottom (knee angle about 40 degrees) uncross the arms and reach the hands to the floor, catching in a push-up position with elbows soft, chest about 10 cm above the floor. Hold briefly, give a light push with the hands, re-cross the arms on the chest by the time the body is 45 degrees up, and curl back to upright with the hamstrings. Keep the loop near 6.4 s." Then re-render the still. Data: helpers ["Calves"].
