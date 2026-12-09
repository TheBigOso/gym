# chin-up: Chin-Up

Verdict: fix needed (model: open hands; framing: Side view)

## Name check
"Chin-Up" is the standard name (underhand or supinated pull-up). Correct.

## Movement check (frames: frames/chin-up/front.png, side.png, threeQuarter.png, back.png, grip.png, grip-back.png)
- Right: dead hang with straight arms, palms facing the lifter (palms seen from behind in grip-back.png), hands about shoulder width, pull until the chin is over the bar, controlled lower to a full hang. Matches ACE: supinated (underhand) grip, start from a still hang, top when the chin is above the bar.
- Wrong: the hands never close on the bar. Fingers stay straight and spread above the bar and the bar rests against the thumbs and palms (grip.png, grip-back.png, t=0 and t=2.4). Looks like the body floats with open hands.
- Minor: slight lean back and knees bend a little at the top; fine.

## Muscles
- Main in data: Lats, Biceps. Matches ACE, which lists biceps brachii, brachialis, brachioradialis, latissimus dorsi, teres major and posterior deltoid (https://www.acefitness.org/education-and-resources/professional/prosource/february-2016/5799/ace-technique-series-chin-ups).
- Helpers in data: Upper back, Rear shoulders, Chest, Forearms. Fine (lower chest is a common listed synergist for shoulder extension).
- ACSM had no page for this lift; ExRx blocks automated reading.

## Group
Back. Correct (could also sit in Arms, but Back is the usual home).

## Still picture
OK. Top of the rep, chin at the bar, three quarter view; readable.

## Framing
- Front, Back, three quarter: good, whole frame in view.
- Side: the frame upright is exactly in line with the body and cuts it in half for the whole clip (side.png).

## Fix suggestion
- Model fix prompt: "chin-up: close both hands around the bar in a full supinated grip (fingers wrapped over the bar toward the lifter, thumbs around) for the whole clip; keep everything else."
- Data change: in top50-frames.json set chin-up Side yaw to about -70 (20 degrees off the frame upright) so the post does not cover the body.
