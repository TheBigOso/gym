# Barbell Full Squat (barbell-full-squat)

Verdict: fix needed (still picture and Side view hidden by plates)

## Name check
"Barbell Full Squat" is the ExRx name; everyday name is "barbell back squat". Library rule keeps it; aliases already include "Barbell back squat". No change.

## Movement check (frames in frames/barbell-full-squat/sheet.png)
- Right: bar on the upper back (high bar), hands just outside the shoulders, stance a little wider than the hips, toes slightly out, standing in front of the rack uprights.
- Right: hips and knees bend together, knees track over the toes, torso stays fairly upright, thighs reach about parallel or a bit lower at 2.8 to 3.2 s, then stands back up to full hip and knee extension.
- ACSM: keep the head neutral, chest up, trunk as upright as possible; primary movers quadriceps, gluteals and erectors (https://www.acsm.org/blog-detail/acsm-certified-blog/2019/10/17/hidden-problems-with-the-back-squat).
- Small note: for a "full" squat the hips could go a little deeper below the knees; acceptable as is.

## Muscles
- Main: Quads, Glutes. Helpers: Inner thighs, Hamstrings, Lower back, Calves. Correct and in line with ACSM (erectors as Lower back helper).

## Group
Legs. Correct.

## Still picture
Not good. Three quarter at 3.6 s: the body is small (the 2.2 m wide rack sets the frame) and a plate covers the head and shoulders. Front view at 3.0 s shows the bottom of the squat clearly with nothing in front of the body (frames/_w8b_stilltest.png, second panel).

## Framing
- Side view: the near plate covers the head and upper back for the whole clip, so the bar path and torso angle cannot be seen, which is the main thing a side view of a squat should show.
- Front view clear; body small because of the rack width.

## Fix suggestion
- top50.json: "barbell-full-squat" stillView "threeQuarter" to "front", stillAt 3.6 to 3.0, re-run render-thumbs.py barbell-full-squat.
- Side view: draw the barbell plates see through in Side (or offset the Side camera 25 degrees toward Front, yaw -65 instead of -90 in top50-frames.json) so the head and torso show.
