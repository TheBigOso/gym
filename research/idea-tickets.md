# Idea tickets from research round 1 (needs your approval)

Each one becomes a GitHub issue labelled `idea` and `needs-approval`, with no milestone. To approve one: remove `needs-approval`, add its layer label and milestone, and rename it with the next GYM number.

## IDEA-01 Tap a muscle on the 3D body to find exercises
**Suggested layer:** 1 (Browse and play) · **Effort:** M · **Seen in:** MuscleWiki body map
**Why:** Your Studio clay model already maps muscle regions. A tappable 3D body is a better way to browse than a flat diagram.
**Build**
- A "Body" view on Home and in the Exercises tab: the Studio clay model, front and back, rotatable by drag.
- Tapping a region highlights it and lists the exercises that work it, grouped by the seven everyday groups.
- Uses the same muscle mapping as the player's highlights.
**Acceptance**
- [ ] Every highlighted region in the player can be tapped here and returns at least one exercise.
- [ ] Works with touch on phones and tablets, and with mouse on desktop.

## IDEA-02 Rotate and slow down the 3D model in the player
**Suggested layer:** 1 · **Effort:** M · **Seen in:** Fitbod (multi-angle videos)
**Why:** Competitors film fixed angles. Your 3D model can be viewed from any angle.
**Build**
- Drag to orbit the model, pinch or scroll to zoom, and buttons for Front, Side, Back.
- Playback speed: 0.25×, 0.5×, 1×. Pause and scrub.
**Acceptance**
- [ ] Orbit, zoom, the angle buttons and the speeds work on phone, tablet and desktop.
- [ ] Holds 30+ frames per second on the oldest supported phones.

## IDEA-03 Muscle recovery heat map
**Suggested layer:** 2 (Train and track) · **Effort:** M · **Seen in:** Fitbod
**Why:** Shows at a glance what's rested, using your own 3D body.
**Build**
- On Home and in Stats, colour the Studio clay body by hours since each muscle was last trained (e.g. red under 24 h, yellow 24–48 h, green over 48 h).
- Tapping a green muscle lists exercises for it.
- The AI coach (GYM-19) uses the same data.
**Acceptance**
- [ ] Colours match the logged sets and update right after a workout.

## IDEA-04 Equipment profiles
**Suggested layer:** 2 · **Effort:** M · **Seen in:** Fitbod, MuscleWiki
**Why:** Narrows 2,871 exercises to what the user can actually do.
**Build**
- Profiles: Full gym, Home gym (pick your equipment), Bodyweight only. Users can save more than one (e.g. "Work gym").
- Exercise lists, search, the sequencer and the coach show only exercises the active profile supports, with a "Show all" toggle.
- Requires tagging each library exercise with its equipment.
**Acceptance**
- [ ] Every library exercise has equipment tags.
- [ ] Switching profiles changes lists and suggestions immediately.

## IDEA-05 Rest timer
**Suggested layer:** 2 · **Effort:** S · **Seen in:** Strong, Hevy
**Build**
- Starts automatically when a set is marked done. Default per exercise (e.g. 90 s), adjustable ±15 s.
- Vibration and sound at the end, and a notification if the app is in the background.
**Acceptance**
- [ ] The timer starts on set completion and alerts when the app is in the background.

## IDEA-06 Set types and supersets
**Suggested layer:** 2 · **Effort:** S–M · **Seen in:** Strong, Hevy; Strong complaint about rigid types
**Build**
- Set tags: Warm-up, Normal, Drop set, Failure. Warm-ups are left out of volume and PRs.
- Set formats: weight × reps, reps only, time, distance, weight × time.
- Supersets: link 2 or more exercises; logging alternates between them.
**Acceptance**
- [ ] Each tag and format saves and shows correctly in Stats; warm-ups don't count toward volume or PRs.

## IDEA-07 Live personal-record alerts and estimated 1-rep max
**Suggested layer:** 2 · **Effort:** S · **Seen in:** Strong, Hevy
**Build**
- When a set beats the user's best weight, reps at a weight, or estimated 1RM (Epley formula), show a PR badge right away.
- Stats shows estimated 1RM over time per exercise.
**Acceptance**
- [ ] PRs are detected correctly against history, and the 1RM chart matches the formula.

## IDEA-08 Plate and warm-up calculator
**Suggested layer:** 2 · **Effort:** S · **Seen in:** Strong, Hevy; Strong complaint about fixed bar weights
**Build**
- Plate calculator: enter a target weight and see the plates per side. Bar weight is editable (45, 35, 25 lb, 20, 15 kg or custom), with saved plate inventories.
- Warm-up calculator: suggests warm-up sets ramping to the working weight.
**Acceptance**
- [ ] Correct plate loading for any custom bar, in lb and kg.

## IDEA-09 Import from Strong and Hevy, export CSV
**Suggested layer:** 2 · **Effort:** M · **Seen in:** Hevy imports Strong once only; Strong exports CSV
**Why:** Removes the main reason people don't switch apps.
**Build**
- Import Strong and Hevy CSV exports any number of times, skipping duplicates. Map their exercise names to your library and let users fix any that don't match.
- Export all of a user's history to CSV.
**Acceptance**
- [ ] Sample Strong and Hevy exports import with correct dates, sets and weights; re-importing creates no duplicates.
- [ ] The export opens cleanly in Excel and Google Sheets.

## IDEA-10 Kudos on friends' workouts
**Suggested layer:** 4 (Social and AI) · **Effort:** S · **Seen in:** Strava
**Build**
- A friends' activity feed in the Social tab. Users can give one kudos per workout, and the owner is notified (can be switched off).
- Users can hide the feed entirely.
**Acceptance**
- [ ] Kudos count correctly, notifications respect settings, and hidden feeds stay hidden.

## IDEA-11 "Most consistent" leaderboard
**Suggested layer:** 4 · **Effort:** M · **Seen in:** Strava Local Legends
**Why:** Rewards showing up, so beginners can win too.
**Build**
- For each exercise and each muscle group, show which opted-in friend has logged it most often in the last 90 days, with a badge.
**Acceptance**
- [ ] Counts match logs over a rolling 90 days; only users who opted in to leaderboards appear.

## IDEA-12 Enter your maxes to seed the AI coach
**Suggested layer:** 4 · **Effort:** S · **Seen in:** Fitbod's main expert complaint
**Build**
- In Profile, optional current 1RM or best set for main lifts (bench, squat, deadlift, overhead press, row).
- The coach uses logged history first, then these maxes, and asks before guessing.
**Acceptance**
- [ ] With maxes entered and no history, the coach's suggested weights fall within sensible percentages of the entered max.
