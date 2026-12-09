# lever-stack-seated-shoulders-press (Shoulders, rank 5)

**Verdict: fix needed (hands do not close on the handles)**

## Name check
"Lever Stack Seated Shoulders Press" is the selectorized shoulder press machine. Fine.

## Movement check (frames/lever-stack-seated-shoulders-press/side.png, threeQuarter.png, front.png, zoom.png at 0 and 2.4 s)
- Right: seated, back on the pad, horizontal handles on two lever arms from a weight stack behind. Starts with arms overhead, lowers the handles to about ear and shoulder height (2.3 to 2.9 s), presses back up. Both arms even; the front view shows the levers clear of the head.
- Wrong: at the bottom (zoom 2.4 s) the fingers are spread open and the handles sit against the palms with thumbs out; at the top (side 0 s and 4.0 s) the fingers point up past the handles. Hands must wrap the handles all through.

## Muscles
- Library: main Front shoulders, Side shoulders; helpers Triceps, Upper traps, Serratus, Chest.
- Overhead pressing gives the highest anterior deltoid activation in the ACE deltoid study (dumbbell press; https://www.acefitness.org/resources/pros/expert-articles/9074/smart-shoulder-solutions-an-evidence-based-approach-to-training-the-deltoids/). Correct.

## Group
Shoulders. Correct.

## Still picture
Three quarter at 3.51 s, mid press. Good.

## Framing
All views fine.

## Fix
Model fix prompt: "In build/author-lever-stack-seated-shoulders-press.js, set both hands to a closed power grip on the horizontal handles at every key (fingers around the handle, thumb wrapped) and solve the wrist so the handle axis runs through the palm; verify at 0, 2.4 and 4.0 s."
