# back-forward-leg-swings (Stretching, rank 4)

**Verdict: OK (optional toe clearance tweak)**

## Name check
"Back Forward Leg Swings" (front to back leg swings, pendulum leg swings in the sagittal plane). Correct.

## Movement check (frames/back-forward-leg-swings/side.png, threeQuarter.png; bones every 0.05 s)
- Right: stands tall, hands on hips, left foot planted (0.10, 0.07, 0 all clip), pelvis level at 0.98 m. Right leg swings front to back three times with growing height (front peak ball of foot 0.38, 0.44, 0.59 m), back swing to about 20 degrees of hip extension. Smooth pendulum, no holds at the ends, trunk upright.
- Matches ACSM's dynamic warm-up: pendulum leg swings in the sagittal and frontal planes, start with a small range and progress to a larger one (https://www.acsm.org/blog-detail/acsm-certified-blog/2020/04/17/dynamic-warmup-video-lower-body-series).
- Small: at the bottom of each pass the swinging toe is at floor height (ball_r y 0.01, same as the planted foot), so the toe brushes the floor. Real lifters bend the knee a little or rise on the support leg.
- Small: no wall or rail for balance; hands on hips is a common variant. Fine.

## Muscles
- Library: main Hip flexors, Glutes; helpers Quads, Hamstrings, Abs.
- Front swing is driven by the hip flexors and stretches the hamstrings; back swing uses the glutes and stretches the hip flexors (ACSM page gives no muscle list; anatomy of sagittal hip flexion and extension).
- Verdict: acceptable. Hamstrings could be a main (they get the largest stretch), optional.

## Group
Stretching. Correct.

## Still picture
stillAt 2.9 is a front peak (ball 0.59 m). Good. 4.5 is the highest peak if a bigger kick is wanted.

## Framing issues
None.

## Fix suggestion
Optional model fix prompt: in build/author-back-forward-leg-swings.js add about 10 degrees of right knee flexion as the leg passes under the hip (bottom of each swing) so the ball of the foot clears the floor by 3 cm or more; keep the peaks straight. Rebuild exports/back-forward-leg-swings.glb.
