# donkey-calf-raise: Donkey Calf Raise (Legs, rank 21)

Verdict: fix needed (still view: bench hides the feet)

## Name
"Donkey Calf Raise" (aliases bent over calf raise). OK; this is the bodyweight version, hands on a bench, feet flat on the floor.

## Movement (frames/donkey-calf-raise/side.png, threeQuarter.png, stills.png)
- Right: hinged at the hips with the trunk near horizontal, straight arms on a bench, knees straight; rises onto the balls of the feet (0.8 to 1.8 s), holds (1.8 to 2.6 s), lowers slowly. Even both sides.
- Note: the classic version puts the balls of the feet on a block so the heels drop below the toes for more stretch; on the flat floor the range is smaller. Acceptable for a bodyweight entry.
- The bench prop renders as a solid box (no legs or pad). Readable as hand support.

## Muscles
- Main: Calves. Helpers: none. Correct.
- Straight knee raises stretch and emphasize the gastrocnemius more than bent knee raises (https://en.wikipedia.org/wiki/Calf_raises). Kinoshita 2023, Front Physiol: standing (straight knee) calf raise training grew the gastrocnemius far more than seated training (https://pmc.ncbi.nlm.nih.gov/articles/PMC10753835).

## Group
Legs. Correct.

## Still picture and framing
In threeQuarter the camera looks over the bench toward the feet; the near bench corner covers part of the feet and the heel rise is hard to see. In Side at 2.2 s the heels are clearly up and nothing covers the feet (frames/donkey-calf-raise/stills.png, middle panel).

## Fix
Data change in top250-next.json: "donkey-calf-raise" stillView "threeQuarter" to "side", stillAt 2.6 to 2.2.
