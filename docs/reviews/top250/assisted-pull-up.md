# assisted-pull-up: Assisted Pull-up

**Verdict: FIX NEEDED (model: hands open; machine layout)**

## Name
"Assisted Pull-up" is the standard name (also machine or counterweight assisted pull-up). Fine.

## Movement (frames: frames/assisted-pull-up/side.png, front.png, threeQuarter.png, hands.png, knees_side.png)
- Right (body): kneeling on the pad, overhand grip a little wider than the shoulders, hang on nearly straight arms, pull until the chin clears the bar (t=1.76 to 2.35), lower under control. Knee pad rises and falls with the knees. Path straight and even.
- Wrong 1: the hands never close on the bar. Fingers point up and splay open behind the bar for the whole clip (hands.png, t=0 and 1.8), the same fault the top 50 found on pull-up.
- Wrong 2: the machine is built as two separate things: a free standing pull-up bar, and a weight stack tower about 1.5 m behind the athlete with a long red lever reaching forward at shin height to the knee pad. A real assisted pull-up machine is one frame: handles on top, stack inside the same frame in front of the athlete, a short pad lever, and steps to climb on.
- Side view: the body hangs in the plane of the bar uprights, so the near upright covers a strip of the body.

## Muscles
- Data: Main Lats; Helpers Biceps, Upper back, Rear shoulders, Rotator cuff. Matches pull-up in the top 50 (minus Forearms).
- Sources: Snarr et al. 2017, J Hum Kinet 58:5-13: in the pull-up the latissimus dorsi and posterior deltoid are the most active muscles, middle trapezius about 60 percent MVC, biceps about 45 percent (https://pmc.ncbi.nlm.nih.gov/articles/PMC5548150). Assistance lowers the load, not the pattern. ACSM and ACE had no assisted pull-up page; ExRx blocks fetches.

## Group
Back. Correct.

## Still picture
threeQuarter at 1.22 s mid pull: readable, but shows the open hands.

## Framing
Good fill; the body is the tallest part.

## Fix
Model fix prompt: "assisted-pull-up: close both hands around the bar in a full overhand grip, fingers curled over the top and thumbs wrapped underneath, for the whole clip (fix the grip in build/author-assisted-pull-up.js and the assisted builder in build/families/gear-g3m.js). Rebuild the machine as one frame: the weight stack inside the frame in front of the athlete, the pull-up handles on top of that frame, and a short knee pad lever pivoting low under the athlete; move the bar uprights about 0.3 m forward of the body so Side view is clear. Keep the body motion."
