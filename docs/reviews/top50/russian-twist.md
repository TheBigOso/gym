# russian-twist: Russian Twist
Verdict: fix needed (model)

## Name
"Russian Twist". Correct.

## Movement (frames: frames/russian-twist/front.png, side.png, threeQuarter.png)
- Right: seated, knees bent, heels on the floor, torso leaned back about 45 degrees, hands clasped at the chest, hips and knees still while the upper body turns. Rhythm (right, left, right, left, back to middle) matches the meta timeline.
- Wrong 1, not even: turns to the body's right (t=0.8 to 2.5 and 3.8 to 5.2) take the hands down to the floor beside the hip, but turns to the left only reach about mid thigh height (hands at 0.3 to 0.4 m vs 0.2 m).
- Wrong 2, hands come apart on the left turns: the hands separate with a thumbs up look (frames 3 and 6) instead of staying clasped.
- Wrong 3, side bend not twist on the right turns: the torso tips sideways and the head drops hard toward the shoulder (frames 2 and 5), with a pinched shoulder mesh. The cue says turn the ribs and shoulders, eyes follow the hands, spine long.

## Muscles
- Main: Obliques. Helpers: Abs. OK.
- NASM: primary external and internal obliques; secondary rectus abdominis, transverse abdominis. https://www.nasm.org/resource-center/exercise-library/russian-twist
- Optional: add "Hip flexors" to helpers (they hold the leaned back sit; meta lists them as stabilizers).

## Group
Core. Correct.

## Still picture
Not OK: stillAt 1.8 catches the side bend pose with the head tilted and the shoulder pinched.

## Framing
Size fine.

## Fix suggestion
- Interim data change in top50.json: "stillAt": 0.5 (clean leaned back setup) until the model is fixed, then rerender.
- Model fix prompt: "russian-twist: make both turns mirror images. Keep the hands clasped the whole time. Rotate through the thoracic spine (about 45 to 60 degrees each way) with the shoulders turning as one unit and the head following the chest with no side tilt. Hands touch the floor beside each hip on both sides. Keep the 45 degree lean, pelvis and feet still. Check shoulder skinning at full turn."
