# lever-glute-press (Glutes, rank 22)

**Verdict: fix needed (machine built wrong, leftover band text)**

## Name check
"Lever Glute Press" is the GymVisual name (#16529) for the kneeling glute kickback machine. Fine; aliases cover "glute kickback machine".

## Movement check (frames/lever-glute-press/side.png, threeQuarter.png, front.png)
- Right: on all fours, right sole on a pad on a lever behind, leg drives from knee tucked under the hip back and up to long and level with the hips (1.9 to 2.5 s), returns slowly. Pad stays on the sole, hips stay square in the front view. Path smooth and even.
- Wrong: there is no machine body under the athlete. Hands and the left knee are on the floor mat; real kneeling glute machines give a knee pad and a chest or forearm pad with handles (Precor: "kneeling position along with multiple touchpoints (hands, chest, and knees)", https://www.precor.com/en-GB/all-about-glutebuilder). The author comment and cue 1 say "on the machine's low deck", which is not built.
- Wrong: the resistance is a weight stack, but equipment text says "plate-loaded lever".
- Wrong: phase 1 label is "All fours, band on" (copied from band-kneeling-rear-kick).

## Muscles
- Library: main Glutes, helper Hamstrings. Precor names the glutes as the target of the machine kickback (URL above); hip extension with the knee extending also uses the hamstrings. Correct.

## Group
Glutes. Correct.

## Still picture
Three quarter at 2.0 s, leg at the top. Good.

## Framing
All views fine; the stack tower does not hide the body.

## Fix
1. Data: in build/families/b7-02-specs.js (lever-glute-press entry) add to replace: [/All fours, band on/g, 'Kneel on the machine'] so the setup phase label loses "band".
2. Data: set equipment to "Glute press machine (kneeling, foot pad on a lever, weight stack)" in the same entry (both equipment and edit), or swap the stack for a plate horn.
3. Model fix prompt: "In build/families/b7-02.js footLever, add an optional deck option and use it from build/author-lever-glute-press.js: a padded knee platform under the left knee (top at the knee contact height) and a sloped chest pad with two handles under the chest, raising the body and props by the deck height; keep the foot pad on the sole and refit the pivot after the lift. Drop the mat (keepProps)."
