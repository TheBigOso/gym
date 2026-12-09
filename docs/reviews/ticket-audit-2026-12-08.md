# Ticket audit, 2026-12-08 (GYM-211)

Asked for by Ryan on 2026-12-08: "make sure everything we previously did was attached to a ticket." Checked: every merged pull request and every commit that is not a merge on origin/main up to 2e28978 (Merge pull request 835). Tickets come from the commit message, the change document's name or contents, or by matching what the commit changed against ticket text. Earlier checks: `docs/reviews/ticket-check-2026-12-04.md` and `ticket-check-2026-12-05.md` (those checked wire diagram controls against tickets, not commits).

Status words: **covered** means the commit names a ticket (or its change note does) and that ticket describes the work. **Partly covered** means a ticket is named but it does not fully describe the work: a finding number instead of a ticket, the wrong ticket number, a decision not yet written into the ticket text, a ticket number that was approved but never written into frontend-tickets.md, or a foundation ticket stretched over new work. **No ticket** means nothing names a ticket for the work. The "New ticket" column gives the ticket this audit wrote for it.

## Counts

- Merged pull requests: 15 (821 to 835; 821 was squash merged, 822 to 835 are merge commits). Covered 11, partly covered 4, no ticket 0.
- Commits that are not merges: 199 (132 inside pull requests, counting the squash commit of PR 821, and 67 straight on main). Covered 145, partly covered 19, no ticket 35.
- After this audit every commit points at a ticket in frontend-tickets.md except c850031 (one .gitignore line, no ticket needed). Partly covered rows with no new ticket (06cedb1, ad9de44, df84e61, f1b16e1, de94afb) are attached to real tickets whose text lags a decision; see "Ticket text behind the work" below.

## Pull requests

| PR | Merge | Branch | What it did | Status | New tickets |
|---|---|---|---|---|---|
| 821 | 715037e | gym-02-app-shell (squash merged) | GYM-02 app shell: bottom bar, rail, side menu, Menu, routes | covered |  |
| 822 | 275d200 | gym-02-lint-fonts | GYM-02 follow-up: mockup fonts and lint | covered |  |
| 823 | 5e7f057 | gym-03-sign-in-screen | GYM-03 Sign in screen with a server stand-in | covered |  |
| 824 | ba9f687 | gym-03-back-link | GYM-03 Back link on the profile name step | covered |  |
| 825 | 784829a | gym-05-home-frame | GYM-05 Home slice 1: Today card and muscle group tiles | covered |  |
| 826 | 9df1c91 | gym-05-home-search | GYM-05 Home slice 2: search | covered |  |
| 827 | 4311ceb | gym-05-home-lists | GYM-05 Home slice 3A: Favorites and Recent workouts | covered |  |
| 828 | 89d626c | gym-05-home-cards | GYM-05 Home slice 3B: banner ad, Last session, Pro ends, Unfinished workout | covered |  |
| 829 | 4cc367d | gym-05-home-fixes | GYM-05 Home small fixes | covered |  |
| 830 | 61ac2b4 | gym-06-pick-frame | GYM-06 Pick exercises slice 1: frame, step switch, muscle groups (wave 1 batch, first) | covered |  |
| 831 | 64fe3fb | gym-06-pick-list | GYM-06 Pick exercises list, plus the wave 1 parallel plan and shared today's workout record (batch 1) | partly covered | GYM-212 |
| 832 | bfe36b4 | wave1-developer | GYM-77 Developer panel (batch 1) | covered |  |
| 833 | ec4e71e | wave1-batch2 | Wave 1 batch 2: the remaining screens (Leaderboard, Profile, AI coach, Workout settings, Saved and Search all, Ad and Go Pro, Stats, Your workout, Workout, Social), Menu swipe, joining pass, final validation fixes | partly covered | GYM-213 |
| 834 | 63a842a | server-wave1 | Server wave 1: server base, four database streams and their join, Rust core, Rust jobs, app sync, release gates and CI, 9100 to 9120, validation fixes, plus Ryan's 2026-12-08 app answers | partly covered | GYM-208 written, GYM-214, GYM-215, GYM-216, GYM-217 |
| 835 | 2e28978 | server-wave2 | Server wave 2: Phase 0 contracts, database 10000 to 10300 and push.sh, deploy prep (SERVER2), billing, coach and developer api, seven app adapters behind the switch, integration and validator fixes | partly covered | GYM-208 written, GYM-218, GYM-219, GYM-220, GYM-221 |

## Every commit

Oldest first. PR is empty for commits made straight on main.

