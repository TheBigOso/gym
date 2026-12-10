# GYM-252 The same menu on phone, tablet and computer

Asked for by Ryan on 2026-12-09 (flow and design batch). Branch `flow-menu`, base origin/main f03d88f.

## What changed
- One menu list, every line, same order at all three sizes: Go Pro (or the plan line), Exercises, Profile, Workout settings, Saved workouts, AI coach, Friends, Stats, Settings, Privacy, Developer panel (developers only), Sign out (GYM-188, GYM-190, GYM-02). The computer side menu used to leave out the AI coach line; it now lists it too, as GYM-02 says.
- Settings now opens Profile at its Settings card (`/profile?part=settings`), not the top of Profile. Privacy keeps opening the privacy part. Both still live in Profile, as GYM-95 decided. The phone and tablet apps now also scroll to the part (before, only the web did).
- Exactly one lit row for the screen showing, with one rule (`activeNavKey` in src/shell/routes.ts):
  - Computer: a screen in one of the five main places lights its main button and no menu line (Social used to light Social and Friends). Other screens light their own line (Stats, Profile, Settings, Privacy, Workout settings, Go Pro, Developer panel).
  - Phone and tablet Menu: the line for the screen under the Menu is lit (before, the Menu lit nothing). Home and Leaderboard have no menu line, so the Menu lights none there; the bar or rail still lights the main button.
- Stats: a side menu line on the computer, and in the Menu from the rail's menu button on tablet. GYM-95 fixes the rail as five main buttons, the menu button and the profile button, so Stats is not added to the rail.
- Every line, main button, Close and identity header is at least 44 px tall (checked).
- New check `gymbro/scripts/check-menu.py`: opens the menu at 390x844, 820x1180 and 1440x900, reads the lines in the order drawn, taps each and records where it lands, then compares the three sizes (lines, words, order, places). It also checks the lit row on 12 screens (by aria-current and by the highlight colour), the 44 px heights, Stats, and that Settings and Privacy open at their parts.
- check-shell.py: the desktop now has the AI coach line, so the order and line checks expect it.

## Files changed
- gymbro/src/shell/routes.ts (menu list, Settings path, `partOf`, `activeNavKey`; `hideInSideMenu` removed)
- gymbro/src/shell/nav-buttons.tsx (MenuLines takes `screen` and `part`, lights one line)
- gymbro/src/shell/shell.tsx (reads `part`, keeps the screen and part under the Menu, passes them down)
- gymbro/src/shell/menu-overlay.tsx (takes `screen` and `part`)
- gymbro/src/profile/profile-screen.tsx (settings part ref and scroll; native scroll for both parts)
- gymbro/scripts/check-menu.py (new), gymbro/scripts/check-shell.py
- frontend-tickets.md (GYM-252 section at the end)
- docs/changes/GYM-252-menu/ (pictures), this note

## Proof
docs/changes/GYM-252-menu/before-{phone,tablet,desktop}.png and after-{phone,tablet,desktop}.png, with the menu open on Social. check-menu.py on the base build: 53 of 193 checks failed (no lit line in the phone and tablet Menu, Settings went to the top of Profile, the desktop had no AI coach line). On this branch: check-menu.py 195 checks, 0 failed (after build, all three sizes). tsc and eslint clean. release-check.sh passed (61 files, 0 hits).

Not run (stopped when the project was handed over): check-shell.py at the three sizes (updated for the AI coach side menu line, not yet run), check-profile.py, check-joining.py, check-sync.py 3 --bundle on a switch-off export. The next builder should run these before merging.

## Left, or needs Ryan
- Help or Safety: no ticket has a menu line for them (the flow review's doctor note asks for one). Not added; does Ryan want one, and where should it go?
- On the computer the AI coach and Friends lines repeat the AI coach and Social main buttons just above them. GYM-02 asks for the same lines at all sizes, so they stay. Ryan may want them dropped from all three menus instead.
- Exercises and Saved workouts both open Pick exercises (Saved workouts shows at the top there). GYM-249 (flow-saved) may give Saved workouts its own place; the lit rule picks it up on its own if its path differs.
- The native scroll to a part (measureLayout) has only been typechecked; it needs a try on a phone.
