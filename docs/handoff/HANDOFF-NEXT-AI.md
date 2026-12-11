# gymbro handoff for the next AI

Written 2026-12-09 by the previous AI session for Ryan (GitHub: TheBigOso). Read this first, then `CLAUDE.md` in the repo, then `WIRE-DIAGRAM-GUIDE.md` (next to this file).

## 1. Where the project lives on Ryan's computer (Windows)

| What | Path |
|---|---|
| The repo (main working copy) | `C:\Users\ryanr\OneDrive\Documents\gym` |
| The app (Expo, React Native) | `C:\Users\ryanr\OneDrive\Documents\gym\gymbro` |
| Try-out copy he tests from | `C:\Users\ryanr\gym-try` (Expo on port 8081, phone opens `exp://192.168.1.144:8081` in Expo Go on his Pixel) |
| Rust services | `...\gym\services` |
| Database migrations | `...\gym\supabase\migrations` (push with `scripts` push.sh order, sort -V; the Supabase CLI is banned here) |
| Database push window | `...\gym\_dbpush\push.ps1` (asks for the password in a hidden prompt) |
| Tickets (source of truth for what to build) | `...\gym\frontend-tickets.md` |
| Rules and decisions | `...\gym\CLAUDE.md`, `...\gym\docs\decisions.md`, `...\gym\docs\project-report.md` |
| Wire diagram | `...\gym\design-source\wire-diagram\index.html` and `data.json` |
| Change notes with proof screenshots | `...\gym\docs\changes\` |
| Reviews | `...\gym\docs\reviews\` (flow review: `2026-11-30-flow-review.md`) |
| Exercise library (2,871 animations) | `...\gym\src\exercises\`, build tools in `...\gym\build\` |
| Unfinished work from this session | `...\gym\_handoff\gym-wip.bundle` (see part 4) |

GitHub: `TheBigOso/gym` (public). Main is at commit `f03d88f` (PR 841).

## 2. Ryan's rules (do not break these)

- Never use the section symbol. No em dashes or en dashes anywhere (replies, code, docs).
- Plain words, short answers. He often uses voice on his phone: ask one question at a time, with the full explanation inside the question.
- Any approval ends with a clickable Approve button, not "type approve".
- Never push to main. Only Ryan merges, through a pull request. One Approve can merge a whole checked batch.
- Builder work must pass a separate checker before it goes to him. Proof screenshots at phone (390x844), tablet (820x1180) and desktop (1440x900) go with every change.
- Everything is attached to a ticket (`GYM-nnn`). Commit messages start with the ticket.
- For big jobs he likes many parallel helpers (up to 20), with research and testing.
- Public repo: do not name his wife in it.
- `src/athlete.js` is Ryan-owned. Changes need his OK.
- No new packages without his approval. Approved: expo-gl, three, @react-three/fiber, expo-file-system. NOT yet approved: react-native-purchases, react-native-google-mobile-ads, expo-image-picker, expo-notifications, expo-dev-client, react-native-url-polyfill.
- Permanent deletions need his explicit confirmation.

Security:
- Never put keys or passwords in committed files. The app may hold only the Supabase URL, the publishable key and `EXPO_PUBLIC_API_URL`.
- Never type or repeat passwords. Ryan types them himself in dashboards, hidden prompts and the `.env` file. A password he once pasted in chat is treated as exposed.
- Do not change his PC firewall or weaken security settings.

## 3. Key technical facts

- Stack: React Native + Expo (Expo Router, exported to web), TypeScript, Rust services, Postgres on Supabase.
- Supabase project `gymbro-dev`: ref `nxoizixzlerzxqfoaosx`, URL `https://nxoizixzlerzxqfoaosx.supabase.co`, publishable key `sb_publishable_UDfz8tlEDY7tzpdsiALiDw_rFcJBeKv` (public by design). Migrations through 10600 are pushed. 10700 (exercise-models bucket) is NOT pushed yet.
- Server switch: `EXPO_PUBLIC_USE_SERVER`. Off means test mode with local stores. Stores must write `process.env.EXPO_PUBLIC_USE_SERVER === '1' ? require('./server') : null` inline, or server code leaks into the switch-off bundle.
- 3D player: three + @react-three/fiber + expo-gl. `gymbro/metro.config.js` must resolve `three` to `node_modules/three/build/three.module.js` (this fixed an Android crash). Models come from Supabase Storage with a manifest (version 3) and are saved for offline use; test builds bundle the top 50.
- Quick test sign in (GYM-93): button on Sign in when `__DEV__` or `EXPO_PUBLIC_TEST_BUILD=1`, reads `EXPO_PUBLIC_QUICK_LOGIN_EMAIL` and `EXPO_PUBLIC_QUICK_LOGIN_PASSWORD` from `.env`. The account `a@a.com` has not been created yet.
- Checks: in `gymbro/`, `npx tsc --noEmit`, eslint, `scripts/check-*.py` (screen checks), `check-sync.py 3 --bundle` on a fresh switch-off export, and `scripts/release/release-check.sh`.
- Look: black (#0A0A0A), white lettering, bright orange (#FF7A1A) only on things you can tap. Space Grotesk headings, Inter body.
- Windows note: patches may need `git apply --ignore-whitespace` (line endings).

## 4. Unfinished work (not on main, not on GitHub)

All of it is in one file: `C:\Users\ryanr\OneDrive\Documents\gym\_handoff\gym-wip.bundle`. To load every branch into the repo without touching main:

```
cd C:\Users\ryanr\OneDrive\Documents\gym
git fetch _handoff\gym-wip.bundle "refs/heads/*:refs/heads/wip/*"
git branch --list "wip/*"
```

Each branch has a change note in `docs/changes/` saying what is done and what is left. The file `_handoff\BRANCH-STATUS.md` lists every branch, its last commit and its state.

### Top priority: flow and design batch (Ryan picked these on 2026-12-09)

Ryan said app flow and app design are number one. These eight were being built when the session ended. All are work in progress: finish, run checks, have a separate checker test them, then merge as one batch with one Approve.

| Ticket | Branch | Item |
|---|---|---|
| GYM-248 | flow-back | Back goes where you came from everywhere (bug: Back from How to lands on step 1 of Pick exercises) |
| GYM-249 | flow-saved | Saved workout detail screen (Start, Edit, Share) |
| GYM-250 | flow-logger | Set logger and rest timer stay in view; section chips on the Exercise page |
| GYM-251 | flow-sheets | Coach and Stats open as a sheet over the workout |
| GYM-252 | flow-menu | The same menu on phone, tablet and desktop |
| GYM-253 | flow-finish | Workout finish, summary, then Save or Share |
| GYM-254 | flow-home | Home hierarchy |
| GYM-255 | flow-a11y | Readability and tap targets |

Several of these edit the Exercise page and the frame at the same time, so expect merge conflicts between them. Each ticket section is added at the end of `frontend-tickets.md` on its own branch; keep all of them when merging.

The rest of the top 20 flow and design list (not started): first-run setup after Create account; "Something hurts?" button; empty and offline states; search results screen; Pro locks look the same; sign-in polish; design system pass; exercise page header; press feedback and haptics; orange used consistently; tablet and desktop use the space; app icon and splash.

### Second: MVP drafts (paused)

| Ticket | Branch | State |
|---|---|---|
| GYM-07.2 | mvp1-muscle-highlight | Working. Left: rerun check-top50, fill change note |
| GYM-241 | mvp2-predownload | Working. Left: check-sync and check-saved-search on a fresh export |
| GYM-80.1 | mvp3-release-gate | Done |
| GYM-42.7 | mvp4-purchases | Built behind a flag. Left: rerun check-purchases, screenshots |
| GYM-42.5, 42.6, 82 | mvp5-ads | Done behind a flag. Rerun the iOS release export |
| GYM-94.4 | mvp6-photos | Works on phone. Left: check tablet and desktop fix, release-check |
| GYM-244 | mvp7-push | Done behind a flag. Adds migration 10800 (not pushed) |
| GYM-245 | mvp8-store-builds | Done. Placeholders for app name and bundle id |
| GYM-246 | mvp9-go-live | Done. Runbook in `docs/runbooks/go-live.md` |
| GYM-247 | mvp10-store-listing | Drafts written. Left: a few screen checks, release-check |

Merge notes: mvp8 and mvp9 both edit `gymbro/eas.json` and both add a pre-build guard; combine them. mvp5 edits `metro.config.js`; keep the `three` resolver. Several branches add ticket sections at the end of `frontend-tickets.md`.

A screen walkthrough of the live app (branch gym41-walkthrough, ticket GYM-41) was partly captured; its notes are in the bundle if committed.

## 5. Waiting on Ryan

- Push migration 10700, then run `upload-models.ps1` (dry run first).
- Create the `a@a.com` test account and type its password into the gym-try `.env`.
- Set the `gymbro_service` database password.
- Package approvals (list in part 2).
- App name, bundle id, domain, contact email.
- Accounts: Apple Developer, Google Play, RevenueCat, AdMob, Fly, Resend, Supabase Pro.
- Decisions: portrait lock on tablets (GYM-22 says both ways); what counts as MVP for the release gate; whether a purchase can move between accounts; web billing; Wi-Fi only switch on web; photo size limit.
- The try-out copy `gym-try` has not been updated to main `f03d88f`.

## 6. How merges were done (works on his PC)

1. Put the branch on his PC (bundle or patch), `git fetch` it into a branch.
2. Push the branch (not main), `gh pr create`, show Ryan the summary with an Approve button.
3. After he approves, `gh pr merge`.
PR bodies end with a line crediting the AI tool; commits start with the ticket id.

## 7. Notes from the last hour (2026-12-09)

- GYM-249 (flow-saved): tapping a saved workout now opens a detail screen (4b) with Start, Edit (4c) and Share. This changes GYM-125. "Last done" is device only. Screens 4b and 4c are not on the wire diagram yet.
- GYM-255 (flow-a11y): before audit found 439 small-text failures, 0 contrast, 0 tap size. Open question for Ryan: CLAUDE.md says all lettering is white, but white on the orange fails contrast (2.6 to 1); the builder kept black bold lettering on orange.
- Walkthrough findings (GYM-41): on Free, Done on Stats opens a locked Leaderboard upsell instead of Home; Back on Go Pro always goes Home, not to the screen with the lock; searching "bench" ranks Barbell Bench Press 6th.
- None of the eight flow branches has finished its checks. Treat every one as unfinished and untested.

## 8. On GitHub

Ryan asked for everything to be put on git. Every branch in part 4 is pushed to `TheBigOso/gym` under its own name (`flow-back`, `mvp1-muscle-highlight` and so on; run `git fetch origin` and `git branch -r`). These documents are on branch `handoff-2026-12-09` in `docs/handoff/`. Nothing was merged into main. The bundle in `_handoff` is a second copy of the same work.

## 9. Added 2026-12-09 (late): back end and sessions

Ryan learned the back end is not switched on: the database is live and the Rust service is written and tested, but it was never launched, and the app's server switch is off, so the app runs on stand-in data. He asked for two tickets, written on this branch at the end of `frontend-tickets.md`: GYM-256 (signing in brings back everything you did before) and GYM-257 (everything you do is saved on the phone). He treats these as important. Also added: GYM-258 (coming back to an unfinished workout: return to progress, and after a long gap ask continue, end or start over) and GYM-259 (research how other apps handle this; do it first), and GYM-260 (developer and admin roles on the back end, with a Developer panel that really works). GYM-261 groups all of these and sets the rule: research each topic first, write a document, Ryan signs it off, and only then build. GYM-262 (paying on a computer, with plan and payment history on the profile; the card is never stored by us) is in the group. GYM-263 is the testing ticket for everything from this session, back end and the flow batch. Ryan also asked that parallel helpers be used anywhere the work can be split (research, building, testing), up to 20 at once; this is written into GYM-261 and GYM-263. More back end tickets in the group, each research first: GYM-264 production database, GYM-265 email service, GYM-266 model storage, GYM-267 Apple, Google and Facebook sign in, GYM-268 push keys, GYM-269 backups and monitoring, GYM-270 abuse limits and photo checks. GYM-271: rework the wire diagram to add a back end layer and everything from this session (not started; the diagram itself is unchanged). Ryan set the order: first confirm which tickets are really done and tick them, then attach every ticket to the diagram, then add the back end layer, then show done and new on the diagram for his review. A first-pass list is in `docs/handoff/TICKET-COVERAGE.md`.

## 10. Where we are going next (Ryan, 2026-12-09, late)

This is the order Ryan wants. Follow it.

1. **Rework the wire diagram (GYM-271).** Started in the last session with 12 parallel auditors; check branch `wire-rework` on GitHub for how far it got.
   - First confirm which tickets are really done against the code, and tick them in `frontend-tickets.md`.
   - Attach every ticket to the diagram: a control on a screen, the new back end layer, or a "process and tools" lane.
   - Add the back end layer (GYM-256 to GYM-270, GYM-246).
   - Show done, in progress and new on the diagram so Ryan can review.
2. **The contest review.** 20 fresh reviewers comb the finished diagram, tough on it and on each other, scored like a contest, reading Ryan's own words in the decisions log, tickets, reviews and past conversations. Fix every confirmed finding, then a last pass with 0 findings. Details are in GYM-271.
3. **Ryan reviews and approves the diagram.**
4. **Back end group (GYM-261):** research each topic in parallel, one document each, Ryan signs off each, then build, then test (GYM-263).
5. **Flow and design batch (GYM-248 to GYM-255):** finish, test, one Approve.
6. **MVP drafts**, then the release gate.

Use parallel helpers wherever the work can be split, up to 20.
