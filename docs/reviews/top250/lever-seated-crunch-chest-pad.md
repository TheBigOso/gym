# lever-seated-crunch-chest-pad (Core, rank 18)

**Verdict: fix needed (pad and hands do not follow the trunk, pivot in the wrong place)**

## Name check
"Lever Seated Crunch (chest pad)" matches the GymVisual style name for the seated ab crunch machine with a chest pad. Fine.

## Movement check (frames/lever-seated-crunch-chest-pad/side.png, threeQuarter.png, zoom.png at 0, 1.0, 1.8 s)
- Right: seated, back pad behind, crunches forward about 30 degrees of trunk flexion and returns; legs and seat still.
- Wrong: the lever swings about 70 degrees while the trunk flexes about 30, so the chest pad and handle bar slide down the body from the collarbones (0 s) to the lower ribs and belly (1.8 s), sinking into the torso at the bottom.
- Wrong: to follow the sliding bar the elbows go up beside the head with hands at chest or belly height (zoom 1.0 and 1.8 s), a "chicken wing" pose. On these machines the hands hold the handles at the shoulders with elbows down and the pad stays on the upper chest.

## Muscles
- Library: main Abs, helper Obliques. EMG of crunch style trunk flexion shows rectus abdominis highest with obliques next (Escamilla et al. 2006, https://pubmed.ncbi.nlm.nih.gov/16494072/). Correct.

## Group
Core. Correct.

## Still picture
Three quarter at 1.22 s lands on the elbows up pose. Move to 1.9 s after the fix.

## Framing
Views fine.

## Fix
Model fix prompt: "In build/author-lever-seated-crunch-chest-pad.js (family build/families/b8-04-meta.js), move the lever pivot beside the athlete at about navel height, a little behind the trunk line, and set the arm length so the chest pad sits on the upper sternum at every key; the lever angle must change by the same amount as trunk flexion (about 30 degrees). Re-solve both hands onto the handles beside the shoulders with elbows pointing down and forward. Check that the pad never enters the torso."
Then data: stillAt 1.9.
