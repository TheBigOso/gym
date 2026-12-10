# air-bike: Air Bike
Verdict: fix needed (display name only; model and muscles are right)

## Name
"Air Bike" is the GymVisual/ExRx library name, but in most gyms "air bike" means the fan cardio bike (Assault bike). The movement is the bicycle crunch (meta aliases already list "Bicycle crunch"). Show it as "Bicycle Crunch".

## Movement (frames: frames/air-bike/side.png, threeQuarter.png, front.png)
- Right: lying face up, fingertips at the sides of the head, elbows out, shoulder blades curled off the floor, both legs off the floor. Legs pedal: one knee draws in while the other leg straightens low; the trunk rotates so the opposite elbow turns toward the bent knee (right elbow to left knee at t=1.6, left elbow to right knee at t=4.0). Low back stays down, pace slow and even, both sides equal.
- Wrong: nothing seen. Hands do not pull the head.

## Muscles
- Main: Abs, Obliques. Helpers: Hip flexors. OK.
- ACE sponsored EMG study: the bicycle maneuver ranked 1st for rectus abdominis and 2nd for obliques. https://www.acefitness.org/about-ace/press-room/press-releases/246/ace-sponsored-study-reveals-best-and-worst-abdominal-exercises/
- Hip flexors hold and pedal the legs (alternating hip flexion), so helper is right.

## Group
Core. Correct.

## Still picture
stillAt 1.5, threeQuarter: the twist with right elbow toward left knee. Good.

## Framing
No issues in Side, Front or three quarter; whole body in view.

## Fix suggestion
- Data change in gymbro/src/data/top250-next.json for slug air-bike: "name": "Bicycle Crunch" (keep the slug so the model path does not change). If the app has a search alias list, keep "Air Bike" as an alias.
