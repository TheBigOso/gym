# GYM-253 Workout finish, summary, then Save or Share

Branch `flow-finish`, from origin/main f03d88f. Asked for by Ryan on 2026-12-09 (flow and design batch).

## What was already built (kept)

Every Finish (floating Finish workout, the strip's Finish, Finish: see your stats) already lands on Stats for the workout just done, with "Workout finished. Undo", the finish-up card (note, Share to friends' activity, Back to the workout, Save as a workout) and the floating "Done: see how you compare" on Pro, and the short summary on Free (GYM-48, GYM-72, GYM-73, GYM-76, GYM-145, GYM-146, GYM-192). The workout is cleared at Finish, so the Resume bar is already gone after it.

## What changed

- **Unlogged sets:** the Undo bar now says "Workout finished. 3 sets not checked off were left out." (no confirm step, see Ryan's calls below).
- **Records card** on the Pro summary from Finish: each exercise whose heaviest checked set beats every earlier workout, or "No new records this time". Stand-in sums on the device (src/stats/finish.ts).
- **Save as a workout, named:** an optional "Name it" box above the button (Pro finish-up card and Free summary), filled with the Your workout name; blank keeps the groups and date name. After saving: "Saved as <name>" (now white, since it cannot be tapped) and an "Open Saved workouts" link to the list on Pick exercises. The saved row is a normal SavedWorkout from addSaved, so GYM-249's detail screen opens it like any other.
- **Share this workout** on the Pro finish-up card: React Native's built-in Share (no new package). Phone share sheet; browser share sheet where there is one; else the text is copied, with a message. Names, exercises and set counts only, no weights (src/stats/share.ts).
- **Back from the summary goes Home:** the top bar's Back now says Home (the trail is cut to Home on arrival from Finish), and the browser's and the phone's Back are caught on Stats and sent Home, so the Workout screen of the finished workout never comes back. Back to the workout and Undo still reopen it on purpose.
- **Empty workout:** Finish with no set checked off shows "Nothing logged yet" (Free and Pro) with Back to the workout and Close without saving. Close takes it off today's finished list and goes Home; no floating Done, no Save, nothing counted.
- Ticket GYM-253 added at the end of frontend-tickets.md.
- New check scripts/check-finish.py (Pro and Free; Finish, Undo bar text, records, Share, Save with a name, Open Saved workouts, top bar Back, browser Back, Done, empty workout, Back to the workout).

## Files changed

- gymbro/src/stats/stats-screen.tsx
- gymbro/src/stats/cards.tsx
- gymbro/src/stats/actions.ts
- gymbro/src/stats/finish.ts (new)
- gymbro/src/stats/share.ts (new)
- gymbro/scripts/check-finish.py (new)
- frontend-tickets.md (GYM-253 at the end)
- docs/changes/GYM-253-finish.md and docs/changes/GYM-253-finish/ (before and after screenshots)

No shared files (shell, session, workout screen, theme) were changed.

## Needs Ryan's call

1. **Confirm on Finish with unlogged sets:** the item asked for one, but GYM-72 (Ryan, 2026-12-02) says no "are you sure" step because Undo and Back to the workout cover a wrong tap. Followed GYM-72; the Undo bar now names the sets left out instead. Say if you want a real confirm.
2. **Done goes Home:** the item says Done goes Home; GYM-73 and GYM-145 (Ryan, 2026-12-05: "Do not change it to Home during the build") say Done opens the Leaderboard, whose Finish then goes Home. Kept the Leaderboard. Say if you now want Home.
3. **Share and Records on the Free summary:** GYM-145 and GYM-146 list exactly what the Free summary has, so Share and Records were added on Pro only. The name box for Save is on both.
4. **Empty workout on a server build:** Finish already tells the server the session ended (with no sets); Close without saving removes it on the device only, the server keeps an empty session row.

## Checks (stopped early: Ryan handed the project over)

- Done: `npx tsc --noEmit` clean, `npx eslint . --max-warnings 0` clean, `check-sync.py 3 --bundle dist` on a fresh switch-off test export: 701 checks, 0 failed.
- Before screenshots (base build) at phone, tablet and desktop are in docs/changes/GYM-253-finish/before/. They show the gap: Back from the summary went to /workout at all three sizes, and an empty workout showed 0 lb tiles with Done.
- NOT run: scripts/check-finish.py (written, never got through the shared lock queue), check-stats.py and check-workout.py (check-stats may need updating: the finish-up card order changed and Save now has a name box), release-check.sh, and the after screenshots. The next builder should run these first.

## What is left

- Records from the server (set_records) instead of the device sums.
- GYM-25's share link and QR code to replace the plain text share.
