# dumbbell-reverse-wrist-curl: Dumbbell Reverse Wrist Curl

**Verdict: fix needed (hand: thumbs stick out at the top)**

## Name
"Dumbbell Reverse Wrist Curl" (palms down wrist curl, wrist extension). Standard. OK.

## Movement (frames: frames/dumbbell-reverse-wrist-curl/side.png, front.png, threeQuarter.png, hands.png)
- Right: sits on the end of a flat bench, forearms along the thighs, palms down, wrists past the knees; only the wrists lift the knuckles (t=1.5) and lower. Forearms stay on the thighs. Matches the library cues.
- Wrong: at the top (hands.png t=1.5) both thumbs point straight down below the handle instead of wrapping it, and the fingers on the right hand look loose. At the bottom (t=0, 0.8) the grip is closed and fine.
- Note: model file is a separate export from the wrist curl (different hash), with palms down. Good.

## Muscles
- Main: Forearms. Helpers: none.
- Sources: Wikipedia Wrist curl: the reverse wrist curl is wrist extension and trains the extensor muscles on the back of the forearm (https://en.wikipedia.org/wiki/Wrist_curl).
- Current data matches.

## Group
Arms. Correct.

## Still picture
threeQuarter at 1.5 s: top position, knuckles up. Shows the loose thumbs; fine after the fix.

## Framing
Good.

## Fix
Model fix prompt for build/author-dumbbell-reverse-wrist-curl.js: "Keep both hands fully closed on the handles through the whole loop, fingers wrapped under the handle and thumbs wrapped around it, right and left mirrored. At the top of the wrist extension (about 1.2 to 2.0 s) the thumbs must stay on the handle, not point down."
