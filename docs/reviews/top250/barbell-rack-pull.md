# barbell-rack-pull: Barbell Rack Pull

Verdict: OK (one optional still tweak)

## Name
Common ("rack pull", also rack deadlift or pin pull). OK.

## Movement (frames/barbell-rack-pull/side.png, front.png, threeQuarter.png, close-side.png, tq-zoom.png)
- Right: power rack with safety pins at 0.48 m; bar rests on the pins just below the knees (bar 0.50 m, knee joint 0.54 m, measured), as cue c1 says. Overhand grip just outside the thighs (thumbs in, measured), hips back, flat back, trunk about 63 degrees forward (library check 45 to 65). Pulls straight up the thighs to a tall lockout, lowers back to the pins.
- Equipment: rack built right. Uprights at x 0.62 to 0.68 m, plates outside them at 0.69 to 0.74 m, pins run the full depth under the bar. Plates never touch the frame.
- Hands: closed around the bar in every frame (measured).

## Muscles
- Data: main Glutes, Lower back, Hamstrings; helpers Upper traps, Upper back, Lats, Forearms, Quads, Inner thighs. Matches the library.
- No EMG study of the rack pull could be found. The deadlift review by Martin-Fuentes et al. 2020 (PLoS ONE 15:e0229507, https://pmc.ncbi.nlm.nih.gov/articles/PMC7046193/) shows the erector spinae among the most active muscles in deadlift variants; starting above the floor removes most of the knee extension, so quads as helper fits.
- The top 50 deadlift review used NASM (glutes, hamstrings primary; erector spinae, trapezius, lats, grip secondary). Same pattern here.
- ACSM had no page; web search budget ran out before NSCA could be checked.

## Group
Back. Fine: rack pulls are used for the lower and upper back, and Lower back is a main muscle. (The floor deadlift is in Glutes.)

## Framing
- The rack is 2.49 m tall, so a box that includes the whole rack shrinks the body. render-thumbs.py keeps only fixed equipment near the body in the box, so the app should be fine.
- Side and Front: clear; the thin uprights do not cover the body.
- Still (threeQuarter, 1.6 s): the near upright crosses the right arm and chest (tq-zoom.png).

## Fix
Optional, data only: in top250-next.json set stillView to "front" for barbell-rack-pull (front.png shows the body framed inside the rack with nothing in front of it).
