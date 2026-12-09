# Plyo Push-up (plyo-push-up)

Verdict: fix needed (model, small)

## Name
"Plyo push-up" / plyometric or explosive push-up. No change.

## Movement (frames/plyo-push-up/side.png, flight.png, hands.png)
- Right: high plank, quick lower 0.7 to 1.6 s, explosive press 1.6 to 1.9 s, flight 1.9 to 2.2 s, soft landing with bent elbows 2.2 to 2.7 s, reset. Body stays rigid, pivoting on the toes.
- Weak: in flight the wrists rise only about 6 cm (build/author-plyo-push-up.js LIFT = 6, chest RISE = 7). At app size (side.png, flight.png) the hands look like they never leave the floor, so it reads as a fast normal push-up. Only the zoomed hands.png shows clearance.
- Common coaching (clinical opinion; NSCA and ACE pages not fetched, search budget ran out): push hard enough that the hands clearly leave the floor, land softly with bent elbows.

## Muscles
- Main: Chest, Triceps, Front shoulders. Helper: Serratus. Correct.
- Sources: Koch et al. 2012 and Garcia-Masso et al. 2011 (already cited in meta kinematics) on plyometric push-up forces; muscle pattern as the push-up (Snarr and Esco 2013, J Hum Kinet 39:75-83).

## Group
Chest. Correct.

## Still picture
OK. stillAt 1.75 s is the drive out of the bottom. If the flight is raised, 2.05 s (apex, hands in the air) is a more telling still.

## Framing
Good.

## Fix
Model fix prompt: "plyo-push-up: in build/author-plyo-push-up.js raise LIFT from 6 to 12 cm and RISE from 7 to 12 cm so the hands clearly leave the floor at the flight apex; keep the timing, the rigid plank and the soft landing." Re-export, then optionally stillAt 1.75 to 2.05.
