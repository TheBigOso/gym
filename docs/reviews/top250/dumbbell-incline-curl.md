# dumbbell-incline-curl: Dumbbell Incline Curl

**Verdict: fix needed (movement: elbows swing forward and out)**

## Name
"Dumbbell Incline Curl" (also "incline dumbbell curl", "seated incline curl"). Standard. OK.

## Movement (frames: frames/dumbbell-incline-curl/side.png, front.png, threeQuarter.png, top.png, zoom.png)
- Right: seated back on a 45 to 60 degree incline bench, feet flat, arms hanging straight down, palms forward, both arms curl together and lower to straight arms with a pause in the stretch. Hands close on the handles (zoom.png).
- Wrong: the elbows travel well forward as the dumbbells rise. In side.png the elbow starts behind the torso line (t=0) and ends in front of the chest at the top (t=2.25), so the upper arm swings about 40 degrees forward. That removes the long-head stretch that makes this exercise different from a standing curl, and it breaks the library's own cue "without letting the elbows swing forward".
- Wrong: the upper arms are held out about 20 to 25 degrees from the body and the forearms angle out further in mid range (front.png t=1.50 and 3.00, top.png), so the dumbbells sweep wide instead of rising in front of the shoulders.

## Muscles
- Main: Biceps. Helpers: Forearms.
- Sources: ACE sponsored EMG study (2014; https://www.acefitness.org/education-and-resources/professional/prosource/august-2014/4933/ace-study-reveals-best-biceps-exercises/) tested the incline curl as one of eight biceps exercises; it showed less anterior deltoid and less brachioradialis activity than other curls, so Forearms as helper (not main) is right. Wikipedia Biceps curl: incline curl done at about 45 degrees with elbows tucked at the sides (https://en.wikipedia.org/wiki/Biceps_curl).
- Current data matches.

## Group
Arms. Correct.

## Still picture
threeQuarter at 2.0 s shows the arms mid curl. Fine once the path is fixed.

## Framing
Good in all three views; bench fully visible and does not hide the body.

## Fix
Model fix prompt for build/author-dumbbell-incline-curl.js: "Keep both upper arms hanging straight down from the shoulders (perpendicular to the floor, slightly behind the torso line) for the whole rep; only the elbows bend. Elbow position may move no more than about 5 cm forward at the top (t about 2.25 s). Hold the upper arms close to the sides (no more than about 10 degrees out) and curl the forearms straight up in the sagittal plane so the dumbbells finish in front of the shoulders, not out to the sides."