| Commit | Date | PR | What it did | Ticket(s) | Status | New ticket |
|---|---|---|---|---|---|---|
| 06cedb1 | 2026-12-01 |  | GYM-51: workout pick flow improvements from the 2026-12-01 walkthrough | GYM-51 (ticket text); the repository import itself predates the tickets | partly covered |  |
| 888b4bc | 2026-12-01 |  | GYM-51: one exercise open at a time, optional workout name, Start workout is the only confirm | GYM-51 | covered |  |
| 3ba7bb6 | 2026-12-01 |  | GYM-51: tap an exercise tile to open it, back goes one step and keeps picks | GYM-51 | covered |  |
| 6377a96 | 2026-12-01 |  | GYM-52 to GYM-54: Exercise page 3D model and Previous/Next, pre-download of 3D models, bring in all models | GYM-52, GYM-53, GYM-54 | covered |  |
| 5a36ea4 | 2026-12-01 |  | GYM-52: Back to the workout from the Workout done screen | GYM-52 | covered |  |
| fdf22ca | 2026-12-01 |  | GYM-55: sets and reps tailored to each exercise in the workout | GYM-55 | covered |  |
| ef19b34 | 2026-12-01 |  | GYM-55: tap any set to open its minus and plus, none open at first | GYM-55 | covered |  |
| e34c1d9 | 2026-12-01 |  | GYM-56: YouTube built into the Exercise page with thumbnails and two creators per exercise | GYM-56 | covered |  |
| bbffab5 | 2026-12-01 |  | GYM-57 to GYM-59: collapsed how-to under the tiles, cited references for the demo exercises, missed-ticket review | GYM-57, GYM-58, GYM-59 | covered |  |
| fd75317 | 2026-12-01 |  | GYM-60 to GYM-63: Exercise page order, live stats with the time slider, selectable alternatives, working comments; GYM-58 sources per exercise | GYM-58, GYM-60 to GYM-63 | covered |  |
| a876ac7 | 2026-12-01 |  | GYM-64: ACSM first for references (skill, CLAUDE.md note, later review ticket) | GYM-64 | covered |  |
| a941348 | 2026-12-02 |  | GYM-65: Stats page drop-down for total workout or one exercise, shared eleven-stop time slider | GYM-65 | covered |  |
| aa70093 | 2026-12-02 |  | GYM-66: Profile page controls all work, with a function review | GYM-66 | covered |  |
| 9a84bab | 2026-12-02 |  | GYM-66: tag number is 1 to 9999 and unique with the profile name | GYM-66 | covered |  |
| 6228ec0 | 2026-12-02 |  | GYM-67: Leaderboard replaces Exercises in the bottom bar | GYM-67 | covered |  |
| 313c0a8 | 2026-12-02 |  | GYM-68: Leaderboard page controls all work, with a function review | GYM-68 | covered |  |
| 78256e7 | 2026-12-02 |  | GYM-69: Main screens numbered 1 to 10 | GYM-69 | covered |  |
| ce8d39b | 2026-12-02 |  | GYM-70: Search all exercises button and sheet on Pick exercises | GYM-70 | covered |  |
| 6ad4ead | 2026-12-02 |  | GYM-70: muscle groups on the search sheet are a drop-down with checkboxes | GYM-70 | covered |  |
| ed8d7ca | 2026-12-02 |  | GYM-71: Weight class screen 6a; 3a and 6a added to the screen order | GYM-71 | covered |  |
| b2bd3f9 | 2026-12-02 |  | GYM-72: floating Finish workout button on the Workout screen | GYM-72 | covered |  |
| 261abd1 | 2026-12-02 |  | GYM-73: floating Done on Workout done opens the Leaderboard | GYM-73 | covered |  |
| 7a94395 | 2026-12-02 |  | GYM-74: free plan ad is step 2 after sign-in; screens renumbered 1 to 11 | GYM-74 | covered |  |
| 0af5aa9 | 2026-12-02 |  | GYM-75: Go Pro page is step 2a with a subscription choice | GYM-75 | covered |  |
| 8c78362 | 2026-12-02 |  | GYM-76: Workout done merged into Stats; Finish lands on Stats | GYM-76 | covered |  |
| 552151a | 2026-12-02 |  | GYM-77: Developer panel is step 12, each function verified in production | GYM-77 | covered |  |
| 431e7ef | 2026-12-02 |  | GYM-78: Leaderboard after a workout has Finish, Ask AI for a critique and a back button | GYM-78 | covered |  |
| 78a2b4d | 2026-12-02 |  | GYM-79: AI coach name everywhere and every button on the page works | GYM-79 | covered |  |
| 85e1147 | 2026-12-02 |  | GYM-80: release gate, and a check task on 19 older feature tickets | GYM-80 | covered |  |
| e692821 | 2026-12-02 |  | GYM-81: three pages removed, Workout button opens Pick exercises, screens numbered 1 to 13 | GYM-81 | covered |  |
| 20830fb | 2026-12-02 |  | Fix stray muscle glow on wrists and forearms (F-043, F-007) | F-043 and F-007 are finding numbers; the work is GYM-07.2 | partly covered | Ticket line added |
| efe220e | 2026-12-02 |  | GYM-82: free plan ad countdown placeholder and test-only Skip button | GYM-82 | covered |  |
| 6caea57 | 2026-12-02 |  | GYM-83: remembered picks and numbers, Exercises back button, every muscle group lists exercises | GYM-83 | covered |  |
| 2be7d07 | 2026-12-02 |  | GYM-84: Your stats chart shows pounds as bars and reps as a line | GYM-84 | covered |  |
| 8797c5c | 2026-12-02 |  | GYM-85: rest timer and per-exercise notes removed from the Workout screen | GYM-85 | covered |  |
| b0e9d83 | 2026-12-02 |  | GYM-85: correct which earlier ticket mentions the rest timer and note | GYM-85 | covered |  |
| c166b58 | 2026-12-03 |  | GYM-86: Home muscle groups select on tap, Next opens Pick exercises | GYM-86 | covered |  |
| b69a2be | 2026-12-03 |  | GYM-87: every button does something, with a function review | GYM-87 | covered |  |
| ddfb168 | 2026-12-03 |  | GYM-88: a workout starts with every set unchecked | GYM-88 | covered |  |
| 60366dd | 2026-12-03 |  | GYM-89: standard sets and reps, up to 10 sets, per-set weights remembered | GYM-89 | covered |  |
| 927efca | 2026-12-03 |  | GYM-90, GYM-91: per-set editor and shared settings gear, add or remove a set | GYM-90, GYM-91 | covered |  |
| 8a2ba00 | 2026-12-03 |  | GYM-92: Home with a workout in progress, Resume and Stop workout | GYM-92 | covered |  |
| c96117a | 2026-12-03 |  | GYM-93: test-only sign-in buttons and unfinished workout from an earlier day | GYM-93 | covered |  |
| 98c79f9 | 2026-12-04 |  | GYM-81: Ryan's three answers, and the 2026-12-03 foundation decisions in the log | GYM-81 | covered |  |
| 28c04f8 | 2026-12-04 |  | GYM-94: Pro plan prices and what Pro unlocks | GYM-94 | covered |  |
| 2098133 | 2026-12-04 |  | GYM-95 to GYM-100: gap tickets from the 2026-12-04 ticket check | GYM-95 to GYM-100 | covered |  |
| 89238d8 | 2026-12-04 |  | Ryan's 14 answers to the open questions (2026-12-04) | GYM-100.3 open questions; the answers became GYM-101 to GYM-198 | covered |  |
| f7cb091 | 2026-12-05 |  | GYM-101 to GYM-198: Ryan's final answers to the open questions, one ticket each | GYM-101 to GYM-198 | covered |  |
| 49dd569 | 2026-12-05 |  | Mockup walk 2026-12-05: Ryan's notes on GYM-75, 94, 110, 119, 127, 158, 188, 191 | GYM-75, 94, 110, 119, 127, 158, 188, 191 | covered |  |
| 83bc400 | 2026-12-05 |  | Open points walk 2026-12-05: Ryan's decisions in 59 tickets, new GYM-199 to GYM-204 | GYM-199 to GYM-204 and 59 named tickets | covered |  |
| 1de14a1 | 2026-12-05 |  | Mockup pass 2 and checks 2026-12-05: no day plan on Home, six set styles, photo AI rule | GYM-48, 118, 162, 175, 180, 195 (named in the message) | covered |  |
| 4bd1807 | 2026-12-05 |  | GYM-100: Ryan approved the wire diagram (2026-12-05) | GYM-100 | covered |  |
| eb68b07 | 2026-12-05 |  | GYM-100.1, .2, .3: stack recorded, ticket template and 10 times rule, repeat ticket check | GYM-100.1, GYM-100.2, GYM-100.3 | covered |  |
| 555411a | 2026-12-05 |  | Add design-source: mockup generator and wire diagram sources | GYM-100.4 (wire diagram), GYM-32 (mockups) | covered |  |
| c850031 | 2026-12-05 |  | Ignore the yt-thumbs folder | none (one .gitignore line for the GYM-56 thumbnails folder) | no ticket | none needed |
| 439f6fd | 2026-12-05 |  | GYM-100.5 fixes: wire diagram matches the newest decisions | GYM-100.5 | covered |  |
| 8201632 | 2026-12-05 |  | GYM-100.5 re-check fixes: three diagram wording lines | GYM-100.5 | covered |  |
| 207f9ea | 2026-12-05 |  | Wire diagram: three full sweeps of every control against its tickets | GYM-100.5 | covered |  |
| 90b1622 | 2026-12-05 |  | GYM-100.5 done: follow-up validation of the stack, rules, ticket check and wire diagram | GYM-100.5 | covered |  |
| e3c3bdb | 2026-12-05 |  | Seven answers from the diagram sweeps: decision lines, GYM-205 to GYM-207, wire diagram | GYM-205 to GYM-207 | covered |  |
| 33140cc | 2026-12-06 |  | Mockup pass 3: seven changes drawn and confirmed by Ryan | GYM-205, GYM-206, GYM-207 | covered |  |
| 9a823fa | 2026-12-06 |  | Three open points answered: Remove does not ask, Starred only starts off, no bottom bar on phone consent | GYM-130, GYM-163, GYM-205, GYM-206 | covered |  |
| 1ddb484 | 2026-12-06 |  | GYM-02 rewritten in the three-part layout before building | GYM-02 | covered |  |
| e910eca | 2026-12-06 |  | GYM-02: the Workout button stays as built | GYM-02 | covered |  |
| 715037e | 2026-12-06 | 821 | GYM-02: the app shell (bottom bar, rail, side menu, Menu, routes) (#821) | GYM-02.1 to GYM-02.3 | covered |  |
| f3f59d1 | 2026-12-06 |  | GYM-02.1 to GYM-02.3 done: ticked, with Ryan's Android check recorded | GYM-02.1 to GYM-02.3 | covered |  |
| 0f0394e | 2026-12-06 | 822 | GYM-02 follow-up: the mockup's fonts and a lint check | GYM-02 | covered |  |
| 40c65d9 | 2026-12-06 |  | GYM-02 change note: lint and fonts are now done | GYM-02 | covered |  |
| d91a1b8 | 2026-12-06 | 823 | GYM-03: the Sign in screen, with a stand-in for the server | GYM-03, GYM-97, GYM-101, GYM-110, GYM-111, GYM-93, GYM-148 | covered |  |
| 4a4515d | 2026-12-06 | 824 | GYM-03: Back link on the profile name step | GYM-03 | covered |  |
| 0c18215 | 2026-12-06 |  | Mockup and decisions: Sign in 13 box and Pick a profile name board | GYM-03 (named in the message), GYM-148 | covered |  |
| acd10d5 | 2026-12-06 | 825 | GYM-05: Home slice 1, the Today card and the nine muscle group tiles | GYM-05.1 and parts of GYM-98, 86, 87, 92, 118, 119, 123 | covered |  |
| 8bc9cb9 | 2026-12-07 | 826 | GYM-05.2: Home search box (results as you type, groups then exercises) | GYM-05.2, GYM-13, GYM-96, GYM-120 | covered |  |
| 4b2cddd | 2026-12-07 | 826 | GYM-05.2: validation report and known findings | GYM-05.2 | covered |  |
| 7994fba | 2026-12-07 | 827 | GYM-05.3A: Favorites and Recent workouts on Home | GYM-05.3, GYM-86, GYM-14, GYM-143 | covered |  |
| dce9809 | 2026-12-07 | 827 | GYM-05.3A: bottom space on wide screens, validation report | GYM-05.3 | covered |  |
| 1e858bf | 2026-12-07 | 828 | GYM-05.3B: banner ad, Last session, Pro ends card, Unfinished workout card | GYM-05.3, GYM-111, GYM-121, GYM-199, GYM-93 | covered |  |
| bbd2d2d | 2026-12-07 | 828 | GYM-05.3B: announce Keep Pro note, whole-number proEnds, validation report | GYM-05.3 | covered |  |
| 3ed880a | 2026-12-07 | 829 | GYM-05: Home small fixes (Escape, clear on leaving Home, title wrap, short window) | GYM-05 | covered |  |
| 5f1189c | 2026-12-07 | 829 | GYM-05: Home fixes validation report and findings | GYM-05 | covered |  |
| 15cf043 | 2026-12-07 | 830 | GYM-06: Pick exercises slice 1, frame, step switch and muscle groups step | GYM-06, GYM-51, GYM-81, GYM-83, GYM-122 | covered |  |
| fa9019d | 2026-12-07 | 831 | GYM-06: Pick exercises slice 2, the exercise list | GYM-06, GYM-44, GYM-51, GYM-83, GYM-123 | covered |  |
| 13d5d31 | 2026-12-07 | 831 | Shared today's workout record, check script ports, wave 1 plan | none (wave 1 parallel plan, shared today's workout record, check script ports) | no ticket | GYM-212 |
| 1b8d5d6 | 2026-12-07 | 831 | Wave 1 plan: one tap approves the batch | none (wave 1 plan: one tap approves the batch) | no ticket | GYM-212 |
| f4ac73a | 2026-12-07 | 831 | GYM-06: fixes from validation of the exercise list | GYM-06 | covered |  |
| 31fabc0 | 2026-12-07 | 832 | GYM-77: Developer panel | GYM-77, GYM-43, GYM-184, GYM-185 | covered |  |
| 76bb534 | 2026-12-07 | 832 | GYM-77: validation fixes and Ryan's answers | GYM-77 | covered |  |
| c014f2d | 2026-12-07 | 833 | GYM-67: Leaderboard and Weight class | GYM-67, GYM-68, GYM-71, GYM-150, GYM-152, GYM-191 | covered |  |
| a87ce70 | 2026-12-07 | 833 | GYM-67: fixes from validation | GYM-67 | covered |  |
| 29842ec | 2026-12-07 | 833 | GYM-201: Profile and Progress photos | named GYM-201 (Recently removed workouts); the work is GYM-11, 66, 12, 165, 169, 170, 176 | partly covered | Ticket line added |
| 1bb61e6 | 2026-12-07 | 833 | GYM-201: Ryan's answers on Profile | named GYM-201; the work is GYM-11, GYM-12 | partly covered | Ticket line added |
| e73066d | 2026-12-07 | 833 | GYM-78: AI coach | GYM-78, GYM-79, GYM-19, GYM-133, GYM-177 to GYM-179, GYM-196 | covered |  |
| 4202f8d | 2026-12-07 | 833 | GYM-78: fixes from validation | GYM-78 | covered |  |
| 84da890 | 2026-12-07 | 833 | GYM-194: Workout settings | GYM-194, GYM-195, GYM-180 to GYM-183 | covered |  |
| d833236 | 2026-12-07 | 833 | GYM-194: rest times from Ryan | GYM-194 | covered |  |
| a90eaa3 | 2026-12-07 | 833 | GYM-194: HIIT and one-rep max rests | GYM-194 | covered |  |
| 856c2eb | 2026-12-07 | 833 | GYM-70: Saved workouts and Search all exercises | GYM-70, GYM-81.4, GYM-125 to GYM-131, GYM-177 | covered |  |
| 6da8fe6 | 2026-12-07 | 833 | GYM-70: Ryan's answers | GYM-70 | covered |  |
| 735025d | 2026-12-07 | 833 | GYM-70: fixes from validation | GYM-70 | covered |  |
| cf58484 | 2026-12-07 | 833 | GYM-75: Free plan ad and Go Pro | GYM-74, GYM-75, GYM-82, GYM-111 to GYM-117 | covered |  |
| ea2c890 | 2026-12-07 | 833 | GYM-75: fixes from validation | GYM-75 | covered |  |
| 663ed81 | 2026-12-07 | 833 | GYM-144: Stats | GYM-144 with GYM-10, 65, 76, 139 to 146, 202 | covered |  |
| 283f3be | 2026-12-07 | 833 | GYM-144: Ryan's answer and validation lows | GYM-144 | covered |  |
| 9b83c05 | 2026-12-07 | 833 | GYM-90: Your workout and Standard sets and reps | GYM-90, GYM-89, GYM-137, GYM-138, GYM-183, GYM-192 | covered |  |
| 40ab69f | 2026-12-07 | 833 | GYM-90: Your workout and Standard sets and reps (panel layout fix, proof, check results) | GYM-90 | covered |  |
| 01a09b5 | 2026-12-07 | 833 | GYM-88: Workout | GYM-88 with GYM-09, 52, 55, 60, 91 | covered |  |
| 803010c | 2026-12-07 | 833 | GYM-88: Ryan's answers on typed set counts and swapped-out sets | GYM-88 | covered |  |
| be1bfb3 | 2026-12-07 | 833 | GYM-88: proof on the final build | GYM-88 | covered |  |
| ad9de44 | 2026-12-07 | 833 | GYM-02: Menu closes on a swipe left, plan line names the Pro plan | GYM-02; the 2026-12-07 decisions (swipe to close, "Pro, monthly" plan line) are not in its text | partly covered |  |
| df84e61 | 2026-12-07 | 833 | GYM-02: Menu swipe works with a mouse or pen on the web | GYM-02 (same as above) | partly covered |  |
| c0b7e35 | 2026-12-07 | 833 | Joining pass: frame (Resume bar, top-bar search, back to where you came from, 44 px side menu lines, last screen, proEnds 0) | none (joining pass) | no ticket | GYM-213 |
| 6483519 | 2026-12-07 | 833 | Joining pass: workout data (startedAt for Stats, one gear panel, Ask the coach, swap stays out on reopen) | none (joining pass) | no ticket | GYM-213 |
| 8192e39 | 2026-12-07 | 833 | Joining pass: cross-screen calls (critique, Leaderboard after Stats, coach row, Save as a workout, one removed list, menu count, privacy and opening sort from Profile, Go Pro from=, Workout settings from= and saved note) | none (joining pass) | no ticket | GYM-213 |
| 548c670 | 2026-12-07 | 833 | Joining pass: coach lows (no Add to today when all picked with the same numbers, Talk and About keep the draft within 2000 characters) | none (joining pass, coach lows of GYM-78) | no ticket | GYM-213 |
| bf17405 | 2026-12-07 | 833 | GYM-153: Social and Consent | GYM-20, GYM-153, GYM-157 to GYM-164, GYM-171, GYM-204, GYM-205 | covered |  |
| dca2130 | 2026-12-07 | 833 | GYM-153: Social and Consent, pop-up layout fix and fresh proof | GYM-153 (as above) | covered |  |
| 881b8c8 | 2026-12-07 | 833 | GYM-153: Ryan's answers | GYM-153 (as above) | covered |  |
| 3b38046 | 2026-12-07 | 833 | GYM-153: Ryan's answers, check numbers and fresh page before keyboard tests | GYM-153 (as above) | covered |  |
| 2398f3a | 2026-12-07 | 833 | Joining pass: Social hookups (contacts switch, delete matches, saved copies in Saved workouts, Profile privacy anchor, focus back after Escape) | none (joining pass, Social hookups) | no ticket | GYM-213 |
| 7c6cfd2 | 2026-12-07 | 833 | GYM-88: fixes from validation | GYM-88 | covered |  |
| 2d3450e | 2026-12-07 | 833 | GYM-90: lows from validation | GYM-90 | covered |  |
| ea9aa5a | 2026-12-07 | 833 | Joining pass: check-joining.py, check updates and change note | none (joining pass checks, wave-2-joining.md) | no ticket | GYM-213 |
| c191df8 | 2026-12-07 | 833 | Joining pass: check-joining fixes for tablet and desktop, results in the change note | none (joining pass checks) | no ticket | GYM-213 |
| 19abd8d | 2026-12-08 | 833 | GYM-67: Finish link after a workout is a full 44 px target | GYM-67 | covered |  |
| 0393bf7 | 2026-12-08 | 833 | Final validation fixes: release builds ignore address switches, Next label wraps at 320, Search all sheet keeps focus | none (final validation fixes; touch GYM-93 and GYM-70) | no ticket | GYM-213 |
| c4a3d84 | 2026-12-08 | 833 | Search all exercises: Escape closes the sheet even with focus in the search box | none (final validation fix on GYM-70's sheet) | no ticket | GYM-213 |
| b1bbb49 | 2026-12-08 | 834 | Server base: Supabase folder, local test harness, Rust workspace, server plan | none (server base: supabase folder, harness, Rust workspace, server plan) | no ticket | GYM-214 |
| 1a5deff | 2026-12-08 | 834 | GYM-01: shared shapes file for the server streams (supabase/SHAPES.md) | GYM-01 | covered |  |
| 3b259ce | 2026-12-08 | 834 | GYM-01: accounts schema with row level security tests | GYM-01.1, GYM-01.5 | covered |  |
| df76496 | 2026-12-08 | 834 | GYM-01: config.toml draft, change note, full call list in SHAPES.md | GYM-01 (with 11.6, 38.3, 43.1, 77.1, 42.2, 75.1, 74.1, 94.2) | covered |  |
| c365900 | 2026-12-08 | 834 | Training schema: sessions, picks, set logs, stars, saved workouts with Recently removed, Last time and stats functions, with row level security tests | GYM-83 change note: GYM-01.2, 01.6, 08.2, 44.1, 83.1, 89.4, 192, 201, 10.1, 33.1, 203 | covered |  |
| 875b324 | 2026-12-08 | 834 | GYM-18 catalog: exercises table, catalog version, search, YouTube links, seed script | GYM-18.1, GYM-01.7, GYM-13.1, GYM-70.1, GYM-40.1, GYM-135 | covered |  |
| 1fa4823 | 2026-12-08 | 834 | GYM-20: social and quality schema, first pass with friendship tests | GYM-20.1, GYM-01.4 | covered |  |
| b0f8abe | 2026-12-08 | 834 | GYM-20: social and quality schema with privacy tests, delete account registration, change doc | GYM-20 (with 15.1, 16.1, 21.3, 46.1, 63.2, 68.1, 71.1, 171, 175, 205, 207) | covered |  |
| 736c403 | 2026-12-08 | 834 | Server wave 1: database joined | none (database join 9000 to 9050) | no ticket | GYM-214 |
| 4391c8d | 2026-12-08 | 834 | Server wave 1: database fixes from validation | none (database join fixes) | no ticket | GYM-214 |
| 53f1f53 | 2026-12-08 | 834 | GYM-100: Rust core crates (common, auth, db, api) with token checks, RLS user transactions, /health, /v1/me, DELETE /v1/account | GYM-100 (foundation), part of GYM-42.3 and GYM-208; no ticket for the api itself | partly covered | GYM-215 |
| 12b5fbe | 2026-12-08 | 834 | GYM-100: Dockerfile and fly.toml drafts (sjc, not deployed), .env.example, change notes | GYM-100 (as above) | partly covered | GYM-215 |
| 538f214 | 2026-12-08 | 834 | GYM-151: worker jobs and outside clients, first pass (builds) | GYM-151 and the jobs' tickets; no ticket for the worker and clients crates | partly covered | GYM-216 |
| a1aa00d | 2026-12-08 | 834 | GYM-151: worker jobs and clients matched to the real schema names, with tests | GYM-151 (as above) | partly covered | GYM-216 |
| 4314a05 | 2026-12-08 | 834 | GYM-151: done-set rules applied directly, session_exercises in fixture, change doc | GYM-151 (as above) | partly covered | GYM-216 |
| 40e8045 | 2026-12-08 | 834 | Server wave 1: one workspace dependency list for the Rust core and jobs crates, lock file regenerated | none (one workspace dependency list) | no ticket | GYM-217 |
| d0afe56 | 2026-12-08 | 834 | GYM-18.6: add sync packages (supabase-js, expo-sqlite, netinfo, async-storage) at Expo 58 versions | GYM-18.6 | covered |  |
| 34ba155 | 2026-12-08 | 834 | GYM-18.6: local store, outbox and Supabase client behind an off-by-default switch | GYM-18.6, GYM-08.3, GYM-44.2, GYM-89.5, GYM-92.3, GYM-63.3 | covered |  |
| 700c69b | 2026-12-08 | 834 | GYM-18.6: change document for the app data layer and sync | GYM-18.6 | covered |  |
| 96deb43 | 2026-12-08 | 834 | Server wave 1: keep gymbro/.env out of git | none (gymbro/.env out of git) | no ticket | GYM-217 |
| da9ec5f | 2026-12-08 | 834 | Server wave 1: app sync tables and columns matched to the real schema (workout_sessions, session_exercises, set_logs, exercise_comments, exercise_feedback, comment_likes, workout_settings) | GYM-18.6 (app sync matched to the real schema) | covered |  |
| 52e17ec | 2026-12-08 | 834 | Release gates and CI: bundle scan for test code and secrets, server CI workflow (GYM-93.3, 80.1, 80.2, 82.3, 22.4) | GYM-93.3, GYM-80.1, GYM-80.2, GYM-82.3, GYM-22.4 | covered |  |
| 4ba3139 | 2026-12-08 | 834 | Server wave 1: cargo fmt on the jobs crates so the CI format check passes | none (cargo fmt for CI) | no ticket | GYM-217 |
| 6abf7a4 | 2026-12-08 | 834 | GYM-93.3: build-time test flag so release bundles carry no test code; release check gates CI | GYM-93.3 | covered |  |
| 7814b99 | 2026-12-08 | 834 | Server wave 1: 9100 pins search_path on exercises_no_delete (security advisor), with test | none (9100 search_path fix) | no ticket | GYM-214 |
| 75d3504 | 2026-12-08 | 834 | Server wave 1: 9110 coach_messages model, tokens_in, tokens_out, cost_cents for the coach service, with test | none (9110 coach usage columns; serve GYM-19.1) | no ticket | GYM-214 |
| 1cc5133 | 2026-12-08 | 834 | Server wave 1: 9120 body_weight_logs (own rows, friends only with the Body weight switch, delete account), auth stub email_confirmed_at, with test | none (9120 body_weight_logs; serves Profile weight GYM-11) | no ticket | GYM-214 |
| 548d234 | 2026-12-08 | 834 | Server wave 1: change doc for the full join, push order and shapes for 9100 to 9120 | none (full join change note, push order) | no ticket | GYM-217 |
| 55ae036 | 2026-12-08 | 834 | Validation: keep services/.env files out of git (only .env.example is committed) | none (services/.env out of git) | no ticket | GYM-217 |
| 935c961 | 2026-12-08 | 834 | Validation: DELETE /v1/account deletes the login and the Storage files too, all or nothing; owner gets 403 (GYM-208), with tests | GYM-208 (number approved, but no heading in frontend-tickets.md) | partly covered | GYM-208 written |
| bf4664e | 2026-12-08 | 834 | Validation: one stamp run at a time (advisory lock), so the stamp and ranks jobs never judge the same new sets twice, with test | GYM-151 (stamping job) | covered |  |
| df13fd2 | 2026-12-08 | 834 | Validation: server CI also runs on pushes to main and runs the sync checks | GYM-22.4 is EAS CI; server CI on main had no ticket | partly covered | GYM-217 |
| f1b16e1 | 2026-12-08 | 834 | Ryan's answers: Finish undo, typed standard reps, Start while a workout runs | GYM-72, GYM-89, GYM-92 via the GYM-144, 88, 90 change notes; the 2026-12-08 answers are not in the ticket text | partly covered |  |
| de94afb | 2026-12-08 | 834 | Ryan's answers: fixes from validation | as above | partly covered |  |
| 263b0e5 | 2026-12-08 | 834 | push-order.md: describe the one-transaction account delete | GYM-208 (as above) | partly covered | GYM-208 written |
| 5850574 | 2026-12-08 | 835 | Server wave 2 Phase 0: contracts for every stream | none (Phase 0 contracts) | no ticket | GYM-218 |
| cf1ed47 | 2026-12-08 | 835 | Server wave 2 s1: use flags, gymbro_service role, avatars bucket, saved exercise soft delete | GYM-89.5, GYM-94, GYM-192, GYM-208, GYM-201 (GYM-94-server2-db.md) | covered |  |
| 2876bc4 | 2026-12-08 | 835 | Server wave 2 s1: push.sh, test-push.sh, push order and shapes | named GYM-94 in the note, but push.sh had no ticket | no ticket | GYM-220 |
| 16a3084 | 2026-12-08 | 835 | Server wave 2 s2: TwoFactorDeveloper via dev_whoami, RequireAal2, clients from env, oct-only JWKS is KeysUnavailable | none (deploy prep, SERVER2) | no ticket | GYM-219 |
| bdcbf97 | 2026-12-08 | 835 | Server wave 2 s2: Dockerfile BIN arg, .dockerignore, fly.worker.toml, check-jwks.sh with self-test, CI image builds, README and change notes | none (deploy prep, SERVER2) | no ticket | GYM-219 |
| 485176b | 2026-12-08 | 835 | Billing routes: RevenueCat webhook and billing refresh (GYM-42.3, GYM-114, GYM-117) | GYM-42.3, GYM-114, GYM-117 | covered |  |
| 73e1655 | 2026-12-08 | 835 | s4 coach api: POST /v1/coach/messages, client_id once-only (10200), tests | GYM-19.1 | covered |  |
| 30bd4c7 | 2026-12-08 | 835 | s5: 10300 dev_whoami, dev_tickets client_id and github_url, service grants | GYM-43.3, GYM-77.3 | covered |  |
| f93d7d9 | 2026-12-08 | 835 | s5: developer panel api routes, GitHub ticket helpers, route tests, docs | GYM-43.3, GYM-77.3 | covered |  |
| 374fb0d | 2026-12-08 | 835 | GYM-97.1: sign in, session and two-factor against Supabase auth (server2 s6) | GYM-97.1 | covered |  |
| 04954f7 | 2026-12-08 | 835 | GYM-97.1: keep the auth adapter out of switch-off bundles; change note (server2 s6) | GYM-97.1 | covered |  |
| 97945ac | 2026-12-08 | 835 | GYM-92.3: training sync domain (stars, use flags, history paging, pick before set, kept set times) | GYM-92.3, GYM-44.2 | covered |  |
| 1435b3d | 2026-12-08 | 835 | GYM-92.3: training server adapters (picks, stars, workout in progress, history, last time) | GYM-92.3 | covered |  |
| 88771ea | 2026-12-08 | 835 | GYM-92.3: read the server flag in each file so switch-off bundles drop server code; change note | GYM-92.3 | covered |  |
| f36741d | 2026-12-08 | 835 | GYM-92.3: comment on how the training adapter is loaded | GYM-92.3 | covered |  |
| 1ac5247 | 2026-12-08 | 835 | Server wave 2 s8: stats, saved workouts and workout settings adapters behind the switch | GYM-192, GYM-194, GYM-10 (GYM-192-server2-stats-app.md) | covered |  |
| cb721e0 | 2026-12-08 | 835 | Server wave 2 s8: adapter unit tests, switch read at the require site, change note | GYM-192 (as above) | covered |  |
| 680b195 | 2026-12-08 | 835 | Server wave 2 s8: check results in the change note | GYM-192 (as above) | covered |  |
| 0693896 | 2026-12-08 | 835 | GYM-208: Profile server adapter, avatar and photo uploads, Delete account (server2-profile-app) | GYM-208 (number approved, no heading until this audit) | partly covered | GYM-208 written |
| 2f6a214 | 2026-12-08 | 835 | GYM-208: Delete account browser checks, change doc, switch test inlined so the switch-off bundle has no server code | GYM-208 (as above) | partly covered | GYM-208 written |
| 3a74f97 | 2026-12-08 | 835 | GYM-208: check numbers in the change doc | GYM-208 (as above) | partly covered | GYM-208 written |
| 67836c9 | 2026-12-08 | 835 | s10: social and leaderboard server adapters behind the switch | GYM-20, GYM-68.1 | covered |  |
| f657b0e | 2026-12-08 | 835 | s10: change note for social and leaderboard on the server | GYM-20, GYM-68.1 | covered |  |
| de4c282 | 2026-12-08 | 835 | s10: inline the server switch test so switch-off bundles drop the adapters | GYM-20 | covered |  |
| 5dce3e5 | 2026-12-08 | 835 | GYM-19 GYM-43: coach and developer panel server adapters (server wave 2, s11) | GYM-19, GYM-43 | covered |  |
| db40f79 | 2026-12-08 | 835 | GYM-19 GYM-43: keep server code out of the switch-off bundle; change note | GYM-19, GYM-43 | covered |  |
| 4791777 | 2026-12-08 | 835 | GYM-19 GYM-43: adapter comments name the inline switch test | GYM-19, GYM-43 | covered |  |
| 1cd1e14 | 2026-12-08 | 835 | GYM-42: plan adapter, purchase and ad interfaces for Go Pro (server wave 2 s12) | GYM-42 | covered |  |
| f1288f5 | 2026-12-08 | 835 | GYM-42: keep plan server code out of switch-off bundles, change note | GYM-42 | covered |  |
| a79e812 | 2026-12-08 | 835 | GYM-42: s12 comment and check numbers | GYM-42 | covered |  |
| a57b9e7 | 2026-12-08 | 835 | Wave 2 integrate: gate.ts names the inline switch test; saved_workout_exercises syncs deleted_at | none (wave 2 integration) | no ticket | GYM-221 |
| a250c12 | 2026-12-08 | 835 | Wave 2 integrate: pulls of private tables bring down only the signed-in person's rows; check-sync exempts unit tests | none (wave 2 integration) | no ticket | GYM-221 |
| 36c4f1b | 2026-12-08 | 835 | Wave 2 integrate: subscribeSession, sign out through signOut(), settings load after sign in, plan facts do not fight, photo posts and leaderboard prefs reach the server | none (wave 2 integration) | no ticket | GYM-221 |
| 581e824 | 2026-12-08 | 835 | Wave 2 integrate: coach route 60 s timeout, api re-exports, time parsing feature, rate_limited code, env examples | none (wave 2 integration) | no ticket | GYM-221 |
| 1ee60a5 | 2026-12-08 | 835 | Wave 2 integrate: drop the Phase 0 not_ready helper (every route is filled; clippy dead code) | none (wave 2 integration) | no ticket | GYM-221 |
| 85d89dc | 2026-12-08 | 835 | Server wave 2: integration change note (what is in, checks, what needs Ryan) | none (wave 2 integration note) | no ticket | GYM-221 |
| 493aa6c | 2026-12-08 | 835 | Validator: forget the last person's coach chat, profile, saved list and stats when another person signs in | none (validator fix) | no ticket | GYM-221 |
| 7db9333 | 2026-12-08 | 835 | Validation: sign out clears the local store before dropping the session | none (validator fix) | no ticket | GYM-221 |

## Ticket text behind the work (partly covered, no new ticket)

These commits are attached to the right tickets, but the ticket text does not yet say what was built. Not changed by this audit; the next ticket clean-up (GYM-99) should add the decision lines.
- 06cedb1: the first commit on main brought in the whole repository (12,157 files: the animation library, the web prototype, research, docs) under the GYM-51 message. GYM-51's ticket text is covered; the library and prototype predate the tickets and have their own history outside this repo. No new ticket.
- ad9de44, df84e61 (GYM-02): Menu closes on a swipe left, and the plan line reads "Pro, monthly" or "Pro, yearly". Decided by Ryan on 2026-12-07; GYM-02 does not say it yet.
- f1b16e1, de94afb: Ryan's 2026-12-08 answers (Finish shows "Workout finished. Undo" on Stats; standard reps typeable, 1 to 100 whole numbers; Start workout while one runs asks "add to current or start new"). They belong to GYM-72 or GYM-76, GYM-89 and GYM-92, whose text does not say it yet.

## Ticket lines added to change documents

A "Ticket:" line now sits under the title of each change document whose name has no ticket or the wrong one (no file was renamed, so links keep working):

| File | Ticket line |
|---|---|
| docs/changes/SERVER2-server2-deploy.md | GYM-219 |
| docs/changes/server-wave-1.md | GYM-217 (and GYM-214 for 9100 to 9120) |
| docs/changes/server-wave-1-database.md | GYM-214 |
| docs/changes/server-wave-2.md | GYM-221 (Phase 0 is GYM-218) |
| docs/changes/wave-2-joining.md | GYM-213 |
| docs/changes/2026-11-29-skills-shortlist-round2.diff | GYM-24 (first line of the diff, before the headers, so the patch still applies) |
| docs/changes/F-043-forearm-glow.md | GYM-07.2 |
| docs/changes/GYM-201-profile.md | GYM-11, GYM-66, GYM-12 (with 165, 169, 170, 176): the file name says GYM-201, which is Recently removed workouts |

Other names that are not the main ticket but whose change note lists the real tickets, so no line was needed: GYM-153-social.md (GYM-153 is "challenges hidden"; the note lists GYM-20 and GYM-157 to GYM-164), GYM-144-stats.md, GYM-88-workout.md, GYM-94-server2-db.md, GYM-192-server2-stats-app.md.

## Reverse check: tickets marked done with no delivered work

Tickets marked done in frontend-tickets.md (every box ticked, or a "done" status line):
- GYM-100 (all acceptance boxes and GYM-100.1 to GYM-100.5): delivered by 4bd1807, eb68b07, 555411a, 439f6fd, 8201632, 207f9ea, 90b1622. Has work.
- GYM-02.1 to GYM-02.3: delivered by PR 821 (715037e) and f3f59d1. Has work.
- GYM-64, "already done on 2026-12-01" (the ACSM skill): delivered by a876ac7 (`.claude/skills/acsm-references/SKILL.md`). Has work.
- GYM-23, "round 1 done November 29 2026": the files are in `research/`, but they came only inside the first commit (06cedb1); there is no commit on main that did the research. Work exists, not traceable to its own commit.
- The mockup line in the Menu Go Pro ticket ("Mockup: done on 2026-12-05"): the mockup source is in `design-source/mockup` (555411a and later). Has work.

Result: no ticket is marked done without delivered work. Status not changed. The other way round is common: most screens built in waves 1 and 2 (GYM-05, 06, 67, 70, 75, 77, 78, 88, 90, 144, 153, 194 and the server tickets) have no boxes ticked yet, because their check tasks wait for the release gate (GYM-80).

## New ticket numbers

Numbers checked free on origin/main 2e28978: the highest heading was GYM-207. GYM-208 was approved by Ryan and used in commits but had no heading, so its heading was written. GYM-209 and GYM-210 were skipped: `gymbro/scripts/check-developer.py`, `gymbro/src/developer/server.test.ts`, the clients test fixtures and `supabase/tests/4600_coach_tickets.test.sql` use them as made-up ticket numbers. The next free number after this audit is GYM-227.

| Number | What it is | Change doc and PR |
|---|---|---|
| GYM-208 | Delete account (approved 2026-12-08, heading written by this audit) | GYM-01-accounts-schema.md, GYM-100-rust-core.md (PR 834), GYM-208-server2-profile-app.md (PR 835) |
| GYM-211 | This ticket audit | docs/reviews/ticket-audit-2026-12-08.md |
| GYM-212 | Parallel build process (wave 1 plan, shared today's workout record, check ports, one tap per batch) | docs/plans/wave-1-parallel.md, PR 831 |
| GYM-213 | Joining pass and final validation fixes of app wave 1 | wave-2-joining.md, PR 833 |
| GYM-214 | Server base and the wave 1 database join (9000 to 9120), pushed to gymbro-dev | server-wave-1-database.md, server-wave-1.md, PR 834 |
| GYM-215 | Rust api core | GYM-100-rust-core.md, PR 834 |
| GYM-216 | Rust worker and outside clients | GYM-151-rust-jobs.md, PR 834 |
| GYM-217 | Server wave 1 full join (workspace, secrets out of git, server CI on main) | server-wave-1.md, PR 834 |
| GYM-218 | Server wave 2 Phase 0 contracts | commit 5850574, server-wave-2.md, PR 835 |
| GYM-219 | Deploy prep, no deploy (SERVER2) | SERVER2-server2-deploy.md, PR 835 |
| GYM-220 | push.sh and migration ordering | GYM-94-server2-db.md, PR 835 |
| GYM-221 | Server wave 2 integration and validator fixes | server-wave-2.md, PR 835 |

### For the wave 3 builders

| Was called | Use | Ticket |
|---|---|---|
| GYM-NEW-e2e | GYM-222 | Local switch-on end to end: app, Rust api and Postgres on one machine |
| Developer ticket GitHub idempotency | GYM-223 | Creating a ticket is safe to send twice; no transaction held over GitHub (migration 10600) |
| Coach library selection | GYM-224 | Coach suggestions from the whole library, not the first 400 ids |
| Leaderboard class from body weight | GYM-225 | Weight class and ratio from the newest weigh-in in body_weight_logs |
| Records and compare with last | GYM-226 | set_records and compare_with_last shown on Workout and Stats with the server on (feature tickets GYM-203, GYM-61) |

Change documents for these go in `docs/changes/GYM-222-<stream>.md` and so on, and commit messages start with the number.
