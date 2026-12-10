# kettlebell-strict-press (Shoulders, rank 19)

**Verdict: fix needed (kettlebell held wrong in the rack and at lockout)**

## Name check
"Kettlebell Strict Press" (single arm kettlebell military press). Fine.

## Movement check (frames/kettlebell-strict-press/side.png, threeQuarter.png, zoom2.png at 0 and 2.4 s)
- Right: standing, feet hip width, no leg drive, right arm presses from the shoulder to straight overhead (2.2 to 2.7 s) and lowers. Trunk and legs still. Path straight up.
- Wrong: in the rack the bell sits in front of the fist, about 20 cm ahead of the chest, like a goblet hold. The author file says "bell on the back of the forearm, elbow tucked": bell resting against the outside of the forearm and upper arm, handle at the collarbone.
- Wrong: at lockout the bell sits on top of the fist (bottoms up look). In a normal strict press the bell hangs behind the wrist on the back of the forearm, handle diagonal in the palm.
- Small: the left hand hangs by the side; cues say hand on the hip.

## Muscles
- Library: main Front shoulders, Side shoulders, Triceps; helpers Upper traps, Serratus.
- Kettlebell overhead press EMG: deltoids and triceps lead, with high serratus anterior and lower trapezius activity (Sensors 2022, https://pmc.ncbi.nlm.nih.gov/articles/PMC9781216/). Correct.

## Group
Shoulders. Correct.

## Still picture
Three quarter at 1.3 s, mid press. Good after the fix.

## Framing
Views fine.

## Fix
Model fix prompt: "In build/families/b8-11.js (rack and press keys reused from build/author-kettlebell-double-push-press.js) and build/author-kettlebell-strict-press.js, turn the kettlebell about the handle so the bell rests on the back of the right forearm: in the rack it touches the outer forearm and upper arm with the fist at the collarbone; at lockout it hangs behind the wrist. Put the left hand on the hip as the cues say."
