# barbell-front-chest-squat: Barbell Front Chest Squat (Legs, rank 1)

**Verdict: fix needed (front rack: elbows low, thumbs sticking up; still picture)**

## Name
"Barbell Front Chest Squat" is the GymVisual/library name; the everyday name is "barbell front squat", already in the aliases. Keep.

## Movement (frames/barbell-front-chest-squat: side.png, threeQuarter.png, ghost_side.png, grip.png, grip2.png, grip3.png)
- Right: bar across the front of the shoulders, hands a little wider than the shoulders, feet a little wider than the hips, toes out. Squats 0.8 to 2.8 s to full depth (hips below the knees), trunk much more upright than a back squat, knees forward and out, stands back up. In front of the rack uprights.
- Wrong: the elbows hang low. The upper arms point down about 40 to 50 degrees below level, elbows in front of the ribs (ghost_side.png at 0 s, grip2.png). The thumbs stick straight up above the bar and the fingers only just hook it, so it reads as a "thumbs up" pose, not a rack.
- Sources want the elbows high: Powerlifting 2nd ed. (Austin and Mann, Human Kinetics excerpt, https://us.humankinetics.com/blogs/excerpt/learn-this-foundational-exercise-front-squat): clean grip or crossed arms, "keep your elbows high" or the bar slips. ACE describes the rack with palms up and elbows pointing forward (https://www.acefitness.org/acefit/exercise-library-details/0/315/). The meta norm says the same ("elbows high").

## Muscles
- Main: Quads, Glutes. Helpers: Inner thighs, Lower back, Hamstrings, Calves.
- Human Kinetics excerpt: quadriceps, gluteus maximus and medius, TFL, hamstrings. Gullett et al. 2009 (https://pubmed.ncbi.nlm.nih.gov/19002072/): similar muscle activity to the back squat with less knee compressive force. Matches; optional helper "Upper back".

## Group
Legs. Correct.

## Still picture
Not good. Three quarter at 3.6 s: rack width makes the body small and the near plate sits over the chest. Front at 3.0 s shows the bottom clearly (frames/_g02_stills_new.png, first panel), as was done for barbell-full-squat in the top 50.

## Framing
Side view: near plate covers the head and chest (seeThrough on the side plate fixes it). Front clear.

## Fix
1. Model fix prompt: "In build/author-barbell-front-chest-squat.js (front rack from b5-extra frontRack in build/families/b5-extra.js) raise the elbows so the upper arms are close to level and point forward (elbows about shoulder height), wrists extended, bar resting on the front delts with the fingers under the bar, thumbs wrapped or tucked, not pointing up. Keep the grip width constant and the bar clear of the throat; re-check at 0 s and 3.0 s."
2. Data change in top250-next.json: "barbell-front-chest-squat" stillView "threeQuarter" to "front", stillAt 3.6 to 3.0.
