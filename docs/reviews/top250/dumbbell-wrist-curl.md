# dumbbell-wrist-curl: Dumbbell Wrist Curl

**Verdict: fix needed (hand: left hand open at the bottom, thumb sticks out at the top)**

## Name
"Dumbbell Wrist Curl" (seated palms up wrist curl). Standard. OK.

## Movement (frames: frames/dumbbell-wrist-curl/side.png, front.png, threeQuarter.png, hands.png, zoom.png)
- Right: sits on the end of a flat bench, forearms resting on the thighs, palms up, wrists just past the knees; only the wrists bend up (t=1.5) and down. Forearms stay on the thighs (zoom.png).
- Wrong: the left hand lies flat and open under the handle at the bottom (hands.png t=0 and 0.8, fingers straight) while the right hand stays curled, so the two hands do not match and the left grip looks like it could drop the weight. At the top (hands.png t=1.5) the left thumb points straight up off the handle. The library cue says "keep a firm grip at the bottom".
- Minor: the flat bench is drawn as a solid box; reads as a seat, fine.

## Muscles
- Main: Forearms. Helpers: none.
- Sources: Wikipedia Wrist curl: seated, forearms on the thighs, palms up, flex the wrist as far as possible keeping the forearm resting; targets the wrist flexors on the front of the forearm (https://en.wikipedia.org/wiki/Wrist_curl).
- Current data matches.

## Group
Arms. Correct.

## Still picture
threeQuarter at 1.5 s: top of the curl, readable. The open left thumb is visible; fine after the fix.

## Framing
Good. Hands are small in the full frames but readable in threeQuarter and front.

## Fix
Model fix prompt for build/author-dumbbell-wrist-curl.js: "Close both hands on the handles the same way through the whole loop: fingers wrapped over the handle and thumb wrapped around it from below, right and left mirrored. At the bottom (0 to 0.8 s and 3.0 to 4.0 s) the fingers may open slightly but stay curled around the handle; at the top (about 1.5 s) the left thumb must lie on the handle, not point up."
