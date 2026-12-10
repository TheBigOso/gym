# lever-abdominal-leg-raise (Core, rank 20)

**Verdict: fix needed (Side view framing only)**

## Name check
"Lever Abdominal Leg Raise" is the GymVisual name for the lying leg raise machine. Fine.

## Movement check (frames/lever-abdominal-leg-raise/side.png, threeQuarter.png)
- Right: lying on the bench, hands on handles by the hips, roller pad on the front of the shins. Straight legs rise from flat to about vertical (90 degrees hip flexion, 1.9 to 2.5 s) and lower slowly. Lever pivot is in line with the hip joint so the pad stays on the shins. Smooth, even path.
- Fine: the pelvis stays down; no big posterior tilt, which matches a hip flexor led leg raise.

## Muscles
- Library: main Hip flexors, Abs; helpers Obliques, Quads.
- Leg raises are led by the hip flexors (iliopsoas, rectus femoris) with the rectus abdominis working to hold the pelvis (hip flexor EMG review, https://pmc.ncbi.nlm.nih.gov/articles/PMC11546833/). Correct order.

## Group
Core. Acceptable (most libraries file leg raises with abs).

## Still picture
Three quarter at 1.5 s, legs about 60 degrees up. Good.

## Framing
- Side view (yaw -90): the tall weight stack tower stands between camera and the chest and shoulders for the whole clip; the trunk is hidden.

## Fix
Data change in the frames file for the top 250 (same place as top50-frames.json): lever-abdominal-leg-raise "side": {"yaw": -70, "pitch": 14} or move it to the far side {"yaw": 90, "pitch": 14} if the stack is on the near side only.
