# handstand-push-up: Handstand Push-up (Shoulders, rank 17)

Verdict: fix needed (still time; optional wall height)

## Name
"Handstand Push-up" (aliases wall handstand push-up, HSPU). OK; equipment says Wall, which the clip shows.

## Movement (frames/handstand-push-up/side.png, front.png, threeQuarter.png)
- Right: kicked up handstand with the back to the wall, heels resting on the wall, hands about shoulder width a short way from the wall; lowers until the head is just above the floor (3.4 to 3.7 s), presses back to locked arms, body stays stacked. Even both sides.
- Minor: elbows flare wide to the sides at the bottom (front view 3.0 to 3.75 s). Common, acceptable.
- The "Exercise mat (head cushion)" in the equipment list is not visible (mat prop is 0.6 cm thick and dark). Fine, but the list names gear the picture does not show.

## Muscles
- Main: Front shoulders, Side shoulders, Triceps. Helpers: Upper traps, Serratus, Chest.
- Wikipedia (Handstand push-up) lists the deltoids, pectoralis major, upper trapezius and triceps as the primary muscles (https://en.wikipedia.org/wiki/Handstand_push-up). It is the vertical bodyweight press, so deltoids and triceps as main fits the overhead press pattern (NASM pike push-up, same pattern, anterior deltoid main: https://www.nasm.org/resource-center/exercise-library/pike-push-up). Correct.

## Group
Shoulders. Correct.

## Still picture
Weak: stillAt 4.4 s is mid press and looks like a plain handstand (frames/handstand-push-up/stills.png, right). 3.55 s shows the head near the floor with bent arms (left).

## Framing
The 2.6 m wall makes the body small (about 70 percent of the frame height in Side). Acceptable, but a 2.2 m wall would give a bigger body.

## Fix
- Data change in top250-next.json: "handstand-push-up" stillAt 4.4 to 3.55.
- Optional model fix prompt: "handstand-push-up: lower the wall to about 2.2 m (still above the feet) so the body fills more of the frame; keep everything else." Source: build/author-handstand-push-up.js.
