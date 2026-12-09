# cable-one-arm-triceps-pushdown: Cable One Arm Triceps Pushdown

**Verdict: fix needed (small: hand open at the start, one meta muscle)**

## Name
Standard name (also "single-arm cable pushdown"). OK.

## Movement (frames/cable-one-arm-triceps-pushdown/side.png, front.png, threeQuarter.png, zoom.png)
- Right: stands facing a high pulley, right hand on a D-handle palm down, upper arm pinned at the side, elbow straightens from about 90 degrees to lockout at the thigh (about 1.65 s) and returns. Left hand on the hip. Even path, no sway.
- Wrong: at the start (zoom.png t=0) the right hand lies flat over the handle with the fingers straight; it only closes into a fist near lockout.

## Muscles
- Main: Triceps. Helpers: none. Correct for the plain words. Human Kinetics: in the pushdown only the elbow moves (https://us.humankinetics.com/blogs/excerpt/cable-push-down).
- Data detail: meta muscles.target lists triceps_r and triceps_l, but only the right arm works (the left hand is on the hip). The heat map will light the resting arm.

## Group
Arms. Correct.

## Framing
- Front view: the tower hides the working arm and the right half of the body (front.png); render-thumbs.py must mark the tower see-through for Front. Check the frames entry has seeThrough.front after rendering.
- Side and three quarter clear. Still (1.5 s, three quarter) shows the arm near lockout.

## Fix
- Model fix prompt (build/author-cable-one-arm-triceps-pushdown.js): "cable-one-arm-triceps-pushdown: close the right hand fully round the D-handle (fingers wrapped, thumb around) for the whole clip, not only at lockout; set muscles.target to triceps_r only (move triceps_l out, the left arm rests); keep the motion."
