# lever-bicep-curl: Lever Bicep Curl
Verdict: fix needed (lever through the forearm, top too close to the face)

## Name
"Lever Bicep Curl" (seated machine arm curl / machine preacher curl). Correct.

## Movement (frames: frames/lever-bicep-curl/side.png, front.png, threeQuarter.png; zoom/bc.png)
- Right: seated, backs of the upper arms on the sloped pad, palms up, hands closed on the handles. Elbows stay on the pad; curl from nearly straight (t=0) to full bend (t=1.8 to 2.4) and lower slowly. Even both sides.
- Wrong 1: the red lever arm lies inside the forearm for the whole clip (red patches show through the skin, zoom t=1.9). The lever should run beside the forearm, not through it.
- Wrong 2: at the top (t=1.76 to 2.35) the near handle touches the cheek; the curl goes about 10 degrees too far.

## Muscles
- Data: main Biceps; helpers Forearms.
- Marcolin et al. 2018 (PeerJ, https://pmc.ncbi.nlm.nih.gov/articles/PMC6047503): biceps brachii and brachioradialis are both strongly active in supinated curls. Brachioradialis is in the app's Forearms label.
- Verdict: correct.

## Group
Arms. Correct.

## Framing
Weight stack stands behind the bench; no part of the body hidden in any view. Still at 1.22 three quarter is mid curl and reads well.

## Fix
Model fix prompt (build/author-lever-bicep-curl.js, arcPress in build/families/gear-g3m.js): "lever-bicep-curl: move each lever arm 6 cm out from the forearm (to the thumb side, away from the body) so it never passes through the forearm, with the handle reaching in from the lever to the hand. Reduce the top of the curl from 128 to about 115 degrees on the arc (G0 rotUp) so the handles stop a few cm in front of the face. Keep the hands closed on the handles."
