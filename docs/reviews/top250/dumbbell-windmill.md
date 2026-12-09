# dumbbell-windmill: Dumbbell Windmill

**Verdict: fix needed** (head position, small model fix)

## Name
"Dumbbell Windmill" (reference title "Dumbbell Standing Windmill"; ACE calls the kettlebell form "High Windmill"). OK.

## Movement (frames/dumbbell-windmill/front.png, threeQuarter.png, zoom-bottom.png)
- Right: feet wider than the hips, turned to the left; dumbbell locked out overhead in the right hand, hand closed on the handle; the right hip pushes out and back, the trunk hinges and side bends to the left; the left hand slides down the inside of the left leg to about the shin (3.5 s); the right arm stays vertical; rises back the same path.
- Matches ACE: feet wider than shoulder width, weight pressed overhead, sink into the hip on the weight side, look up at the top hand, let the free arm drop along the inside of the leg, then drive the hips forward to stand (https://acefitness.org/resources/everyone/exercise-library/386/high-windmill).
- Wrong: at the bottom (zoom-bottom.png, 3.5 s) the face points down and forward toward the floor instead of up at the dumbbell, and the chest faces mostly down rather than opening toward the dumbbell. Cue c3 and ACE both say eyes on the top hand. Cause: build/author-dumbbell-windmill.js line 46 caps the gaze at rot 60 and ext 30, and the bottom key has trunk rot only 28.

## Muscles
- Main: Obliques, Lower back, Glutes. Helpers: Side glutes, Hamstrings, Abs.
- ACE lists it as full body and gives no muscle list. Lateral flexion work is led by the external oblique with the lumbar extensors as synergists (Konrad et al. 2001, J Athl Train 36(2):109-118, https://pmc.ncbi.nlm.nih.gov/articles/PMC155519); the hip hinge loads glutes and hamstrings.
- Current data is reasonable. Shoulder stability (side and front shoulders) is used to hold the lockout but is not a main mover; fine to leave out.

## Group
Core. Correct.

## Still picture
stillAt 3.8 s threeQuarter is near the bottom; after the fix the face will read better.

## Framing
Good.

## Fix
Model fix prompt for build/author-dumbbell-windmill.js: "dumbbell-windmill: at d2, bottom and bottomHold, turn the chest open toward the dumbbell (trunk rot about 40 to 45 at the bottom) and raise the gaze caps in L.gaze to about rot 80, ext 45 so the face points up at the right hand; keep the arm vertical and everything else."
