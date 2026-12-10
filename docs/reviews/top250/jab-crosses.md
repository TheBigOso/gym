# jab-crosses (Cardio, rank 10)

**Verdict: fix needed (open hands instead of fists, square stance with no back foot pivot, still between punches)**

## Name check
"Jab Crosses" (jab and cross, the one-two) is the GymVisual name (#9099). Correct.

## Movement check (frames/jab-crosses/threeQuarter.png, side.png, front.png; bones every 0.2 s)
- Right: guard with hands at the chin, left punch straight forward at shoulder height and back, then right punch with a small trunk turn and back, twice. Punch line and timing look right.
- Wrong: the hands never close. At the guard the fingertips point up above the hand (index tip 14 cm above the wrist); on the punch they reach 12 cm past the wrist with the hand drooping. It reads as a claw or palm strike, not a fist (a closed fist keeps the fingertips within about 5 cm of the wrist).
- Wrong: the feet are square and side by side (both balls at z 0.13, x 0.14 and -0.14) and never move. ACE: start with the left foot forward and the right foot back, hip width apart; throw the cross "pivoting on the back foot and rotating the hips as you punch" (https://www.acefitness.org/resources/everyone/blog/5472/boxing-inspired-workout/). The trunk turn is small (about 14 degrees) and the hips stay square.

## Muscles
- Main: Front shoulders, Chest, Serratus. Helpers: Triceps, Obliques, Abs (library).
- Jab EMG in boxers (small study): anterior deltoid, pectoralis major, external oblique, triceps and serratus anterior all active, with the legs (biceps femoris, rectus femoris, gastrocnemius) among the highest (https://ojs.ub.uni-konstanz.de/cpa/article/view/3649/3430). ACE stresses the back foot pivot and hip turn for the cross (URL above).
- Verdict: acceptable. Optional: add Calves and Glutes as helpers once the back foot pivot is in.

## Group
Cardio (library group today: Chest). Correct.

## Still picture
Weak. Three quarter at 1.25 s is the guard between the jab and the cross (both hands at the chin).

## Framing issues
None.

## Fix suggestion
- Data change in gymbro/src/data/top250-next.json, jab-crosses: "stillAt": 1.25 to 1.58 (cross fully out, trunk turned).
- Model fix prompt: in build/author-jab-crosses.js (1) close both hands into fists for the whole clip with the library hand grip helper, thumb over the fingers, the same way the grip tool closes hands on bars; keep the wrist straight on the punch; (2) replace B.F.standing({ stance: 11, knee: 8 }) with a staggered boxing stance, left foot about 30 cm forward, right foot back and turned out about 45 degrees, hip width apart; (3) on the cross keys raise the back heel and pivot the right foot inward about 30 degrees with the pelvis turning with it, and raise TURN from 14 to about 25. Update the guard cue to "Left foot forward, right foot back, fists at the chin." Rebuild exports/jab-crosses.glb.
