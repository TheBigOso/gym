# plank-jack (Cardio, rank 4)

**Verdict: fix needed (the feet slide instead of hop; still picture shows the closed feet)**

## Name check
"Plank Jack" is the standard name. Correct.

## Movement check (frames/plank-jack/threeQuarter.png, side.png, front.png; bones every 0.05 s)
- Right: high plank, arms straight, hands under the shoulders and still; feet go from 18 cm to 66 cm apart and back, four times; hips level (pelvis 0.47 m all clip). Matches Healthline: plank with feet together, jump both feet wide, jump back together, hips up and arms steady (https://www.healthline.com/health/exercise-fitness/plank-jacks).
- Wrong: the feet rise only 1 cm in flight (ball y 0.06 to 0.07) and the hips do not move at all, so it reads as a slide along the floor, not a hop. The author file sets HOP = 0 on purpose.
- Small: each open and closed position is held about 0.35 s, which is slow for a cardio jack, but fine for teaching.

## Muscles
- Main: Abs, Obliques. Helpers: Side glutes, Inner thighs (library).
- Healthline: chest, abdominals, back, shoulders and arms, with all core muscles active as in a plank (URL above). NASM straight arm plank: primary rectus abdominis and transverse abdominis, secondary obliques, serratus anterior, shoulder stabilizers (https://www.nasm.org/resource-center/exercise-library/straight-arm-plank).
- Verdict: acceptable. Optional: add Front shoulders and Calves as helpers.

## Group
Cardio (library group today: Core). Correct.

## Still picture
Weak. Three quarter at 4.24 s is the closed plank, so it looks the same as plank-on-hands.

## Framing issues
None.

## Fix suggestion
- Data change in gymbro/src/data/top250-next.json, plank-jack: "stillAt": 4.24 to 3.85 (feet wide).
- Model fix prompt: in build/author-plank-jack.js set HOP = 3 (cm of hip rise in flight) and TOE_CLEAR = 2.5 to 6 so the balls of the feet leave the floor by about 6 cm in airOut and airIn; hands stay planted. Rebuild exports/plank-jack.glb.
