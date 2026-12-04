# Gym app front end: GitHub tickets

These tickets follow the storyboard (steps 1 to 8). They are grouped into layers, most important first. Finish a layer, ship it, then start the next; within a layer, build in the order listed. Each one is scoped so one agent run can finish it and check it against the acceptance criteria.

Shared rules for every ticket:
- Platforms: every feature must work on **Chrome and Edge on Windows and Mac**, on **iPhone**, on **Android phones**, and on **tablets** (iPad and Android), from one codebase (see GYM-22). The layout is responsive: it adapts from a phone to a tablet to a desktop window.
- Backend: **Postgres on Supabase**. Use Supabase Auth for sign-in, Supabase Storage for profile and progress photos, and plain SQL (with views for stats). Use JSONB only for genuinely loose fields.
- The player screen is called the **Exercise** page and always opens the exercise the user selected.
- Use the Studio clay character (male only for now). Leave a hook for a male/female switch later.
- Exercise data and animations are served from your server, not bundled in the app (see GYM-18). Do not rename exercises.
- Mobile first, but every screen must also work with a mouse and keyboard on desktop. Every tappable card goes somewhere; there are no dead ends.
- A ticket is done only when every acceptance box is checked and the screen has been opened and looked at.
- **Proof of every change.** Every change comes with proof: screenshots at all three sizes, phone 390 px, tablet 1024 px and desktop 1440 px, and/or a short screen recording, plus a change document in `docs/changes/` describing it. See "Proof of every change" in CLAUDE.md.
- **Independent validation before you see it.** A separate validation run that didn't write the code re-tests every change (every button, link, video, selection and document it touches), adds a visual diff, and writes a validation report. Only changes marked `validated` reach Ryan. See GYM-28 and CLAUDE.md.
- **Steve checks it against what Ryan asked for.** After validation, Steve (the project manager, `.claude/agents/steve.md`) checks every change against `docs/decisions.md`, CLAUDE.md and the ticket. Anything Ryan hasn't decided becomes a one-tap question to Ryan. Only `steve-approved` changes reach Ryan. See GYM-29.
- **Named specialists, three levels each.** Each skill lane has one named specialist who does only that work (e.g. Database / Dave for `skill:postgres`), in three levels: L1 (Haiku) for simple tasks, L2 (Sonnet, high effort) for most building, L3 (Fable) for design, groundwork and checking the tickets with Steve so no one sits idle. See the team table in CLAUDE.md and `.claude/agents/`.
- **Dispatch.** Each ticket has a ready-to-paste prompt in `dispatch-prompts.md` for running it from Ryan's phone.
- **One skill lane per run.** Each sub-task (GYM-xx.n) carries one `skill:` label. A build run picks sub-tasks with one label, loads only that lane's skills (see the routing table in CLAUDE.md), finishes them, then moves to the next lane.

---

## Build order at a glance

| Layer | Goal | Tickets |
|---|---|---|
| 0 | Foundation | **Start here, in order:** GYM-30 (update Claude plugins) → GYM-00 (GitHub issues) → GYM-31 (update tickets) → GYM-38 design (workout settings, all three sizes) → GYM-32 (approve the flow and mockups). **Then build:** GYM-24, GYM-29, GYM-37 (daily meetup), GYM-01, GYM-22, GYM-28, GYM-23 |
| 1 | Browse and play | GYM-02, GYM-18, GYM-05, GYM-06, GYM-07, GYM-35, GYM-40, GYM-39, GYM-13 |
| 2 | Train and track | GYM-03, GYM-11, GYM-08, GYM-09, GYM-10, GYM-33, GYM-14, GYM-42 |
| 3 | Quality loop | GYM-16, GYM-17, GYM-15, GYM-41 (future) |
| 4 | Social and AI | GYM-12, GYM-20, GYM-21, GYM-19, GYM-25, GYM-26, then GYM-36 (stretching) and GYM-34 (cardio) last |
| 5 | Future | GYM-27 |

## Skill lanes

Every sub-task belongs to exactly one lane. A build run works one lane at a time, with only that lane's skills loaded.

| Label | Covers | Where the skill comes from | Status |
|---|---|---|---|
| `skill:postgres` | Supabase Postgres: schema, migrations, row-level security, indexes, SQL views, RPCs, storage buckets, cron | Official Supabase plugin (both Postgres skills + MCP) and Timescale pg-aiguide (migration safety) | Pull in |
| `skill:design` | Storyboard, mockups canvas, design tokens, screen layouts (design only, no code) | Anthropic Frontend Design, Expo design-system, web-design-guidelines, mobile-accessibility | Pull in |
| `skill:expo-app` | Screens, Expo Router navigation, tab bar, responsive layouts, design tokens from the mockups | Expo plugin, Anthropic Frontend Design, Vercel React Native and web-design skills, mobile-accessibility, Callstack performance | Pull in + review |
| `skill:auth` | Email, magic link, Sign in with Apple, Facebook Login, account linking, Meta review | Supabase skill (auth) plus a short custom note on Apple and Meta rules | Pull in + write |
| `skill:devops` | GitHub labels and Project board, CI, EAS builds, store submission | Expo plugin (eas-workflows, eas-app-stores) | Pull in |
| `skill:3d-player` | Studio clay GLB models, animation playback, muscle highlights, camera angles, previews, frame rate | Write `gym-3d-player` from the library's lessons; reviewed CloudAI-X threejs-skills and native-three-r3f as reference | Research + write |
| `skill:gym-domain` | Exercise names, seven everyday groups, muscle mapping, push/pull classification, exercise science | Repo's skills.md and memory.md, plus our own `exercise-science` skill (NSCA/ACSM-based, reviewed by a kinesiologist or physical therapist) | Have most + write |
| `skill:offline-sync` | Catalog versioning, media cache, downloads, local SQLite, sync queue | Write custom | Research + write |
| `skill:device` | Contacts hashing, camera and photos, video, share sheet, deep links, notifications, voice | Write custom from Expo module docs | Research + write |
| `skill:charts` | Stats and trend charts | Write custom (react-native-svg) | Write |
| `skill:ai` | Claude API from edge functions, coach prompts, safety, limits, daily feedback report | Anthropic claude-api skill (built in) plus our own `ai-features` and `exercise-science` | Have + write |
| `skill:qa` | Unit tests, Maestro end-to-end on phones, Playwright on Chrome and Edge, visual diffs, independent validation, daily walkthrough, login and data-security checks | Microsoft Playwright CLI and MCP, Maestro MCP, security-guidance, supabase-pentest-skills (test project only), our own `qa` skill | Pull in + write |
| `skill:research` | Competitor research, web crawling, feasibility studies, writing new skills | Firecrawl and Exa plugins, Anthropic deep research and Skill Creator | Pull in |

---

# Layer 0: Foundation
Nothing works without these.

## GYM-30 Step 1: update Claude and every Claude plugin
**Layer:** 0 (Foundation)
**Skills:** `skill:devops`
**Storyboard step:** before anything else
**Build**
- Update Claude Code and the Claude desktop app to the latest versions.
- Refresh every plugin marketplace and update every installed Claude plugin to its latest version (in Claude Code, the `/plugin` menu, or the CLI equivalent).
- Remove plugins that aren't used for this project, so build runs don't load them.
- Record what's installed, with versions before and after, in `docs/tooling.md`.
**Acceptance**
- [ ] Claude Code, the desktop app and every installed plugin are on their latest versions.
- [ ] `docs/tooling.md` lists each plugin with its old and new version and why it's kept.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-30.1 `skill:devops` Update Claude Code and the Claude desktop app; note the versions
- [ ] GYM-30.2 `skill:devops` Refresh all plugin marketplaces and update every installed plugin; remove ones this project doesn't use
- [ ] GYM-30.3 `skill:devops` Write `docs/tooling.md` with each plugin, old and new version, and why it's kept

---

## GYM-00 Step 2: create the GitHub issues
**Layer:** 0 (Foundation)
**Skills:** `skill:devops`
**Storyboard step:** before anything else
**Build**
- On your PC, open a terminal in the gym repo folder, with this file and `create-issues.sh` in it.
- Make sure the GitHub CLI is installed and signed in (`gh auth status`).
- Run `bash create-issues.sh`.
**Acceptance**
- [ ] Every ticket and every sub-task (GYM-xx.n) exists in TheBigOso/gym with its layer and `skill:` labels.
- [ ] Close GYM-00 once the rest are created.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-00.1 `skill:devops` Run create-issues.sh: create the layer and skill labels, milestones, and every ticket and sub-task issue
- [ ] GYM-00.2 `skill:devops` Create a GitHub Project board with columns Backlog, Ready, In progress, Review, Done, grouped by skill label

---

## GYM-31 Step 3: update the tickets
**Layer:** 0 (Foundation)
**Skills:** `skill:devops`, `skill:research`
**Storyboard step:** after the GitHub issues exist
**Build**
- Compare `frontend-tickets.md`, CLAUDE.md, `docs/decisions.md` and the GitHub issues. Anything Ryan has said that isn't in a ticket gets added; anything in a ticket he never asked for gets flagged for him.
- Every ticket is granular and specific: each sub-task has one skill lane, a clear deliverable and a done condition.
- Make GitHub match the file: missing issues created, changed ones updated, labels and milestones correct.
**Acceptance**
- [ ] Every want in `docs/decisions.md` maps to at least one ticket, and every ticket maps back to a want.
- [ ] GitHub issues match `frontend-tickets.md` exactly (count, titles, labels, milestones).
- [ ] Ryan has approved the updated ticket list.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-31.1 `skill:research` Cross-check the tickets against `docs/decisions.md` and CLAUDE.md; list gaps and extras for Ryan
- [ ] GYM-31.2 `skill:research` Tighten any sub-task that isn't specific enough to build from: one lane, one deliverable, one done condition
- [ ] GYM-31.3 `skill:devops` Sync GitHub issues, labels and milestones to the updated file, and report the differences

---

## GYM-38 Workout settings and weekly focus switch
**Layer:** 0 (Foundation): the design tasks are done **before GYM-32** (Ryan's flow and mockup review); the build tasks run after his sign-off, alongside Layer 2
**Skills:** `skill:design`, `skill:expo-app`, `skill:postgres`, `skill:qa`
**Storyboard step:** Profile → Workout settings, ☰ menu → Workout settings, and the Workout tab
**Why:** Ryan's goal changes week to week, so it shouldn't be asked at sign-in. It lives in settings, with a quick switch where he trains.
**Build**
- **Not at sign-in.** Remove the "What is your workout style routine?" question from the sign-in flow entirely (GYM-03).
- **Workout settings** in Profile, also reachable from the ☰ menu:
  - Goal question: **"What are you looking for?"** with options: Strength, Endurance, HIIT (high-intensity interval training), One-rep max, Muscle size.
  - Style options under it: push-pull-legs, upper/lower, full body, bro split, pyramid 10-8-6-4-2, reverse pyramid, 5x5, straight sets, drop sets, supersets.
  - Until a user picks, the app uses a balanced default (Muscle size, full body, straight sets) and Home shows a small "Set your workout focus" card.
- **This week's focus** switch at the top of the Workout tab: one tap changes the goal for this week without opening settings. It stays until changed; the style stays as set in Workout settings.
- Goal and style feed the sequencer and rep targets (GYM-09), the AI coach (GYM-19) and stats.
- Designed and checked at all three sizes: phone 390 px, tablet 1024 px, desktop 1440 px.
**Acceptance**
- [ ] Sign-in never asks about workout goal or routine.
- [ ] Workout settings is in Profile and in the ☰ menu, with exactly the goals and styles listed above.
- [ ] The Workout tab's focus switch changes the week's goal in one tap, and the suggestions update.
- [ ] Mockups show Workout settings and the Workout tab at phone, tablet and desktop sizes before Ryan's review (GYM-32).
- [ ] Proof screenshots show all three sizes.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-38.1 `skill:design` Mock up Workout settings and the Workout tab focus switch at phone, tablet and desktop; remove the routine step from the sign-in flow (before GYM-32)
- [ ] GYM-38.2 `skill:design` Update the storyboard flow, menu and ticket table to match (before GYM-32)
- [ ] GYM-38.3 `skill:postgres` `workout_settings` table (goal, style, weekly focus, when it was set), row-level security, update RPC, default values; replaces the old routine preference
- [ ] GYM-38.4 `skill:expo-app` Workout settings screen in Profile and the ☰ menu, with the goal and style choices
- [ ] GYM-38.5 `skill:expo-app` This week's focus switch at the top of the Workout tab, and the "Set your workout focus" card on Home
- [ ] GYM-38.6 `skill:qa` Tests at 390, 1024 and 1440 px: no routine question at sign-in, settings save and sync, the weekly switch updates suggestions

---

## GYM-32 Step 5: review and approve the flow and mockups before building
**Layer:** 0 (Foundation)
**Skills:** `skill:design`, `skill:research`
**Storyboard step:** all (the storyboard and the mockups canvas linked in CLAUDE.md)
**Why:** nothing gets built until Ryan has looked over the flow and every screen, moved things around, and signed off.
**Build**
- Before the review, the mockups must include every screen at phone (390 px), tablet (1024 px) and desktop (1440 px) sizes, plus GYM-38's Workout settings and weekly focus switch.
- Walk Ryan through the storyboard (the flow) and the mockups (every screen, all three sizes), and list the open questions for him to decide (app name, look, anything unclear).
- Make the changes he asks for on the storyboard and in the mockups, not in code.
- When he approves, log the sign-off in `docs/decisions.md` with the date. Building (GYM-24 skills setup onwards) starts only after this.
**Acceptance**
- [ ] Every mockup screen exists at phone, tablet and desktop sizes, including GYM-38's screens, before the review starts.
- [ ] Ryan has reviewed the storyboard and every mockup screen.
- [ ] All his requested changes are made on the storyboard and mockups.
- [ ] His sign-off is recorded in `docs/decisions.md`, and Steve won't approve any build pull request before that date.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-32.1 `skill:research` Write a one-page walkthrough of the storyboard and mockups with the open questions for Ryan
- [ ] GYM-32.2 `skill:design` Apply Ryan's changes to the mockups canvas and storyboard
- [ ] GYM-32.3 `skill:research` Record Ryan's sign-off in `docs/decisions.md` and tell Steve building is unlocked

---

## GYM-24 Set up the skills before any build work
**Layer:** 0 (Foundation)
**Skills:** `skill:devops`, `skill:research`
**Storyboard step:** all (do right after GYM-00, before any other ticket)
**Why:** each build run loads only the skills for its ticket's `skill:` label, so it stays focused on one area (e.g. only Postgres for database tickets), then moves on.
**Build**
- One skill per lane in the Skill lanes table at the top of this file, saved under `.claude/skills/` in the repo.
- Use `docs/skills-shortlist.md` (researched picks for UI, Postgres, exercise science, project management, validation, research and more). Pull in the official ones; vet every community skill before installing; write the rest, starting from the lessons already in the repo's skills.md and memory.md.
- Each skill says when to use it, the rules that matter, commands to run, and how to check the work.
- CLAUDE.md gets a routing table: label → skills to load.
**Acceptance**
- [ ] Every skill lane has a skill in `.claude/skills/` (or an installed plugin), and each ticket's sub-tasks name one lane.
- [ ] CLAUDE.md routing table lists every `skill:` label.
- [ ] A test run on one sub-task per lane loads only that lane's skills.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-24.1 `skill:devops` Install the official Supabase plugin (`claude plugin install supabase@claude-plugins-official`: both Supabase Postgres skills plus the Supabase MCP server, scoped to a test project with read-only on) and Timescale's pg-aiguide for migration safety
- [ ] GYM-24.2 `skill:devops` Install Expo's official Claude Code plugin (`/plugin install expo@claude-plugins-official`), which includes the expo-router, design-system, data-fetching, EAS workflow and app-store skills
- [ ] GYM-24.3 `skill:research` Evaluate community React Three Fiber / three.js skills; keep the best as reference and write `gym-3d-player` from the animation library's lessons (skills.md, memory.md)
- [ ] GYM-24.4 `skill:research` Write the `gym-domain` skill: exercise naming rules, the seven everyday groups, muscle mapping, push/pull classification, taken from the library's existing skills.md
- [ ] GYM-24.5 `skill:research` Write the `offline-sync` skill: content versioning, media cache limits, local SQLite, sync queue and conflict rules
- [ ] GYM-24.6 `skill:research` Write the `ai-features` skill: Claude API calls only from Supabase edge functions, prompt files, safety rules, per-user limits, cost logging
- [ ] GYM-24.7 `skill:research` Write the `qa` skill: unit tests, Maestro mobile end-to-end, Playwright for Chrome and Edge, the device test matrix
- [ ] GYM-24.8 `skill:research` Write the `charts` and `device` skills (react-native-svg charts; contacts, camera, share sheet, notifications, voice)
- [ ] GYM-24.9 `skill:devops` Add a skill routing table to CLAUDE.md: for each `skill:` label, which skills to load and which to ignore
- [ ] GYM-24.10 `skill:devops` Install the UI skills from `docs/skills-shortlist.md`: Anthropic Frontend Design, Vercel `vercel-react-native-skills` and `web-design-guidelines`; review and add Community-Access `mobile-accessibility` and Callstack `react-native-best-practices`
- [ ] GYM-24.11 `skill:devops` Install the validation and security tools: Microsoft Playwright CLI skill and Playwright MCP, the Maestro MCP, and Anthropic security-guidance (with our row-level security and API-key rules in `.claude/claude-security-guidance.md`); review supabase-pentest-skills for a test project only
- [ ] GYM-24.12 `skill:devops` Install the research plugins: Firecrawl and Exa (both official), plus Anthropic's built-in deep research; competitor app research uses Apple's official search/RSS and manual review, never bulk App Store scraping
- [ ] GYM-24.13 `skill:research` Write our own `exercise-science` skill grounded in data: free-exercise-db (public domain) to check names and muscles, Uberon for standard muscle names and IDs, ACSM 2026 resistance training guidelines for set and rep defaults, guardrails borrowed from the community exercise-science skill (MIT); then have a qualified kinesiologist or physical therapist review it
- [ ] GYM-24.14 `skill:devops` Set Steve up: install the official GitHub, code-review and pr-review-toolkit plugins; review CCPM (requirements to issues), gh-pms (board sync and PR gates) and cc-sdd (spec format); write Steve's own project-management skill, using only MIT or Apache PM collections (phuryn or product-on-purpose)
- [ ] GYM-24.15 `skill:devops` Install Sentry (plugin and `sentry-react-native-sdk` skill) and Anthropic's doc-coauthoring skill; confirm the built-in claude-api skill is available
- [ ] GYM-24.16 `skill:research` Review CloudAI-X threejs-skills (animation, loaders, react-three-fiber, asset-pipeline, performance only) and native-three-r3f for the 3D player
- [ ] GYM-24.18 `skill:devops` Finalise the named specialist agents in `.claude/agents/` (one per lane, plus Steve, Nancy, Jane and Rachel), each with an L1 (Haiku, low effort), L2 (Sonnet, high effort) and L3 (Fable) version; check each loads only its own lane's skills and that L3s and Steve keep every worker supplied with ready tickets
- [ ] GYM-24.17 `skill:research` Review the app-store-compliance skill for Apple privacy labels and Google Play data safety; a privacy lawyer still reviews fitness and photo data

---

## GYM-29 Steve, the project manager
**Layer:** 0 (Foundation)
**Skills:** `skill:devops`, `skill:qa`, `skill:research`
**Storyboard step:** all (set up right after GYM-24, before build work starts)
**Why:** Ryan wants one place that knows everything he has said, checks every push against it, and asks him only when something hasn't been decided.
**Build**
- **Steve** is a Claude Code subagent at `.claude/agents/steve.md` (drafted). He doesn't write app code.
- **Source of truth:** `docs/decisions.md` (seeded with everything Ryan said on 2026-11-29), plus CLAUDE.md, the tickets and the mockups. Newest decision wins.
- **Review order for every pull request:** builder → independent validation (`validated`) → Steve (`steve-approved`) → Ryan (GitHub's Approve button) → merge. Only Ryan merges.
- **Steve's review:** does the change do what the ticket asks, match Ryan's decisions, add nothing he didn't ask for, follow the guardrails, and include its proof? Clear problems go back to the builder with the ticket line quoted. Things Ryan hasn't decided go to Ryan.
- **Asking Ryan:** Steve opens a `Steve asks:` GitHub issue labelled `ask-ryan` that mentions Ryan, so the GitHub mobile app sends a push notification. It has one or two lines of context, Steve's recommendation, and clickable checkboxes (Approve / Approve with changes / No). Several questions are batched into one issue.
- **After Ryan answers:** Steve adds a dated entry to `docs/decisions.md`, updates CLAUDE.md or the ticket if the plan changed, tells the builder exactly what to do, and removes the hold.
- **Builders ask Steve first:** any "does Ryan want X?" question goes to Steve, who answers from the sources or asks Ryan. Builders never guess.
**Acceptance**
- [ ] `docs/decisions.md` covers every want in CLAUDE.md and the tickets, each with a date and source.
- [ ] A pull request that matches the plan gets `steve-approved` with a three-line summary for Ryan.
- [ ] A pull request that adds something Ryan never asked for is held, and Ryan gets a push notification with a one-tap question.
- [ ] After Ryan ticks Approve, the decision is logged, the builder is told, and the hold is lifted without Ryan doing anything else.
- [ ] Nothing can be merged without both `validated` and `steve-approved`.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-29.1 `skill:research` Review `docs/decisions.md` against CLAUDE.md, the tickets and the research files; add anything missing with date and source
- [ ] GYM-29.2 `skill:devops` Finalise `.claude/agents/steve.md` and add Steve to the CLAUDE.md routing and review order
- [ ] GYM-29.3 `skill:devops` Add Steve's review step to the pull request flow: runs on every `validated` pull request, adds `steve-approved`, `ask-ryan` or change requests
- [ ] GYM-29.4 `skill:devops` The ask-Ryan flow: `Steve asks:` issue template with checkboxes, mention for push notifications, batching, and a watcher that acts on Ryan's answer
- [ ] GYM-29.5 `skill:devops` Branch protection: merging needs `validated`, `steve-approved` and Ryan's approval
- [ ] GYM-29.6 `skill:qa` Test Steve with three pull requests: one on plan, one off plan, one with a guardrail broken, and confirm each is handled right

---

## GYM-01 Postgres data model (Supabase)
**Layer:** 0 (Foundation)
**Skills:** `skill:postgres`
**Storyboard step:** foundation for all steps
**Build**
- Create a Supabase project. All tables live in Postgres, created with SQL migration files checked into the repo (`supabase/migrations`).
- Use proper foreign keys, `timestamptz` for times, and indexes on (user_id, exercise_id, created_at) for history and stats queries.
- Turn on row-level security: users read and write only their own rows. Exceptions: comments are readable by everyone, and admin-only access to feedback.
- Tables: `User` (profile_name, tag_number (4 digits; profile_name + tag_number unique together, ignoring capitals), first_name, last_name, email used to log in, phone (optional), profile_photo_url, height, discoverable), `BodyWeightLog` (user, date, weight, unit), `ProgressPhoto` (user, date, image_url, body_weight_at_time, note), `ExerciseComment` (user, exercise_id, text, likes, reported_count, parent_comment_id, is_admin_reply, created_at, updated_at), `ExerciseFeedback` (user, exercise_id, category, details, video_timestamp, status: `new` | `in_report` | `fixed` | `dismissed`, admin_reply, replied_at, created_at), `Notification` (user, type, link, read, created_at), `CoachMessage` (user, role, text, suggested_plan JSONB, created_at), `Friendship` (requester, addressee, status: `pending` | `accepted` | `blocked`), `SharingSettings` (user, share_workouts, share_stats, share_body_weight, share_progress_photos, join_leaderboards; all default false), `Challenge` (creator, type, metric, start, end), `ChallengeEntry` (challenge, user, score), `Favorite` (user, kind: `exercise` | `muscle_group`, target_id, starred_at), `WorkoutSettings` (user, goal: `strength` | `endurance` | `hiit` | `one_rep_max` | `muscle_size`, style: one of push-pull-legs, upper/lower, full body, bro split, pyramid 10-8-6-4-2, reverse pyramid, 5x5, straight sets, drop sets, supersets, weekly_focus (a goal, or null to use the default goal), focus_set_at), `WorkoutSession` (user, started_at, finished_at, goal and style used), `SetLog` (session, exercise_id, set_number, target_reps, reps_done, weight, unit).
- A function to read a user's last session for a given exercise.
**Acceptance**
- [ ] Migrations run cleanly on a fresh Supabase project and create every table above.
- [ ] Row-level security tests pass: user A can't read user B's sets, photos or suggestions, but can read B's public comments.
- [ ] `getLastSession(userId, exerciseId)` returns the previous session's sets, or empty.
- [ ] Unit tests cover create, read, and last-session lookup.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-01.1 `skill:postgres` Create the Supabase project, `supabase/migrations` folder and local dev setup (`supabase start`)
- [ ] GYM-01.2 `skill:postgres` Migration: core tables `users`, `workout_settings`, `workout_sessions`, `set_logs`
- [ ] GYM-01.3 `skill:postgres` Migration: profile tables `body_weight_logs`, `progress_photos`
- [ ] GYM-01.4 `skill:postgres` Migration: social and feedback tables `friendships`, `sharing_settings`, `challenges`, `challenge_entries`, `exercise_comments`, `exercise_feedback`, `favorites`, `notifications`, `coach_messages`
- [ ] GYM-01.5 `skill:postgres` Row-level security policies for every table, with pgTAP tests for own-rows, public comments and admin-only feedback
- [ ] GYM-01.6 `skill:postgres` Indexes on (user_id, exercise_id, created_at) and SQL views for stats
- [ ] GYM-01.7 `skill:postgres` Seed script that imports the exercise catalog from the library into an `exercises` table
- [ ] GYM-01.8 `skill:qa` Follow-up validation: check every function in this ticket (Postgres data model (Supabase)) works on phone, tablet and web before it goes to production, and write the result in `docs/validation/`

---

## GYM-22 One app on every device (do right after GYM-01)
**Layer:** 0 (Foundation)
**Skills:** `skill:devops`, `skill:expo-app`, `skill:qa`
**Storyboard step:** all
**Build**
- One codebase that ships to:
  - **Web:** Chrome and Edge, latest two versions, on Windows 10/11 and macOS.
  - **iPhone:** App Store app, iOS 16 and newer.
  - **Android:** Play Store app, Android 8.0 (API 26) and newer, across phone screen sizes from small to large.
  - **Tablets:** iPad (iPadOS 16 and newer) and Android tablets, in portrait and landscape.
- Recommended stack: React Native with Expo (Expo Router), exporting the same app to the web. An alternative is a web app wrapped with Capacitor for the stores. Pick one and record the choice in the repo README before GYM-02 starts.
- Responsive layout with three breakpoints, recalculated live when the window resizes or the device rotates:
  - **Phone** (under 600 px wide): single column, bottom tab bar.
  - **Tablet** (600 to 1024 px): two panes where it helps, e.g. the muscle group list on the left and the player on the right, and stats with the graph beside the set list. Muscle group tiles grow to 3 or 4 per row. Bottom tab bar.
  - **Desktop** (over 1024 px): wider content area, centred to a readable maximum width; the tab bar can become a left sidebar with the same four tabs.
- Touch targets at least 44 px on every size; text and the player animation scale with the screen instead of staying phone-sized on a tablet.
- Desktop input: every action works with mouse and keyboard; hover states; Enter submits forms; the search bar focuses with "/".
- Features that differ by platform (each must degrade cleanly, never crash):
  - Phone contacts (GYM-20): iPhone and Android apps only. On desktop browsers, hide the button and show invite links instead.
  - Offline downloads (GYM-18): full in the phone apps; on desktop browsers, cache through a service worker within the browser's storage limits, with the size shown.
  - Camera for photos (GYM-11/12): camera or file picker on phones; file picker on desktop.
  - Push notifications: phone apps, plus browser notifications on desktop if the user allows them.
  - Sign in with Apple and Facebook (GYM-03): available on all platforms.
- CI builds all three targets on every pull request (web, iOS, Android).
**Acceptance**
- [ ] The app builds and runs on Chrome and Edge (Windows and Mac), an iPhone on the oldest supported iOS, and an Android phone on the oldest supported version.
- [ ] A test matrix in the repo lists every screen × every platform (including iPad and Android tablet), and each cell is checked before release.
- [ ] Layout has no horizontal scrolling or cut-off buttons from a small phone (360 px wide) through tablets up to a 1920 px desktop window.
- [ ] On an iPad and an Android tablet, in both portrait and landscape, the two-pane layouts appear and rotating keeps your place.
- [ ] Platform-only features hide or fall back cleanly where unsupported.
- [ ] CI produces a web build, an iOS build and an Android build on every pull request.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-22.1 `skill:expo-app` Create the Expo app (TypeScript, Expo Router) with web export enabled; record the stack choice in README
- [ ] GYM-22.2 `skill:design` Design tokens from the mockups: colours (black, white, bright orange), Space Grotesk and Inter type scale, spacing, radii
- [ ] GYM-22.3 `skill:expo-app` Responsive layout hook with phone, tablet and desktop breakpoints, plus two-pane layout primitive
- [ ] GYM-22.4 `skill:devops` CI: EAS builds for iOS and Android plus a web build on every pull request
- [ ] GYM-22.5 `skill:qa` Device test matrix file and a Playwright smoke test on Chrome and Edge

---

## GYM-28 Independent validation and a daily full-app walkthrough
**Layer:** 0 (Foundation)
**Skills:** `skill:ai`, `skill:devops`, `skill:qa`
**Storyboard step:** all (set up right after GYM-22, then grows with every feature)
**Why:** builders test their own work, but Ryan wants a second, independent check before he sees anything, and a daily check that the whole app still works.
**Build**
- **Visual diffs on every change:** for every screen a change touches, capture before and after at phone, tablet and desktop sizes, plus a diff image with the changed areas highlighted (Playwright screenshot comparison). Code changes get a plain-words summary of the diff.
- **Independent validation of every pull request:** a separate run with fresh context (not the one that built it) loads only the `qa` skill, reads the ticket, and physically goes through the changed parts of the app on web, iPhone and Android: taps every button, follows every link, plays every video, changes every selection, checks every document and link it touches, and tries the obvious wrong inputs. It writes `docs/validation/<sub-task id>.md` (pass/fail per check, screenshots of anything wrong) and adds the `validated` label only if everything passes. Anything that fails goes back to the builder, not to Ryan.
- **Daily full-app walkthrough** (every morning, e.g. 5 AM Pacific), on web (Chrome and Edge), an iPhone simulator and an Android emulator, with a test account:
  - Every screen opens and every button and link works (no errors, no dead ends, no broken links).
  - Every exercise preview and player video loads and plays: the full library checked for loading, a rotating sample played in the app each day so all of it is played at least once a week.
  - AI coach chat: scripted questions get valid answers (library exercises only, sensible sets and reps, the safety response when pain is mentioned).
  - Comments (the exercise forum): post, like, report, admin reply and notification all work; test posts cleaned up afterwards.
  - Suggestion box: submit, admin notified, reply reaches the user.
  - Every selection works and saves: filter chips, stars, routine choice, sets and reps picker, privacy switches, tab bar.
  - Search, offline download and sync, sign-in methods.
  - Documentation: every link in `docs/` and in-app help resolves.
- **Daily report** to Ryan: pass/fail summary, screenshots or recordings of every failure, and a GitHub issue opened for each new failure (labels `bug`, `found-by-walkthrough`). No duplicate issues for a failure already open.
**Acceptance**
- [ ] A test pull request shows before, after and diff images at all three sizes.
- [ ] A pull request can't be shown to Ryan or merged without the `validated` label and a validation report.
- [ ] A deliberately broken button, link, video or selection is caught by both the validator and the daily walkthrough.
- [ ] The daily walkthrough runs on schedule on web, iPhone and Android, sends the report, and opens one issue per new failure.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-28.1 `skill:qa` Visual diff setup: Playwright screenshot comparison producing before, after and highlighted diff images per screen at 390, 1024 and 1440 px; baselines stored in the repo
- [ ] GYM-28.2 `skill:qa` Write `docs/validation-checklist.md` (what the validator must try for buttons, links, videos, selections, forms, docs) and the validation report template
- [ ] GYM-28.3 `skill:devops` Require the `validated` label and a passing validation check before review or merge (branch protection plus a status check)
- [ ] GYM-28.4 `skill:qa` Web walkthrough crawler: visits every route, clicks every button and link, fails on errors, 404s and dead ends
- [ ] GYM-28.5 `skill:qa` Phone walkthrough flows in Maestro for iPhone and Android: sign in, browse, player, log sets, comment, suggestion, coach, settings
- [ ] GYM-28.6 `skill:qa` Media check: every preview and player video loads; a rotating daily sample plays in the app so the full library is played weekly
- [ ] GYM-28.7 `skill:qa` Documentation check: every link in docs/ and in-app help resolves
- [ ] GYM-28.8 `skill:ai` Daily AI coach check with scripted questions and checks on library-only answers, sets and reps, and the safety response
- [ ] GYM-28.9 `skill:qa` Daily comments and suggestion-box check with a test account, including admin reply notifications and clean-up
- [ ] GYM-28.10 `skill:qa` Selections check: every chip, star, switch, picker and filter changes state and stays changed after reload
- [ ] GYM-28.11 `skill:devops` Schedule the daily run (GitHub Actions cron plus phone simulators), send the daily report, and open de-duplicated bug issues

---

## GYM-23 Research other fitness apps and bring back ideas
**Layer:** 0 (Foundation)
**Skills:** `skill:research`
**Status:** round 1 done November 29 2026. Files are in `research/`: competitor-matrix.md, ideas.md, what-users-hate.md, and idea-tickets.md (12 ideas; create them with `bash research/create-idea-issues.sh`). Next round: end of February 2027.
**Storyboard step:** all (do before layer 1 starts, then repeat every quarter)
**Build**
- Study at least 8 apps across the categories this app touches:
  - Workout logging: Hevy, Strong, JEFIT
  - AI-planned training: Fitbod
  - Exercise libraries and animations: MuscleWiki, plus one more with animated demos
  - Social and competition: Strava (for its friends, leaderboards and challenges)
  - Guided workouts: Nike Training Club or Apple Fitness+
- For each app record: core features, how browsing and the player work, how logging and stats work, social features, offline support, pricing, and the top praise and top complaints from App Store and Google Play reviews.
- Deliverables, checked into the repo under `research/`:
  1. `competitor-matrix.md`: a feature-by-app comparison table, with a column for this app.
  2. `ideas.md`: every feature worth borrowing or improving on, each with which app does it, why it matters, effort (S/M/L) and the suggested layer.
  3. Each idea that's worth doing becomes a GitHub issue using the "Gym app ticket" template, labelled `idea` and `needs-approval`, so you decide what goes in. Nothing is added to a layer without your approval.
  4. A short "what users hate" list (top complaints across the apps) to avoid repeating.
- Repeat quarterly and add only what's new since the last pass.
**Acceptance**
- [ ] At least 8 apps covered, each with every field above filled in and sources linked.
- [ ] The matrix and ideas list exist in `research/` and every idea names its source app.
- [ ] Idea tickets are created with the template and the `needs-approval` label, and none are assigned to a layer yet.
- [ ] Ideas that duplicate an existing ticket are folded into that ticket's comments instead of creating new ones.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-23.1 `skill:research` Round 2 of competitor research at the end of February 2027, adding one more animated exercise library app

---

## GYM-37 Daily team meetup: ideas, storyboards and deeper research
**Layer:** 0 (Foundation), starts once the team (GYM-24) and Steve (GYM-29) are set up, then runs every day
**Skills:** `skill:design`, `skill:devops`, `skill:research`
**Storyboard step:** all
**Why:** Ryan wants the specialists to meet every day, talk to each other, research other apps, the web and forums, go a little deeper each day, and come up with ideas for the app.
**Build**
- **A scheduled daily meetup** (e.g. 7 AM Pacific). Steve (L3) runs it; Nancy (Note Taker) writes it up; Rob (Researcher) brings the day's research; each lane's L3 brings one idea or problem from their area; Jane (Designer) sketches the most promising ideas.
- **Research that goes deeper every day:** Rob keeps a research backlog (`docs/research-backlog.md`) of topics and sources, picks up where yesterday stopped, and records what's been covered so nothing is repeated: other fitness apps (features, stats, reviews), fitness and physical therapy research, and forums and communities (e.g. Reddit fitness groups), following each site's rules and never scraping the App Store.
- **Agenda:** what got built yesterday and what's blocked; new findings; ideas (each with who it helps, effort and the source that inspired it); storyboard sketches for the best ideas; and a check that every worker has a ready ticket for today.
- **Outputs:** meeting notes at `docs/meetings/YYYY-MM-DD.md`; idea sketches added to an "Ideas" area on the storyboard; each worthwhile idea becomes a GitHub issue labelled `idea` and `needs-approval` (duplicates folded into existing tickets); a short daily summary sent to Ryan with the top ideas to approve. Nothing is built from an idea until Ryan approves it.
**Acceptance**
- [ ] The meetup runs on schedule every day and produces dated notes.
- [ ] The research backlog shows each day's topic, sources and what's next, with no topic repeated.
- [ ] Ideas arrive as `needs-approval` issues with a source and effort, and the best ones have storyboard sketches.
- [ ] Ryan gets one short summary a day; no idea is built without his approval.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-37.1 `skill:devops` Schedule the daily meetup and the daily summary to Ryan
- [ ] GYM-37.2 `skill:research` Set up `docs/research-backlog.md` (topics, sources covered, what's next) and the site-rules list for forums and app stores
- [ ] GYM-37.3 `skill:research` Meeting notes template (`docs/meetings/`) and idea format: who it helps, effort, source, suggested layer
- [ ] GYM-37.4 `skill:design` An "Ideas" area on the storyboard for daily sketches
- [ ] GYM-37.5 `skill:devops` Turn ideas into `needs-approval` issues automatically, folding duplicates into existing tickets

## GYM-59 Missed-ticket review as part of the build
**Layer:** 0 (Foundation)
**Skills:** `skill:research`, `skill:devops`, `skill:qa`
**Storyboard step:** all
**Build**
- Asked for by Ryan on 2026-12-01: review what we talked about and make sure no tickets were missed, and make that a part of building once we start. Right now the project is in the mockup phase; this check becomes a regular step of the build. It works with GYM-29 (Steve checks changes against Ryan's decisions).
- What the review does: go through everything Ryan said since the last review (the chats, voice calls and `docs/decisions.md`) and check that every decision and request is covered by a ticket in `frontend-tickets.md` and has a GitHub issue. Anything not covered becomes a proposed ticket or a proposed addition to a ticket, shown to Ryan for approval before it is pushed.
- When it runs: once before building starts, then at every daily meetup (GYM-37), and any time Ryan asks.
- Every line in `docs/decisions.md` ends with the ticket it belongs to, or says "no ticket needed" with the reason. A script checks this and fails if a line has neither, or names a ticket that does not exist.
- The review writes a short report in `docs/reviews/` with the date, how many decisions were checked, what was already covered, what was missing, and what was proposed.
- First review, done 2026-12-01 in the mockup phase: 62 decisions from 2026-11-30 and 2026-12-01 checked, all covered. Six lines in the decisions log had no ticket written next to them; five belong to GYM-21 and GYM-48 and one needs no ticket. New tickets from that day: GYM-52 to GYM-59.
**Acceptance**
- [ ] A review has run before building starts, and its report is in `docs/reviews/`.
- [ ] The decisions check script passes: every line names an existing ticket or says no ticket is needed.
- [ ] The daily meetup includes the review, and anything missing reaches Ryan as a proposal with an Approve button.
- [ ] A decision added to the log without a ticket is caught by the next review.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-59.1 `skill:research` Review method and report template: what to read, how to match a decision to a ticket, and how to propose a missing one
- [ ] GYM-59.2 `skill:devops` Script that checks every decisions line names an existing ticket or "no ticket needed", run in CI and at the daily meetup
- [ ] GYM-59.3 `skill:research` Run the review before building starts and add the missing ticket references to the decisions log
- [ ] GYM-59.4 `skill:qa` Follow-up validation: add a test decision with no ticket and confirm the next review catches it and proposes a ticket

## GYM-99 Ticket clean-up: fix older ticket text that newer tickets and decisions have overtaken
**Layer:** 0 (Foundation)
**Skills:** `skill:research`, `skill:devops`, `skill:qa`
**Storyboard step:** all
**Build**
- Asked for by Ryan on 2026-12-04: look at each and every ticket and make sure all the tickets are there. The ticket check found older tickets that still say things a newer ticket or one of Ryan's dated decisions has changed. A builder who opens the older ticket first would build the wrong thing.
- The list is in docs/tickets/GYM-99-cleanup.md. Part 1 has 128 exact changes, each with the current text, the corrected text and what settles it. Part 2 has 112 more items reported by the screen checks, many of them repeats.
- The main groups: nine muscle groups where tickets say seven; two-factor sign-in taken out of the first build; the removed Workout tab, muscle group page and Repeat a recent workout still being pointed at; the bottom bar and screen numbering; eleven time range stops where tickets say ten; the ad showing after sign-in, not before the first workout; the stack decision; and Free versus Pro, now settled by GYM-94.
- Only settled items are changed. Where a newer ticket or a dated decision does not settle it, the item is a question for Ryan in docs/reviews/open-questions-2026-12-04.md and the old text is left alone until he answers.
- A changed line keeps a short note of which ticket or decision changed it, so the history can be followed.
- GitHub issues whose title or body repeats changed text are updated to match, and the three tasks that are no longer built have their issues closed with a note.
**Function review** (each is checked before release, per GYM-80)
- Every Part 1 item is applied, and its OLD text no longer appears in frontend-tickets.md.
- Every Part 2 item is applied, already covered by Part 1, or listed as waiting on a question.
- No ticket says seven muscle groups, builds two-factor sign-in, or points at a removed page.
- Issue titles and bodies match the changed tickets.
**Acceptance**
- [ ] All settled items in docs/tickets/GYM-99-cleanup.md are applied.
- [ ] A search of frontend-tickets.md for the old wording of each group finds nothing.
- [ ] The repeat ticket check (GYM-100.3) reports no older ticket that disagrees with a newer one.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-99.1 `skill:research` Apply the Part 1 changes to frontend-tickets.md, each found by its exact OLD text
- [ ] GYM-99.2 `skill:research` Go through Part 2: apply what Part 1 does not cover, and list anything waiting on a question
- [ ] GYM-99.3 `skill:devops` Update the GitHub issues to match: changed titles and bodies, and close the issues for the three tasks no longer built
- [ ] GYM-99.4 `skill:qa` Follow-up validation: confirm every settled item is applied, search for the old wording of each group, and confirm the issues match

## GYM-100 Foundation: the stack, how every ticket is written and tested, and the wire diagram
**Layer:** 0 (Foundation)
**Skills:** `skill:devops`, `skill:research`, `skill:design`, `skill:qa`
**Storyboard step:** all
**Build**
- Asked for by Ryan on 2026-12-03 while driving home (written up from notes, not word for word) and on 2026-12-04 by voice: the mockup is good enough, so start building the app foundation and stop perfecting the mockup, so nothing is built and tested twice. Set the foundation, draw it out and connect all the dots. Look at each and every ticket and make sure all the tickets are there. Once all the tickets are there, draw up a wire diagram of how everything flows, with a ticket for every button.
- The mockup phase is closed. The 18 mockup screens (1 Sign in to 13 Menu) are the reference for the build. This completes the review step in GYM-32. Mockup changes from here on are made only when Ryan asks for one.
- Stack, decided by Ryan on 2026-12-03: Rust for backend services, React Native with Expo for the app (phone, tablet and web from one codebase), TypeScript for the app and for edge functions, and Postgres on Supabase for data. Layouts are standard responsive layouts. This settles "pick one" in GYM-22.
- Every ticket has three parts: what Ryan said, how to build it (with code or the exact files and functions where it helps), and how it is tested. New tickets are written this way from now on, and older tickets are brought up to it as they are picked up for building.
- Testing rule: every function is tested 10 times, and the layout of every screen is checked 10 times at phone, tablet and computer sizes, before the ticket's check task can pass. This adds to the release gate in GYM-80 and the validation in GYM-28.
- Ticket check: the check of 2026-12-04 compared every control on the 18 screens and every line of docs/decisions.md with the tickets. Its report is kept at docs/reviews/ticket-check-2026-12-04.md. The gaps it found are closed by GYM-94 to GYM-99. The check is run again after those tickets are in, and must find no control without a ticket.
- Wire diagram: one diagram of the whole app showing every screen, every button and control on it, where each one leads, and the ticket number that covers it. It is drawn only after the repeat ticket check is clean. Ryan reviews and approves it before any app code is written.
**Function review** (each is checked before release, per GYM-80)
- The stack is recorded in the README and CLAUDE.md, and no ticket still says the stack is undecided.
- The ticket template has the three parts, and a new ticket missing one is sent back.
- The 10-times rule is in the check task wording used for new tickets and in the validation instructions.
- The repeat ticket check lists zero controls without a ticket.
- Every button on the wire diagram carries a ticket number, and every ticket with a control appears on the diagram.
**Acceptance**
- [ ] The stack decision is written in the repo and GYM-22 no longer says "pick one".
- [ ] The ticket template and the 10-times testing rule are written in the repo and used by new tickets.
- [ ] A repeat ticket check finds no control on any of the 18 screens without a ticket.
- [ ] The wire diagram exists, shows every button with its ticket, and Ryan has approved it.
- [ ] No app code is written before Ryan approves the wire diagram.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-100.1 `skill:devops` Record the stack (Rust services, React Native with Expo, TypeScript, Postgres on Supabase) in the README and CLAUDE.md, and lay out the repo folders for it
- [ ] GYM-100.2 `skill:devops` Ticket template with the three parts, and the 10-times testing rule added to the check task wording, the validation instructions and CLAUDE.md
- [ ] GYM-100.3 `skill:research` Run the ticket check again after GYM-94 to GYM-99 are in, and list any control still without a ticket
- [ ] GYM-100.4 `skill:design` Wire diagram of the whole app: every screen, every button, where it leads and its ticket number, for Ryan to approve
- [ ] GYM-100.5 `skill:qa` Follow-up validation: confirm the stack and rules are in the repo, the repeat check is clean, and every button on the wire diagram has a ticket and leads where its ticket says

---

# Layer 1: Browse and play
First goal: show off your exercise library. Someone can open the app on any device, find an exercise and watch it.

## GYM-02 App shell: hamburger menu and bottom tab bar
**Layer:** 1 (Browse and play)
**Skills:** `skill:expo-app`, `skill:qa`
**Storyboard step:** every screen
**Build**
- Coach button (2026-11-30): the AI coach is a fifth button in the bottom bar (Home, Social, Workout, Exercises, Coach), and in the tablet rail and desktop sidebar main list, so it is always one tap away.
- Top bar with a three-bar (hamburger) button on every screen.
- Drawer items: Profile, Workout settings, Saved workouts, AI coach, Friends & challenges, Settings, Privacy.
- **Bottom tab bar** on every screen and page in the app, with no exceptions, so you can jump anywhere in one tap. Four tabs with icons and labels:
  - **Home:** the Home endless scroll (GYM-05).
  - **Social:** friends, friend activity, leaderboards and challenges (GYM-20, GYM-21).
  - **Workout:** a **This week's focus** switch at the top (GYM-38), then the workout in progress (player and set logging, GYM-07/08). With no workout running, it shows "Start workout" with today's suggested exercises for that focus and style (GYM-09).
  - **Exercises:** takes you back to the exercise list for the muscle group you're working on (e.g. while doing chest, it opens the chest exercises). If you haven't picked a group yet, it opens the seven muscle group tiles.
- The active tab is highlighted. Each tab remembers where you were; tapping the active tab again scrolls it back to the top.
- The tab bar stays visible on every screen, including the player, set logging, profile, settings, AI coach and social pages. It never hides.
- **The four tabs float while you scroll.** Home, Social, Workout and Exercises stay fixed in place as the page scrolls underneath, so they can always be tapped without scrolling back. This holds at phone, tablet and desktop sizes (see the three "Home while scrolling" screens in the mockups).
- Router with routes for each storyboard screen.
**Acceptance**
- [ ] Drawer opens and closes on every screen.
- [ ] Each drawer item goes to its screen. A placeholder screen is fine until its own ticket lands.
- [ ] Back navigation works from every screen.
- [ ] The tab bar is visible on every screen in the app (check each one), and all four tabs work from each. During a chest workout, Exercises opens the chest list; with no group chosen, it opens the group tiles.
- [ ] Workout shows the running workout, or "Start workout" with routine suggestions when none is running.
- [ ] On a long page (Home, the Exercise page, Profile), scroll to the middle and to the bottom: Home, Social, Workout and Exercises are still on screen and each works, at phone, tablet and desktop sizes.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-02.1 `skill:expo-app` Top bar with ☰ button and slide-in drawer listing every menu item
- [ ] GYM-02.2 `skill:expo-app` Bottom tab bar (Home, Social, Workout, Exercises) on every screen, each tab remembering its place
- [ ] GYM-02.3 `skill:expo-app` Exercises tab opens the nine muscle group tiles with a search box; the group list sits one level down with a back button to Exercises (changed 2026-11-30, was: the last group worked on). On the tiles you pick one group for the day, or two that go together (Chest and Back, Legs and Glutes); a "Today" bar shows the pick with a Clear button, tapping a tile again unselects it, and the pick resets the next day
- [ ] GYM-02.4 `skill:qa` Navigation test that visits every screen and checks the tab bar and back button

---

## GYM-18 Exercises from your server, with offline downloads
**Layer:** 1 (Browse and play)
**Skills:** `skill:expo-app`, `skill:offline-sync`, `skill:postgres`, `skill:qa`
**Storyboard step:** every screen that shows an exercise (3 to 7)
**Build**
- **Keep the app small.** The install includes only the app code, icons, and the seven muscle group tile images. No exercise animations are bundled.
- **Pull exercises from your server.**
  - Exercise catalog (names, groups, muscles, instructions) comes from Postgres via an API, with a version number.
  - Animations (looping previews and full player videos) are files in Supabase Storage behind a CDN, in two sizes: a small preview (under 300 KB) and the player version.
  - On launch the app checks the catalog version and downloads only what changed, so fixes from the daily feedback report reach users without an app update.
  - Anything viewed is cached on the device (up to a cache limit, e.g. 500 MB, oldest removed first).
- **Pre-download for the gym** (no reception behind concrete walls):
  - A "Download for offline" button on each muscle group, on Favorites, and on "My next workout" (the exercises your routine will pick next).
  - Settings option: "Auto-download favorites on Wi-Fi."
  - Each download shows its size first and a progress bar while it runs. A downloaded item shows a check mark.
  - Settings → Storage lists downloads with their sizes and lets you remove them.
- **Work fully offline once downloaded:**
  - The player, set logging, comments drafts and suggestions work with no signal.
  - Logs, comments and suggestions are saved to a local queue and sync to Postgres automatically when the connection returns, with no duplicates.
  - A small "Offline" badge shows in the top bar. Exercises that aren't downloaded are greyed out with a "Needs connection" label.
**Acceptance**
- [ ] The install size stays under a set budget (e.g. 50 MB) and contains no exercise animations.
- [ ] Changing an exercise on the server updates it in the app on next launch, with no app update.
- [ ] With airplane mode on, a downloaded muscle group plays every exercise and logs sets.
- [ ] Sets logged offline appear in Postgres once back online, with no duplicates.
- [ ] The download size shown matches what is actually downloaded, and removing downloads frees the space.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-18.1 `skill:postgres` Versioned exercise catalog RPC that returns only changes since a given version
- [ ] GYM-18.2 `skill:offline-sync` Upload pipeline: each animation exported in preview (<300 KB) and player sizes to Supabase Storage behind the CDN
- [ ] GYM-18.3 `skill:offline-sync` Launch-time catalog version check and delta download
- [ ] GYM-18.4 `skill:offline-sync` Media cache with a size limit (default 500 MB), oldest removed first
- [ ] GYM-18.5 `skill:offline-sync` Download manager for a muscle group, favorites and My next workout, with size shown first and progress
- [ ] GYM-18.6 `skill:offline-sync` Offline write queue for sets, comments and suggestions that syncs without duplicates
- [ ] GYM-18.7 `skill:expo-app` Offline badge, greyed-out undownloaded exercises, and Settings → Storage screen
- [ ] GYM-18.8 `skill:qa` Airplane-mode end-to-end test: downloaded group plays and logs, then syncs

---

## GYM-05 Home endless scroll
**Layer:** 1 (Browse and play)
**Skills:** `skill:expo-app`, `skill:postgres`
**Layer note:** in layer 1, Home shows the search bar and muscle group tiles. The recent workouts and stats sections switch on when layer 2 (sign-in and logging) lands.
**Storyboard step:** 3
**Build**
- One vertical scroll, top to bottom:
  0. Search bar pinned at the top (built in GYM-13).
  1. Muscle group tiles: seven everyday groups, not scientific muscle names: **Chest, Back, Shoulders, Arms, Legs, Glutes, Core**.
  2. Recent workouts (the user's last sessions).
  3. Stats snapshot (a short summary of the last session).
**Acceptance**
- [ ] Tapping a tile opens that group's list (GYM-06).
- [ ] Tapping a recent workout opens the player (GYM-07) on that exercise.
- [ ] Tapping the stats snapshot opens Stats (GYM-10).
- [ ] A new user with no history sees tiles plus a friendly empty state instead of the last two sections.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-05.1 `skill:expo-app` Home scroll layout: search bar, muscle group tiles, favorites, recent workouts, last-session card
- [ ] GYM-05.2 `skill:expo-app` Seven muscle group tiles in a responsive grid (2 per row on phones, 3 to 4 on tablets)
- [ ] GYM-05.3 `skill:postgres` Queries for recent workouts and the last-session snapshot (switch on in layer 2)
- [ ] GYM-05.4 `skill:expo-app` Recent workout and stats cards linking to the player and Stats
- [ ] GYM-05.5 `skill:qa` Follow-up validation: check every function in this ticket (Home endless scroll) works on phone, tablet and web before it goes to production, and write the result in `docs/validation/`

---

## GYM-06 Muscle group exercise list
**Layer:** 1 (Browse and play)
**Skills:** `skill:3d-player`, `skill:expo-app`, `skill:gym-domain`
**Storyboard step:** 4
**Build**
- Picks are kept (2026-11-30): adding exercises, or changing today's muscle groups, never drops what is already picked for today. Picks only go away with Remove, Clear, or the next day.
- Picked for today (2026-11-30): starred exercises sort to the top of the list. Each exercise has "Add to today"; the ones picked for today show a thin orange outline with a "Picked for today" band and a Remove button.
- Group for the day (2026-11-30): the list is tailored to the one or two groups picked on the Exercises tab for today, with a Both / first group / second group switch and a Today bar with Change. The pick stays until it is cleared and starts fresh the next day.
- Every exercise in the chosen group, from the library.
- Groups are everyday body areas, not scientific names: Chest, Back, Shoulders, Arms, Legs, Glutes, Core.
- Add a mapping file (e.g. `muscle-groups.json`) that assigns every library exercise to exactly one group by its main working muscle (e.g. pectorals → Chest, lats/rhomboids/traps → Back, deltoids → Shoulders, biceps/triceps/forearms → Arms, quads/hamstrings/calves → Legs, glutes → Glutes, abs/obliques/lower back → Core). Stretches go in the group for the body area they stretch.
- The scientific muscle names stay in the player's muscle highlights; only the browsing groups are simplified.
- Each row shows a small looping animated preview (GIF/WebP) of the Studio clay character doing the exercise, plus its name.
- Previews lazy-load as you scroll.
**Acceptance**
- [ ] Every library exercise appears in exactly one of the seven groups; a test fails if any exercise is unmapped.
- [ ] The count on each tile matches the number of exercises in that group.
- [ ] Previews animate and only load near the viewport.
- [ ] Tapping an exercise opens the player (GYM-07).
**Skill tasks** (each becomes its own issue)
- [ ] GYM-06.1 `skill:gym-domain` `muscle-groups.json` mapping every library exercise to exactly one of the seven groups, plus a test that fails on any unmapped exercise
- [ ] GYM-06.2 `skill:expo-app` Muscle group list screen with equipment filter chips and lazy-loaded rows
- [ ] GYM-06.3 `skill:3d-player` Generate a looping WebP preview for every exercise from its animation
- [ ] GYM-06.4 `skill:qa` Follow-up validation: check every function in this ticket (Muscle group exercise list) works on phone, tablet and web before it goes to production, and write the result in `docs/validation/`

---

## GYM-07 Exercise page (the player)
**Layer:** 1 (Browse and play)
**Skills:** `skill:3d-player`, `skill:expo-app`, `skill:qa`
**Layer note:** in layer 1, the player shows the animation and muscle highlights with a default sets and reps picker (3 × 10). Prefilling from your routine and the Start/logging button come with layer 2.
**Storyboard step:** 5
**Build**
- Add more (2026-11-30): the Picked for today strip ends with an "Add more exercises" card that goes back to the list to select more; existing picks stay.
- Picked for today (2026-11-30): right above the sets and reps, an orange-outlined "Picked for today" strip shows today's exercises with the current one marked Now and an Edit link back to the list. The Working muscles section has a Change button that goes back to the Exercises tab to change today's muscle groups.
- The Exercise page layout, using the Studio clay character from Athlete Options instead of the old figure.
- A sets and reps picker, prefilled from the routine (e.g. a pyramid prefills 5 sets: 10/8/6/4/2).
- Muscle-group highlights for the muscles that fire.
- At the bottom of the page: Easier and harder versions (one step down and one step up, same muscles) and Similar exercises (same muscles or same equipment). Tapping one opens that exercise.
**Acceptance**
- [ ] The animation plays for the selected exercise with the Studio clay model.
- [ ] Easier, harder and similar exercises show at the bottom of the page and open the tapped exercise.
- [ ] Sets and reps are prefilled correctly for each routine type and can be edited.
- [ ] A "Start" control opens set logging (GYM-08).
**Skill tasks** (each becomes its own issue)
- [ ] GYM-07.1 `skill:3d-player` Load the Studio clay GLB model and play an exercise animation on iOS, Android and web
- [ ] GYM-07.2 `skill:3d-player` Muscle highlight materials driven by each exercise's muscle data
- [ ] GYM-07.3 `skill:3d-player` Front, Side and Back camera buttons and 0.5×/1× speed
- [ ] GYM-07.4 `skill:expo-app` Player screen layout per the mockup, top to bottom: model panel, muscle chips, last note, sets and reps with logging, then the forum (comments, GYM-15), the suggestion box (GYM-16), a Your stats card (GYM-33), then Easier and harder versions and Similar exercises at the bottom
- [ ] GYM-07.5 `skill:qa` Frame-rate check: 30+ fps on the oldest supported iPhone and Android

---

## GYM-13 Search bar on Home
**Layer:** 1 (Browse and play)
**Skills:** `skill:expo-app`, `skill:offline-sync`, `skill:postgres`
**Storyboard step:** 3 (top of the Home screen)
**Build**
- A search bar at the very top of Home, under the ☰ bar. It stays visible while you scroll.
- One box searches both muscle groups and exercises. Results show in two sections, **Muscle groups** first, then **Exercises** (each with its small looping preview).
- Results update as you type and match partial words, ignoring case (e.g. "pec" finds Chest and pec-deck exercises; "row" finds every row). Common nicknames map to groups (pecs → Chest, lats → Back, abs → Core, quads → Legs, delts → Shoulders, bi/tri → Arms).
- Tapping a muscle group opens its list (GYM-06). Tapping an exercise opens the player (GYM-07).
- An empty state says "No matches" and suggests the seven groups.
**Acceptance**
- [ ] The search bar is visible at the top of Home and stays pinned while scrolling.
- [ ] Typing shows muscle-group results above exercise results within 200 ms on the full library.
- [ ] Nickname and partial matches work for the examples above.
- [ ] Tapping each kind of result goes to the right screen.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-13.1 `skill:postgres` Search RPC using trigram matching plus a nicknames table (pecs → Chest, lats → Back, …)
- [ ] GYM-13.2 `skill:expo-app` Pinned search bar with Muscle groups and Exercises result sections
- [ ] GYM-13.3 `skill:offline-sync` Offline search over the cached catalog
- [ ] GYM-13.4 `skill:qa` Follow-up validation: check every function in this ticket (Search bar on Home) works on phone, tablet and web before it goes to production, and write the result in `docs/validation/`

---

## GYM-35 Exercise guide: step-by-step instructions and the science behind it
**Layer:** 1 (Browse and play)
**Skills:** `skill:ai`, `skill:expo-app`, `skill:gym-domain`, `skill:postgres`, `skill:qa`, `skill:research`
**Storyboard step:** 5 (Exercise page, right under the animation)
**Build**
- **How to do it, step by step:** numbered steps for every exercise (setup, the movement, breathing, the finish), each tied to a moment in the animation. Tapping a step jumps the animation to that point; the current step highlights as it plays. Plus common mistakes and a safety cue.
- **Why it works (the science):** a short plain-words summary of what the exercise trains and why it's beneficial, backed by real research: peer-reviewed kinesiology, sports science and physical therapy studies (PubMed, Cochrane reviews, ACSM and NSCA position stands). Each claim shows its source with a link. If no good study exists for an exercise, it says so rather than inventing one.
- **Every citation is checked:** each source must be found and opened (title, authors, year, link); nothing goes live without that check, and a qualified kinesiologist or physical therapist reviews the summaries. No medical claims: it describes benefits, not treatment.
- **Big job, done in batches:** start with the most-used exercises, then work through all 2,871 with the full set of 20 parallel helpers end to end, as Ryan prefers for big batches.
- Content lives in the database with the exercise, so fixes ship without an app update and the daily feedback report can flag wrong steps.
**Acceptance**
- [ ] Every exercise has numbered steps tied to its animation; tapping a step jumps there.
- [ ] Each "Why it works" claim has at least one real, openable source; a random sample of 50 citations is checked by hand and all are real and relevant.
- [ ] Exercises with no good evidence say so plainly.
- [ ] A kinesiologist or physical therapist has signed off on the first batch.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-35.1 `skill:postgres` Tables for exercise steps (with animation timestamps), mistakes, safety cues, evidence summaries and citations
- [ ] GYM-35.2 `skill:gym-domain` Write step-by-step instructions, mistakes and safety cues, batch by batch, matched to each animation
- [ ] GYM-35.3 `skill:research` Find peer-reviewed sources per exercise (PubMed, Cochrane, ACSM, NSCA) and record title, authors, year and link
- [ ] GYM-35.4 `skill:ai` Draft plain-words "Why it works" summaries strictly from the found sources, flagging any exercise without good evidence
- [ ] GYM-35.5 `skill:qa` Citation check: every link opens and matches the claim; hand-check a random sample of 50 per batch
- [ ] GYM-35.6 `skill:expo-app` "How to do it" steps synced to the animation, and the "Why it works" section with tappable sources on the Exercise page

---

## GYM-39 Research links for every exercise: studies, journals and websites
**Layer:** 1 (Browse and play)
**Skills:** `skill:expo-app`, `skill:postgres`, `skill:qa`, `skill:research`
**Storyboard step:** 5 (Exercise page, "Why it works", below the videos)
**Build**
- For every exercise in the library, look it up and find scholarly studies, journal articles and good websites that talk about that exercise and show why it is beneficial.
- Two kinds of source, shown as two lists under "Why it works" on the Exercise page, below the "Watch it done" videos (GYM-40): **Studies and journals** (peer-reviewed: PubMed, Cochrane reviews, ACSM and NSCA position stands, sports science and physical therapy journals) and **Articles and websites** (reputable sites such as university, hospital, ACE, NASM and ExRx pages).
- Each source is saved with its title, authors or site name, year, journal or website, link, which kind it is, and one line on what it says about this exercise. Tapping a source opens it.
- Search by the exercise's standard name and its common other names. If nothing good exists for the exact exercise, use sources for the closest movement and say so; if there is still nothing, the section says "No good research found yet" instead of padding it.
- Every link is opened and checked before it goes live: it loads, it is about this exercise or movement, and it says what we say it says. Nothing invented, no dead links, no medical claims.
- Big job, done in batches: the most-used exercises first, then all 2,871, with the full set of 20 parallel helpers end to end, and a timing log. This ticket does the finding; GYM-35 writes the plain-words summary from what is found.
**Acceptance**
- [ ] Every exercise has been searched, and each one either has at least one checked source or is marked "No good research found yet".
- [ ] Each source has a title, who wrote or published it, a year where known, and a working link; a random sample of 50 per batch is opened by hand and all are real and relevant.
- [ ] The Exercise page shows the two lists below the videos at phone, tablet and desktop sizes, and tapping a source opens it.
- [ ] A weekly re-check finds dead links and flags them for replacement.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-39.1 `skill:postgres` `exercise_sources` table: exercise, kind (study or website), title, authors or site, year, journal or website, link, note, checked date and status
- [ ] GYM-39.2 `skill:research` Search method and quality rules: which databases and sites to search, name and alias matching, what counts as a good source, and the batch order
- [ ] GYM-39.3 `skill:research` Find studies and journal articles for every exercise, batch by batch with 20 helpers, and record them
- [ ] GYM-39.4 `skill:research` Find articles and websites on the benefits of every exercise, batch by batch with 20 helpers, and record them
- [ ] GYM-39.5 `skill:qa` Open and check every link, hand-check 50 per batch, and add a weekly dead-link check
- [ ] GYM-39.6 `skill:expo-app` "Why it works" section with the Studies and journals and Articles and websites lists, per the mockup, below the videos

---

## GYM-40 YouTube videos for every exercise: find and match
**Layer:** 1 (Browse and play)
**Skills:** `skill:expo-app`, `skill:gym-domain`, `skill:postgres`, `skill:qa`, `skill:research`
**Storyboard step:** 5 (Exercise page, "Watch it done", near the bottom, above "Why it works")
**Build**
- For every exercise in the library, search YouTube and collect every video that could show how that exercise is performed, then match the right ones to the exercise.
- A "Watch it done" section near the bottom of the Exercise page shows one or several linked videos for that exercise. Tapping one plays it right there in the app, using YouTube's own embedded player; videos are linked, never downloaded or re-hosted.
- Ryan can add a video himself: an "Add a YouTube link" box on the Exercise page (and an admin list per exercise to add, reorder and remove videos).
- Each video is saved with its link, title, channel, length, the moment the demonstration starts, and a match rating: exact match, variation, or not a match. Only exact matches and clearly labelled variations are shown.
- Matching must check the movement, not only the title: same equipment, same body position, same motion as our animation. A helper that cannot watch the video marks it "needs a look" for a person to confirm.
- Prefer clear demonstrations from qualified coaches and physical therapists. Skip videos that are mostly talk, ads or a different exercise. Exercises with no good video are listed so we know where the gaps are.
- Big job, done in batches with the full set of 20 parallel helpers end to end, most-used exercises first, with a timing log. User-submitted videos stay in GYM-26.
**Acceptance**
- [ ] Every exercise has been searched on YouTube, and each one has at least one matched video or is on the "no video found" list.
- [ ] Every shown video plays inside the app on iPhone, Android and the web without leaving the Exercise page.
- [ ] A random sample of 50 matched videos per batch is watched by a person and each shows the right exercise.
- [ ] Ryan can paste a YouTube link on an exercise and it appears in "Watch it done"; he can remove or reorder videos.
- [ ] A weekly check finds videos that were removed or made private and hides them.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-40.1 `skill:postgres` `exercise_youtube_videos` table: exercise, link, title, channel, length, start time, match rating, order, added by, checked date and status
- [ ] GYM-40.2 `skill:research` YouTube search method: the YouTube Data API, search by standard name and other names, how many results to keep per exercise, and the batch order
- [ ] GYM-40.3 `skill:research` Search YouTube for every exercise, batch by batch with 20 helpers, and record every candidate video
- [ ] GYM-40.4 `skill:gym-domain` Match candidates to each exercise (exact, variation, not a match) by equipment, position and motion, and flag the ones that need a person to look
- [ ] GYM-40.5 `skill:expo-app` "Watch it done" section per the mockup: one large player and a list of more videos, playing in the app with the YouTube embedded player
- [ ] GYM-40.6 `skill:expo-app` "Add a YouTube link" box and the admin list to add, reorder and remove videos per exercise
- [ ] GYM-40.7 `skill:qa` Hand-check 50 matched videos per batch, test playback on iPhone, Android and web, and add the weekly removed-video check

---
## GYM-45 Easier, harder and similar exercises
**Layer:** 1 (Browse and play)
**Skills:** `skill:gym-domain`, `skill:expo-app`, `skill:qa`
**Storyboard step:** 5
**Build**
- At the bottom of the Exercise page (GYM-07): Easier and harder versions (one step down and one step up, same muscles), then Similar exercises (same muscles or same equipment), with a link to the whole muscle group.
- The pairings are data, not guesses in the app: every exercise in the library gets its easier version, harder version and up to four similar exercises, or an explicit "none" where there is no sensible step.
- Tapping a suggestion opens that exercise. If a workout is in progress, the workout stays as it is.
**Acceptance**
- [ ] Every library exercise has an easier, a harder and a similar list, or is marked as having none.
- [ ] Easier and harder versions work the same main muscles as the exercise they belong to.
- [ ] The section shows on phone, tablet and desktop and each suggestion opens the right exercise.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-45.1 `skill:gym-domain` Rules and data file for easier, harder and similar exercises across the whole library, built in batches with a hand-check of 50 per batch
- [ ] GYM-45.2 `skill:expo-app` Easier and harder versions and Similar exercises sections on the Exercise page per the mockup
- [ ] GYM-45.3 `skill:qa` Follow-up validation: check a sample from every muscle group that the easier one is really easier, the harder one harder, the muscles match, and every suggestion opens

## GYM-53 Download 3D models ahead of time for favorites and today's picks
**Layer:** 1 (Browse and play)
**Skills:** `skill:offline-sync`, `skill:expo-app`, `skill:qa`
**Storyboard step:** 4 to 7
**Build**
- Asked for by Ryan on 2026-12-01: start downloading the 3D models onto the phone once the user has favorited an exercise or picked it for the workout, and do it without slowing the whole process down. This builds on GYM-18 (offline downloads, the download manager and the media cache); it adds the automatic start and the no-slowdown rules.
- When it starts: the moment an exercise is starred as a favorite, picked for today's workout, or loaded through Repeat a recent workout, its 3D model is added to a background download list. The user does not press anything.
- Order: the exercise on screen right now always goes first, then today's picks in workout order, then favorites.
- It must not slow the app down: downloads run in the background at low priority, at most two at a time, and never hold up a tap, a scroll, a screen change or the model that is playing. If the phone is busy, downloads wait. Picking, starring and Start workout respond straight away whether or not anything has downloaded.
- Mobile data: today's picks download on any connection, because the user needs them in the gym. Favorites wait for Wi-Fi unless the user allows mobile data in Settings (uses the "Auto-download favorites on Wi-Fi" setting from GYM-18). This default is a proposal for Ryan to confirm.
- A download that is cut off carries on where it stopped, and nothing is downloaded twice. Downloaded models count toward the cache limit in GYM-18.4, and favorites and today's picks are the last things removed when space is needed.
- A downloaded exercise shows the same check mark as GYM-18. Next and Previous on the Exercise page switch to a downloaded model at once, with no loading message.
**Acceptance**
- [ ] Starring an exercise or picking it for today starts its model downloading with no extra tap.
- [ ] While models download, picking exercises, scrolling and playing a model stay smooth, with no pause that can be seen.
- [ ] After picking a workout on a normal connection and waiting a short time, turning on airplane mode still plays every picked exercise.
- [ ] Favorites do not download on mobile data unless the setting allows it.
- [ ] A download interrupted by closing the app finishes after reopening, with no duplicate files.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-53.1 `skill:offline-sync` Background download list fed by favorites, today's picks and repeated workouts, in the order on-screen first, then today's picks, then favorites
- [ ] GYM-53.2 `skill:offline-sync` Low-priority downloading, at most two at a time, that resumes after a break, never downloads twice, and follows the Wi-Fi and mobile data rules
- [ ] GYM-53.3 `skill:expo-app` Check mark on downloaded exercises and instant Next and Previous on the Exercise page when the model is already on the phone
- [ ] GYM-53.4 `skill:qa` Follow-up validation: measure that picking, scrolling and playback do not slow down while downloads run, on the oldest supported iPhone and Android; airplane-mode test after picking a workout; mobile data test for favorites

## GYM-54 Bring in all the 3D models
**Layer:** 1 (Browse and play)
**Skills:** `skill:3d-player`, `skill:offline-sync`, `skill:postgres`, `skill:gym-domain`, `skill:qa`
**Storyboard step:** every screen that shows an exercise (3 to 7)
**Build**
- Asked for by Ryan on 2026-12-01. The Exercise page mockup plays four test models. This ticket brings in all of them, so the Exercise page plays whichever exercise the user selected.
- The library has 2,871 3D models in `exports/`, about 1.4 MB each, about 4 GB in all. None are bundled in the app; they are served from the server (GYM-18).
- Make them smaller first: the character is the same in every file, so test sending the character once and only the movement per exercise, and test standard model compression. Pick the option that keeps the movement looking right, and record the size per exercise before and after.
- Upload all of them to Supabase Storage behind the CDN, as a batch job (20 parallel helpers). The exercise catalog gets, for each exercise, its model file, its length in seconds, a still image and a version number. Exercise names are not changed.
- Check every model automatically: it loads, has one animation, plays, loops without a jump, and the whole body stays in view from Front, Side and Back. Anything that fails goes on a list for fixing; it is not left out silently.
- Make a still image for each model, to show before Play is pressed and in lists.
- The Exercise page then loads the model for the selected exercise, replacing the four-model test.
- Depends on GYM-18.1 (catalog), GYM-18.2 (upload pipeline) and GYM-07.1 (model playback).
**Acceptance**
- [ ] Every exercise in the catalog has a model file, a length, a still image and a version, or is on the fix list with a reason.
- [ ] Opening any exercise plays its own model, not a test model.
- [ ] The size per exercise after compression is recorded, and the movement looks the same as before.
- [ ] The automatic check report covers all 2,871 models.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-54.1 `skill:3d-player` Size test: shared character plus per-exercise movement versus compressing each file, with a recommendation and sizes
- [ ] GYM-54.2 `skill:offline-sync` Batch upload of all models to Supabase Storage behind the CDN, safe to rerun
- [ ] GYM-54.3 `skill:postgres` Catalog columns for model file, length, still image and version, filled for every exercise
- [ ] GYM-54.4 `skill:3d-player` Automatic check of every model (loads, one animation, clean loop, in view from three angles) and a still image for each
- [ ] GYM-54.5 `skill:gym-domain` Match every model to its exercise by the existing names, with a list of any that do not match
- [ ] GYM-54.6 `skill:qa` Follow-up validation: open a sample of 100 exercises across all seven groups on iPhone, Android and web, confirm each plays its own model, and review the fix list

## GYM-56 YouTube built into the Exercise page, with thumbnails and two creators per exercise
**Layer:** 1 (Browse and play)
**Skills:** `skill:expo-app`, `skill:postgres`, `skill:research`, `skill:qa`
**Storyboard step:** 5 (Exercise page, "Watch it done")
**Build**
- Asked for by Ryan on 2026-12-01. Builds on GYM-40 (find and match YouTube videos for every exercise); where the two differ, this ticket is the newer decision. Mockup board: "Exercise page", section "Watch it done".
- YouTube is built in: each video plays inside the Exercise page with YouTube's own embedded player. Videos are linked, never downloaded or re-hosted.
- Thumbnails: every video card shows that video's own YouTube thumbnail photo, with a play button over it, its title and its channel name. The thumbnail is loaded from YouTube by the video's id and cached on the device; if it cannot load, the card shows a plain play-button card instead of an empty box.
- Two different people: each exercise shows at least two videos, and they come from two different YouTube channels, so the user sees the movement done by different people. One is the large card and the rest are in a list under it.
- The videos belong to the exercise: switching exercise with Next, Previous or a tap in Picked for today changes the "Watch it done" section to that exercise's videos, the same way the 3D model (GYM-52) and the sets and reps (GYM-55) change. The section shows the exercise's name.
- The video table from GYM-40.1 also stores the YouTube video id and the thumbnail link for each video.
- Test set in the mockup, eight videos from eight different channels. These were chosen by title and description and still need a person to watch them (GYM-40 matching rules apply):
  - Close-grip dumbbell press: "How To: Close Grip Dumbbell Press | Save Your Shoulders!" by HybridFitness (zZX5AGyg3VQ); "How To Do The Close Grip Bench Press With Dumbbells" by Body Factory Bali (hUZ85OKtuDQ)
  - Dumbbell floor fly: "How To Properly Do Dumbbell Floor Flys (No More Shoulder Pain)" by Coach Nick Fitness (Z2plyYaToHQ); "How to Dumbbell Floor Fly" by Total Body Training (fUWA_KAXKyQ)
  - Dumbbell gorilla row: "How to Do Gorilla Rows (Kettlebell & Dumbbell)" by Syracuse Fitness Center (sIfC9QsjHys); "Gorilla Rows" by The Barbell Physio (B1AUuOzWG5U)
  - Dumbbell Pendlay row: "DB Pendlay Row" by Coach Kayne (SePa6ADv1gM); "Dumbbell Pendlay Row. Strengthen Your Mid Back" by Chris Borel (fFdEw3f6WaA)
- In the mockup a tap opens the video on YouTube, because the mockup canvas cannot play YouTube inside the page. The app plays it in the page.
**Acceptance**
- [ ] Every video card shows the correct YouTube thumbnail for its video, with the title and channel name.
- [ ] Tapping a video plays it inside the Exercise page on iPhone, Android and the web, without leaving the app.
- [ ] Each exercise with videos shows at least two, from two different channels, or is on the "needs a second video" list.
- [ ] Switching exercise changes the videos to that exercise's videos.
- [ ] A thumbnail that fails to load shows the plain play-button card, and a removed or private video is hidden (GYM-40 weekly check).
- [ ] A person has watched all eight test videos and confirmed each shows the right exercise, or replaced it.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-56.1 `skill:expo-app` "Watch it done" cards with the YouTube thumbnail, play button, title and channel, the plain fallback card, and playback inside the page with the YouTube embedded player
- [ ] GYM-56.2 `skill:expo-app` Videos change with the exercise on Next, Previous and a tap in Picked for today
- [ ] GYM-56.3 `skill:postgres` Add the YouTube video id and thumbnail link to the exercise video table, and a rule or check for two different channels per exercise
- [ ] GYM-56.4 `skill:research` Watch the eight test videos, confirm or replace each, and apply the two-different-creators rule in the GYM-40 search
- [ ] GYM-56.5 `skill:qa` Follow-up validation: on iPhone, Android and web, check every test video's thumbnail is the right one, each plays in the page, the videos change with the exercise, and the fallback card shows with no connection

## GYM-57 How to do it, collapsed, under the exercise tiles
**Layer:** 1 (Browse and play)
**Skills:** `skill:expo-app`, `skill:qa`
**Storyboard step:** 5 (Exercise page)
**Build**
- Asked for by Ryan on 2026-12-01. Builds on GYM-35 (the step-by-step instructions); this ticket changes where the section sits and how it opens. Mockup board: "Exercise page".
- Place: "How to do it" sits right below the Picked for today tiles (the pictures where the user selects the exercise) and right above Sets and reps. On tablet and desktop it sits in the same column as the tiles and Sets and reps, in the same order.
- Collapsed: it starts closed, as one bar that shows "How to do it", the exercise name and the number of steps. Pressing the bar expands it to show the numbered steps, the common mistake and the safety note. Pressing it again closes it. It is closed every time the Exercise page opens.
- It belongs to the exercise: switching exercise with Next, Previous or a tap on a tile changes the steps to that exercise (same as GYM-52, GYM-55 and GYM-56).
- The "How to" jump chip scrolls to the bar and opens it.
- Mockup test wording exists for the four test exercises (close-grip dumbbell press, dumbbell floor fly, dumbbell gorilla row, dumbbell Pendlay row). It is sample wording until GYM-35 writes the reviewed steps.
**Acceptance**
- [ ] "How to do it" shows directly under the exercise tiles and above Sets and reps, on phone, tablet and desktop.
- [ ] It is closed when the page opens, opens when pressed, and closes when pressed again.
- [ ] Switching exercise shows that exercise's steps.
- [ ] The "How to" jump chip scrolls to it and opens it.
- [ ] It can be opened and closed with a keyboard and is announced correctly by a screen reader.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-57.1 `skill:expo-app` Collapsed "How to do it" bar under the exercise tiles and above Sets and reps, that expands and closes on press, at all three sizes
- [ ] GYM-57.2 `skill:expo-app` Steps change with the exercise, and the "How to" jump chip scrolls to the bar and opens it
- [ ] GYM-57.3 `skill:qa` Follow-up validation: on a small phone, a large phone, tablet and web, check the place, closed at first, open and close, per-exercise steps, keyboard and screen reader

## GYM-58 Cited references for the four demo exercises
**Layer:** 1 (Browse and play)
**Skills:** `skill:research`, `skill:gym-domain`, `skill:expo-app`, `skill:postgres`, `skill:qa`
**Storyboard step:** 5 (Exercise page, "Why it works")
**Build**
- Asked for by Ryan on 2026-12-01: build the cited references for the four exercises preloaded for the demo. This is the first small batch of GYM-39 (find the sources) and GYM-35 (write the summary); the same rules apply. Mockup board: "Exercise page", section "Why it works".
- Each of the four exercises shows a short plain-words summary, a line saying how close the research is to the exact exercise, and two lists: Studies and journals, and Articles and websites. Tapping a source opens it. The section changes with the exercise.
- Honest about the match: where no study tested the exact exercise, the section says so and names the closest movement that was studied. Nothing is padded.
- Sources found and opened on 2026-12-01, now in the mockup:
  - Close-grip dumbbell press: Lehman, 2005, Journal of Strength and Conditioning Research, "The influence of grip width and forearm pronation/supination on upper-body myoelectric activity during the flat bench press" (https://pubmed.ncbi.nlm.nih.gov/16095407/); Saeterbakken and others, 2011, Journal of Sports Sciences, "A comparison of muscle activity and 1-RM strength of three chest-press exercises with different stability requirements" (https://read.qxmd.com/read/21225489/a-comparison-of-muscle-activity-and-1-rm-strength-of-three-chest-press-exercises-with-different-stability-requirements); American Council on Exercise, 2012, "ACE-Sponsored Research: Top 3 Most Effective Chest Exercises" (https://www.acefitness.org/certifiednewsarticle/2884/ace-sponsored-research-top-3-most-effective-chest-exercises/). Closest movements: barbell bench press grip width, dumbbell chest press.
  - Dumbbell floor fly: Solstad and others, 2020, Journal of Sports Science and Medicine, "A Comparison of Muscle Activation between Barbell Bench Press and Dumbbell Flyes in Resistance-Trained Males" (https://pubmed.ncbi.nlm.nih.gov/33239937/); the ACE chest article above. Closest movement: dumbbell fly on a bench.
  - Dumbbell gorilla row and dumbbell Pendlay row: Fenwick, Brown and McGill, 2009, Journal of Strength and Conditioning Research, "Comparison of different rowing exercises: trunk muscle activation and lumbar spine motion, load, and stiffness" (https://pubmed.ncbi.nlm.nih.gov/19197209/); American Council on Exercise, 2018, "ACE-Sponsored Research: What Is the Best Back Exercise?" (https://www.acefitness.org/continuing-education/certified/april-2018/6959/ace-sponsored-research-what-is-the-best-back-exercise/). Closest movement: standing bent-over row. No study of the gorilla row or the Pendlay row itself was found yet.
- Update 2026-12-01, asked for by Ryan: each demo exercise has its own different studies and articles, so no source is shared between two exercises. The list above changes as follows. Dumbbell floor fly keeps Solstad 2020 and replaces the ACE chest article with: Welsch, Bird and Mayhew, 2005, Journal of Strength and Conditioning Research, "Electromyographic activity of the pectoralis major and anterior deltoid muscles during three upper-body lifts" (https://www.bisp-surf.de/Record/PU201204002593); American Council on Exercise exercise library, "Lying Chest Fly" (https://www.acefitness.org/exercise-library-details/8/21/); Healthline, dumbbell chest fly guide (https://www.healthline.com/health/exercise-fitness/dumbbell-chest-fly). Dumbbell gorilla row now uses: Saeterbakken and others, 2015, International Journal of Sports Medicine, "The Effect of Performing Bi- and Unilateral Row Exercises on Core Muscle Activation" (https://www.thieme-connect.com/products/ejournals/pdf/10.1055/s-0034-1398646.pdf); National Academy of Sports Medicine, 2015, "Three Awesome Row Exercise Variations" (https://blog.nasm.org/three-awesome-row-exercise-variations); PureGym exercise guide, gorilla rows (https://puregym.com/exercises/back/rows/gorilla-rows). Dumbbell Pendlay row keeps Fenwick 2009 and the ACE back article. The PureGym page is a gym chain's guide, the weakest source here, and should be replaced if a better one about the gorilla row is found.
- Still to do: read each source in full (only the abstracts and summaries were read), look again for studies of the exact exercises, and have a kinesiologist or physical therapist review the four summaries before they are shown as reviewed. No medical claims.
**Acceptance**
- [ ] Each of the four exercises shows its summary, the how-close line and at least one study and one website, and every link opens the right source.
- [ ] Each summary says only what its sources say, checked line by line against the full text.
- [ ] A kinesiologist or physical therapist has reviewed the four summaries, or they are marked "not yet reviewed".
- [ ] The section changes when the user switches exercise.
- [ ] The sources are stored in the database with the fields from GYM-39, not typed into the screen.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-58.1 `skill:research` Read the six sources in full, search again for studies of the four exact exercises, and correct or extend the list
- [ ] GYM-58.2 `skill:gym-domain` Check each plain-words summary line by line against its sources and arrange the expert review
- [ ] GYM-58.3 `skill:postgres` Store the sources and summaries for the four exercises using the GYM-39 fields
- [ ] GYM-58.4 `skill:expo-app` "Why it works" with the summary, the how-close line and the two source lists, changing with the exercise
- [ ] GYM-58.5 `skill:qa` Follow-up validation: open every link on iPhone, Android and web, confirm each goes to the named source, and confirm the section changes with the exercise

## GYM-60 Exercise page order: why it works under sets and reps, comments at the very bottom
**Layer:** 1 (Browse and play)
**Skills:** `skill:expo-app`, `skill:design`, `skill:qa`
**Storyboard step:** 5 (Exercise page)
**Build**
- Asked for by Ryan on 2026-12-01. This is the order of the Exercise page from top to bottom. Where it differs from GYM-07.4, GYM-35, GYM-39 or GYM-40, this ticket is the newer decision. Mockup board: "Exercise page".
- Phone order: the workout strip (Previous, Next, Finish), the jump chips, the 3D model, Working muscles, Your last note, the Picked for today tiles, How to do it (collapsed, GYM-57), Sets and reps, Why it works, Your stats, Easier and harder versions, Similar exercises, Watch it done (videos), the suggestion box, and Comments at the very bottom. Nothing sits below Comments except the bottom bar.
- Why it works sits right under Sets and reps. Your stats sits right under Why it works. Easier and harder versions sit right under Your stats. Similar exercises sit right under those.
- Tablet and desktop: two columns. The left column has the 3D model, Working muscles, Why it works and the videos. The right column has Your last note, the Picked for today tiles, How to do it, Sets and reps and Your stats. Easier, harder and similar exercises run across the full width under both columns, and Comments are last, at the very bottom.
- The jump chips follow the same order: How to, Log sets, Why it works, Your stats, Easier, harder, similar, Videos, Comments.
- Every section belongs to the exercise on screen and changes with Next, Previous and a tap on a tile.
**Acceptance**
- [ ] On a phone the sections appear in exactly the order above, and Comments is the last section on the page.
- [ ] Why it works is directly under Sets and reps, Your stats directly under that, then Easier and harder versions, then Similar exercises.
- [ ] On tablet and desktop, Comments is still the last section on the page.
- [ ] Each jump chip scrolls to its section, in the same order as the page.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-60.1 `skill:design` Update the Exercise page mockups and the storyboard notes to this order at all three sizes
- [ ] GYM-60.2 `skill:expo-app` Build the Exercise page sections in this order on phone, tablet and desktop, with the jump chips in the same order
- [ ] GYM-60.3 `skill:qa` Follow-up validation: check the order section by section on a small phone, a large phone, tablet and web, and that Comments is last on each

## GYM-62 Easier, harder and similar exercises that can be selected
**Layer:** 1 (Browse and play)
**Skills:** `skill:expo-app`, `skill:gym-domain`, `skill:postgres`, `skill:qa`
**Storyboard step:** 5 (Exercise page)
**Build**
- Asked for by Ryan on 2026-12-01: make sure the easier and harder versions work and can be selected, and the similar exercises work and can be selected. Builds on GYM-45 (the rules for what is easier, harder and similar). Mockup board: "Exercise page".
- Each exercise shows its own easier version, harder version and similar exercises. They change when the user switches exercise.
- Selecting: tapping one marks it Selected with an orange outline. Only one can be selected at a time; tapping it again clears it.
- Once one is selected, a bar shows its name and two choices: "Swap it in for this exercise", which replaces the current exercise in today's workout and keeps its place in the order, and "Add it to today's workout", which adds it to the end. A short message confirms what happened.
- After a swap, the Exercise page shows the new exercise: its 3D model, sets and reps, how-to, why it works, stats, videos and comments. Sets already logged on the exercise that was swapped out are kept in the workout history, not lost.
- After an add, the Picked for today strip and the count on the workout strip go up by one.
- In the mockup the confirmation message shows but the page keeps the four test exercises.
**Acceptance**
- [ ] Every exercise shows an easier version, a harder version and similar exercises, or says none is available.
- [ ] Tapping one selects it, tapping another moves the selection, and tapping the selected one clears it.
- [ ] Swap replaces the current exercise in today's workout in the same position, and the whole page changes to the new exercise.
- [ ] Add puts it at the end of today's workout, and the Picked for today strip and the count update.
- [ ] Sets logged before a swap are still in the workout summary.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-62.1 `skill:expo-app` Selectable easier, harder and similar cards, one selected at a time, with the Swap and Add bar and its confirmation message
- [ ] GYM-62.2 `skill:expo-app` Swap and Add change today's workout, the Picked for today strip, the count and the Exercise page
- [ ] GYM-62.3 `skill:postgres` Record swaps and adds in the workout so logged sets are kept and the summary is right
- [ ] GYM-62.4 `skill:gym-domain` Easier, harder and similar lists for the four demo exercises, checked against the GYM-45 rules
- [ ] GYM-62.5 `skill:qa` Follow-up validation: select, swap and add on each of the four demo exercises on phone, tablet and web, and confirm the workout, the page and the summary are right

## GYM-66 Profile page: every control works, with a function review
**Layer:** 1 (Browse and play)
**Skills:** `skill:expo-app`, `skill:postgres`, `skill:auth`, `skill:device`, `skill:qa`
**Storyboard step:** Profile (from the menu)
**Build**
- Asked for by Ryan on 2026-12-02 while reviewing the My profile page: he could not edit or use most of it. This ticket makes every control on the page work, and it requires a review of every function on the page before the page is called done. It builds on the profile tickets (GYM-12 and the privacy rules in GYM-46). Mockup board: "Profile and privacy".
- Profile name and tag number: both can be edited. The name and number at the top of the page and the "is yours" line change as the user types. Save checks the name and number together are free, and says so if they are taken.
- Tag number rules: the tag is a whole number from 1 to 9999, so #1, #12, #777 and #7777 are all allowed and 9999 is the highest. Only digits can be typed, at most four, with no leading zeros (0042 becomes #42). The profile name and tag number together must be unique: no two people can have the same name and number. The check runs as the user types and again on Save, on the server, so two people saving the same one at the same moment cannot both get it. If it is taken, the page says so, suggests picking another number, and does not save.
- Private details: first name, last name, email address and phone number can each be edited and saved. Only the user sees them. Changing the email used to sign in asks the user to confirm the new address.
- Body: height can be edited, the units switch (lb and ft, or kg and cm) works, and body weight is a box the user types in. Log weight saves a weigh-in with today's date, shows it as the latest weigh-in, adds it to the list and the trend chart, and refuses an empty or impossible number.
- Progress photos: Add opens the camera or the photo library and the new photo appears with today's date. Each photo has a remove button. Photos stay private unless the user turns on Progress photos under What friends can see.
- What friends can see: every switch can be turned on and off, and each one is saved. Everything is off until the user turns it on.
- Preview what friends see: opens a preview showing exactly what a friend would see with the current switches, and what is hidden. It updates when a switch changes. First name, last name, email, phone and the body weight number are never shown in it.
- What the world can see: the three switches work and stay in step with the same three switches under the leaderboard (GYM-46).
- Sign-in: Sign out works and returns to the sign-in screen. Disconnect Facebook works when another way to sign in exists. Two-factor sign-in is not set up yet and is taken off the page for now; it comes back later as its own ticket.
- My suggestions: the section is fully visible on every phone size. Nothing at the bottom of the page is cut off or hidden behind the bottom bar.
- Function review: before this ticket is closed, every control on the Profile page is listed (each box, button, switch and link) and each one is checked: it does what its label says, it saves, the saved value is still there after closing and reopening the app, and it shows a clear message when something goes wrong. The list and the result of each check are written in `docs/reviews/`.
**Acceptance**
- [ ] Profile name, tag number, first name, last name, email, phone, height and body weight can each be edited and saved, and are still there after reopening the app.
- [ ] The tag number accepts 1 to 9999 only (1, 12, 777, 7777 and 9999 work; 0, 10000, letters and symbols do not), and a name and number already in use cannot be saved, including when two people try at the same moment.
- [ ] Log weight saves a dated weigh-in and refuses an empty or impossible number.
- [ ] A progress photo can be added from the camera and from the library, and removed.
- [ ] Every switch under What friends can see and What the world can see turns on and off and is saved.
- [ ] Preview what friends see matches the switches exactly, and never shows the private details.
- [ ] Sign out returns to the sign-in screen, and two-factor sign-in is not on the page.
- [ ] My suggestions is fully visible, with nothing cut off, on a small phone and a large phone.
- [ ] The function review is written, lists every control on the page, and every control passed.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-66.1 `skill:expo-app` Editable profile name, tag number, private details, height, units and body weight with Save, messages and the Log weight flow
- [ ] GYM-66.2 `skill:postgres` Save and load the profile fields and weigh-ins with the right access rules, including a database rule that the name and tag number (1 to 9999) together are unique
- [ ] GYM-66.3 `skill:device` Add a progress photo from the camera or library, and remove one
- [ ] GYM-66.4 `skill:expo-app` Working friend and world switches, and the Preview what friends see panel
- [ ] GYM-66.5 `skill:auth` Sign out, Disconnect Facebook, email change confirmation, and two-factor sign-in removed from the page for now
- [ ] GYM-66.6 `skill:expo-app` Page bottom spacing so My suggestions and the last section are never cut off
- [ ] GYM-66.7 `skill:qa` Function review and follow-up validation: list every control on the Profile page, check each one on a small phone, a large phone, tablet and web, and write the result in `docs/reviews/`

## GYM-67 Bottom bar: Leaderboard replaces Exercises
**Layer:** 1 (Browse and play)
**Skills:** `skill:expo-app`, `skill:design`, `skill:qa`
**Storyboard step:** every screen (the bottom bar and the side menu)
**Build**
- Asked for by Ryan on 2026-12-02: he could not find the leaderboard from the flow, so the Exercises button in the bottom bar is replaced with Leaderboard. This changes the navigation decision in CLAUDE.md and GYM-02; this ticket is the newer decision.
- The bottom bar, on every screen, is now: Home, Social, Workout, Leaderboard, Coach. On tablet and desktop the side menu shows the same five in the same order.
- Leaderboard is its own page. The Leaderboard button opens it directly: Friends or World, the exercise to compare on (with "Pick an exercise", which opens the exercise picker), the time slider (GYM-65), the rankings, the three "Who sees you here" switches and the weight classes (GYM-21, GYM-46). The exercise picker and the weight class sheet open over the Leaderboard page.
- The Social page no longer holds the leaderboard. It keeps friends' activity, challenges and find friends, and has one clear Leaderboard card at the top that opens the Leaderboard page.
- Picking exercises is still easy to reach without its own button: the Workout page has a "Pick today's exercises" button at the top, Home keeps its muscle group tiles, signing in still lands on picking muscle groups, and the menu has an Exercises line.
- While the user is picking muscle groups, picking exercises or on the Exercise page, the Workout button is the one highlighted in the bar.
- The word Leaderboard must fit under its icon on the smallest supported phone without being cut off.
- If the leaderboard is a Pro feature (GYM-49), the button still shows for everyone and opens the page with the Pro notice.
**Acceptance**
- [ ] Every screen shows Home, Social, Workout, Leaderboard, Coach in the bottom bar, and none shows Exercises there.
- [ ] Leaderboard opens the Leaderboard page from any screen in one tap.
- [ ] "Pick an exercise" on the Leaderboard page opens the picker, and choosing one re-ranks the leaderboard.
- [ ] The Social page has no leaderboard of its own and has a card that opens the Leaderboard page.
- [ ] Picking exercises can be reached from the Workout page, from Home and from the menu.
- [ ] The Leaderboard label is fully readable on a small phone, and the tablet and desktop side menus match.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-67.1 `skill:design` Update the mockups, storyboard notes and navigation notes: five buttons with Leaderboard, the Leaderboard page, the Social page without it
- [ ] GYM-67.2 `skill:expo-app` Bottom bar and side menu with Home, Social, Workout, Leaderboard, Coach, and the Workout button highlighted during the exercise flow
- [ ] GYM-67.3 `skill:expo-app` Leaderboard as its own page with the picker and weight class sheets, and the Leaderboard card on Social
- [ ] GYM-67.4 `skill:expo-app` "Pick today's exercises" on the Workout page and an Exercises line in the menu
- [ ] GYM-67.5 `skill:qa` Follow-up validation: on a small phone, a large phone, tablet and web, check the bar on every screen, reach the leaderboard and the exercise picker from each, and confirm picking exercises is still reachable three ways

## GYM-69 Screen order: the ten main screens are numbered 1 to 10
**Layer:** 1 (Browse and play)
**Skills:** `skill:expo-app`, `skill:qa`
**Storyboard step:** All main screens
**Build**
- Asked for by Ryan on 2026-12-02 while looking at the screen list in the mockup canvas. The main screens are numbered in this order, and the mockup, the storyboard and the tickets use the same numbers and names:
  1. Sign in
  2. Free plan ad (once a day after sign-in, gone with Pro, GYM-74)
  2a. Go Pro: choose your subscription (opens from the ad, GYM-75)
  3. Home
  4. Pick exercises
  4a. Search all exercises (opens from Pick exercises, GYM-70)
  5. Workout (the exercise page; this replaces the old "5 to 7 Exercise page" name)
  6. Stats for that workout
  7. Leaderboard (its own page, opened from the bottom bar)
  7a. Weight class (opens from the Leaderboard, GYM-71)
  8. Social
  8a. Consent: find friends from contacts (opens from Social)
  9. Profile
  9a. Progress photos (opens from Profile)
  10. AI coach
  11. Settings
  12. Developer panel (only for people with developer status, GYM-77)
  13. Menu
- Every screen in the mockup now has a number. The Workout tab, the separate muscle group page and Repeat a recent workout were removed on 2026-12-02 (GYM-81).
- Renumbered by Ryan later on 2026-12-02: the free plan ad became step 2 and Home step 3, so every screen after sign-in moved down one number. The first version of this list ran 1 to 10 with Home as 2.
- Ryan did not name a screen for the slot after the Leaderboard (number 7 at the time, now 8). Social was put there because it is the one bottom-bar screen not otherwise in the list. Ryan can change it.
- The mockup canvas already shows this order on phone, tablet and desktop: the ten screens sit left to right in the first row with these names, and every other board (sheets, Go Pro, ad, summary, developer panel, photos, repeat, Workout tab, menu, consent) follows unnumbered.
- When the app is built, the route list and the storyboard use the same order and names, so a screen number means the same thing everywhere.
**Acceptance**
- [ ] The mockup screen list shows the ten screens with these numbers and names, in this order, on phone, tablet and desktop.
- [ ] The storyboard and any ticket that names a storyboard step by number use the same numbers.
- [ ] Ryan has confirmed which screen is number 8 (Social holds it now).
**Skill tasks** (each becomes its own issue)
- [ ] GYM-69.1 `skill:expo-app` Use the 1 to 10 order and names for the app's routes and in the storyboard, and update any ticket that names a step by an old number
- [ ] GYM-69.2 `skill:qa` Follow-up validation: check the mockup list, the storyboard and the tickets all show the same ten numbers and names, and that Ryan has confirmed number 8

## GYM-70 Pick exercises: a "Search all exercises" button that opens the whole library
**Layer:** 1 (Browse and play)
**Skills:** `skill:expo-app`, `skill:postgres`, `skill:qa`
**Storyboard step:** 4 Pick exercises
**Build**
- Asked for by Ryan on 2026-12-02 while reviewing Pick exercises and the old "Pick an exercise" board. That board was no longer reachable from the flow. Ryan does not want it deleted: it becomes part of the Pick exercises step. Mockup boards: "4 Pick exercises" and "4a Search all exercises" (3 and 3a before the ad became step 2).
- On Pick exercises, right under the Muscle group and Equipment drop-downs, there is a button named "Search all exercises" (Ryan left the name to us), next to Picked only.
- Tapping it opens a sheet with a search bar over the whole exercise library, not only today's muscle groups. Under the search bar is a Muscle groups drop-down with a checkbox for each group (All muscle groups, Chest, Back, Shoulders, Arms, Legs, Glutes, Core), so nothing is cut off on a small screen. Under it is one long scrolling list: Starred first, then Recent, then every exercise A to Z.
- The muscle groups picked on the previous page start checked, and the list starts with those groups only. Any group can be checked or unchecked. Checking All muscle groups checks every group and shows the whole library; unchecking one group unchecks All. The drop-down shows what is checked. (Changed by Ryan on 2026-12-02: this was a row of buttons that got cut off.)
- Typing narrows the list as you type, within the checked muscle groups. If nothing matches, the sheet says so.
- Tapping an exercise adds it to today's picks, and tapping it again removes it. Picked exercises are marked, and a bar at the bottom shows how many are picked for today.
- Close, or "Done, back to my picks", returns to Pick exercises with the picks from the sheet shown there and counted in the bar at the bottom. (In the mockup the picks do not carry back, because each board keeps its own state. The real app must carry them.)
- The Leaderboard keeps its own "Pick an exercise" sheet (GYM-68). Both use the same search and list so they look and behave alike.
- Download for offline moves below the ad on the Pick exercises page.
**Acceptance**
- [ ] "Search all exercises" sits under Muscle group and Equipment on Pick exercises, on phone, tablet and web.
- [ ] The sheet lists the whole library in one long list, with Starred and Recent first.
- [ ] The muscle groups are a drop-down with checkboxes, the groups picked on the previous page start checked, and All muscle groups can be checked.
- [ ] Search and the checked muscle groups narrow the list, and an empty result shows a clear message.
- [ ] Tapping an exercise adds or removes it, and the picked count is right.
- [ ] After closing the sheet, the picks show on Pick exercises and carry into the workout.
- [ ] Download for offline is below the ad.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-70.1 `skill:postgres` Library search by name and muscle group, with the user's starred and recent exercises first
- [ ] GYM-70.2 `skill:expo-app` "Search all exercises" button and the search sheet: search bar, muscle group drop-down with checkboxes (today's groups checked first), long list, add and remove, picked count, picks carried back to Pick exercises
- [ ] GYM-70.3 `skill:expo-app` Move Download for offline below the ad on Pick exercises
- [ ] GYM-70.4 `skill:qa` Follow-up validation: on phone, tablet and web, open the sheet from Pick exercises, search, filter, pick and remove, close, and confirm the picks reach the workout and Download for offline is below the ad

## GYM-74 Free plan ad is step 2: right after sign-in, once a day, gone when you pay
**Layer:** 1 (Browse and play)
**Skills:** `skill:expo-app`, `skill:postgres`, `skill:qa`
**Storyboard step:** 2 Free plan ad (between 1 Sign in and 3 Home)
**Build**
- Asked for by Ryan on 2026-12-02: the free plan ad should come right after sign-in, be shown just once a day, and be removed if the user pays. The ad becomes step 2 and Home becomes step 3, so every later screen moves down one number (see GYM-69). This changes the earlier rule in the ads and Pro tickets that the video played before picking the first workout of the day. Mockup board: "2 Free plan ad".
- On the free plan, after signing in (or the first time the app is opened that day while already signed in), one short video ad plays before Home.
- It is shown once per day per account. After it has been shown, no video ad plays again until the next day, however many times the user signs in or opens the app. The day changes at midnight in the user's own time zone.
- The ad never plays in the middle of a workout.
- The ad screen has a skip button that goes to Home when the ad allows skipping, a "Go Pro, no ads" button that opens the Go Pro page, and a short "Why am I seeing this?" explanation.
- Paying users never see it: with Pro the app goes from sign-in straight to Home, and the banner ads are gone too.
- If the ad cannot load (no connection, no ad available), the app goes straight to Home and does not block the user.
- Whether today's ad has been shown is kept on the server, so signing in on a second device the same day does not show it again.
**Acceptance**
- [ ] On the free plan, the first sign-in or first open of the day shows the video ad, then Home.
- [ ] A second sign-in or open on the same day goes straight to Home, on the same device and on another device.
- [ ] The next day the ad shows once again.
- [ ] A Pro account never sees the video ad.
- [ ] If the ad fails to load, the user reaches Home without delay.
- [ ] The ad never appears during a workout.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-74.1 `skill:postgres` Record per account and day that the video ad was shown, using the user's time zone, and expose whether the account is on Pro
- [ ] GYM-74.2 `skill:expo-app` Show the video ad between sign-in and Home on the free plan, once a day, with skip, Go Pro and the explanation, and go straight to Home for Pro or when the ad cannot load
- [ ] GYM-74.3 `skill:qa` Follow-up validation: on phone, tablet and web, check the ad shows once on the first sign-in of the day, not again that day (including on a second device), again the next day, never for a Pro account, and that a failed ad does not block Home

## GYM-75 Go Pro page is step 2a: opens from the ad, and you choose your subscription
**Layer:** 1 (Browse and play)
**Skills:** `skill:expo-app`, `skill:postgres`, `skill:qa`
**Storyboard step:** 2a Go Pro (opens from 2 Free plan ad)
**Build**
- Updated by GYM-94 (2026-12-04): the prices are 10 dollars a month and 100 dollars a year, and the Pro list is the one in GYM-94.
- Asked for by Ryan on 2026-12-02: clicking the Go Pro button should send you to the Go Pro page where you can choose your subscription, and the page should be listed as 2a, right under the ad. It builds on GYM-74 (the ad) and the earlier ads and Pro tickets. Mockup board: "2a Go Pro: choose your subscription".
- "Go Pro, no ads" on the free plan ad opens the Go Pro page. Every other Go Pro button in the app (locked Stats and Leaderboards, Remove ads on a banner, the menu) opens the same page.
- The page shows Free and Pro side by side in plain words, as it does now.
- On the Pro card the user chooses a subscription: Yearly or Monthly. One is always chosen. Each shows its price and how often it is billed. In the mockup Yearly is chosen first and marked "Best value", and the prices are placeholders: the real monthly and yearly prices are still Ryan's decision.
- The button under the choices reads "Go Pro with this plan" and starts the purchase for the chosen subscription through the App Store, Google Play or the web.
- After a successful purchase the account is Pro at once: the video ad and banners stop (GYM-74), the locked screens open, and the user lands on Home.
- "Stay on Free" and Back leave without buying. If the purchase fails or is cancelled, the user stays on the page with a clear message and nothing is charged.
**Acceptance**
- [ ] The Go Pro button on the ad opens the Go Pro page, and the page is listed as 2a between the ad and Home.
- [ ] Yearly and Monthly can each be chosen, exactly one at a time, and each shows its real price and billing period.
- [ ] "Go Pro with this plan" starts the purchase for the chosen subscription.
- [ ] After paying, ads stop and Pro screens unlock without signing in again.
- [ ] A cancelled or failed purchase leaves the account on Free with a clear message.
- [ ] Ryan has set the monthly and yearly prices, and whether Yearly is chosen first.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-75.1 `skill:postgres` Store the account's plan (Free, Pro monthly, Pro yearly), when it renews, and where it was bought
- [ ] GYM-75.2 `skill:expo-app` Go Pro page with the Yearly or Monthly choice, purchase through the App Store, Google Play and the web, and unlocking Pro straight after
- [ ] GYM-75.3 `skill:qa` Follow-up validation: on phone, tablet and web, open the page from the ad, choose each subscription, complete and cancel a test purchase, and check ads stop and Pro screens unlock only after a successful one

## GYM-81 Fewer screens: Workout tab, separate muscle group page and Repeat a recent workout removed
**Layer:** 1 (Browse and play)
**Skills:** `skill:expo-app`, `skill:qa`
**Storyboard step:** 3 Home to 4 Pick exercises; all screens for the numbering
**Build**
- Asked for by Ryan on 2026-12-02 after reviewing a picture sheet of every screen in order: the three pages proposed as 3a, 3b and 3c should be removed, and he chose to delete them from the mockup, not just leave them unnumbered. He approved numbering Consent as 8a, Progress photos as 9a and the Menu as 13, and removing the three "Options" comparison boards. Every screen in the mockup now has a number (GYM-69).
- Removed: the Workout tab page ("This week's focus", the weekly plan and "Pick today's exercises"), the separate muscle group page (the board named "After sign-in: tap muscle groups"), and the Repeat a recent workout page.
- The bottom bar keeps five buttons: Home, Social, Workout, Leaderboard, AI coach. The Workout button now opens Pick exercises (step 4). With a workout in progress it opens that workout (step 5).
- Everything that used to open one of the removed pages opens Pick exercises: Start workout on Home, the muscle group tiles on Home, and the Exercises line in the menu.
- Picking muscle groups is still possible: it is the first step inside Pick exercises, reached with the "Muscle groups" back button there.
- This changes earlier tickets: the Workout tab and weekly focus switch (GYM-38), repeat a recent workout and the pick flow (GYM-51), and the bottom bar (GYM-02, GYM-67). Where they describe the removed pages, this ticket wins.
- Answered by Ryan on 2026-12-04 (the three open questions): (1) Home is perfect how it is. "This week's focus" stays as the tag on the Home card with Change, which opens Settings where the goal and style are picked. There is no weekly row of days. (2) Repeat a recent workout stays out. (3) "Saved workouts" in the menu and "Save as a workout" on Stats both open Pick exercises, which gets a Saved workouts list at the top; picking one loads its exercises and numbers.
- The three "Options A, B, C" boards (plus and minus on sets) are removed from the mockup. The Workout screen uses "tap a set to open it".
**Acceptance**
- [ ] The app has no Workout tab page, no separate muscle group page and no Repeat a recent workout page.
- [ ] The Workout button in the bottom bar opens Pick exercises, or the workout in progress.
- [ ] No button or link in the app leads to a removed page.
- [ ] Muscle groups can still be changed from inside Pick exercises.
- [ ] Ryan answered the three open questions on 2026-12-04; the tickets they touch are updated to match.
- [ ] Pick exercises has a Saved workouts list at the top, and the menu's "Saved workouts" and "Save as a workout" on Stats both lead to it.
- [ ] The mockup, the storyboard and GYM-69 show the same 1 to 13 order.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-81.1 `skill:expo-app` Remove the three pages from the routes and point the Workout button, Home and the menu at Pick exercises
- [ ] GYM-81.2 `skill:expo-app` Apply Ryan's answers on weekly focus, repeat a recent workout and saved workouts
- [ ] GYM-81.3 `skill:qa` Follow-up validation: on phone, tablet and web, tap every button on every screen and confirm none leads to a removed page, the Workout button opens Pick exercises or the workout in progress, and muscle groups can still be changed
- [ ] GYM-81.4 `skill:expo-app` Saved workouts list at the top of Pick exercises: load a saved workout's exercises and numbers, and point the menu's "Saved workouts" and "Save as a workout" on Stats at it
- [ ] GYM-81.5 `skill:qa` Follow-up validation: on phone, tablet and web, save a workout from Stats, open it from the menu and from Pick exercises, and confirm Home has the focus tag and no weekly row of days

## GYM-82 Free plan ad: 12 second countdown placeholder and a test-only Skip button
**Layer:** 1 (Browse and play)
**Skills:** `skill:expo-app`, `skill:devops`, `skill:qa`
**Storyboard step:** 2 Free plan ad
**Build**
- Asked for by Ryan on 2026-12-02 by voice: for the free plan ad, show a quick 12 second countdown saying this would be an ad, and put a button there for now to skip it while testing. That button will have to be removed later. It builds on GYM-74 (the ad is step 2, once a day, gone with Pro). Mockup board: "2 Free plan ad".
- Until a real ad network is connected, the ad screen is a placeholder: it says "This would be an ad" and shows a number counting down from 12 to 0, one per second, with a progress bar and a line saying when Home opens.
- When the countdown reaches 0, Home opens by itself. (In the mockup the user taps "Continue to Home", and "Play the countdown again" reruns it.)
- A "Skip (test only)" button on the screen goes straight to Home, so testers do not wait 12 seconds on every sign-in. The screen says it is for testing only.
- The Skip button must not reach users. It is shown only in test and developer builds, and it is removed (not just hidden) before the app goes live. The release gate (GYM-80) blocks a production release while the test Skip is still in the build.
- When the real ad network replaces the placeholder, any skip follows that network's own rules, and the once-a-day and Pro rules in GYM-74 stay as they are.
- "Go Pro, no ads" stays on the screen and opens the Go Pro page (GYM-75).
**Acceptance**
- [ ] The placeholder shows "This would be an ad" and counts down from 12 to 0 in 12 seconds.
- [ ] At 0, Home opens without a tap.
- [ ] In a test build, "Skip (test only)" goes straight to Home.
- [ ] In a production build, the Skip button does not exist, and a release that still contains it is stopped.
- [ ] The once-a-day and Pro rules from GYM-74 still hold with the placeholder.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-82.1 `skill:expo-app` Ad placeholder: "This would be an ad", 12 second countdown with progress bar, Home opens at 0, Go Pro button
- [ ] GYM-82.2 `skill:expo-app` "Skip (test only)" button, built only into test and developer builds
- [ ] GYM-82.3 `skill:devops` Before go-live: remove the test Skip button, and make the release step fail if it is still in a production build
- [ ] GYM-82.4 `skill:qa` Follow-up validation: time the countdown, check Home opens at 0, check Skip works in a test build and is absent from a production build, and check the ad still shows once a day and never for Pro

## GYM-86 Home: tapping a muscle group selects it, and Next opens Pick exercises
**Layer:** 1 (Browse and play)
**Skills:** `skill:expo-app`, `skill:qa`
**Storyboard step:** 3 Home to 4 Pick exercises
**Build**
- Asked for by Ryan on 2026-12-03: on Home, after the ad, tapping a muscle group immediately changed the screen and pushed him to another part of the app. It should just let him select. He asked for a walkthrough on phone, tablet and computer and for the fix on all platforms. Mockup board: "3 Home".
- On Home, tapping a muscle group tile only selects it: the tile gets an orange border and a check mark. Nothing opens and the page does not jump.
- Several muscle groups can be selected. Tapping a selected tile unselects it.
- The star on a tile still only stars the group. It does not select the tile and does not open anything.
- When at least one group is selected, a bar appears above the bottom bar showing how many are picked and their names, with Clear and a "Next: pick your exercises" button. With nothing selected, the bar is not shown.
- Next opens Pick exercises (step 4) with exactly those muscle groups selected. Exercises already picked for today, and their sets, reps and weight, are kept (GYM-83).
- Clear unselects every group.
- The bar never sits under another floating bar. A walkthrough on 2026-12-03 found the Next button hidden behind the "Workout in progress, Resume" bar on the phone; the bar must sit above it, and both must be fully tappable at every scroll position.
- A line under the Muscle groups heading says: tap one muscle group or several, nothing opens until you press Next.
- Favorites and Recent workouts on Home are exercises, not muscle groups: one tap still opens that exercise on the Workout screen.
**Acceptance**
- [ ] Tapping any of the muscle group tiles on Home never navigates and never moves the scroll position.
- [ ] Several groups can be selected and unselected, and the bar shows the right count and names after every tap.
- [ ] The star does not select the tile.
- [ ] Next opens Pick exercises with the selected groups, and earlier picks and numbers are kept.
- [ ] Next and Clear are fully tappable at every scroll position, with a workout in progress and without one.
- [ ] All of the above hold on phone, tablet and web.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-86.1 `skill:expo-app` Selectable muscle group tiles on Home, the picked bar with Clear and Next, and passing the selected groups to Pick exercises
- [ ] GYM-86.2 `skill:expo-app` Stack the floating bars on Home so none covers another (picked bar, workout in progress, bottom bar)
- [ ] GYM-86.3 `skill:qa` Follow-up validation: on phone, tablet and web, tap every muscle group on and off, confirm nothing navigates, confirm Next and Clear can be tapped at the top, middle and bottom of the page with a workout in progress, and confirm Pick exercises opens with the same groups

## GYM-87 Every button does something: wire up the buttons the walkthrough found dead
**Layer:** 1 (Browse and play)
**Skills:** `skill:expo-app`, `skill:device`, `skill:qa`
**Storyboard step:** all screens (3 Home, 5 Workout, 6 Stats, 8 Social, 9 Profile, 9a Progress photos, 11 Settings, 13 Menu)
**Build**
- Asked for by Ryan on 2026-12-03: a walkthrough of the mockup on phone, tablet and computer found 258 buttons that did nothing when tapped. He said: make them all work. Mockup: all 18 boards.
- Rule for the whole app: no button may be silent. Every tap changes something on screen or shows a short message saying what happened.
- Stars (Home, Stats, Menu): tapping a star turns the favorite on or off and the star changes color. It never opens anything.
- Settings: the goal cards ("What are you looking for?") and the Style choices pick one at a time, and the choice is saved.
- Progress photos: Front, Side and Back switch the angle. "Take today's photo" opens the camera or photo picker. "Delete today's photo" removes it. "See all my photos" opens the full list, visible only to the owner.
- Profile: "Change photo" opens the photo picker and shows the new photo.
- Social: kudos adds one and a second tap takes it back. "Copy an invite link" copies a link. "Create a challenge" creates one. "From Facebook" asks for permission first.
- Leaderboard: "Create a challenge" works the same as on Social.
- Workout comments: the sort buttons re-sort the list, Reply starts a reply to that person, Report sends a report to the app team.
- Workout suggestion: the type chips pick one, "Mark the moment" saves the current video time, "Send suggestion" sends it and will not send an empty one.
- Workout videos: the time stamps jump the 3D model to that time. "Add" accepts a YouTube link and will not accept an empty box.
**Function review** (each is checked before release, per GYM-80)
- Favorite on and off: saved per user, same result on Home, Stats and Menu.
- Single choice groups: exactly one selected at all times, saved to Settings.
- Photo angle switch, take, delete, see all: photos stay private to the owner.
- Change profile photo: new photo shows everywhere the profile photo is used.
- Kudos toggle: count is right after one tap and after two.
- Invite link, challenge, Facebook friends: each gives a clear result or a clear error.
- Comment sort, reply, report: sort order is right, reply is addressed, report reaches the team.
- Suggestion type, mark the moment, send: empty text is refused, a sent one shows under My suggestions in Profile.
- Time stamp jump and YouTube add: model jumps to the right time, an empty or bad link is refused.
**Acceptance**
- [ ] On every screen, on phone, tablet and web, no button is silent when tapped.
- [ ] Each function in the function review does what its line says.
- [ ] Empty input is refused with a plain message for Send suggestion and Add.
- [ ] Nothing in this ticket ships to production until GYM-87.4 has passed.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-87.1 `skill:expo-app` Favorites, single choice groups, kudos, comment sort, reply and report, suggestion chips and send, time stamps and YouTube add
- [ ] GYM-87.2 `skill:expo-app` Invite link, create a challenge and Facebook friends on Social and Leaderboard
- [ ] GYM-87.3 `skill:device` Camera and photo picker for Change photo and Take today's photo, plus delete and see all
- [ ] GYM-87.4 `skill:qa` Follow-up validation: on phone, tablet and web, tap every button on every screen, confirm none is silent, and check each line of the function review

## GYM-95 Navigation on every screen: the gymbro name, the profile button, the account chip, and where Settings, Privacy and Sign out lead
**Layer:** 1 (Browse and play)
**Skills:** `skill:design`, `skill:expo-app`, `skill:qa`
**Storyboard step:** every screen (top bar, tablet rail, computer side menu, and 13 Menu)
**Build**
- Asked for by Ryan on 2026-12-04: look at each and every ticket and make sure all the tickets are there, with a ticket for every button. The ticket check that day found these navigation controls on almost every mockup screen with no ticket saying what they do. Their behavior below is taken from the mockup, which Ryan said is good enough to build from.
- The "gymbro" name at the top of the computer side menu opens Home.
- The round profile button (the user's picture or initial) at the top right on phone, and on the tablet rail, opens Profile.
- The account chip at the bottom of the computer side menu shows the profile picture or initial, the username with its number (for example TheBigOso#7777) and "Focus:" with the current goal. Tapping it opens the Menu.
- The identity header at the top of the Menu on phone and tablet shows the same three things and opens Profile.
- On a computer the side menu is always open and lists every menu line. On tablet the rail shows the five main buttons, the menu button and the profile button. On phone the bottom bar shows the five main buttons (GYM-67).
- Menu lines and where they lead: Profile opens Profile. Workout settings opens Settings (screen 11) and shows the current goal on the line. Saved workouts opens Pick exercises at the Saved workouts list (GYM-81) and shows how many are saved. AI coach opens the AI coach. Friends and challenges opens Social. Stats opens Stats. Settings opens Profile. Privacy opens the Privacy part of Profile. Developer panel opens the Developer panel and is shown only to developers (GYM-43, GYM-77). Sign out signs the user out and opens Sign in.
- This settles the older tickets that disagreed about Settings and Privacy (GYM-20 said Settings then Privacy; GYM-46 said Profile): both live in Profile.
- Sign out is in the Menu, in the computer side menu, and on Profile (GYM-66). It asks nothing and loses nothing: a workout in progress is kept for the next sign-in (GYM-92).
- Pro features in the menu (Stats, AI coach, Leaderboard) stay visible to Free users and open the locked card (GYM-94).
**Function review** (each is checked before release, per GYM-80, and each function is tested 10 times)
- The gymbro name opens Home from every screen on a computer.
- The profile button opens Profile from every screen on phone and tablet.
- The account chip shows the right name, number and goal, and opens the Menu.
- Every menu line opens the place listed above, at all three sizes.
- Settings and Privacy both land in Profile, Privacy at its Privacy part.
- Sign out works from the Menu, the side menu and Profile, and a workout in progress is still there after signing back in.
**Acceptance**
- [ ] Every control named in this ticket is on every screen where the mockup shows it, and does what this ticket says.
- [ ] No menu line leads to a removed page.
- [ ] All of the above hold on phone, tablet and web.
- [ ] Nothing in this ticket ships to production until GYM-95.3 has passed.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-95.1 `skill:design` The top bar, tablet rail and computer side menu with the gymbro name, profile button, account chip and identity header, at all three sizes
- [ ] GYM-95.2 `skill:expo-app` Wire the gymbro name, profile button, account chip and every menu line to the places listed, including Sign out
- [ ] GYM-95.3 `skill:qa` Follow-up validation: on phone, tablet and web, from every one of the 18 screens, use each navigation control and menu line 10 times and confirm where it lands

## GYM-96 Search on every screen: the top search box on tablet and computer, and where each result opens
**Layer:** 1 (Browse and play)
**Skills:** `skill:expo-app`, `skill:postgres`, `skill:qa`
**Storyboard step:** every screen on tablet and computer (top bar); 3 Home on phone
**Build**
- Asked for by Ryan on 2026-12-04: look at each and every ticket and make sure all the tickets are there, with a ticket for every button. The ticket check found the "Search muscle groups and exercises" box in the top bar of every tablet and computer screen in the mockup, while GYM-13 describes search on Home only and sends muscle group results to a page that GYM-81 removed.
- On phone the search box is on Home, as GYM-13 says. On tablet and computer the same search box is in the top bar of every screen.
- It searches muscle groups and exercises, with the same matching rules as GYM-13.
- Picking an exercise result opens that exercise on the Workout screen, the same as tapping a favorite on Home.
- Picking a muscle group result opens Pick exercises at the exercise step with that muscle group selected. This replaces the group list page in GYM-13, following GYM-81: everything that used to open a removed page opens Pick exercises.
- There are nine muscle groups: Chest, Back, Shoulders, Arms, Legs, Glutes, Core, Cardio and Stretching (Ryan, 2026-12-04). GYM-13 said seven.
- Searching never ends or changes a workout in progress. Exercises already picked for today and their sets are kept (GYM-83).
- Nothing found shows a plain message saying so, with the words that were searched.
**Function review** (each is checked before release, per GYM-80, and each function is tested 10 times)
- The search box is on Home on phone and in the top bar of all 18 screens on tablet and computer.
- An exercise result opens that exercise.
- A muscle group result opens Pick exercises with that group selected, for each of the nine groups.
- Searching in the middle of a workout keeps the workout and the checked sets.
- A search with no match shows the nothing-found message.
**Acceptance**
- [ ] Search works the same from every screen where it is shown.
- [ ] No search result opens a removed page.
- [ ] All nine muscle groups can be found.
- [ ] Nothing in this ticket ships to production until GYM-96.3 has passed.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-96.1 `skill:expo-app` Search box in the shared top bar on tablet and computer, with the two kinds of result opening the Workout screen or Pick exercises
- [ ] GYM-96.2 `skill:postgres` Search over all nine muscle groups and the full exercise library, fast enough to answer as the user types
- [ ] GYM-96.3 `skill:qa` Follow-up validation: on phone, tablet and web, search from every screen 10 times for an exercise, a muscle group and a word with no match, including during a workout

## GYM-98 Every button the ticket check found without a clear ticket, screen by screen
**Layer:** 1 (Browse and play)
**Skills:** `skill:design`, `skill:expo-app`, `skill:qa`
**Storyboard step:** 2 Free plan ad through 13 Menu (17 screens; 1 Sign in is GYM-97)
**Build**
- Asked for by Ryan on 2026-12-04: look at each and every ticket and make sure all the tickets are there, with a ticket for every button. The ticket check that day went through every control on the 18 mockup screens. It found 67 controls that a ticket mentions without saying what happens when they are used, and 16 with no ticket. This ticket says what each one does.
- The text is too long for one ticket, so it is kept in 17 files, one per screen, in docs/tickets/GYM-98/. Those files are part of this ticket and carry the same weight as text written here. Together they hold 249 build lines, each with its own function review.
- How each line was decided: the newest ticket that speaks about the control comes first. Where no ticket settles it, the line follows what the mockup does, because Ryan said the mockup is good enough to build from. Each line names its source.
- Where neither a ticket nor the mockup settles a point, nothing was guessed. The point is a question for Ryan in docs/reviews/open-questions-2026-12-04.md, and it is not built until he answers.
- These files follow Ryan's decisions of 2026-12-04: nine muscle groups, two-factor sign-in not in the first build, Home stays as the mockup shows it, the Pro plan in GYM-94, and the short summary a Free user sees after finishing a workout.
- Navigation controls are in GYM-95, the top search box is in GYM-96, and the Sign in screen is in GYM-97.
**Function review** (each is checked before release, per GYM-80, and each function is tested 10 times)
- Every control listed in the 17 files does what its line says, on phone, tablet and web.
- Every Pro feature shows the locked card to a Free user and opens for a Pro user (GYM-94).
- A Free user who finishes a workout sees the short summary, and a Pro user sees the full Stats page.
- No point marked as a question was built before Ryan answered it.
**Acceptance**
- [ ] A repeat ticket check (GYM-100.3) finds no control on these 17 screens without a clear ticket line.
- [ ] Every build line in the 17 files is built, or is waiting on a listed question.
- [ ] Every function review line in the 17 files has passed 10 times at all three sizes.
- [ ] Nothing in this ticket ships to production until GYM-98.19 has passed.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-98.1 `skill:expo-app` Screen 2 Free plan ad: build every line in docs/tickets/GYM-98/02-free-plan-ad.md (10 lines), leaving out any point still under QUESTIONS
- [ ] GYM-98.2 `skill:expo-app` Screen 2a Go Pro: build every line in docs/tickets/GYM-98/02a-go-pro.md (12 lines), leaving out any point still under QUESTIONS
- [ ] GYM-98.3 `skill:expo-app` Screen 3 Home: build every line in docs/tickets/GYM-98/03-home.md (9 lines), leaving out any point still under QUESTIONS
- [ ] GYM-98.4 `skill:expo-app` Screen 4 Pick exercises: build every line in docs/tickets/GYM-98/04-pick-exercises.md (16 lines), leaving out any point still under QUESTIONS
- [ ] GYM-98.5 `skill:expo-app` Screen 4a Search all exercises: build every line in docs/tickets/GYM-98/04a-search-all-exercises.md (16 lines), leaving out any point still under QUESTIONS
- [ ] GYM-98.6 `skill:expo-app` Screen 5 Workout: build every line in docs/tickets/GYM-98/05-workout.md (16 lines), leaving out any point still under QUESTIONS
- [ ] GYM-98.7 `skill:expo-app` Screen 6 Stats: build every line in docs/tickets/GYM-98/06-stats.md (28 lines), leaving out any point still under QUESTIONS
- [ ] GYM-98.8 `skill:expo-app` Screen 7 Leaderboard: build every line in docs/tickets/GYM-98/07-leaderboard.md (16 lines), leaving out any point still under QUESTIONS
- [ ] GYM-98.9 `skill:expo-app` Screen 7a Weight class: build every line in docs/tickets/GYM-98/07a-weight-class.md (10 lines), leaving out any point still under QUESTIONS
- [ ] GYM-98.10 `skill:expo-app` Screen 8 Social: build every line in docs/tickets/GYM-98/08-social.md (22 lines), leaving out any point still under QUESTIONS
- [ ] GYM-98.11 `skill:expo-app` Screen 8a Consent: build every line in docs/tickets/GYM-98/08a-consent.md (19 lines), leaving out any point still under QUESTIONS
- [ ] GYM-98.12 `skill:expo-app` Screen 9 Profile: build every line in docs/tickets/GYM-98/09-profile.md (21 lines), leaving out any point still under QUESTIONS
- [ ] GYM-98.13 `skill:expo-app` Screen 9a Progress photos: build every line in docs/tickets/GYM-98/09a-progress-photos.md (14 lines), leaving out any point still under QUESTIONS
- [ ] GYM-98.14 `skill:expo-app` Screen 10 AI coach: build every line in docs/tickets/GYM-98/10-ai-coach.md (8 lines), leaving out any point still under QUESTIONS
- [ ] GYM-98.15 `skill:expo-app` Screen 11 Settings: build every line in docs/tickets/GYM-98/11-settings.md (10 lines), leaving out any point still under QUESTIONS
- [ ] GYM-98.16 `skill:expo-app` Screen 12 Developer panel: build every line in docs/tickets/GYM-98/12-developer-panel.md (11 lines), leaving out any point still under QUESTIONS
- [ ] GYM-98.17 `skill:expo-app` Screen 13 Menu: build every line in docs/tickets/GYM-98/13-menu.md (11 lines), leaving out any point still under QUESTIONS
- [ ] GYM-98.18 `skill:design` Add to the designs the things these files call for that the mockup does not show (for example the Saved workouts list, the locked cards, the Free finish summary, the friend search and requests), at all three sizes
- [ ] GYM-98.19 `skill:qa` Follow-up validation: on phone, tablet and web, check every function review line in the 17 files 10 times, and confirm no control on any screen is silent or undefined

---
# Layer 2: Train and track
Second goal: a reason to come back every session. Accounts, routines, logging, stats.

## GYM-03 Sign in
**Layer:** 2 (Train and track)
**Skills:** `skill:auth`, `skill:expo-app`, `skill:qa`
**Storyboard step:** 1
**Build**
- Updated by GYM-94 (2026-12-04): a new user picks a profile name; the #tag number is assigned. Choosing the number needs Pro.
- Sign up and log in with Supabase Auth:
  - Email + password, with an email magic link as an option.
  - **Continue with Facebook** (optional). Request only `public_profile`, `email` and `user_friends` (the last one powers friend suggestions in GYM-20).
  - **Sign in with Apple.** Required on iOS: Apple's App Store guideline 4.8 requires an equivalent private login option whenever a social login like Facebook is offered.
- **OAuth for every social login:** Apple, Facebook and Google sign-in all use OAuth 2.0 through Supabase Auth, with the PKCE flow on phones and the web. The app never sees or stores a social password.
- **Two-factor authentication (2FA):** users can turn on 2FA in Profile → Security with an authenticator app (time-based codes, via Supabase Auth MFA), with a phone text code as a backup option. 2FA is **required** for admin accounts (Ryan and the app team: moderation, suggestions, admin view).
- If someone signs in with Facebook using an email that already has an account, link the two instead of creating a duplicate.
- Facebook login needs a Meta developer app, and Meta must approve the `user_friends` permission in its app review before release.
- After login, a new user picks a profile name and #tag number, then goes straight to Home (GYM-05). **No workout or routine question at sign-in:** goal and style live in Workout settings (GYM-38). Returning users go straight to Home.
**Acceptance**
- [ ] A new user picks a name#tag and then lands on Home; nothing about workout goal or routine is asked during sign-in.
- [ ] A returning user lands on Home.
- [ ] Sign out returns to the sign-in screen.
- [ ] Facebook and Apple sign-in both work, and a matching email links to the existing account instead of creating a second one.
- [ ] Apple, Facebook and Google sign-in run through OAuth with PKCE on iPhone, Android and the web.
- [ ] A user can turn on 2FA with an authenticator app, sign in with a code, add a backup phone, and turn it off again; admin accounts can't reach the admin view without 2FA.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-03.1 `skill:auth` Supabase email and password sign-in plus magic link
- [ ] GYM-03.2 `skill:auth` Sign in with Apple on iOS, Android and web
- [ ] GYM-03.3 `skill:auth` Facebook Login: Meta developer app, `public_profile`, `email`, `user_friends`, and the Meta review submission
- [ ] GYM-03.4 `skill:auth` Link accounts that share an email instead of creating duplicates
- [ ] GYM-03.5 `skill:expo-app` Sign-in screen per the mockup
- [ ] GYM-03.6 `skill:expo-app` First-login flow: pick a profile name and #tag number, then straight to Home (no routine question); returning users go to Home
- [ ] GYM-03.7 `skill:auth` OAuth 2.0 with PKCE for Apple, Facebook and Google through Supabase Auth, including the redirect setup for each platform
- [ ] GYM-03.8 `skill:auth` Two-factor authentication: authenticator-app codes (Supabase Auth MFA) with a phone backup, required for admin accounts
- [ ] GYM-03.9 `skill:expo-app` Security screen in Profile: turn 2FA on or off, scan the QR code, enter a code, manage backup phone
- [ ] GYM-03.10 `skill:qa` Login security tests: OAuth flows, 2FA challenge, admin without 2FA blocked, sign-out on all devices

---

## GYM-11 Profile screen
**Layer:** 2 (Train and track)
**Skills:** `skill:charts`, `skill:device`, `skill:expo-app`, `skill:postgres`
**Storyboard step:** ☰ menu → Profile
**Build**
- Updated by GYM-94 (2026-12-04): choosing the #tag number and uploading a profile picture need Pro. A chosen number is kept on Free; the picture shows the default on Free.
- **Profile name + #tag number:** every user has a profile name followed by a 4-digit tag, shown as `TheBigOso#7777`. Two people can share a profile name as long as their tag numbers differ; the name and number together are unique (ignoring capitals). Users can **pick their own tag number** (0001 to 9999) if it's free for that name; otherwise the app suggests free numbers, or assigns a random one. Profile names are 2 to 24 characters (letters, numbers, spaces, underscores); offensive and reserved names (admin, support, the app's name) are blocked. Chosen at sign-up; the name or number can be changed later, at most once every 30 days.
- The profile name and tag are what other people see: on comments, leaderboards, challenges, shared workouts and friend search (search by name, or by exact `name#tag`). First and last name stay private unless the user chooses to show them.
- Fields: profile name, first name, last name, the email address you log in with, a profile picture, height, and body weight.
- Body weight is a tracker: each new entry is saved with its date to `BodyWeightLog`, and a small trend chart shows it over time. Height is a single editable value. Units are selectable (lb/kg, ft-in/cm).
- The profile picture is the user's own custom photo: upload from the camera roll or take one with the camera. Crop to a circle, with a default avatar until one is set.
- Changes save to `User` (GYM-01). The photo shows in the menu drawer header.
**Acceptance**
- [ ] Two users can have the same profile name with different tag numbers, but never the same name and number (ignoring capitals); the database enforces it.
- [ ] A user can pick a free tag number (e.g. 7777); a taken one shows as taken while typing, with free numbers suggested.
- [ ] Comments, leaderboards, challenges and friend search show the profile name and tag, not the real name.
- [ ] All fields show and can be edited. Changing the email updates the login email after confirmation.
- [ ] Upload a photo, crop it, save it; it shows on Profile and in the drawer after a restart.
- [ ] Removing the photo falls back to the default avatar.
- [ ] Logging body weight adds a dated entry; the trend chart shows every entry in order; unit switching converts correctly.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-11.1 `skill:expo-app` Profile form: profile name and #tag number picker (live availability check for the pair), first and last name, email, phone, height, units
- [ ] GYM-11.6 `skill:postgres` `profile_name` (citext) + `tag_number` with a unique index on the pair, format checks, reserved and offensive name list, an availability RPC, and free-number suggestions or random assignment
- [ ] GYM-11.2 `skill:device` Profile photo from camera or library with circular crop
- [ ] GYM-11.3 `skill:postgres` Avatar storage bucket and policies
- [ ] GYM-11.4 `skill:postgres` Body weight log table writes and an RPC for the trend
- [ ] GYM-11.5 `skill:charts` Body weight trend chart
- [ ] GYM-11.7 `skill:qa` Follow-up validation: check every function in this ticket (Profile screen) works on phone, tablet and web before it goes to production, and write the result in `docs/validation/`

---

## GYM-08 Set logging
**Layer:** 2 (Train and track)
**Skills:** `skill:expo-app`, `skill:offline-sync`, `skill:postgres`
**Storyboard step:** 6
**Build**
- For each set: weight input, reps-done input, and a done check.
- Beside each set, last session's weight and reps for that exercise (from GYM-01).
- **Tap a set to open it (mockup Option A).** Only the set the user is on is open: it shows big minus and plus buttons on each side of the weight and of the reps, and a full-width "Set N done" button. Every other set is a single line (weight x reps, last time, done tick); tapping one opens it. Marking a set done opens the next one.
- **Plus and minus steps:** weight changes by 5 lb (2.5 kg) and reps by 1 per tap, so weight can be added without typing. Tapping the number still opens the number pad.
- Saves a `SetLog` per set to the active `WorkoutSession`.
**Acceptance**
- [ ] Every completed set is saved and survives an app restart.
- [ ] Last session's numbers show when they exist.
- [ ] One set is open at a time with minus and plus buttons at least 44 px; plus adds 5 lb (2.5 kg) or 1 rep, minus removes the same, never below zero; tapping another set opens it; "Set N done" marks it and opens the next set.
- [ ] Finishing the last set triggers the next exercise (GYM-09).
**Skill tasks** (each becomes its own issue)
- [ ] GYM-08.1 `skill:expo-app` Set logging rows: weight and reps prefilled from last session (the app remembers previous weights), quick +/− steppers (5 lb / 2.5 kg, 1 rep) and a number pad, done tick, last-time column
- [ ] GYM-08.2 `skill:postgres` Write `set_logs` and a `get_last_session(user, exercise)` RPC
- [ ] GYM-08.3 `skill:offline-sync` Queue sets logged offline
- [ ] GYM-08.4 `skill:qa` Follow-up validation: check every function in this ticket (Set logging) works on phone, tablet and web before it goes to production, and write the result in `docs/validation/`

---

## GYM-09 Routine sequencer (next exercise)
**Layer:** 2 (Train and track)
**Skills:** `skill:expo-app`, `skill:gym-domain`
**Storyboard step:** 7
**Build**
- Decides the next exercise and rep targets from the user's **workout settings** (GYM-38): this week's focus (or default goal) sets the rep and rest ranges, and the style sets the order and set scheme:
  - Goals: Strength (heavy, about 3-6 reps), Endurance (lighter, 15+ reps), HIIT (timed intervals, short rests), One-rep max (work up to a heavy single), Muscle size (about 8-12 reps).
  - Styles: push-pull-legs, upper/lower and full body choose which muscle groups come next; bro split keeps one group per day; pyramid and reverse pyramid, 5x5, straight sets, drop sets and supersets set the reps per set.
- Moves straight into the player for the next exercise. The user can also skip or end the workout.
**Acceptance**
- [ ] Push-pull-legs never puts two pushes or two pulls in a row unless the user overrides it.
- [ ] Changing this week's focus changes the next suggestions and rep targets immediately.
- [ ] Rep targets match the pyramid or reverse pyramid exactly.
- [ ] "End workout" closes the session and opens Stats (GYM-10).
**Skill tasks** (each becomes its own issue)
- [ ] GYM-09.1 `skill:gym-domain` Classify every exercise as push, pull, legs or core
- [ ] GYM-09.2 `skill:expo-app` Sequencer module with unit tests: every goal and style, push-pull-legs alternation, pyramid and reverse pyramid, 5x5, drop sets and supersets
- [ ] GYM-09.3 `skill:expo-app` Smooth transition from finishing an exercise to the next one in the player
- [ ] GYM-09.4 `skill:qa` Follow-up validation: check every function in this ticket (Routine sequencer (next exercise)) works on phone, tablet and web before it goes to production, and write the result in `docs/validation/`

---

## GYM-10 Stats and progress
**Layer:** 2 (Train and track)
**Skills:** `skill:charts`, `skill:expo-app`, `skill:postgres`
**Storyboard step:** 8
**Build**
- Per exercise: weight per set, reps done, and where the user left off.
- A graph comparing this session against the previous one.
**Acceptance**
- [ ] The numbers match the saved `SetLog` rows.
- [ ] The graph shows both sessions with a clear legend.
- [ ] The screen is reachable from Home, from the menu, and after ending a workout.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-10.1 `skill:postgres` Stats views: per-set comparison with the previous session and personal records
- [ ] GYM-10.2 `skill:charts` Grouped bar chart: today vs last session per set
- [ ] GYM-10.3 `skill:expo-app` Stats screen with exercise chips, set table and Where you left off
- [ ] GYM-10.4 `skill:qa` Follow-up validation: check every function in this ticket (Stats and progress) works on phone, tablet and web before it goes to production, and write the result in `docs/validation/`

---

## GYM-33 Exercise stats by week, month, quarter and year
**Layer:** 2 (Train and track)
**Skills:** `skill:charts`, `skill:expo-app`, `skill:postgres`, `skill:research`
**Storyboard step:** 5 (Your stats card at the bottom of the player) and 8 (Stats page)
**Build**
- **In the player,** below the forum and the suggestion box: a Your stats card for that exercise with best set, estimated 1-rep max, sessions this quarter, and a small chart of the top set per week for the last 8 weeks. Tapping it opens the Stats page on that exercise.
- **Overall weight score** on the Stats page and in the profile: total weight moved across all exercises for 1 day, 7 days, 30 days, 90 days, 180 days, 275 days, 1 year, 2 years, 5 years and all time, with the strength ratio beside it. The same ranges as the leaderboard, so your stats and the board always match.
- **Stats page:** Week · Month · Quarter · Year tabs for each exercise. Each shows top weight, total weight moved (weight × reps × sets), strength-to-body-weight ratio, number of sessions, change over the period, and a bar chart (sessions in a week, weeks in a month, months in a quarter or year). The existing this-session-vs-last chart and set table stay below.
- Weight and reps entered in the player are remembered and prefilled next time (GYM-08), so the history builds itself.
**Acceptance**
- [ ] Each period's numbers match the logged sets for that week, month, quarter or year.
- [ ] Switching tabs updates the numbers and chart immediately, and works offline from cached data.
- [ ] The overall weight score shows for 1 day, 7 days, 30 days, 90 days, 180 days, 275 days, 1 year, 2 years, 5 years and all time and matches the leaderboard's numbers for the same user and range.
- [ ] The player's Your stats card matches the Stats page for the same exercise.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-33.1 `skill:postgres` SQL views for per-exercise totals by week, month, quarter and year (top weight, sessions, volume, change)
- [ ] GYM-33.2 `skill:charts` Period bar chart with labels and the latest period highlighted in orange
- [ ] GYM-33.3 `skill:expo-app` Week · Month · Quarter · Year tabs on the Stats page
- [ ] GYM-33.4 `skill:expo-app` Your stats card at the bottom of the player, linking to the Stats page
- [ ] GYM-33.5 `skill:postgres` Overall weight score views for 1 day, 7 days, 30 days, 90 days, 180 days, 275 days, 1 year, 2 years, 5 years and all time (shared with the leaderboard so the numbers match)
- [ ] GYM-33.6 `skill:charts` Overall weight score panel with a range picker (30 days to all time)
- [ ] GYM-33.7 `skill:research` Stats benchmark: list every stat Hevy, Strong, Fitbod, JEFIT, MuscleWiki and Strava show (starting from `research/stats-benchmark.md`), and propose which to add, as `needs-approval` idea tickets
- [ ] GYM-33.8 `skill:qa` Follow-up validation: check every function in this ticket (Exercise stats by week, month, quarter and year) works on phone, tablet and web before it goes to production, and write the result in `docs/validation/`

---

## GYM-14 Favorites (stars)
**Layer:** 2 (Train and track)
**Skills:** `skill:expo-app`, `skill:postgres`
**Storyboard step:** 3 (Home) and 4 (muscle group list)
**Build**
- A star toggle on every exercise (in recent workouts, muscle group lists, search results and the player) and on every muscle group tile.
- Starred items save to `Favorite` (GYM-01) and stay starred across devices and restarts.
- Home order:
  - Starred muscle groups come first in the tile row (the groups you're focusing on), then the rest in the default order.
  - Recent workouts: starred exercises are pinned at the top under a "★ Favorites" heading, then the rest of the recent list, newest first.
- In a muscle group list and in search results, starred exercises come first.
- Tapping the star again removes it, and the item goes back to its normal place.
**Acceptance**
- [ ] Starring an exercise or a group moves it to the top immediately, with no reload.
- [ ] Stars persist after sign out and sign in.
- [ ] Unstarring returns the item to its normal order.
- [ ] A starred exercise that hasn't been done recently still shows under "★ Favorites" on Home.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-14.1 `skill:postgres` `favorites` table and ordering queries
- [ ] GYM-14.2 `skill:expo-app` Star toggles on tiles, rows, search results and the player, reordering immediately
- [ ] GYM-14.3 `skill:qa` Follow-up validation: check every function in this ticket (Favorites (stars)) works on phone, tablet and web before it goes to production, and write the result in `docs/validation/`

---

## GYM-42 Free plan with ads, and the paid Pro plan
**Layer:** 2 (Train and track)
**Skills:** `skill:auth`, `skill:devops`, `skill:expo-app`, `skill:postgres`, `skill:qa`, `skill:research`
**Storyboard step:** Go Pro screen, the video ad before a workout, banner spots on Home, the exercise list and the Exercise page
**Build**
- Updated by GYM-94 (2026-12-04): Pro is 10 dollars a month or 100 a year, and Pro unlocks stats, leaderboards, progress photo comparison, profile picture upload, the custom username number and the AI coach. Where this ticket differs, GYM-94 wins.
- The app is close to free. **Free:** browse every muscle group and every exercise, create and save your own workouts, see how many sets and reps to do, and log sets. **Pro (paid):** statistics, leaderboards and the advanced features, with no ads at all. Which advanced features are Pro (for example AI coach, offline downloads, challenges) is Ryan's call before build.
- **Two kinds of ad, free plan only:**
  - **Video ad:** one short video, shown when a free user is about to start: they cannot pick or start their first workout of the day until it has played. At most once a day per user. It never plays in the middle of a workout.
  - **Banner ads:** a small bar in the scroll on Home (after the muscle groups), in the exercise list, and low on the Exercise page (below Why it works). Never inside the set logger, never over the tab bar.
- Every ad is labelled "Ad", and each banner has a "Remove ads" link to the Go Pro screen. The video screen says why the user is seeing it and offers "Go Pro, no ads".
- **Go Pro screen** per the mockup: Free and Pro side by side, price, and what a locked screen looks like. On Free, Stats and Leaderboards keep their tab and menu entries but show a locked card with "Go Pro" in place of the charts and rankings.
- Payments through the App Store, Google Play and the web, with restore purchases and cancel anytime. Pro status is stored on the account and checked on the server, so it follows the user across phone, tablet and desktop.
- Research first: ad networks that work in an Expo app on iPhone, Android and the web, what they pay, and the store and privacy rules (tracking permission, child-safety settings, health-app ad limits), plus what similar fitness apps put behind their paywall and what they charge.
**Acceptance**
- [ ] A free user can browse all groups and exercises, build and save a workout, see set and rep targets, and log sets without paying.
- [ ] A free user sees the video ad before their first workout of the day and not again that day; it never interrupts a workout in progress.
- [ ] Banner ads appear only in the agreed spots, are labelled "Ad", and never cover the tab bar or the set logger.
- [ ] A Pro user sees no ads anywhere, and Stats and Leaderboards are unlocked on every device they sign in on.
- [ ] Buying, restoring and cancelling Pro work on iPhone, Android and the web.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-42.1 `skill:research` Compare ad networks for Expo (iPhone, Android, web), store and privacy rules for ads in a fitness app, and competitor pricing and paywalls; recommend one setup
- [ ] GYM-42.2 `skill:postgres` Plan and entitlement tables (free or Pro, source store, renewal date) and the once-a-day video ad record per user
- [ ] GYM-42.3 `skill:auth` Server-side check of Pro status and purchase receipts, so the plan cannot be faked on the device
- [ ] GYM-42.4 `skill:devops` Store products, subscription setup for App Store, Google Play and web checkout, and the ad network accounts and keys
- [ ] GYM-42.5 `skill:expo-app` Banner ad component and its three spots (Home, exercise list, Exercise page), hidden for Pro
- [ ] GYM-42.6 `skill:expo-app` The once-a-day video ad screen before the first workout, with the skip countdown and "Go Pro, no ads"
- [ ] GYM-42.7 `skill:expo-app` Go Pro screen, purchase and restore flow, and the locked cards on Stats and Leaderboards
- [ ] GYM-42.8 `skill:qa` Test free and Pro on iPhone, Android and web: ad frequency, no ads mid-workout, purchase, restore, cancel and the locked screens

---
## GYM-44 Group for the day and Picked for today
**Layer:** 2 (Train and track)
**Skills:** `skill:postgres`, `skill:offline-sync`, `skill:expo-app`, `skill:qa`
**Storyboard step:** 4 to 7
**Build**
- Added 2026-12-01 after walking through the mockup:
  - Stars: tapping the star on a muscle group or an exercise makes it a favorite and moves it to the top straight away; tapping again removes it. Starring does not pick it for today, and Clear does not remove favorites.
  - Filters: on the exercise pick screen, Muscle group and Equipment are two drop-downs (not rows of buttons), so they cope with any number of options, with a Picked only button under them and a message when nothing matches. No scroll bars show, and no button is cut off at the edge.
  - Sets, reps and weight: on Your workout each is a big number tile. Tapping a tile opens a row under it with a big minus and plus (sets and reps by 1, weight by 5 lb; sets and reps stop at 1, weight at 0). One tile is open at a time.
  - Repeat a recent workout: under the muscle group tiles, a list of the last 10 workouts (groups, date, number of exercises, time). Picking one opens Your workout with the same exercises already picked and the same sets, reps and weight filled in, marked "Loaded from" that day, for the user to review, edit, add to, or start.
- Sets and reps step (2026-11-30, evening): "Let's go to the workout" opens the next step, "Your workout", which lists exactly the exercises that were picked. Each has Sets, Reps and Weight, starting from what the user did last time, changed with plus and minus (weight by 5 lb, reps and sets by 1, as in GYM-08) or by typing. "Add more" goes back to picking and keeps every pick and every number already entered. "Start workout" opens the first exercise with those numbers filled in.
- Picks held across groups (2026-11-30, evening): the exercise pick screen has a row of buttons for today's muscle groups (All, then each picked group, then Picked only). Switching between groups, or going back to change the groups, never drops an exercise that is already picked; the bar keeps the total count across all groups. Picked only shows everything picked so far.
- Pick bar (2026-11-30, evening): both pick screens work the same way. Tapping a muscle group or an exercise picks it (orange outline, check mark, and on exercises a "Picked for today" band); tapping again removes it. As soon as one thing is picked, a bar appears at the bottom, above the home buttons, showing how many are picked, a Clear button and the next step: "Next: pick your exercises" on the muscle group screen and "Let's go to the workout" on the exercise screen. The bar stays in that spot on small phones and on long lists while the list scrolls behind it. This replaces the separate "Add to today" button; "How to do it" on each row opens the exercise without picking it.
- After sign-in (changed 2026-11-30, evening): the first screen after signing in each day is "What are you training today?". The user taps as many muscle groups as they want (not limited to two), sees how many are picked, can Clear, and presses "Next: pick your exercises" to go to the list for those groups. Where this ticket says one or two groups, read it as any number.
- Exercises tab: all nine muscle group tiles with search. The user picks one group for the day, or two that go together (Chest and Back, Arms, Legs and Glutes). A "Today" bar shows the pick with a Clear button; tapping a tile again unselects it.
- The exercise list is tailored to today's groups, with a Both / first / second switch. Starred exercises sort to the top.
- Each exercise has "Add to today". Picked exercises show a thin orange outline with a "Picked for today" band and a Remove button.
- Exercise page: an orange "Picked for today" strip sits right above the sets and reps, with the current exercise marked Now, an Edit link, and an "Add more exercises" card that goes back to the list. Working muscles has a Change button back to the Exercises tab.
- Picks are never lost by adding exercises or changing groups. They only go with Remove, Clear, or the next day, when everything starts fresh.
**Acceptance**
- [ ] One or two groups can be picked and unpicked, and the list shows only those groups.
- [ ] Picks survive adding exercises, changing groups, closing the app and losing reception.
- [ ] The next day the groups and picks are empty and yesterday's are kept in history.
- [ ] Starred exercises are always above unstarred ones.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-44.1 `skill:postgres` Tables for today's groups and today's picked exercises per user per day, with the day rollover in the user's time zone
- [ ] GYM-44.2 `skill:offline-sync` Keep today's groups and picks on the device and sync them, so they survive no reception and a restart
- [ ] GYM-44.3 `skill:expo-app` Exercises tab tiles with one or two selections, the Today bar with Clear, and the tailored list with starred first, Add to today and the Picked for today band
- [ ] GYM-44.4 `skill:expo-app` Picked for today strip on the Exercise page with Now, Edit and Add more exercises, and the Change button on Working muscles
- [ ] GYM-44.5 `skill:qa` Follow-up validation: pick, unpick, add more, change groups, restart, go offline and roll over to the next day on iPhone, Android and web, checking nothing picked is lost

---

## GYM-48 Workout flow fixes from the 2026-11-30 review
**Layer:** 2 (Train and track)
**Skills:** `skill:expo-app`, `skill:qa`
**Storyboard step:** 5 to 8
**Build**
- Workout strip at the top of the Exercise page during a workout: the workout name, "Exercise 1 of 4" with progress dots, and Previous, Skip and Finish.
- Finish opens a Workout done summary: time, sets, weight moved, records, a note, and one Done button back to Home.
- Resume bar: while a workout is in progress, every other screen shows a bar with the current exercise, set and rest time, and a Resume button.
- Back buttons say where they go (for example "Exercises" or "Today"), and the Exercise page has jump chips to its parts (Log sets, How to, Videos, Why it works, Comments, Your stats, Easier, harder, similar).
**Acceptance**
- [ ] From any screen during a workout, one tap on Resume returns to the current exercise and set.
- [ ] Finish always reaches the summary, and Done always reaches Home.
- [ ] Every back button returns to the screen the user came from and is labelled with its name.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-48.1 `skill:expo-app` Workout strip with Previous, Skip and Finish, and the Workout done summary screen
- [ ] GYM-48.2 `skill:expo-app` Resume bar on every screen while a workout is in progress
- [ ] GYM-48.3 `skill:expo-app` Labelled back buttons that return to the screen the user came from, and jump chips on the Exercise page
- [ ] GYM-48.4 `skill:qa` Follow-up validation: walk the five reviewer journeys from docs/reviews/2026-11-30-flow-review.md and confirm each stuck point is fixed

---
## GYM-51 Workout pick flow improvements (2026-12-01 walkthrough)
**Layer:** 2 (Train and track)
**Skills:** `skill:postgres`, `skill:offline-sync`, `skill:expo-app`, `skill:qa`
**Storyboard step:** 4 to 7
**Build**
- The improvements Ryan asked for while walking through the mockup on 2026-12-01. They build on GYM-44 (group for the day and picked for today); where the two differ, this ticket is the newer decision. Mockup boards: "After sign-in", "Pick exercises" and "Repeat a recent workout".
- Stars: tapping the star on a muscle group or an exercise makes it a favorite and moves it to the top straight away. Tapping again removes it and it drops back. Starring does not pick it for today, and Clear does not remove favorites. Favorites are saved to the account.
- Filters: on the exercise pick screen, Muscle group and Equipment are two drop-downs, not rows of buttons, so they cope with any number of options. A Picked only button sits under them, and a message shows when nothing matches. No scroll bars show on these screens and no button is cut off at the edge, on any phone size.
- Sets, reps and weight: on Your workout, each is a big number tile. Tapping a tile opens a row under it with a big minus and plus (sets and reps by 1, weight by 5 lb; sets and reps stop at 1, weight at 0). Only one minus and plus row is open at a time across the whole workout: tapping a number on another exercise closes the row that was open, keeps the numbers that were set there, and opens the new one, so the user can flip between exercises freely. There is no OK or close button; Start workout is the only confirm. Numbers survive going back to add more exercises.
- Repeat a recent workout: under the muscle group tiles, a list of the last 10 workouts with their muscle groups, date, number of exercises and time. Picking one opens Your workout with the same exercises already picked and the same sets, reps and weight filled in, marked "Loaded from" that day. The user reviews it, edits anything, adds or removes exercises, then starts.
- Tap the exercise: tapping an exercise's tile on Your workout (its picture or name), not only one of its numbers, opens that exercise's minus and plus on Sets, closes the row open on any other exercise, and scrolls the exercise into view. If that exercise already has a number open, it stays on that number.
- One flow, back goes one step: muscle groups, pick exercises and Your workout are one flow. The back button on Your workout goes to pick exercises, and from there to muscle groups; it never jumps all the way out. Going back, forward, or changing muscle groups never loses the picked groups, the picked exercises or the numbers already set. The exercise list shows only the muscle groups picked. Clear on the muscle group screen clears only groups; Clear on the exercise screen clears only exercises.
- Workout name: an optional name box at the top of Your workout. If it is left blank, the workout is saved and listed as its muscle groups and the date (for example "Chest and Back, Tue Dec 1"). A named workout shows its name in the last 10 list, with the groups and date under it.
- Every finished workout is saved as a plan (its name if given, its muscle groups, exercises in order, and sets, reps and weight) so it can appear in that list.
**Acceptance**
- [ ] Tapping a star moves the item to the top at once, and the favorite is still there after closing and reopening the app.
- [ ] Both drop-downs filter the list, picks are kept when either changes, and no scroll bar or cut-off button appears on a small phone.
- [ ] Minus and plus change the numbers by the right step, respect the lowest values, and the numbers carry to the Exercise page.
- [ ] Opening a number on one exercise closes the row open on any other exercise, and both keep their numbers.
- [ ] Tapping an exercise's tile opens its minus and plus on Sets and closes any other.
- [ ] Going back one or two steps and forward again keeps every picked group, picked exercise and number.
- [ ] A workout saved with no name is listed by its muscle groups and date; a named one is listed by its name.
- [ ] The last 10 workouts are listed newest first, and picking one loads exactly that plan, which can then be edited before starting.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-51.1 `skill:expo-app` Stars that favorite a muscle group or exercise and move it to the top at once, kept separate from picking for today
- [ ] GYM-51.2 `skill:expo-app` Muscle group and Equipment drop-downs with Picked only and the no-matches message; no scroll bars and no cut-off buttons on any phone size
- [ ] GYM-51.3 `skill:expo-app` Big number tiles for sets, reps and weight with a tap-to-open minus and plus row, one open at a time across all exercises, numbers kept when flipping between them, and the optional workout name box
- [ ] GYM-51.4 `skill:expo-app` Repeat a recent workout: the last 10 workouts under the muscle group tiles, and the loaded plan on Your workout with the "Loaded from" banner
- [ ] GYM-51.5 `skill:postgres` Save every finished workout as a plan (groups, exercises in order, sets, reps, weight), save favorites, and a query for the last 10 plans; `skill:offline-sync` keeps them on the device
- [ ] GYM-51.6 `skill:qa` Follow-up validation: test all four improvements on a small phone, a large phone, tablet and web, including restart and no reception, and confirm a repeated workout matches the original

## GYM-52 Exercise page: moving 3D model, Previous and Next (2026-12-01 walkthrough)
**Layer:** 2 (Train and track)
**Skills:** `skill:3d-player`, `skill:expo-app`, `skill:qa`
**Storyboard step:** 5 to 7
**Build**
- The changes Ryan asked for on the Exercise page while walking through the mockup on 2026-12-01. They build on GYM-07 (the player) and GYM-48 (workout strip); where they differ, this ticket is the newer decision. Mockup board: "Exercise page".
- The model moves: pressing Play on the model panel starts the 3D model doing the exercise on repeat. The user can drag to turn it all the way around (360), use Front, Side and Back, switch between 0.5× and 1×, and pause. A progress bar shows the time. A still image shows until Play is pressed, a short message shows while the model loads, and if it cannot load there is a message and a way to try again. Dragging up and down over the model still scrolls the page.
- No workout type on the strip: the "Push day" label is removed. The strip shows only the count, for example "Exercise 1 of 4", and the dots.
- Previous and Next: the buttons are Previous and Next (not Previous and Skip). They go in a circle: Previous on the first exercise goes to the last, and Next on the last goes to the first.
- Previous and Next change the exercise: the name, the 3D model, the working muscles, the Now marker in Picked for today, and that exercise's sets, reps and weight, how-to and the rest of the page all change to the new exercise. The model keeps the camera angle, the speed and whether it was playing.
- Finish stays, and opens the overall workout summary and stats.
- Back to the workout: the Workout done screen has a Back to workout button at the top and a Back to the workout button under Done. Either one returns to the Exercise page on the exercise the user was on, with every logged set kept, so they can continue the workout. Pressing Finish again brings the summary back with the new numbers.
- Phone full-screen (Fill) view: no white bar at the bottom or sides; the page is black to the edges.
- Mockup test build: four sample models load (close-grip dumbbell press, dumbbell floor fly, dumbbell gorilla row, dumbbell Pendlay row) no matter what was selected, and Previous and Next switch between them. Bringing in every model is GYM-54. The muscle glow on the moving model is GYM-07.2.
**Acceptance**
- [ ] Play starts the model, it repeats without stopping, and it can be turned all the way around by dragging.
- [ ] Front, Side, Back, 0.5×, 1× and pause all work while it plays.
- [ ] The strip shows no workout type, only the exercise count.
- [ ] Next on the last exercise goes to the first, and Previous on the first goes to the last.
- [ ] Next and Previous change the name, model, working muscles and the logging section to the new exercise, and numbers already logged on the other exercises are kept.
- [ ] Finish opens the workout summary and stats.
- [ ] From Workout done, Back to the workout returns to the same exercise with all logged sets kept, and the workout can be continued and finished again.
- [ ] No white bar shows on a phone in full-screen view.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-52.1 `skill:3d-player` Play, pause, repeat, drag to turn 360, with the still image, loading message and try-again message
- [ ] GYM-52.2 `skill:expo-app` Workout strip with the count only, Previous and Next in a circle, Finish to the workout summary and stats, and Back to the workout from the summary
- [ ] GYM-52.3 `skill:expo-app` Previous and Next change the whole Exercise page to the new exercise and keep the camera angle, speed and play state
- [ ] GYM-52.4 `skill:expo-app` Black page to the edges in phone full-screen view, on iPhone and Android
- [ ] GYM-52.5 `skill:qa` Follow-up validation: test every item above on a small phone, a large phone, tablet and web, including a slow connection and no connection

## GYM-55 Sets and reps tailored to each exercise in the workout
**Layer:** 2 (Train and track)
**Skills:** `skill:expo-app`, `skill:postgres`, `skill:offline-sync`, `skill:qa`
**Storyboard step:** 5 to 7
**Build**
- Asked for by Ryan on 2026-12-01: sets and reps are tailored to each exercise in the workout, and when the user switches between exercises the sets and reps change. Builds on GYM-08 (logging), GYM-51 (the numbers set on Your workout) and GYM-52 (Previous and Next). Mockup board: "Exercise page".
- Every exercise in today's workout has its own sets, reps and weight, its own last-time numbers, its own rest timer, its own "Your last note" and its own "Note for next time". None of these are shared between exercises.
- Switching exercise changes the whole Sets and reps section to that exercise. The three ways to switch are Next, Previous, and tapping an exercise in the Picked for today strip. The section shows the exercise's name so it is clear whose numbers they are.
- Where the numbers come from, in this order: what the user set for that exercise on Your workout (GYM-51); otherwise the numbers from the last time they did that exercise; otherwise a starting suggestion from the workout focus (for example muscle size: 3 sets of 8 to 12).
- Tap a set to change it: every set row is a box the user can tap, including sets already checked off, so they can go back and change the weight or reps. Tapping a set opens it with a big minus and plus for weight (by 5 lb) and reps (by 1) and a Set done button. No set is open until the user taps one. Only one set is open at a time; tapping another set, tapping the open set's title, or pressing Set done closes it and keeps the numbers.
- Nothing is lost when switching: sets already checked off, numbers changed and notes typed stay with their exercise, and are there when the user comes back to it, including after going to Workout done and back (GYM-52).
- The button at the bottom of the section names the next exercise ("Next: Dumbbell floor fly"). On the last exercise it says Finish and opens the workout summary and stats.
- The workout summary adds up what was logged for each exercise separately.
**Acceptance**
- [ ] Each exercise in a workout shows its own number of sets, reps, weight, last-time numbers and notes.
- [ ] Next, Previous and tapping an exercise in Picked for today each change the Sets and reps section to that exercise.
- [ ] Numbers set on Your workout show on the Exercise page for the right exercise.
- [ ] After logging two sets on one exercise, switching away and back shows those two sets still checked with the same numbers.
- [ ] No set is open when the Exercise page opens; tapping any set, done or not, opens its minus and plus, only one is open at a time, and changed numbers show on the closed row.
- [ ] The bottom button names the next exercise, and on the last exercise it finishes the workout.
- [ ] Logged sets are kept with no reception and after closing and reopening the app.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-55.1 `skill:expo-app` Sets and reps section that belongs to the exercise on screen and changes with Next, Previous and a tap in Picked for today; every set opens its minus and plus on tap, none open at first, one open at a time
- [ ] GYM-55.2 `skill:expo-app` Starting numbers per exercise from Your workout, then last time, then the workout focus; bottom button that names the next exercise or finishes
- [ ] GYM-55.3 `skill:postgres` Store planned and logged sets, rest and notes per exercise per workout, and a query for last-time numbers per exercise
- [ ] GYM-55.4 `skill:offline-sync` Keep each exercise's in-progress sets and notes on the device while switching, offline and across a restart
- [ ] GYM-55.5 `skill:qa` Follow-up validation: a four-exercise workout with different sets for each; switch every way, log on each, leave and come back, go offline, restart, and confirm every number stays with its exercise and the summary matches

## GYM-61 Live stats for the current exercise, with the time slider
**Layer:** 2 (Train and track)
**Skills:** `skill:charts`, `skill:postgres`, `skill:expo-app`, `skill:offline-sync`, `skill:qa`
**Storyboard step:** 5 to 8
**Build**
- Asked for by Ryan on 2026-12-01: make sure the stats are live and working correctly. When I do a current workout, they show the progress of where I am compared to the rest of the weeks I have been doing it. Builds on GYM-33 (Your stats card). Mockup board: "Exercise page", section "Your stats".
- Exercise focused: on the Exercise page the stats are for the exercise on screen only. They change when the user switches exercise with Next, Previous or a tap on a tile.
- Live: the stats include the workout in progress. As soon as a set is checked off, the numbers and the chart update. A line at the top says in plain words where today stands, for example "Today you are 10 lb above where this range started."
- Time range slider, the same eleven stops everywhere (changed 2026-12-02, see GYM-65): 1 day, 7 days, 30 days, 90 days, 180 days, 275 days, 1 year, 2 years, 3 years, 4 years and 5 years. The user slides it or taps a range. It opens on 90 days.
- What shows for the chosen range: the best set, the estimated one-rep max, the number of sessions, and a bar chart of the top set in each part of the range (each set for 1 day; days, weeks, months, quarters or years for longer ranges). Today's bar is orange.
- Not enough history: a new exercise shows today's sets and says "Do this exercise again to see your progress" instead of an empty chart.
- After the workout: the same per-exercise stats show on the Workout done screen for each exercise in the workout.
- Works offline: sets logged with no reception still update the stats on the device, and match the server after syncing.
**Acceptance**
- [ ] Checking off a set updates the best set, one-rep max, sessions and chart without leaving the page.
- [ ] Switching exercise changes the stats to that exercise.
- [ ] All eleven ranges work by sliding and by tapping, and the chart and numbers match the logged sets for that range.
- [ ] The comparison line is correct against the first part of the chosen range.
- [ ] The Workout done screen shows the same numbers for each exercise as its Exercise page did.
- [ ] A hand check of 20 logged workouts matches the stats exactly, including sets logged offline.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-61.1 `skill:postgres` Per-exercise stats query for any of the eleven ranges: best set, estimated one-rep max, sessions and the top set per part of the range, including the workout in progress
- [ ] GYM-61.2 `skill:charts` Bar chart with today's bar highlighted and labels that fit each range, plus the not-enough-history state
- [ ] GYM-61.3 `skill:expo-app` Your stats section with the comparison line, the time slider (slide or tap) and the three numbers, changing with the exercise and updating as sets are logged
- [ ] GYM-61.4 `skill:expo-app` The same per-exercise stats on the Workout done screen
- [ ] GYM-61.5 `skill:offline-sync` Stats computed on the device from local sets when offline, matching the server after sync
- [ ] GYM-61.6 `skill:qa` Follow-up validation: log a workout across the four demo exercises, check every range against hand-calculated numbers, switch exercises, go offline, finish the workout and compare with the Workout done screen

## GYM-65 Stats page: total workout or one exercise from a drop-down, with the time slider
**Layer:** 2 (Train and track)
**Skills:** `skill:charts`, `skill:postgres`, `skill:expo-app`, `skill:design`, `skill:qa`
**Storyboard step:** 8 (Stats)
**Build**
- Asked for by Ryan on 2026-12-02. This changes the top of the Stats page from GYM-10 and GYM-33; where they differ, this ticket is the newer decision. Mockup board: "8, Stats".
- Total workout first: the Stats page opens on the total workout, for today. It shows the whole workout added together: weight moved, workouts, sets done and time training, a chart, and a table of the exercises chosen for today with sets, top set and how each compares with last time.
- A drop-down, not a scrolling row: the row of exercise chips that scrolled sideways is removed. A drop-down labelled "Show stats for" lists "Total workout" first and then each exercise chosen for today's workout. Picking one changes every number, chart and table on the page to that choice.
- One exercise: shows top weight, change in the range, sessions and estimated one-rep max, a chart of the top weight over the range, and the sets done today against last time.
- The time range is the slider, the same one everywhere: the Week, Month, Quarter and Year buttons are removed. The slider has eleven stops: 1 day, 7 days, 30 days, 90 days, 180 days, 275 days, 1 year, 2 years, 3 years, 4 years and 5 years. The user slides it or taps a stop. On the Stats page it opens on 1 day (today).
- The same eleven stops are used on the Exercise page stats (GYM-61) and the leaderboard (GYM-21), so the three sliders match. This adds 3 years and 4 years and removes "All time".
- The Overall weight score card no longer has its own slider. It follows the slider at the top.
- The choice in the drop-down and the stop on the slider are remembered while the app is open.
- Later, the drop-down can also list past workouts and any exercise in the library; for now it is the total workout and today's exercises.
**Acceptance**
- [ ] The Stats page opens on Total workout for today.
- [ ] The drop-down lists Total workout and each exercise chosen for today, and there is no sideways-scrolling row of exercises.
- [ ] Picking Total workout or an exercise changes every number, chart and table to match.
- [ ] The slider has exactly the eleven stops above, works by sliding and by tapping, and every number matches the logged data for that range.
- [ ] The sliders on the Stats page, the Exercise page and the leaderboard have the same eleven stops.
- [ ] Total workout numbers equal the sum of the exercises for the same range.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-65.1 `skill:design` Update the Stats mockups and storyboard notes: drop-down, slider, total workout first, at all three sizes
- [ ] GYM-65.2 `skill:postgres` Total-workout stats query (weight moved, workouts, sets, time, per-part chart) for any of the eleven ranges, matching the per-exercise query in GYM-61
- [ ] GYM-65.3 `skill:expo-app` "Show stats for" drop-down and the shared time slider at the top of the Stats page, driving every card on the page
- [ ] GYM-65.4 `skill:charts` Charts for total workout and for one exercise at each of the eleven ranges, with labels that fit
- [ ] GYM-65.5 `skill:expo-app` Use the same eleven-stop slider on the Exercise page stats and the leaderboard
- [ ] GYM-65.6 `skill:qa` Follow-up validation: check Total workout and each exercise at all eleven ranges against hand-calculated numbers, and that the three sliders match, on phone, tablet and web

## GYM-72 Workout screen: a big floating "Finish workout" button that is always ready
**Layer:** 2 (Train and track)
**Skills:** `skill:expo-app`, `skill:qa`
**Storyboard step:** 5 Workout
**Build**
- Changed by Ryan later on 2026-12-02 (GYM-76): the Workout done screen is merged into Stats (step 6). Where this ticket says Workout done or workout summary, read Stats for that workout.
- Asked for by Ryan on 2026-12-02: on the Workout screen he wants a big Finish workout button right above the bottom bar (Home, Social, Workout, Leaderboard, Coach) that always stays there, floating and ready to press, because he may finish a workout early and wants a quick way to end it. Mockup board: "5 Workout".
- A large "Finish workout" button floats just above the bottom bar on the Workout screen. It stays in the same place while the page scrolls and on every exercise of the workout, so it never has to be looked for.
- One tap ends the workout and opens the workout summary and stats. There is no extra "are you sure" step, because the summary already has the way back to continue the workout (the earlier ticket for the Workout done screen), and that covers an accidental tap.
- Ending early is allowed at any point: sets that were logged are saved, sets that were not done are left out, and the summary and stats count only what was done.
- On tablet and web the same button floats at the bottom right of the page.
- The button never covers the last thing on the page: the page has enough space at the bottom to scroll everything clear of it.
- The existing Finish in the workout strip and at the end of the last exercise stay.
**Acceptance**
- [ ] The Finish workout button is visible on the Workout screen at all times, above the bottom bar, at every scroll position and on every exercise.
- [ ] One tap opens the workout summary.
- [ ] Finishing early saves what was logged and counts only that in the summary and stats.
- [ ] From the summary the user can go back and continue the same workout.
- [ ] Nothing on the page is hidden behind the button when scrolled to the end.
- [ ] It works on phone, tablet and web.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-72.1 `skill:expo-app` Floating Finish workout button on the Workout screen, pinned above the bottom bar on phone and bottom right on tablet and web, with bottom space so nothing is covered
- [ ] GYM-72.2 `skill:expo-app` Finishing early: save logged sets, leave out the rest, open the summary, and allow going back to continue
- [ ] GYM-72.3 `skill:qa` Follow-up validation: on phone, tablet and web, check the button is always visible while scrolling and on every exercise, finish a workout early, check the summary counts only what was done, and go back and continue

## GYM-73 Workout done: a floating Done button that opens the Leaderboard
**Layer:** 2 (Train and track)
**Skills:** `skill:expo-app`, `skill:qa`
**Storyboard step:** 6 Stats for that workout (was Workout done), leading to 7 Leaderboard
**Build**
- Changed by Ryan later on 2026-12-02 (GYM-76): the Workout done screen is merged into Stats (step 6). Where this ticket says Workout done or workout summary, read Stats for that workout.
- Asked for by Ryan on 2026-12-02 while reviewing the Workout done screen on his phone: after pressing Done he should be brought to the Leaderboard to review and compare, and the button should float like Finish workout does (GYM-72). Mockup board: "Workout done: the summary after Finish".
- Done on the Workout done screen opens the Leaderboard (step 7). It is the same Leaderboard already built (GYM-21, GYM-67, GYM-68), with nothing added to it for this. It used to go to Home.
- The button reads "Done: see how you compare", with a short line under it saying it opens the Leaderboard.
- The button floats just above the bottom bar and stays there while the page scrolls, the same way as Finish workout on the Workout screen. On tablet and web it floats at the bottom right.
- The page itself ends with Back to the workout, Save as a workout and See all your stats. Nothing on the page is hidden behind the floating button when scrolled to the end.
- The note and the share switch on the page are saved before leaving for the Leaderboard.
**Acceptance**
- [ ] Done is visible on the Workout done screen at all times, above the bottom bar, at every scroll position.
- [ ] One tap on Done opens the Leaderboard, not Home.
- [ ] The note and the share choice are saved when Done is pressed.
- [ ] Back to the workout, Save as a workout and See all your stats still work and are not covered.
- [ ] It works on phone, tablet and web.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-73.1 `skill:expo-app` Floating "Done: see how you compare" button on Workout done, pinned above the bottom bar on phone and bottom right on tablet and web, that saves the note and share choice and opens the Leaderboard
- [ ] GYM-73.2 `skill:qa` Follow-up validation: on phone, tablet and web, finish a workout, check Done stays visible while scrolling, press it, and check the Leaderboard opens and the note and share choice were saved

## GYM-76 Workout done is merged into Stats (6): Finish lands on Stats
**Layer:** 2 (Train and track)
**Skills:** `skill:expo-app`, `skill:qa`
**Storyboard step:** 6 Stats for that workout (after 5 Workout, leading to 7 Leaderboard)
**Build**
- Asked for by Ryan on 2026-12-02: he asked what the difference was between "Stats for that workout" and "Workout done" because they look the same, then chose to keep number 6 and merge Workout done into it. There is no separate Workout done screen any more. This changes GYM-72 (Finish workout) and GYM-73 (floating Done), which were written for the Workout done screen, and the earlier Workout done ticket. Mockup board: "6 Stats for that workout".
- Every Finish on the Workout screen (the floating Finish workout button, the one in the workout strip, and the one after the last exercise) opens Stats, showing the workout just finished.
- When Stats is opened from Finish, it also shows a "Finish up this workout" card with: a note about the workout, the Share to friends' activity switch (off unless turned on), Back to the workout, and Save as a workout.
- When Stats is opened from Finish, the "Done: see how you compare" button floats above the bottom bar (bottom right on tablet and web) and opens the Leaderboard (GYM-73). The note and share choice are saved when Done is pressed.
- When Stats is opened any other way (the menu, Home), the finish-up card and the floating Done are not shown. (The mockup always shows them, because it cannot tell how the screen was opened.)
- The four summary tiles and the "What you did" list from Workout done are dropped: Stats already shows those numbers for the total workout and for each exercise through its drop-down.
- Back to the workout returns to the same workout with nothing lost, as before.
**Acceptance**
- [ ] No separate Workout done screen exists; every Finish opens Stats for the workout just done.
- [ ] Opened from Finish, Stats shows the finish-up card and the floating Done; opened from the menu or Home, it shows neither.
- [ ] The note and share choice are saved when Done is pressed, and Done opens the Leaderboard.
- [ ] Back to the workout continues the same workout, and Save as a workout still works.
- [ ] Nothing on the page is hidden behind the floating Done when scrolled to the end.
- [ ] It works on phone, tablet and web.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-76.1 `skill:expo-app` Remove the Workout done screen and point every Finish at Stats for the workout just done
- [ ] GYM-76.2 `skill:expo-app` Finish-up card (note, share, Back to the workout, Save as a workout) and the floating Done on Stats, shown only when arriving from Finish
- [ ] GYM-76.3 `skill:qa` Follow-up validation: on phone, tablet and web, finish a workout from each Finish button, check Stats opens with the card and floating Done, check they are absent when Stats is opened from the menu, and check the note and share choice are saved

## GYM-83 Picks and numbers are remembered, back button says Exercises, every muscle group lists its exercises
**Layer:** 2 (Train and track)
**Skills:** `skill:expo-app`, `skill:postgres`, `skill:qa`
**Storyboard step:** 4 Pick exercises and 5 Workout
**Build**
- Asked for by Ryan on 2026-12-02 by voice while walking through the mockup. Three things: on the Workout screen he pressed Change by the working muscles and the app did not remember which exercises he had picked or how many reps he had set; the back button on the Workout screen says "Today" and should say "Exercises"; and picking Legs and Glutes showed no exercises in the mockup, which is fine for now but must work when the app goes live. Mockup boards: "4 Pick exercises" and "5 Workout".
- Remembered picks: the exercises picked for today, and the sets, reps and weight set for each, are kept when the user leaves Pick exercises and comes back by any route: Change on the Workout screen, the back button, "Add more exercises", the bottom bar, or closing and reopening the app the same day.
- Change on the Workout screen still opens the muscle group step. Changing muscle groups keeps the exercises already picked and their numbers. An exercise is only removed when the user unpicks it.
- The picks and numbers are saved to the user's account as they are made, so they also survive a lost connection or a second device. They start fresh the next day, as today's picks already do (GYM-44).
- The Workout screen shows the exercises the user actually picked, in the order picked, with the sets, reps and weight they set. (In the mockup the Workout screen still shows four fixed sample exercises.)
- The back button in the top left of the Workout screen reads "Exercises" and returns to Pick exercises.
- Every muscle group lists its exercises: when the user picks any muscle groups (Legs, Glutes, Core and the rest, not only Chest, Back, Shoulders and Arms), Pick exercises lists the exercises for every group picked. The mockup has sample exercises for four groups only. A picked group with no exercises in the library shows a clear message and is reported as a bug.
**Acceptance**
- [ ] Picked exercises and their sets, reps and weight are still there after pressing Change, the back button, Add more exercises, the bottom bar, and after reopening the app the same day.
- [ ] Changing muscle groups does not remove picked exercises or reset their numbers.
- [ ] The Workout screen shows the picked exercises with the numbers the user set.
- [ ] The Workout back button reads "Exercises".
- [ ] Every muscle group in the library lists exercises on Pick exercises; none shows an empty list.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-83.1 `skill:postgres` Save today's picked exercises and their sets, reps and weight to the account as they change
- [ ] GYM-83.2 `skill:expo-app` Restore picks and numbers on every route back to Pick exercises, keep them when muscle groups change, and show them on the Workout screen
- [ ] GYM-83.3 `skill:expo-app` Workout back button reads "Exercises"
- [ ] GYM-83.4 `skill:expo-app` Pick exercises lists the exercises for every muscle group picked, with a clear message if a group has none
- [ ] GYM-83.5 `skill:qa` Follow-up validation: pick exercises and change their numbers, leave by each route and come back, and confirm nothing is lost; pick every muscle group one at a time and confirm each lists exercises; check the back button label

## GYM-84 Your stats chart: bars for pounds with a line for reps on top
**Layer:** 2 (Train and track)
**Skills:** `skill:charts`, `skill:expo-app`, `skill:qa`
**Storyboard step:** 5 Workout (Your stats)
**Build**
- Asked for by Ryan on 2026-12-02 by voice while looking at Your stats on the Workout screen: the chart shows pounds but not the number of reps. He wants a bar graph for the pounds, as it is now, and the reps as a line graph on top of the bars. It builds on GYM-61 (live stats with the time slider). Mockup board: "5 Workout".
- The Your stats chart for each exercise shows two things at once: a bar per point for pounds (the top set), with the number above the bar, and a line across the same points for reps, with a dot and the rep count at each point.
- The reps line is a different colour from the bars (teal against the orange and grey bars) and sits in its own band above the tallest bar, so rep numbers and pound numbers never overlap. A legend under the chart says "Pounds (bars)" and "Reps (line)".
- The reps line uses its own scale, from the lowest to the highest rep count shown, so a change of one or two reps is visible.
- It follows the time slider: on 1 day there is one bar and one point per set done today; on longer ranges there is one per part of the range, showing the top set there.
- It updates as sets are checked off, the same as the bars do: today's bar and today's reps point move together.
- The reps count for a point is the reps of the set whose pounds the bar shows, so bar and point always describe the same set.
- Screen readers get the same information as text: each point is read as pounds and reps together.
**Acceptance**
- [ ] Every point on the chart shows a pounds bar and a reps point, joined by a line.
- [ ] Rep numbers and pound numbers do not overlap at any range or screen size.
- [ ] The legend names both series.
- [ ] Moving the time slider redraws both the bars and the line for that range.
- [ ] Checking off a set updates today's bar and today's reps point at once.
- [ ] Each bar's reps match the set the bar shows, checked against logged sets.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-84.1 `skill:charts` Combined chart: pounds bars with a reps line on its own scale in a band above the bars, legend, and text for screen readers
- [ ] GYM-84.2 `skill:expo-app` Feed the chart pounds and reps for the same set at every range, and update both as sets are checked off
- [ ] GYM-84.3 `skill:qa` Follow-up validation: on phone, tablet and web, check the bars and the line against logged sets at 1 day, 30 days and 1 year, check nothing overlaps, and check both move when a set is checked off

## GYM-85 Workout screen: rest timer and per-exercise notes removed
**Layer:** 2 (Train and track)
**Skills:** `skill:expo-app`, `skill:postgres`, `skill:qa`
**Storyboard step:** 5 Workout
**Build**
- Asked for by Ryan on 2026-12-02 while looking at Log sets on the Workout screen: remove the rest timer and the "Go up 5 lb next time" note box. Asked about the related leftovers, he chose to remove both of those too. Mockup board: "5 Workout".
- Removed from the Workout screen: the Rest timer row under the sets, and the "Note for next time" box under it.
- Removed with it: the "Your last note" line near the top of the Workout screen, since nothing writes a per-exercise note any more.
- Removed from the workout-in-progress bar (shown on Home and other screens while a workout is running): the rest time. The bar still names the workout and the current set and still has Resume.
- After the last set of an exercise, the page goes straight to the "Next" exercise button.
- The app does not build a rest timer, and does not store or show per-exercise "note for next time" text. A scan of the tickets on 2026-12-02 found one earlier ticket that mentions a rest timer or a note for next time: GYM-55 (sets and reps tailored to each exercise). Where it or any other ticket mentions either, this ticket wins.
- Not affected: the note about the whole workout on Stats after Finish (GYM-76), and the AI coach's critique and next-workout proposal (GYM-78), which is now where "go up next time" advice comes from.
- The sample "rest timer sound" ticket text in the Developer panel mockup is only example chat text and can be swapped for any other example.
**Acceptance**
- [ ] The Workout screen has no rest timer and no per-exercise note box.
- [ ] No "Your last note" line appears on the Workout screen.
- [ ] The workout-in-progress bar shows no rest time.
- [ ] No table or field stores a per-exercise note for next time; existing designs for one are dropped.
- [ ] The whole-workout note on Stats and the AI coach proposal still work.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-85.1 `skill:expo-app` Leave the rest timer, the per-exercise note box and the "Your last note" line out of the Workout screen, and the rest time out of the workout-in-progress bar
- [ ] GYM-85.2 `skill:postgres` Drop the per-exercise note and rest timer fields from the data model, keeping the whole-workout note
- [ ] GYM-85.3 `skill:qa` Follow-up validation: on phone, tablet and web, run a workout and confirm there is no rest timer, no per-exercise note and no last-note line, the in-progress bar shows no rest time, and the whole-workout note and the AI coach proposal still work

## GYM-88 Workout: every set starts unchecked when you first start
**Layer:** 2 (Train and track)
**Skills:** `skill:expo-app`, `skill:qa`
**Storyboard step:** 5 Workout
**Build**
- Asked for by Ryan on 2026-12-03, looking at the Sets and reps card on the Workout screen: these buttons should be unchecked as you are first starting out. The mockup showed sets 1 and 2 already checked. Mockup board: "5 Workout".
- When a workout starts, no set is checked on any exercise. A set is checked only when the user checks it off.
- The first set of each exercise is marked "up next". After a set is checked, the next unchecked set is marked "up next".
- Weights and reps are still filled in from last time, and each row still shows "Last time".
- The stats line for the exercise says no sets are done yet until the first set is checked.
- Coming back to a workout in progress keeps the sets the user already checked (GYM-83). Only a new workout starts with everything unchecked.
**Function review** (checked before release, per GYM-80)
- Start a new workout: zero sets checked on every exercise, set 1 up next.
- Check a set: only that set is checked, and "up next" moves to the next unchecked set.
- Leave and resume the same workout: checked sets are still checked.
- Finish, then start another workout: everything is unchecked again.
**Acceptance**
- [ ] A new workout opens with no set checked on any exercise, on phone, tablet and web.
- [ ] Set 1 is marked up next at the start, and the mark follows the next unchecked set.
- [ ] Last time values are still shown and filled in.
- [ ] Resuming a workout in progress keeps its checked sets.
- [ ] Nothing in this ticket ships to production until GYM-88.2 has passed.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-88.1 `skill:expo-app` Start every new workout with all sets unchecked and set 1 up next, keeping last time values and resume behavior
- [ ] GYM-88.2 `skill:qa` Follow-up validation: on phone, tablet and web, start a new workout and confirm no set is checked, check sets and confirm up next moves, resume and confirm checks are kept, then start another workout and confirm all are unchecked again

## GYM-89 Standard sets and reps (gear on "Your workout"), up to 10 sets, and per-set weights remembered
**Layer:** 2 (Train and track)
**Skills:** `skill:design`, `skill:expo-app`, `skill:postgres`, `skill:offline-sync`, `skill:qa`
**Storyboard step:** 4 Pick exercises ("Your workout" step) and 5 Workout
**Build**
- Asked for by Ryan on 2026-12-03 in four messages. (1) A settings gear in the right corner of "Your workout" to set the user's standard sets and reps, plus a setting to save the sets, reps and weights used the previous time; a first-time user might want the standard to be 10 sets and 12 reps. (2) Both options can be checked: the standard is for an exercise never done before, and if there is data from last time, that is used. (3) He selected 10 sets and the Workout screen showed only 5; selecting 10 must show all 10 and not cut them off. (4) It must remember the pounds used per set the previous round (for example 40, 45, 50, 50, 50), and another exercise may be different (for example 10, 15, 20, 25, 25, 25). Mockup boards: "4 Pick exercises" and "5 Workout".
- Gear: an orange gear button at the right of the "Your workout" heading opens a "Standard sets and reps" panel. Done closes it.
- Two check boxes, both on by default, and both can be on together:
  - "Use what I did last time": an exercise done before starts with the sets, reps and weight from the previous time. When on, it wins over the standard.
  - "Use my standard": an exercise never done before starts at the standard sets and reps. If "last time" is off, every exercise starts at the standard.
- With only "last time" on, an exercise never done before starts empty and the user fills it in.
- The two cannot both be off. Trying to turn the last one off keeps it on and says why.
- Standard sets and standard reps each have minus and plus. Starting standard: 10 sets and 12 reps. Limits: 1 to 10 sets, 1 to 30 reps.
- "Set today's exercises to my standard" sets sets and reps on every exercise in today's workout in one tap. Weights do not change.
- The choices and the standard are saved per user and are the same on every device.
- Workout screen: the number of sets shown for each exercise is the number picked on "Your workout". Up to 10 sets per exercise (was 8). No set is cut off or hidden.
- Per-set memory: every set of every exercise remembers its own weight and reps from the previous time that exercise was done, and each exercise has its own pattern.
- When more sets are picked than last time, the extra sets start like the last set from last time.
- Replaced by GYM-90: "Your workout" no longer has one reps box per exercise. Every set is edited on its own.
- Replaced by GYM-90: "Your workout" no longer has one weight box per exercise. Every set is edited on its own.
- When a workout is finished, each set's weight and reps are saved as that exercise's "last time".
- No set starts checked (GYM-88).
**Function review** (each is checked before release, per GYM-80)
- Gear opens and closes the panel on phone, tablet and web.
- Each of the three check box combinations gives the starting numbers its line says, for an exercise with history and for one without.
- Both check boxes cannot be off at once.
- Standard minus and plus stay inside 1 to 10 sets and 1 to 30 reps, and the values are saved.
- "Set today's exercises to my standard" changes sets and reps on every exercise and leaves weights alone.
- Picking N sets shows exactly N sets on the Workout screen, for N from 1 to 10.
- Per-set weights and reps from the previous time load per exercise, and extra sets copy the last set.
- Replaced by GYM-90: per-set editing on "Your workout" is checked there.
- Finishing a workout saves each set as "last time" for the next workout, also when done offline and synced later.
**Acceptance**
- [ ] The gear is at the right of "Your workout" and opens the panel on phone, tablet and web.
- [ ] Both options can be on together: history wins when it exists, the standard is used when it does not.
- [ ] Picking 10 sets shows 10 sets on the Workout screen with none cut off.
- [ ] Two exercises with different per-set weights last time each load their own weights.
- [ ] After finishing a workout, the next workout shows those per-set weights and reps as last time.
- [ ] Nothing in this ticket ships to production until GYM-89.6 has passed.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-89.1 `skill:design` Gear button and "Standard sets and reps" panel on all three sizes, and the Workout screen with 10 sets
- [ ] GYM-89.2 `skill:expo-app` Panel logic: two check boxes, standard minus and plus, set today's exercises to my standard
- [ ] GYM-89.3 `skill:expo-app` Workout screen uses the picked number of sets (up to 10) and the per-set starting rules for weight and reps
- [ ] GYM-89.4 `skill:postgres` Store the user's standard and the two choices, and per-set weight and reps for each exercise from the last workout
- [ ] GYM-89.5 `skill:offline-sync` Save per-set results and the standard offline and sync them later
- [ ] GYM-89.6 `skill:qa` Follow-up validation: on phone, tablet and web, check every line of the function review, including 10 sets showing in full and per-set weights loading for two different exercises

## GYM-90 Edit every set on "Your workout", and the same standard settings gear on the Workout screen
**Layer:** 2 (Train and track)
**Skills:** `skill:design`, `skill:expo-app`, `skill:qa`
**Storyboard step:** 4 Pick exercises ("Your workout" step) and 5 Workout
**Build**
- Asked for by Ryan on 2026-12-03: both screens should have the same settings. Once the number of sets is set, he can go in and edit all the sets. On "Your workout" the sets should be shown expanded like on the Workout screen, and collapse when he clicks on the next exercise so it does not take up the whole screen. On the Workout screen, the "Muscle size" button on the Sets and reps card becomes the gear, and it opens the same settings as the previous screen. Mockup boards: "4 Pick exercises" and "5 Workout".
- This replaces part of GYM-89: the single Reps and Weight boxes per exercise on "Your workout" are removed, and so are the two GYM-89 rules about a reps or weight change on that step applying to all sets.
- "Your workout": each exercise is a card. One card is open at a time. The first card starts open. Opening another card closes the open one and keeps its numbers.
- A closed card shows a one-line summary of its sets, for example "5 sets: 40 x 10, 45 x 8, 50 x 8, 50 x 6, 50 x 6".
- An open card shows minus and plus for the number of sets (1 to 10) and one row per set with its weight, reps and "Last time".
- Tapping a set row opens its editor: weight minus and plus (5 lb at a time) and reps minus and plus (1 at a time). Only one set editor is open at a time.
- A set added with plus starts like the set before it. A set removed with minus and added back keeps the numbers it had.
- The Workout screen shows exactly the sets set up on "Your workout": the same count, and the same weight and reps for every set.
- Workout screen: the "Muscle size" label on the Sets and reps card is replaced by the gear. It opens the same "Standard sets and reps" panel as GYM-89, with the same saved values. A change on either screen shows on the other.
- On the Workout screen, "Set today's exercises to my standard" changes the number of sets and the reps of sets not yet checked off. Checked sets and all weights are left alone.
**Function review** (each is checked before release, per GYM-80)
- Open and close exercise cards: only one open, numbers kept.
- Summary line always matches the sets inside the card.
- Sets minus and plus stay inside 1 to 10 and add or remove rows.
- Set editor changes weight and reps for that set only.
- Workout screen loads the same sets, weights and reps as "Your workout".
- Gear on the Workout screen opens the panel, and its values match the panel on "Your workout" in both directions.
- "Set today's exercises to my standard" on the Workout screen never changes a checked set.
**Acceptance**
- [ ] On "Your workout", every set of every picked exercise can be seen and edited, with one exercise open at a time.
- [ ] 10 sets with two edited sets on "Your workout" appear identical on the Workout screen.
- [ ] The gear replaces "Muscle size" on the Sets and reps card and opens the shared settings.
- [ ] All of the above hold on phone, tablet and web.
- [ ] Nothing in this ticket ships to production until GYM-90.4 has passed.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-90.1 `skill:design` Exercise cards with the per-set list and set editor on "Your workout", and the gear on the Sets and reps card, on all three sizes
- [ ] GYM-90.2 `skill:expo-app` Per-set editor on "Your workout": open one card at a time, summary line, sets minus and plus, set editor, and passing the exact sets to the Workout screen
- [ ] GYM-90.3 `skill:expo-app` Gear on the Workout screen opening the shared "Standard sets and reps" panel, with checked sets protected
- [ ] GYM-90.4 `skill:qa` Follow-up validation: on phone, tablet and web, check every line of the function review

## GYM-91 Workout: add or remove a set, and a removed set comes back with its lift
**Layer:** 2 (Train and track)
**Skills:** `skill:expo-app`, `skill:qa`
**Storyboard step:** 5 Workout
**Build**
- Asked for by Ryan on 2026-12-03: when he pressed add or remove a set, nothing happened. Then: if he accidentally removes a set, it removes his previous lift. Mockup board: "5 Workout".
- The minus and plus next to the set count on the Sets and reps card add and remove sets for that exercise only. The count shows the new number at once.
- Limits: at least 1 set and at most 10 sets per exercise (was 8, raised by GYM-89).
- A new set starts like the last set.
- Removing a set never deletes what was logged. If the removed set is added back during the same workout, it returns exactly as it was: same weight, same reps, and still checked if it was checked.
- After a remove, a short message says which set was removed and that plus brings it back exactly as it was. After a set comes back, a message says so.
- A removed set does not count in today's stats while it is removed.
**Function review** (each is checked before release, per GYM-80)
- Plus adds one set up to 10, minus removes one down to 1.
- Remove then add back: weight, reps and check mark are unchanged.
- Stats count only the sets currently shown.
- Changes apply to the current exercise only.
**Acceptance**
- [ ] Plus and minus change the number of sets on phone, tablet and web.
- [ ] A checked set that is removed and added back is still checked with the same weight and reps.
- [ ] The set count never goes below 1 or above 10.
- [ ] Nothing in this ticket ships to production until GYM-91.2 has passed.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-91.1 `skill:expo-app` Add and remove sets on the Workout screen, keeping a removed set's logged lift so it returns exactly as it was
- [ ] GYM-91.2 `skill:qa` Follow-up validation: on phone, tablet and web, add up to 10 sets, remove down to 1, remove and bring back a checked set, and confirm stats and the other exercises are right

## GYM-92 Home with a workout in progress: Resume, Stop workout, groups already selected
**Layer:** 2 (Train and track)
**Skills:** `skill:design`, `skill:expo-app`, `skill:offline-sync`, `skill:qa`
**Storyboard step:** 3 Home
**Build**
- Asked for by Ryan on 2026-12-03: when he logs back into the app and a workout is in progress, Home needs a button that says Stop workout, and after that it should show the Start workout button. The muscle groups should already be selected, because he selected them for the current workout. He then added: the Resume button at the top and Stop workout are all Home needs, so the Resume bar at the bottom of Home is not needed; it is still needed on the following pages because the workout is still going. And if he presses "Next: pick your exercises", it should pop up asking whether to resume the workout or stop it. Mockup board: "3 Home".
- When a workout is in progress, the card at the top of Home says "Workout in progress" and has two buttons: Resume workout and Stop workout. It does not show Start workout.
- Home does not show the "Workout in progress, Resume" bar at the bottom. Every other screen keeps that bar while a workout is in progress.
- When Home opens with a workout in progress, the muscle groups of that workout are already selected, and the bar with "Next: pick your exercises" is showing.
- Stop workout ends the workout. The card turns back into today's plan with Start workout, the sets already checked off are saved to stats, and a message says the workout was stopped. After a stop, no screen shows the Resume bar.
- After stopping, the muscle groups stay selected on Home until the user leaves it. Opening Home later with no workout in progress starts with nothing selected.
- Pressing "Next: pick your exercises" with a workout in progress does not open Pick exercises. It asks: "You have a workout in progress. Do you want to resume your workout, or stop it and pick new exercises?" with three choices: Resume my workout (opens the Workout screen), Stop it and pick new exercises (stops the workout and opens Pick exercises with the selected groups), and Cancel (closes the question, nothing changes).
- With no workout in progress, Next opens Pick exercises directly (GYM-86).
- Start workout, on Home or on "Your workout", starts a workout in progress.
- A workout in progress survives closing the app and logging back in, on any of the user's devices.
**Function review** (each is checked before release, per GYM-80)
- Log out and back in with a workout in progress: Home shows Resume workout and Stop workout, and the right groups are selected.
- Resume workout opens the Workout screen where the user left off, with checked sets kept (GYM-88).
- Stop workout: checked sets are saved, the card shows Start workout, and no screen shows the Resume bar.
- Home never shows the bottom Resume bar; the other screens do while a workout is in progress.
- Next with a workout in progress shows the question, and each of the three choices does what it says.
- Next with no workout in progress opens Pick exercises directly.
**Acceptance**
- [ ] With a workout in progress, Home shows Resume workout and Stop workout in the top card and no bottom Resume bar.
- [ ] The current workout's muscle groups are already selected when Home opens.
- [ ] After Stop workout, Start workout is shown and the checked sets are in stats.
- [ ] Next asks resume or stop when a workout is in progress, and never loses the workout without the user choosing to stop.
- [ ] All of the above hold on phone, tablet and web.
- [ ] Nothing in this ticket ships to production until GYM-92.4 has passed.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-92.1 `skill:design` Home top card in its two states, and the resume-or-stop question, on all three sizes
- [ ] GYM-92.2 `skill:expo-app` Workout in progress on Home: Resume, Stop workout, groups already selected, no bottom bar on Home, and the question on Next
- [ ] GYM-92.3 `skill:offline-sync` Keep the workout in progress across app restarts, logins and devices, and save checked sets when it is stopped
- [ ] GYM-92.4 `skill:qa` Follow-up validation: on phone, tablet and web, check every line of the function review, including logging out and back in mid-workout

## GYM-93 Test-only sign-in buttons (new session, current session), and an unfinished workout from an earlier day
**Layer:** 2 (Train and track)
**Skills:** `skill:expo-app`, `skill:auth`, `skill:devops`, `skill:qa`
**Storyboard step:** 1 Sign in and 3 Home
**Build**
- Asked for by Ryan on 2026-12-03: for testing, the sign-in screen gets a button to sign in as a new session or use the current session. A new session removes the user from the current workout, and the current session brings the user into the current workout. He also noted that a user who leaves the old session on from a previous workout without completing it would still see the selection and would need to finish that workout before starting a new one. He asked whether real users need the new session button; decision: no. Mockup boards: "1 Sign in" and "3 Home".
- Real users get no session choice. Signing in always returns the user to where they were, and an unfinished workout is resumed or closed from Home (GYM-92).
- Test builds only: the sign-in screen shows a box marked "Test only: removed before release" with two buttons.
  - "Sign in, new session (test only)": signs in with no workout in progress and no exercises or sets picked. Home shows Start workout with no muscle groups selected.
  - "Sign in, current session (test only)": signs in and keeps the workout in progress. Home shows Resume workout and Stop workout with the muscle groups selected.
- Both test buttons skip the ad and open Home.
- The test box and both buttons must not exist in a production build. This is the same rule as the ad's "Skip (test only)" button.
- Unfinished workout from an earlier day: when the workout in progress was started on an earlier day, the Home card reads "You left [day]'s workout unfinished" and says it must be closed before a new workout can start. The buttons are Resume workout and Finish it now. Finish it now saves the sets already checked off and brings back Start workout.
- The app works out the earlier-day state on its own from when the workout was started. There is no button for it.
- Pressing "Next: pick your exercises" with an earlier-day workout open asks the GYM-92 question, worded for the old workout: resume it, or finish it and pick new exercises.
**Function review** (each is checked before release, per GYM-80)
- New session test button: no workout in progress, nothing picked, nothing selected on Home.
- Current session test button: workout in progress kept, groups selected on Home.
- Production build: the test box and both buttons are absent.
- Normal sign-in with an unfinished workout: Home shows it, same as the current session button.
- Workout started on an earlier day: Home shows the earlier-day wording with the right day name.
- Finish it now: checked sets are in stats, Start workout is shown, no Resume bar on any screen.
**Acceptance**
- [ ] The two test buttons work in test builds on phone, tablet and web.
- [ ] A production build has no test box and no test buttons.
- [ ] A workout left from an earlier day shows the unfinished wording, and a new workout cannot start until it is resumed or finished.
- [ ] Nothing in this ticket ships to production until GYM-93.4 has passed.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-93.1 `skill:expo-app` Test-only box on Sign in with the two buttons, and the earlier-day wording on the Home card and on the Next question
- [ ] GYM-93.2 `skill:auth` New session and current session test sign-ins: clear or keep the workout in progress for the signed-in test user
- [ ] GYM-93.3 `skill:devops` Build flag that removes the test box and buttons from production builds, with a check that fails the release if they are present
- [ ] GYM-93.4 `skill:qa` Follow-up validation: on phone, tablet and web, check every line of the function review, including a production build without the test buttons and a workout left overnight

## GYM-94 Pro plan: 10 dollars a month or 100 a year, and exactly what Pro unlocks
**Layer:** 2 (Train and track)
**Skills:** `skill:design`, `skill:expo-app`, `skill:postgres`, `skill:auth`, `skill:qa`
**Storyboard step:** 2a Go Pro, 6 Stats, 7 Leaderboard, 9 Profile, 9a Progress photos, 10 AI coach
**Build**
- Asked for by Ryan on 2026-12-04 by voice: make the Pro subscription ten dollars. Stats and leaderboards are part of the Pro plan. Picture comparison and the profile picture are part of the Pro plan. Making a custom number extension for your username is part of the Pro plan. If someone paid for Pro and changed their ID and username, it stays, even if they go back to the Free plan. Make it a ticket so all of this can be followed up. He then chose: 10 dollars a month and 100 dollars a year; the profile picture is Pro only and goes back to the default on Free; and a returning Pro user gets their old profile picture back.
- This ticket settles the prices GYM-75 left open and the "advanced features" GYM-42 left open. Where GYM-42, GYM-75, GYM-03, GYM-11 or GYM-12 say something different about what is Free or Pro, this ticket wins.
- Prices: Monthly is 10 dollars a month. Yearly is 100 dollars a year. The Go Pro screen shows both, with Yearly marked as two months free.
- Free plan (with ads, GYM-42 and GYM-74): muscle groups, picking exercises, sets, reps and weight, every 3D model, and adding workouts.
- Pro plan, no ads, unlocks:
  - Stats (screen 6 and the stats sections elsewhere).
  - Leaderboards (screen 7 and 7a).
  - Progress photo comparison (screen 9a). Taking and keeping private photos stays as GYM-12 says; comparing them is Pro.
  - Uploading a profile picture.
  - Choosing a custom number on the end of the username (the #tag in `name#tag`).
  - The AI coach (screen 10).
- A Free user who opens a Pro feature sees a locked card that says what Pro adds, with a Go Pro button that opens the Go Pro screen. Nothing is half shown.
- After Finish workout (Ryan, 2026-12-04): a Free user sees a short summary with the number of sets done, Save as a workout and Done. The stats charts and the Leaderboard show under it as locked cards with Go Pro. A Pro user sees the full Stats page and then the Leaderboard, as GYM-76 and GYM-78 say. The detail is in docs/tickets/GYM-98/06-stats.md.
- Username number: every user gets a number assigned at first login. Choosing or changing the number needs Pro. A number chosen on Pro is kept for good: it stays when the user goes back to Free, and when they come back to Pro. This changes GYM-03 and GYM-11, where every new user picked their own number.
- Profile picture: uploading or changing it needs Pro. When a user goes back to Free, everyone sees the default picture (their initial). The uploaded picture is kept on file and is shown again as soon as they pay for Pro again; they do not upload it twice.
- Going back to Free never deletes data: logged workouts, stats history, photos and leaderboard entries are kept and come back with Pro.
**Function review** (each is checked before release, per GYM-80, and each function is tested 10 times)
- Go Pro screen shows 10 dollars monthly and 100 dollars yearly, and each plan can be bought.
- Each of the six Pro features is locked on Free and open on Pro.
- The locked card's Go Pro button opens the Go Pro screen from every Pro feature.
- Free user: number is assigned and cannot be changed. Pro user: number can be chosen if it is free for that name.
- Pro to Free: the chosen number stays, the profile picture shows the default, no data is lost.
- Free back to Pro: the old profile picture is shown again without a new upload, and stats, leaderboards and the coach open again.
- Free features (muscle groups, sets, reps, weight, 3D models, adding workouts) never show a lock.
- Finish workout on Free opens the short summary with the two locked cards; on Pro it opens the full Stats page.
**Acceptance**
- [ ] The prices are 10 dollars a month and 100 dollars a year everywhere they are shown.
- [ ] Stats, leaderboards, progress photo comparison, profile picture upload, the custom username number and the AI coach need Pro; everything in the Free list works without it.
- [ ] A username number chosen on Pro is unchanged after going back to Free.
- [ ] A profile picture shows the default on Free and returns by itself on Pro.
- [ ] All of the above hold on phone, tablet and web.
- [ ] Nothing in this ticket ships to production until GYM-94.6 has passed.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-94.1 `skill:design` Go Pro screen with the two prices and the Pro list, and the locked card for each Pro feature, on all three sizes
- [ ] GYM-94.2 `skill:postgres` Plan and entitlement tables: which plan a user is on, the six Pro features, the kept username number and the kept profile picture
- [ ] GYM-94.3 `skill:expo-app` Lock and unlock each Pro feature from the user's plan, with the locked card and its Go Pro button
- [ ] GYM-94.4 `skill:expo-app` Username number: assigned on Free, chosen on Pro, kept for good; profile picture: upload on Pro, default on Free, restored on Pro
- [ ] GYM-94.5 `skill:auth` First-login flow assigns the number for Free users in place of the number picker (changes GYM-03.6 and GYM-11.1)
- [ ] GYM-94.6 `skill:qa` Follow-up validation: on phone, tablet and web, check every line of the function review 10 times, including Pro to Free and back to Pro

## GYM-97 Sign in: every button on the screen, new accounts, the email link, and what happens when sign-in fails
**Layer:** 2 (Train and track)
**Skills:** `skill:auth`, `skill:expo-app`, `skill:qa`
**Storyboard step:** 1 Sign in
**Build**
- Asked for by Ryan on 2026-12-04: look at each and every ticket and make sure all the tickets are there, with a ticket for every button. The ticket check found that GYM-03 names the sign-in methods without saying what each button does, and that nothing covers a failed sign-in or a forgotten password. The lines below follow the newest ticket first and the mockup second. Points that neither settles are questions for Ryan in docs/reviews/open-questions-2026-12-04.md and are not built until he answers: the password rule, email confirmation, an email that is already registered, the sign-in link's expiry and where it opens, the wording of failure messages, forgotten password, and whether the first-login step comes before or after the ad.
- Two-factor sign-in is not in the first build (Ryan, 2026-12-04). This replaces the two-factor parts of GYM-03.
- Continue with Apple: signs the user in with their Apple account, on iPhone, Android and web. The app never sees the Apple password. An Apple email that already has an account is linked to that account, not made into a second one. Then the user follows the "After any successful sign-in" line below. (from GYM-03)
- Continue with Google: signs the user in with their Google account, on iPhone, Android and web, the same way as Apple and Facebook. The app never sees the Google password. A Google email that already has an account is linked to that account, not made into a second one. Then the user follows the "After any successful sign-in" line below. Google needs its own setup task, like Apple (GYM-03.2) and Facebook (GYM-03.3). (from GYM-03, where Google is named only in the OAuth lines, and from the mockup, which shows the button on all three sizes)
- Continue with Facebook: signs the user in with their Facebook account, on iPhone, Android and web. A Facebook email that already has an account is linked to that account. Then the user follows the "After any successful sign-in" line below. (from GYM-03)
- "or with email" divider: plain text between the three buttons above and the email boxes. It does nothing when pressed. (from the mockup)
- Email box: the user types the email they sign in with. The hint inside reads "you@example.com". The same box is used by Sign in, Create account and Email me a sign-in link. (from the mockup)
- Password box: the user types their password; the letters are hidden. The hint inside reads "Your password". The same box is used by Sign in and Create account. (from the mockup)
- Sign in: signs in with the typed email and password. Then the user follows the "After any successful sign-in" line below. On desktop, pressing Enter in either box does the same as pressing Sign in. (from GYM-03 and GYM-22)
- Create account: makes a new account from the email and password already typed in the two boxes on this screen. There are no other boxes and no second page of fields. A new account then goes to the first-login step. (from the mockup and GYM-03)
- Email me a sign-in link: needs the Email box filled; the Password box is not used. It emails a link to that address and shows a short message on the Sign in screen saying the link was sent. Opening the link signs the user in with no password. Then the user follows the "After any successful sign-in" line below. (from GYM-03)
- First-login step (new users only, once): the user picks a profile name. The name is 2 to 24 characters: letters, numbers, spaces and underscores. Offensive names and reserved names (admin, support, the app's name) are refused with a message. The app then assigns the number after the name, from 1 to 9999, so the name and number together belong to nobody else. The user does not choose the number here; choosing it needs Pro. Nothing about workout goal or routine is asked. No mockup board shows this step yet. (from GYM-94, GYM-11 and GYM-66)
- After any successful sign-in: a returning user on the Free plan sees the daily video ad if it has not been shown yet today, then Home. If today's ad was already shown, or the ad cannot load, the user goes straight to Home. A Pro user always goes straight to Home. Home shows things as the user left them, including an unfinished workout. (from GYM-74 and GYM-93)
- "Two-factor sign-in is available in Profile, under Privacy." sentence: removed from the Sign in screen on phone, tablet and desktop. Two-factor is not in the first build, so the screen says nothing about it and there is no code entry step at sign-in. (from GYM-66 and Ryan's decision of 2026-12-04)
- Test only box, "Sign in, new session (test only)": test builds only. Signs in with no workout in progress, skips the ad and opens Home with Start workout and nothing selected. Not present in a production build. (from GYM-93)
- Test only box, "Sign in, current session (test only)": test builds only. Signs in and keeps the workout in progress, skips the ad and opens Home with Resume workout and Stop workout. Not present in a production build. (from GYM-93)
**Function review** (each is checked before release, per GYM-80, and each function is tested 10 times)
- Continue with Apple signs in on iPhone, Android and web.
- Continue with Google signs in on iPhone, Android and web.
- Continue with Facebook signs in on iPhone, Android and web.
- Signing in with Apple, Google or Facebook using an email that already has an account opens that account; no second account is made.
- Sign in with a correct email and password works; on desktop Enter does the same.
- Create account makes a new account from the two boxes and leads to the first-login step.
- Email me a sign-in link sends the email, shows the "link sent" message, and the link signs the user in.
- First-login step: a good name is accepted, a too short, too long, offensive or reserved name is refused with a message, and a number is assigned without the user choosing it.
- First-login step shows once only; a returning user never sees it.
- Free plan: the first sign-in of the day shows the ad then Home; a second sign-in the same day goes straight to Home.
- Pro: sign-in goes straight to Home with no ad.
- A user who signs in with an unfinished workout sees it on Home.
- The two-factor sentence is not on the screen on phone, tablet or desktop, and no code is asked for at sign-in.
- Every answer Ryan gives under QUESTIONS (password rule, email confirmation, email already registered, link expiry, failed sign-in messages, forgotten password, order of the first-login step and the ad) is checked once it is decided.
- The two test-only buttons work in test builds and are absent in a production build.
**Acceptance**
- [ ] Every button on the Sign in screen does what this ticket says on phone, tablet and web.
- [ ] A new user picks a profile name and is given a number (GYM-94); nothing about a workout goal is asked.
- [ ] The Sign in screen says nothing about two-factor sign-in.
- [ ] The test-only buttons are absent from a production build (GYM-93).
- [ ] Nothing in this ticket ships to production until GYM-97.4 has passed.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-97.1 `skill:auth` Sign-in methods on the screen: Apple, Google, Facebook, email with password, and the emailed sign-in link, with matching-email accounts linked
- [ ] GYM-97.2 `skill:auth` Create account and the first-login step: profile name picked, number assigned
- [ ] GYM-97.3 `skill:expo-app` The Sign in screen: every button and box, the messages after each action, and the two-factor sentence removed
- [ ] GYM-97.4 `skill:qa` Follow-up validation: on phone, tablet and web, use every button on Sign in 10 times, including a new account, a returning account and each sign-in method

---
# Layer 3: Quality loop
Third goal: keep the library correct and hear from users.

## GYM-16 Suggestion box on every exercise
**Layer:** 3 (Quality loop)
**Skills:** `skill:expo-app`, `skill:postgres`
**Storyboard step:** 5 (bottom of the Exercise page, under the comment form)
**Build**
- A "Something wrong with this exercise?" box on every exercise in the player. This is separate from the public comments in GYM-15: this feedback goes privately to you as the app owner.
- Fields:
  - What's wrong (pick one): Wrong name · Wrong movement or form · Wrong muscles highlighted · Animation glitch · Other.
  - Details (required, up to 1,000 characters).
  - "Mark the moment" button that captures the current animation time, so you know where the problem is.
- On submit, save an `ExerciseFeedback` with status `new`, show "Thanks, we'll review this.", and send you (the admin) a notification.
- **Close the loop:** you can reply to each suggestion from the admin view. The user gets a notification and sees your reply under "My suggestions" in their profile, e.g. "Thanks, you were right; we fixed the elbow angle in version 1.4." When the status changes to `fixed` or `dismissed`, the user is told that too.
- One user can't submit the same category for the same exercise more than once a day.
**Acceptance**
- [ ] The box appears on every exercise and saves feedback with its category, details, exercise id and timestamp.
- [ ] Submitting with no details is blocked.
- [ ] The duplicate limit works.
- [ ] Submitted feedback shows up in the feedback queue that GYM-17 reads, and the admin is notified.
- [ ] An admin reply reaches the user as a notification and shows under "My suggestions".
**Skill tasks** (each becomes its own issue)
- [ ] GYM-16.1 `skill:postgres` `exercise_feedback` table with a one-per-category-per-day limit
- [ ] GYM-16.2 `skill:expo-app` Suggestion box UI under the comments: categories, details, Mark the moment, Send
- [ ] GYM-16.3 `skill:expo-app` My suggestions list in Profile showing replies and status
- [ ] GYM-16.4 `skill:postgres` Notifications to the admin on submit and to the user on reply or status change
- [ ] GYM-16.5 `skill:qa` Follow-up validation: check every function in this ticket (Suggestion box on every exercise) works on phone, tablet and web before it goes to production, and write the result in `docs/validation/`

---

## GYM-17 Daily AI feedback report
**Layer:** 3 (Quality loop)
**Skills:** `skill:ai`, `skill:expo-app`
**Storyboard step:** admin (runs every day; you are the only reader)
**Build**
- A scheduled daily job (e.g. 6 AM Pacific) that:
  1. Collects all `ExerciseFeedback` with status `new`.
  2. Groups it by exercise and counts how many users raised each issue.
  3. For each exercise, has AI research the complaint against trusted form references and the exercise's current animation, naming and muscle map, then decide whether the feedback is right.
  4. Writes a recommended fix for each one: what to change (name, movement keyframes, muscle highlights), why, and a ready-to-paste prompt for fixing it in the gym repo.
  5. Marks the processed feedback `in_report`.
- Delivers one report a day (email, or a GitHub issue labelled `feedback-report`) ranked by how many users reported it and how serious it is. If there's no new feedback, there's no report.
- Fits alongside the existing daily review of the exercise models; same focus on correct naming, movement and muscles firing.
- An admin view to mark each item `fixed` or `dismissed` and reply to the user who sent it (see GYM-16). The report includes a suggested reply for each user, which you can edit before sending.
**Acceptance**
- [ ] With test feedback seeded, the job produces a report that groups by exercise with correct counts.
- [ ] Each item has a verdict (agree or disagree with the user), a recommended fix, and a paste-ready prompt.
- [ ] Processed feedback isn't repeated in the next day's report unless new reports come in.
- [ ] The report is delivered once a day and is skipped when there's nothing new.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-17.1 `skill:ai` Daily edge function on a Supabase cron schedule that collects new feedback and groups it by exercise
- [ ] GYM-17.2 `skill:ai` Prompt and output format: verdict, recommended fix, paste-ready prompt and drafted reply per item
- [ ] GYM-17.3 `skill:expo-app` Web admin view to mark items fixed or dismissed and send replies
- [ ] GYM-17.4 `skill:qa` Follow-up validation: check every function in this ticket (Daily AI feedback report) works on phone, tablet and web before it goes to production, and write the result in `docs/validation/`

---

## GYM-15 Open comments on every exercise
**Layer:** 3 (Quality loop)
**Skills:** `skill:expo-app`, `skill:postgres`
**Storyboard step:** 5 (bottom of the Exercise page)
**Build**
- At the bottom of the Exercise page, a public comment thread for that exercise that **every user can see**, like a comments section.
- A text box (up to 500 characters) and a Post button. Each comment shows the poster's profile name and tag (e.g. `jordan#0412`), profile picture (GYM-11), date, and text.
- Sort by Newest or Most liked. Each comment has a like (thumbs-up) button. Load 20 at a time with "Show more".
- Users can edit or delete their own comments.
- Comments are never hidden automatically. They stay visible.
  - Anyone can tap "Report" on a comment. A report doesn't hide anything; it sends you (the admin) a notification with a link to the comment.
  - You can reply to any comment with an "App team" badge, e.g. to thank the user and explain how the app was changed. The commenter gets a notification about your reply.
  - Deleting a comment is a manual admin action only, for clear abuse or spam.
  - A basic profanity filter runs before posting.
**Acceptance**
- [ ] A comment posted by user A is visible to user B on the same exercise, with A's name and photo.
- [ ] Likes count correctly, and one user can like a comment only once.
- [ ] Edit and delete work only on your own comments; admin can remove any comment manually.
- [ ] Reporting a comment never hides it, and sends the admin a notification with a link to it.
- [ ] An admin reply shows the "App team" badge, and the commenter is notified.
- [ ] Empty comments are blocked, and the 500-character limit has a visible counter.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-15.1 `skill:postgres` Comments, likes and reports tables with row-level security
- [ ] GYM-15.2 `skill:expo-app` Comment thread UI: post, sort, like, edit, delete, report
- [ ] GYM-15.3 `skill:postgres` Profanity filter on insert and admin notification on report
- [ ] GYM-15.4 `skill:expo-app` Admin reply with the App team badge
- [ ] GYM-15.5 `skill:qa` Follow-up validation: check every function in this ticket (Open comments on every exercise) works on phone, tablet and web before it goes to production, and write the result in `docs/validation/`

---

## GYM-41 Recurring app walkthrough from different perspectives (future)
**Layer:** 3 (Quality loop)
**Skills:** `skill:devops`, `skill:qa`, `skill:research`
**Storyboard step:** every screen
**Build**
- Not for now: this starts once there is a clickable build. The first walkthrough was run by hand on 2026-11-30 on the mockups (`docs/reviews/2026-11-30-flow-review.md`).
- A team of reviewer agents goes through the whole app, clicking through every flow, to understand how everything connects and where moving around gets confusing. Each reviewer has a different perspective, starting with five: a coder, a gym-goer who has never seen the app, a doctor, a physical therapist and an app builder. Different bots or AI models can be used for different perspectives, and perspectives can be added.
- Each run also compares our flow with other fitness apps (how they handle the same journeys) and brings back what they do better.
- Each reviewer walks the same set of journeys (sign in to first logged set, a full planned workout with detours, social and leaderboards, settings and back) and reports where they got stuck, with a suggested fix.
- The results are merged into one report: problems several perspectives agree on come first, then single-perspective findings. Each suggestion becomes a GitHub issue labelled `idea` and `needs-approval`; nothing is built without Ryan's approval.
- Schedule: **daily** while the app is taking shape, then **weekly**, then **monthly** once the flow has settled. Ryan decides when to step down.
**Acceptance**
- [ ] A scheduled run walks every journey with all five perspectives and produces one merged report with screenshots.
- [ ] Each run includes a comparison with at least three other fitness apps on the same journeys.
- [ ] Findings already reported and still open are not repeated as new; fixed ones are marked fixed.
- [ ] The schedule can be switched between daily, weekly and monthly in one place.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-41.1 `skill:qa` Write the journey list and the five reviewer briefs (coder, new gym-goer, doctor, physical therapist, app builder), taken from the 2026-11-30 review
- [ ] GYM-41.2 `skill:devops` Scheduled task that runs the five reviewers against the latest build, with the daily, weekly or monthly setting
- [ ] GYM-41.3 `skill:research` Competitor comparison step: walk the same journeys in other fitness apps and note what they do better
- [ ] GYM-41.4 `skill:qa` Merge step: one report ranked by agreement, tracked against earlier findings, with idea tickets created for Ryan's approval

---
## GYM-43 Developer panel (hidden, developer status)
**Layer:** 3 (Quality loop)
**Skills:** `skill:expo-app`, `skill:postgres`, `skill:devops`, `skill:qa`
**Storyboard step:** hamburger menu
**Build**
- Developer status (changed 2026-11-30): the panel is not only for Ryan. It shows for any account with developer status, because friends testing the app may want to send suggestions and tickets. Ryan, as owner, gives and removes developer status from a "Who has developer status" list in the panel. Wherever this ticket says owner only, read it as developer status; only the owner manages the list.
- A Developer panel for Ryan only, for as long as the app is in ongoing development. It is the last row in the hamburger menu (and the desktop sidebar) and is shown only when the signed-in account is flagged as the owner. For every other account the row and the screen do not exist, even if someone goes looking for the address.
- Talk to Claude: a chat where Ryan describes a change in plain words. Claude drafts a ticket and shows it with an Approve button and an Edit first button. Nothing is created until Ryan approves.
- Add a ticket: a short form with a title, "What should happen?", a kind (Bug, Change, New idea) and a switch to attach the screen he was on (screenshot and screen name). Create ticket adds it as the next GYM number in `frontend-tickets.md` and as a GitHub issue.
- Recent tickets: the latest tickets with their status.
- The GitHub and Claude keys live on the server, never inside the app.
**Acceptance**
- [ ] The Developer panel row shows only for the owner account; other accounts cannot open the screen by any route.
- [ ] A ticket created from the form appears in GitHub issues with the right labels and the next GYM number.
- [ ] A ticket drafted in the chat is only created after Approve is pressed.
- [ ] No GitHub or Claude key is present in the app bundle.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-43.1 `skill:postgres` Developer status on accounts (owner can give and remove it) and a server check that blocks the developer endpoints for everyone else
- [ ] GYM-43.2 `skill:expo-app` Developer panel screen per the mockup: Talk to Claude, Add a ticket, Recent tickets, and the owner-only menu row
- [ ] GYM-43.3 `skill:devops` Server function that creates the ticket (GitHub issue plus the entry in `frontend-tickets.md`) and one that relays the chat to Claude, with keys kept on the server
- [ ] GYM-43.4 `skill:qa` Test that a normal account cannot see or reach the panel and that created tickets land correctly

---
## GYM-49 Validation pass for the 2026-11-30 decisions
**Layer:** 3 (Quality loop)
**Skills:** `skill:qa`
**Storyboard step:** every screen
**Build**
- A follow-up check that everything decided on 2026-11-30 works correctly once built. The list of decisions is in `docs/summaries/2026-11-30.md`. Changes that have their own ticket carry their own validation task (GYM-39.5, GYM-40.7, GYM-42.8, GYM-43.4, GYM-44.5, GYM-45.3, GYM-46.3, GYM-47.4, GYM-48.4); this ticket covers the changes made inside older tickets.
- Each task below is run on iPhone, Android and web, with a short written result and a screenshot per check. Anything that fails becomes a bug issue linked to the ticket it belongs to.
**Acceptance**
- [ ] Every line in `docs/summaries/2026-11-30.md` is marked passed, failed (with a bug issue) or not built yet.
- [ ] The pass is run again after the failures are fixed.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-49.1 `skill:qa` Navigation: the bottom bar floats while scrolling and has Home, Social, Workout, Exercises and Coach; the Exercises tab opens the nine tiles; tablet rail and desktop sidebar match (GYM-02)
- [ ] GYM-49.2 `skill:qa` Sets and reps: tap a set to open it, plus and minus change weight by 5 lb and reps by 1, and nothing needs typing (GYM-08)
- [ ] GYM-49.3 `skill:qa` Leaderboard: Friends and World, pick any exercise, the ten time ranges on the slider from 1 day to all time, several starred weight classes from 100 to 500 lb, Clear weight class, and the order of the page (GYM-21)
- [ ] GYM-49.4 `skill:qa` Exercise page: Watch it done videos play in the app, Why it works links open, and the page order matches the mockup (GYM-07, GYM-39, GYM-40)
- [ ] GYM-49.5 `skill:qa` Free and Pro: one video ad a day before the first workout, banner ads only in their three spots, no ads for Pro, and the right screens locked (GYM-42)
- [ ] GYM-49.6 `skill:qa` Developer panel: hidden for normal accounts, visible with developer status, and tickets are only created after Approve (GYM-43)

## GYM-63 Comments that work: add a comment on an exercise
**Layer:** 3 (Quality loop)
**Skills:** `skill:expo-app`, `skill:postgres`, `skill:offline-sync`, `skill:qa`
**Storyboard step:** 5 (Exercise page, Comments, at the very bottom)
**Build**
- Asked for by Ryan on 2026-12-01: make sure the comments are working and I can add a comment. Builds on GYM-15 (comments on each exercise). Comments sit at the very bottom of the Exercise page (GYM-60). Mockup board: "Exercise page", section "Comments".
- Add a comment: the user types in the "Add a public comment" box and presses the send button. The comment appears at the top of the list straight away as "You, just now", the box clears, the count goes up, and a short message says it is posted.
- An empty comment is not posted; the message says "Type a comment first."
- Comments belong to the exercise: each exercise has its own list and its own count, and they change when the user switches exercise.
- Like: tapping the thumb adds one and highlights it; tapping again takes it back.
- Text is shown exactly as typed. It is never run as code or formatting.
- The notice "Comments are public. Everyone using the app can read them." stays above the box.
- With no reception, the comment shows at once marked "Sending" and posts when the connection returns, once, with no duplicates.
**Acceptance**
- [ ] A typed comment appears at the top of that exercise's list at once, the box clears and the count goes up by one.
- [ ] An empty comment is not posted.
- [ ] A comment posted on one exercise does not show on another.
- [ ] Like adds one and can be taken back.
- [ ] A comment containing code or symbols shows as plain text.
- [ ] A comment written offline posts once when the connection returns.
- [ ] The comment is still there after closing and reopening the app, and other users can see it.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-63.1 `skill:expo-app` Add-a-comment box that posts at once to the top of the exercise's list, with the count, the posted message, the empty check and Like
- [ ] GYM-63.2 `skill:postgres` Save comments and likes per exercise with the right access rules, and return them newest first or most liked
- [ ] GYM-63.3 `skill:offline-sync` Comment written offline shows as Sending and posts once on reconnect
- [ ] GYM-63.4 `skill:qa` Follow-up validation: post, like and switch exercises on iPhone, Android and web with two accounts, test an empty comment, a comment with code in it, and an offline comment

## GYM-68 Leaderboard page: every control works, with a function review
**Layer:** 3 (Quality loop)
**Skills:** `skill:expo-app`, `skill:postgres`, `skill:charts`, `skill:qa`
**Storyboard step:** Leaderboard (from the bottom bar)
**Build**
- Asked for by Ryan on 2026-12-02 while reviewing the Leaderboard page: the Compare on buttons, Pick an exercise, the time range, the ranks, changing the weight class and Clear weight class all need to work. This ticket makes every control on the page work and requires a review of every function before the page is called done. It builds on GYM-21 (leaderboard rules), GYM-46 (privacy switches), GYM-65 (the time slider) and GYM-67 (the Leaderboard page and button). Mockup board: "Leaderboard".
- Friends and World: tapping one re-ranks the list against friends only, or against everyone who shares their lifts.
- Compare on: tapping a button ranks everyone on that exercise. "All exercises" ranks on everything added together. The user's starred exercises show as buttons. Exactly one button is selected at a time.
- Pick an exercise: opens a picker with a search box over the whole library. Typing narrows the list. Tapping an exercise closes the picker, adds that exercise as a button, selects it and re-ranks the list.
- Time range: the eleven-stop slider (1 day to 5 years, GYM-65) works by sliding and by tapping a stop, and re-ranks the list for that range. People who did not lift in the range drop out.
- Ranks: the list is always sorted by weight moved for the current choices, numbered from 1, with the user's own row highlighted. Each row shows the lifter, the best set, the weight moved and the best set divided by body weight, or a dash when that lifter keeps the ratio private. If nobody matches, the page says so and suggests a longer range or clearing the weight class.
- Weight class: tapping the weight class box opens the classes (100 lb to 500 lb in 10 lb steps, named by their top weight). The user taps one class or several, the box shows what is chosen, and the list re-ranks to people in those classes. The user's own class is marked.
- Clear weight class: one tap removes every class and shows everyone, whatever they weigh.
- Who sees you here: the three switches work, are saved, and stay in step with the same switches on the Profile page (GYM-66).
- The sentence under the list always says in plain words what is being compared: the exercise, friends or world, the weight classes and the time range.
- Every choice is remembered while the app is open, and ranks are worked out on the server so they are the same for everyone.
- Function review: before this ticket is closed, every control on the Leaderboard page is listed and checked: it does what its label says, the ranks are right for that choice against hand-calculated numbers, it shows a clear message when there is nothing to show, and it works with a slow connection. The list and the result of each check are written in `docs/reviews/`.
**Acceptance**
- [ ] Friends and World each show the right people.
- [ ] Each Compare on button, including All exercises, re-ranks the list, and only one is selected at a time.
- [ ] Pick an exercise searches the library, and a picked exercise becomes a selected button and re-ranks the list.
- [ ] All eleven time ranges re-rank the list, by sliding and by tapping.
- [ ] Ranks are sorted by weight moved and match hand-calculated numbers for at least 20 combinations of exercise, range, scope and weight class.
- [ ] Choosing one or several weight classes filters the list, and Clear weight class shows everyone.
- [ ] The three switches work and match the Profile page.
- [ ] The function review is written, lists every control on the page, and every control passed.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-68.1 `skill:postgres` Ranking query for any exercise or all exercises, friends or world, any set of weight classes and any of the eleven ranges, with the privacy rules applied
- [ ] GYM-68.2 `skill:expo-app` Friends and World, Compare on buttons, and the exercise picker with search that adds and selects the picked exercise
- [ ] GYM-68.3 `skill:expo-app` Time slider, weight class chooser with several classes, Clear weight class, and the plain-words sentence
- [ ] GYM-68.4 `skill:expo-app` Ranked list with the user's row highlighted, the private-ratio dash, the nothing-to-show message and the three switches
- [ ] GYM-68.5 `skill:qa` Function review and follow-up validation: list every control on the Leaderboard page, check each one against hand-calculated ranks on phone, tablet and web, and write the result in `docs/reviews/`

## GYM-71 Weight class screen (6a): tick any class, Select all, and a clear Confirm
**Layer:** 3 (Quality loop)
**Skills:** `skill:expo-app`, `skill:postgres`, `skill:qa`
**Storyboard step:** 7a Weight class (opens from 7 Leaderboard)
**Build**
- Asked for by Ryan on 2026-12-02 while reviewing the Weight class board: it should be step 6a, right after the Leaderboard and before Social, it should work so that everything can be selected, and there was no clear way to confirm. Mockup board: "7a Weight class" (6a when Ryan asked, before the ad became step 2). It builds on GYM-21 (leaderboard rules) and GYM-68 (Leaderboard controls).
- The Leaderboard has a button, "Open the full weight class list", that opens this screen.
- The screen is one scrolling list of every class from 100 lb to 500 lb in 10 lb steps, named by its top weight. It opens scrolled to the user's own class, which is marked "(yours)".
- Tapping a class ticks or unticks it. Any number of classes can be ticked.
- "Select all" ticks every class. "Clear weight class" unticks every class, which means everyone is shown, whatever they weigh.
- Each class has a star. Starred classes are remembered for the user.
- A bar pinned to the bottom always shows what is ticked in plain words and holds the Confirm button. The button says what it will do: "Confirm: show 3 classes", "Confirm: show 1 class" or "Confirm: show everyone".
- Confirm closes the screen and re-ranks the Leaderboard for the ticked classes. Close leaves without changing anything. (In the mockup the ticks do not carry back to the Leaderboard, because each board keeps its own state. The real app must carry them.)
**Acceptance**
- [ ] The Leaderboard opens this screen, and the screen is listed as 7a between Leaderboard and Social.
- [ ] Every class from 100 lb to 500 lb can be ticked and unticked, alone or together.
- [ ] Select all ticks every class, and Clear weight class unticks every class.
- [ ] Stars can be turned on and off and are remembered.
- [ ] The Confirm button is always visible without scrolling and its words match what is ticked.
- [ ] Confirm re-ranks the Leaderboard for the ticked classes, and Close changes nothing.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-71.1 `skill:postgres` Save the user's ticked and starred weight classes
- [ ] GYM-71.2 `skill:expo-app` Weight class screen: full list opening at the user's class, tick and untick, Select all, Clear weight class, stars, and the pinned bar with Confirm
- [ ] GYM-71.3 `skill:expo-app` "Open the full weight class list" on the Leaderboard, and carrying the confirmed classes back so the list re-ranks
- [ ] GYM-71.4 `skill:qa` Follow-up validation: on phone, tablet and web, open 7a from the Leaderboard, tick several classes, use Select all and Clear, confirm, and check the Leaderboard shows the right people; check Close changes nothing

## GYM-77 Developer panel is step 12: every function works and is verified in production
**Layer:** 3 (Quality loop)
**Skills:** `skill:expo-app`, `skill:postgres`, `skill:qa`
**Storyboard step:** 12 Developer panel (after 11 Settings)
**Build**
- Asked for by Ryan on 2026-12-02: after 11 should come the developer page, everything on the page should work, and each function should have a ticket to verify that it works when it goes into production. This builds on the earlier developer panel ticket. Mockup board: "12 Developer panel".
- The panel is step 12 in the screen order (GYM-69), right after Settings.
- Each function below is its own sub-task. A sub-task is only done when the function has been checked in production (the live app with real accounts, real tickets and real GitHub issues), not only in a test build, and the result is written in `docs/reviews/`.
- 1. Access: only accounts with developer status see the panel or its menu entry. For everyone else it does not exist, including by typing its address on the web.
- 2. Talk to Claude: the developer types a change in plain words and sends it. Claude answers with a drafted ticket (title, layer, what it changes) and asks before creating anything.
- 3. Approve: creates the ticket as the next GYM number in the ticket list and as a GitHub issue, and the chat says which number was created.
- 4. Edit first: moves the draft into the Add a ticket form, where it can be changed before creating.
- 5. Add a ticket: title, "What should happen?", and one kind (Bug, Change or New idea). Create ticket refuses an empty title with a clear message. A created ticket gets the next GYM number, a GitHub issue, and a confirmation, and the form clears.
- 6. Attach the screen I was on: when the switch is on, the ticket carries a screenshot and the name of the screen the developer came from. When it is off, neither is sent.
- 7. Recent tickets: shows the newest tickets first with their number, title and status, and a ticket just created appears at the top without reloading.
- 8. Remove developer status: the owner can remove it from anyone else. The owner can never be removed. A removed person loses the panel at once.
- 9. Give developer status to a friend: the owner picks from their friends, and that friend gets the panel. Only the owner can give or remove status.
**Acceptance**
- [ ] The Developer panel is listed as 12 after Settings.
- [ ] Every one of the nine functions works in a test build.
- [ ] Every one of the nine functions has been checked in production, and each check is written in `docs/reviews/` with the date, the account used and the ticket or issue number it produced.
- [ ] A person without developer status cannot reach the panel in production.
- [ ] Test tickets and issues created during the production checks are closed and labelled as tests.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-77.1 `skill:postgres` Access: developer status on the account, enforced on the server; verify in production that a normal account cannot see or open the panel
- [ ] GYM-77.2 `skill:expo-app` Talk to Claude: send a message and get a drafted ticket back; verify in production with a real message
- [ ] GYM-77.3 `skill:expo-app` Approve: create the ticket and the GitHub issue from a draft; verify in production that both exist with the same number
- [ ] GYM-77.4 `skill:expo-app` Edit first: move the draft into the form; verify in production that the edited text is what gets created
- [ ] GYM-77.5 `skill:expo-app` Add a ticket: title, description, kind, empty-title message, confirmation; verify in production for Bug, Change and New idea
- [ ] GYM-77.6 `skill:expo-app` Attach the screen: screenshot and screen name on the ticket when on, nothing when off; verify both in production
- [ ] GYM-77.7 `skill:expo-app` Recent tickets: newest first with status, new ticket shown at once; verify in production against the GitHub issue list
- [ ] GYM-77.8 `skill:postgres` Remove developer status, never from the owner; verify in production that the removed account loses the panel at once
- [ ] GYM-77.9 `skill:postgres` Give developer status to a friend, owner only; verify in production that the friend gains the panel and a non-owner cannot give status
- [ ] GYM-77.10 `skill:qa` Follow-up validation: confirm all nine production checks are written in `docs/reviews/`, rerun each one on phone, tablet and web, and close the test tickets

## GYM-80 Release gate: nothing goes to production until its check has passed
**Layer:** 3 (Quality loop)
**Skills:** `skill:devops`, `skill:qa`
**Storyboard step:** All screens
**Build**
- Asked for by Ryan on 2026-12-02: make sure everything he has said has a ticket where we can check that the function works before putting it into production. An audit that day found every ticket had its GitHub issues, but 19 older feature tickets had no check task. Each of those now ends with a follow-up validation task (GYM-01, 05, 06, 08, 09, 10, 11, 13, 14, 15, 16, 17, 19, 21, 25, 26, 27, 33, 36). This ticket makes the rule itself part of the build.
- Rule: a feature does not go to production until the check task of its ticket (the `skill:qa` sub-task, normally the last one) is closed with the `validated` label and its report is in `docs/validation/`.
- The release step checks this automatically: for every ticket in the release it looks up the check task, and it stops the release and names the ticket if one is open, missing, or not labelled `validated`.
- Every new ticket must end with a check task. A ticket without one fails the missed-ticket review (GYM-59), and `create-issues.sh` warns when it creates a ticket with no `skill:qa` sub-task.
- Each release writes `docs/reviews/release-<date>.md`: the tickets in the release, the check task of each, who validated it and when.
- After a release, the functions in it are checked once more in production (the live app), the same way the Developer panel functions are (GYM-77), and the result is added to the release file.
- Process tickets that are not app functions (GYM-00, 23, 24, 30, 31, 32, 37) are outside this rule.
**Acceptance**
- [ ] Every feature ticket in `frontend-tickets.md` ends with a check task, and each has a GitHub issue.
- [ ] A release that includes a ticket whose check task is not closed and `validated` is stopped, and the ticket is named.
- [ ] `create-issues.sh` warns on a ticket with no `skill:qa` sub-task.
- [ ] Each release has its `docs/reviews/release-<date>.md` file, including the production recheck.
- [ ] The rule is written in `CLAUDE.md`.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-80.1 `skill:devops` Release step that checks every ticket in the release has a closed, validated check task, stops if not, and writes the release file
- [ ] GYM-80.2 `skill:devops` Make create-issues.sh and the missed-ticket review warn on a ticket with no check task
- [ ] GYM-80.3 `skill:qa` Production recheck after each release, written into the release file
- [ ] GYM-80.4 `skill:qa` Follow-up validation: try to release a ticket with an open check task and confirm it is stopped, then release one that passed and confirm the release file and the production recheck are written

---
# Layer 4: Social and AI
Fourth goal: growth and retention. Friends, competition, progress photos, AI coach.

## GYM-12 Progress photo tracker
**Layer:** 4 (Social and AI)
**Skills:** `skill:device`, `skill:expo-app`, `skill:postgres`
**Storyboard step:** ☰ menu → Profile → Progress photos
**Build**
- Updated by GYM-94 (2026-12-04): comparing progress photos needs Pro.
- Progress check (2026-11-30): the user poses (front, side, back or flexed) with an outline of the last photo to line up, takes today's photo, and the app compares it with the previous one and says, by body area, where they gained muscle or toned up. It is labelled as an estimate from two photos, not a measurement. Photos stay private unless the user chooses to post the comparison to friends. Where the photos are analysed and stored follows the same open decision as coach videos (GYM-47, and the future idea in GYM-50).
- Add a progress photo from the camera or camera roll. It is saved with today's date (editable) and the latest body weight from GYM-11.
- A timeline grid of all progress photos, newest first, each labelled with its date and body weight.
- A compare view: pick any two photos and see them side by side, with the date range and the weight change between them.
- These photos are private to the user and are separate from the profile picture.
**Acceptance**
- [ ] Adding a photo saves a `ProgressPhoto` with its date and weight, and it survives a restart.
- [ ] The timeline shows every photo in date order.
- [ ] The compare view shows two chosen photos side by side with the correct weight change and number of days.
- [ ] A photo can be deleted, and it disappears from the timeline and from storage.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-12.1 `skill:device` Capture or pick progress photos
- [ ] GYM-12.2 `skill:postgres` Private storage bucket for progress photos
- [ ] GYM-12.3 `skill:expo-app` Timeline grid and side-by-side compare view
- [ ] GYM-12.4 `skill:ai` Compare today's photo with the previous one and describe the change by body area, with the estimate warning and no comments on anything but muscle and tone
- [ ] GYM-12.5 `skill:qa` Follow-up validation: photos are private by default, posting is opt-in, the comparison is sensible on test photo pairs, and a deleted photo is gone from storage

---

## GYM-20 Friends and opt-in stat sharing
**Layer:** 4 (Social and AI)
**Skills:** `skill:auth`, `skill:device`, `skill:expo-app`, `skill:postgres`, `skill:qa`
**Storyboard step:** ☰ menu → Friends & challenges, and Profile
**Build**
- Add friends by searching their profile name (or exact `name#tag`), name or email, or by sharing an invite link or QR code. The other person must accept. You can remove or block a friend at any time.
- **Facebook friend suggestions:** for users who signed in with Facebook (GYM-03), a "People you may know" list shows their Facebook friends who also use the app. Facebook only returns friends who use the app and also granted the friends permission, so non-users never appear; use the invite link for them. Suggestions still need a request and an accept; nothing is added automatically. Confirm the current Facebook Graph API supports this before building, and fall back to invite links if it doesn't.
- **Phone contacts:** an optional "Find friends from contacts" button.
  - Ask for contacts permission only when the user taps it, with a one-line reason first ("to find friends already on the app"). Support iOS's limited-access option, where the user picks only some contacts.
  - Matching: hash each contact's phone numbers and emails on the device and send only the hashes; the server compares them to hashed user phone numbers and emails and returns matches. Raw contacts are never uploaded or stored.
  - Contacts already on the app show under "People you may know", each needing a request and an accept.
  - Contacts not on the app get an "Invite" button that opens the phone's share sheet (text message, WhatsApp, email) with the invite link.
  - Add an optional phone number to Profile (GYM-11) so friends can find you by phone, plus a setting "Let people find me by phone or email" (on by default, can be turned off).
- **Sharing is opt-in and off by default.** In Profile → Sharing, each user turns on exactly what friends can see:
  - Workouts done (dates and exercises)
  - Stats (weights, reps, personal records)
  - Body weight trend
  - Progress photos
  - Join leaderboards (GYM-21)
- A friend's profile page shows only what they turned on. Anything off shows as "Private."
- **Clear, short consent screens.** Before the app touches Facebook friends or phone contacts, show one screen that says exactly what happens, in plain words, three lines at most, with two equal-sized buttons. Use this exact copy (`{AppName}` = the app's name):

  **Find friends from your contacts**
  - We check which of your contacts already use {AppName}.
  - Your contacts are scrambled on your phone first. We never upload or keep your contact list.
  - Nobody is added or messaged unless you tap.

  Buttons: **Allow contacts** · **Not now**

  **Find friends from Facebook**
  - We see which of your Facebook friends also use {AppName}.
  - We never post to Facebook or message your friends.
  - You can turn this off anytime in Settings → Privacy.

  Buttons: **Connect Facebook** · **Not now**

  **Share with friends** (shown the first time someone adds a friend)
  - Everything is private until you turn it on.
  - Pick exactly what friends can see: workouts, stats, body weight, progress photos, leaderboards.
  - Change it anytime in Settings → Privacy.

  Buttons: **Choose what to share** · **Keep everything private**
- Only after the user taps the allow button does the phone's own permission prompt appear. "Not now" never asks again in that session.
- **Settings → Privacy** shows one plain list of everything the user has allowed, each with an on/off switch and a one-line description, e.g. "Contacts: used only to find friends on {AppName}." It includes a "Preview what friends see" button and "Disconnect Facebook" and "Delete my contact matches" buttons.
- Notifications (each can be switched off): friend request, request accepted, a friend sets a new personal record.
- Enforced in the database with row-level security, not only in the app.
**Acceptance**
- [ ] A new user shares nothing until they turn something on.
- [ ] A friend sees exactly the categories turned on, and nothing else, even through the API.
- [ ] Turning a category off hides it from friends immediately.
- [ ] Non-friends can't see any of it. Removing or blocking a friend cuts off access immediately.
- [ ] A Facebook user sees their Facebook friends who use the app as suggestions, and users who didn't sign in with Facebook see no Facebook section.
- [ ] Each consent screen uses the exact copy above, fits on one phone screen without scrolling, and has two equal-sized buttons. "Not now" leaves everything off.
- [ ] Settings → Privacy lists every permission with a working switch; "Preview what friends see" matches what a friend actually sees.
- [ ] Contacts permission is requested only on tap. Matched contacts appear as suggestions, and the server never receives raw contact data (verify the network payload holds only hashes).
- [ ] Invite opens the share sheet with the invite link. Users who turned off "Let people find me" never appear in contact matches.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-20.1 `skill:postgres` Friendships, sharing settings and row-level security on shared data
- [ ] GYM-20.2 `skill:expo-app` Friends screens and the three consent screens using the exact copy
- [ ] GYM-20.3 `skill:device` Contacts permission on tap and on-device hashing of phone numbers and emails
- [ ] GYM-20.4 `skill:postgres` Hash-match RPC that returns matching users who allow being found
- [ ] GYM-20.5 `skill:auth` Fetch Facebook friends who use the app
- [ ] GYM-20.6 `skill:device` Invite link through the share sheet
- [ ] GYM-20.7 `skill:qa` API-level privacy tests: non-friends and switched-off categories return nothing

---

## GYM-21 Competitions with friends
**Layer:** 4 (Social and AI)
**Skills:** `skill:expo-app`, `skill:postgres`
**Storyboard step:** ☰ menu → Friends & challenges
**Build**
- Update 2026-12-02, asked for by Ryan (see GYM-65): the time slider has eleven stops, the same on the leaderboard, the Stats page and the Exercise page stats: 1 day, 7 days, 30 days, 90 days, 180 days, 275 days, 1 year, 2 years, 3 years, 4 years and 5 years. This adds 3 years and 4 years and removes "All time". Where the text below lists the older stops, this line is the newer decision.
- **Leaderboards** among friends who opted in (GYM-20), by week and month:
  - Total volume (weight × reps)
  - Workout streak (days in a row with a logged workout)
  - Most improved (biggest % gain on a chosen exercise)
  - Personal records set
- **World ranking (opt-in):** a global leaderboard for users who turn on "Join the world ranking" (off by default, separate from the friends setting). Rankings per exercise (e.g. best bench press) and overall (volume, streaks, most improved), filterable by the same time ranges (default 90 days), and by body-weight class and age group for fair comparison. Shows only profile name#tag and the score, never real names or photos unless the user shares them. The same no-cheating rules apply (including the 20 lb rule), and the top 100 of each board can be reported by any user.
- **Leaderboard privacy (2026-11-30):** by default only you see your own row. Three separate switches sit under the ranking and again in Profile under privacy, all off by default: "Show me to the whole world" (everyone sees your name, tag and how much you lifted), "Show me in weight class rankings" (when off you only appear in the everyone ranking, because a class reveals your weight to within 10 lb), and "Show my lift divided by body weight" (when off, others still see how much you lifted, and the ratio column shows a dash).
- **Challenges:** any user can create one, choose a metric and a date range (e.g. "Most bench volume in December"), and invite friends. Live standings during it, a winner badge at the end.
- **Leaderboard columns** (friends and world):
  - **Total weight moved:** weight × reps × sets, added up (e.g. 100 lb × 10 reps × 5 sets = 5,000 lb). Shown per exercise and overall, by week, month and all time.
  - **Strength-to-body-weight ratio:** best lift ÷ the lifter's body weight, shown as "2.75×" (e.g. a 109 lb lifter squatting 300 lb = 2.75×, a 350 lb lifter squatting 300 lb = 0.86×), so people of different sizes compete fairly. Uses only body weight from users who share it; others show "—" and can't rank on this column.
  - Users can sort the board by either column.
- **Time ranges** on every board: 1 day, 7 days, 30 days, 90 days, 180 days, 275 days, 1 year, 2 years, 5 years and all time. **The main leaderboard opens on the last 90 days.** Each range shows an **overall weight score** (total weight moved in that range) alongside the strength ratio.
- **Pick an exercise to compare on.** The leaderboard has a "Compare on" picker: All exercises (the default), the user's starred exercises as quick picks, and "Pick an exercise", which searches the whole library. With an exercise picked, the board ranks that one exercise (each row shows the lifter's best set, total weight moved and best set divided by body weight) for the chosen time range, and the Friends / World switch shows the same exercise against friends or against everyone who opted in.
- **The exercise picker.** "Pick an exercise" opens a sheet from the bottom on phones and a centered pop-up on tablet and desktop: a search box over the whole library, body-area chips to narrow it, then the user's starred exercises, their recent ones, and the full list from A to Z, with the current pick check-marked. Choosing one closes the picker and re-ranks the board, keeping the Friends / World choice, the time range and the weight class.
- **Weight classes.** Below the ranking, a "Weight class" drop-down lists classes from 100 lb to 500 lb in 10 lb steps, named by their top weight like wrestling (the 300 lb class is 291 to 300 lb; the 100 lb class is 100 lb and under; the 500 lb class is 491 lb and over), plus "All weight classes". It opens on the user's own class (from their latest weigh-in). The user can tick one class or several, for example the classes just above and below their own. In the open drop-down each class has a star; starred classes are listed first and also show as on/off buttons under the leaderboard. A "Clear weight class" button, in the open drop-down and beside the control, removes the filter and shows everyone, whatever they weigh. The class applies to both Friends and World, so a 300 lb lifter can see how they rank against every 300 lb lifter in the world.
- **Time range is a slider** with ten stops: 1 day, 7 days, 30 days, 90 days, 180 days, 275 days, 1 year, 2 years, 5 years and all time. It opens on 90 days.
- **Leaderboard layout, top to bottom:** Friends / World switch, the "Compare on" exercise picker, the time range slider, the ranking, then the weight class control (out of the way but still visible).
- Badges on the profile for wins and streaks.
- **No cheating.** Only logged sets count, and suspicious numbers never reach a leaderboard until they're checked:
  - **The 20 lb rule:** if a lift is more than 20 lb (9 kg) above that user's previous best for the exercise in one session, it's held from every leaderboard and the strength ratio until reviewed. It still saves to the user's own log and stats.
  - Also held: reps or weights beyond sensible limits for the exercise (e.g. a 60-rep max squat at bodyweight × 3), sets logged faster than they could be done, and body-weight changes of more than 10 lb in a week (which would skew the strength ratio).
  - A held entry shows "Pending review" to its owner. They can clear it faster by attaching a short video of the lift; Ryan or the app team approves or rejects it.
  - Anyone can report any entry in the top 100. Repeated rejected entries remove the user from leaderboards (their own stats stay).
**Acceptance**
- [ ] Friend leaderboards include only friends who turned on "Join leaderboards."
- [ ] Scores match the logged sets for the period.
- [ ] A challenge can be created, joined, shows live standings, and names a winner when it ends.
- [ ] Total weight moved matches weight × reps × sets summed over the logged sets (100 lb × 10 × 5 = 5,000 lb).
- [ ] Strength-to-body-weight ratio = best lift ÷ latest body weight, to two decimals; users not sharing body weight show "—" and aren't ranked on it.
- [ ] The board sorts by either column.
- [ ] The weight class drop-down lists 100 lb to 500 lb in 10 lb steps plus "All weight classes"; it opens on the user's own class; ticking several classes shows lifters from all of them together, for Friends and for World; starring a class keeps it at the top of the drop-down and as a button under the leaderboard; "Clear weight class" shows everyone.
- [ ] The time range slider has the ten stops from 1 day to all time, opens on 90 days, and the leaderboard controls appear in this order: Friends / World, exercise picker, time range, ranking, weight class.
- [ ] Picking an exercise on the leaderboard re-ranks the board for that exercise only; switching Friends / World and the time range keeps the picked exercise; "All exercises" returns to the overall board. Any exercise in the library can be picked.
- [ ] Every board offers 1 day, 7 days, 30 days, 90 days, 180 days, 275 days, 1 year, 2 years, 5 years and all time, opens on 90 days, and the overall weight score for each range matches the logged sets.
- [ ] A lift more than 20 lb over the user's previous best is held from all leaderboards until reviewed, but still appears in their own stats.
- [ ] Out-of-range reps or weights, too-fast sets and body-weight jumps over 10 lb a week are held too; a held entry shows "Pending review", and attaching a video lets the team clear it.
- [ ] Suspicious entries are flagged and left out of standings until reviewed.
- [ ] The world ranking shows only users who opted in, by profile name#tag, with weight-class and age filters; turning it off removes the user from every world board immediately.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-21.1 `skill:postgres` Leaderboard views and challenge tables, including total weight moved (weight × reps × sets), strength-to-body-weight ratio (best lift ÷ body weight) and an overall weight score for 1 day, 7 days, 30 days, 90 days, 180 days, 275 days, 1 year, 2 years, 5 years and all time
- [ ] GYM-21.2 `skill:expo-app` Leaderboard and challenge screens per the mockup, with Total weight moved and Strength ratio columns and sorting
- [ ] GYM-21.3 `skill:postgres` No-cheating checks: the 20 lb rule (lift more than 20 lb over previous best), out-of-range reps and weights, too-fast sets, body-weight jumps over 10 lb a week; hold flagged entries from leaderboards until reviewed
- [ ] GYM-21.6 `skill:expo-app` "Pending review" label on held entries, optional video proof upload, and an admin review queue (approve or reject)
- [ ] GYM-21.4 `skill:postgres` World ranking: opt-in setting (off by default, so only you see your own row) plus a separate weight-class setting (off by default; users who leave it off never appear inside a class) and a separate ratio-sharing setting (off by default; a hidden ratio is never sent to other users and shows as a dash), per-exercise and overall boards for every time range (30 days to all time, default 90 days), weight-class and age filters, materialised views refreshed on a schedule
- [ ] GYM-21.5 `skill:expo-app` Friends / World switch on the leaderboard, with filters and a Report button on top-100 entries; under the ranking, three switches, mirrored in Profile: Show me to the whole world, Show me in weight class rankings, and Show my lift divided by body weight
- [ ] GYM-21.7 `skill:qa` Follow-up validation: check every function in this ticket (Competitions with friends) works on phone, tablet and web before it goes to production, and write the result in `docs/validation/`

---

## GYM-19 AI coach
**Layer:** 4 (Social and AI)
**Skills:** `skill:ai`, `skill:device`, `skill:expo-app`
**Storyboard step:** ☰ menu → AI coach (also a "Ask the coach" button in the player)
**Build**
- Talk and video (2026-11-30): a Talk button lets the user speak to the coach out loud and hear the answer. Add a video lets the user send a clip of a lift; the coach analyses the form and answers with what looks good, what to fix and at which moments in the clip, and can compare with the next video. The not-medical-advice line stays under every answer. Needs a decision on where videos are stored, for how long, and consent before upload.
- A chat screen where you can type or talk (hold-to-talk microphone; replies can be read aloud).
- The coach answers using the user's own data, read server-side: goal, weekly focus and style (GYM-38), recent sessions and set logs, favorites, body weight trend, and the exercise library. It only suggests exercises that exist in the library.
- What it can do:
  - **Workout suggestions:** "What should I do today?" gives a list of exercises that fit the routine (e.g. push-pull alternation) and avoids muscle groups trained in the last 48 hours. Each exercise is a tappable card that opens the player.
  - **Sets and reps:** suggests sets, reps and weight per exercise based on last session (e.g. "You hit 8 × 135 three times; try 140 for 6–8"). An "Apply to workout" button fills those numbers into the player's picker.
  - **Improve training:** weekly summary on request: volume per muscle group, stalls (same weight 3+ sessions), neglected groups, and one or two concrete changes.
- Answers are short and specific, with numbers. Conversation history is saved in `CoachMessage` so it remembers earlier chats.
- Safety: it doesn't diagnose injuries. If a user mentions pain or a medical condition, it suggests stopping that exercise and seeing a professional. A one-line note says it isn't medical advice.
- Needs a connection; when offline, the screen says so and keeps a draft.
- The AI call runs on your server (an edge function), so the API key is never in the app. Per-user daily message limit to control cost.
**Acceptance**
- [ ] Asking "what should I do today?" returns only library exercises that fit the routine and skip groups trained in the last 48 hours.
- [ ] Set and rep suggestions use the user's real last-session numbers, and "Apply to workout" fills the player correctly.
- [ ] Voice input transcribes and sends; read-aloud plays the reply.
- [ ] Mentioning pain triggers the safety response.
- [ ] The API key isn't in the app bundle, and the daily limit is enforced.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-19.1 `skill:ai` Coach edge function that reads the user's routine, logs, favorites and body weight, with a daily limit
- [ ] GYM-19.2 `skill:ai` Coach prompts: library-only exercises, 48-hour muscle rest rule, safety response
- [ ] GYM-19.3 `skill:expo-app` Chat screen per the mockup with exercise cards
- [ ] GYM-19.4 `skill:device` Hold-to-talk voice input and read-aloud replies
- [ ] GYM-19.5 `skill:expo-app` Apply to workout fills the player's sets and reps
- [ ] GYM-19.6 `skill:qa` Follow-up validation: check every function in this ticket (AI coach) works on phone, tablet and web before it goes to production, and write the result in `docs/validation/`

---

## GYM-25 Share workouts, routines and rep schemes
**Layer:** 4 (Social and AI)
**Skills:** `skill:device`, `skill:expo-app`, `skill:postgres`
**Storyboard step:** player, Saved workouts, Social
**Build**
- Share any saved workout, routine (e.g. a push-pull day) or rep scheme (e.g. 5 × 5, pyramid 10-8-6-4-2) as a link or QR code, or post it to friends' activity.
- Opening a shared link shows a preview (exercises, sets, reps, who shared it) and a "Save to my workouts" button. Saving makes a copy the user can edit.
- Shared items show how many people saved them. The sharer can stop sharing at any time; existing copies stay with whoever saved them.
- Respects privacy settings: sharing an item never shares the sharer's weights or stats unless they choose to include them.
**Acceptance**
- [ ] A shared link opens on iPhone, Android and the web, previews correctly and saves a copy.
- [ ] Editing a saved copy doesn't change the original.
- [ ] Stopping sharing disables the link.
- [ ] Weights and stats are left out unless the sharer ticks "Include my numbers".
**Skill tasks** (each becomes its own issue)
- [ ] GYM-25.1 `skill:postgres` `shared_items` table (workout, routine, rep scheme), share links, save counts and copies
- [ ] GYM-25.2 `skill:expo-app` Share and Save to my workouts screens, including the preview
- [ ] GYM-25.3 `skill:device` Share sheet, QR code and deep links that open the app or the web version
- [ ] GYM-25.4 `skill:qa` Follow-up validation: check every function in this ticket (Share workouts, routines and rep schemes) works on phone, tablet and web before it goes to production, and write the result in `docs/validation/`

---

## GYM-26 User form videos and YouTube links on each exercise
**Layer:** 4 (Social and AI)
**Skills:** `skill:device`, `skill:expo-app`, `skill:postgres`
**Storyboard step:** 5 (player, a "Videos" section under the comments)
**Build**
- On each exercise, users can add a YouTube link or upload a short video of themselves doing it (up to 60 seconds, compressed on the phone).
- Videos show as a row of thumbnails; YouTube links play in an embedded player.
- Each video has likes and Report, like comments (GYM-15). Reports notify the admin; nothing is hidden automatically.
- Uploaders can delete their own videos. Uploaded videos are public on that exercise, and the upload screen says so before posting.
**Acceptance**
- [ ] A YouTube link and an uploaded video both appear and play on iPhone, Android and the web.
- [ ] Uploads over 60 seconds are blocked with a message; uploads are compressed before sending.
- [ ] Report notifies the admin, and delete removes the file from storage.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-26.1 `skill:postgres` `exercise_videos` table, storage bucket, likes and reports
- [ ] GYM-26.2 `skill:device` Record or pick a video, trim to 60 seconds and compress on the phone
- [ ] GYM-26.3 `skill:expo-app` Videos row in the player with YouTube embed, upload flow and the public notice
- [ ] GYM-26.4 `skill:qa` Follow-up validation: check every function in this ticket (User form videos and YouTube links on each exercise) works on phone, tablet and web before it goes to production, and write the result in `docs/validation/`

---

## GYM-36 Stretching and mobility
**Layer:** 4 (Social and AI), done later per Ryan, before cardio
**Skills:** `skill:3d-player`, `skill:charts`, `skill:expo-app`, `skill:gym-domain`, `skill:postgres`
**Storyboard step:** 3 (a **Stretching** tile next to the muscle groups and Cardio) and 5 (a stretch version of the Exercise page)
**Build**
- **Every stretch in one place:** a Stretching tile opens all stretches, grouped by body area (neck, shoulders, chest, back, hips, hamstrings, quads, calves, and so on), with the same search, favorites and offline downloads as exercises. Stretches already in the library move here, and new ones are added.
- **Stretch Exercise page:** the Studio clay animation, step-by-step instructions and "Why it works" (GYM-35), with a **hold timer** (e.g. 30 seconds), left and right sides, and breathing cues instead of sets and reps.
- **Routines:** ready-made warm-up and cool-down routines, and a "Stretch what you trained" suggestion after each workout based on the muscles worked.
- **Stats:** stretching sessions and minutes, using the same time ranges as everything else.
**Acceptance**
- [ ] The Stretching tile lists every stretch by body area, searchable and downloadable.
- [ ] Stretches use a hold timer with left/right sides, not sets and reps.
- [ ] After a workout, suggested stretches match the muscles worked.
- [ ] Stretching minutes appear in stats for every time range.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-36.1 `skill:gym-domain` Stretch catalog by body area, including the library's existing stretches, plus warm-up and cool-down routines
- [ ] GYM-36.2 `skill:postgres` Stretch logs (hold time, sides), routines, and stretching stats views for every time range
- [ ] GYM-36.3 `skill:expo-app` Stretching tile, stretch Exercise page with hold timer and sides, routines, and "Stretch what you trained" after a workout
- [ ] GYM-36.4 `skill:3d-player` Studio clay animations for any stretches not yet in the library
- [ ] GYM-36.5 `skill:charts` Stretching minutes and sessions in stats
- [ ] GYM-36.6 `skill:qa` Follow-up validation: check every function in this ticket (Stretching and mobility) works on phone, tablet and web before it goes to production, and write the result in `docs/validation/`

---

## GYM-34 Cardio: running, StairMaster, bikes and more
**Layer:** 4 (Social and AI), built last in this layer
**Skills:** `skill:3d-player`, `skill:charts`, `skill:device`, `skill:expo-app`, `skill:gym-domain`, `skill:postgres`, `skill:qa`
**Storyboard step:** 3 (a **Cardio** tile next to the seven muscle groups) and 5 (a cardio version of the Exercise page)
**Build**
- **Cardio catalog:** timed runs (quarter mile / 400 m, 1 mile, 5K and custom distances), treadmill, outdoor run, StairMaster / stair climber, stationary bike (upright and spin), outdoor bike, rowing machine and elliptical.
- **Easy logging per activity:** a start/stop timer or manual entry, with only the fields that activity needs: distance, time, pace or speed, level or resistance, incline, floors or steps, and calories (estimated from the user's body weight if they share it).
- **Outdoor runs and rides:** optional GPS tracking for distance, pace and a route map, behind the same short, clear permission screen style as contacts. Optional import from Apple Health and Google Health Connect.
- **Cardio stats:** best times (fastest quarter mile, mile, 5K), total distance and time, pace trends, using the same time ranges as everything else (30 days to all time).
- **Cardio leaderboards** (friends and opt-in world ranking): fastest mile, fastest quarter mile, total distance, by the same ranges, default 90 days. The no-cheating rules apply, with cardio limits: impossible paces (e.g. a mile under 4 minutes) or a time more than 10% faster than the user's previous best are held for review; GPS runs show the route to reviewers.
- **3D:** Studio clay animations for each cardio machine, in the same style as the strength library.
**Acceptance**
- [ ] Each activity logs only its relevant fields and saves offline like strength sets.
- [ ] Best times and distance totals match the logs for every time range.
- [ ] GPS tracking asks permission only when started, and works on iPhone and Android.
- [ ] Impossible paces and big jumps are held from leaderboards until reviewed.
- [ ] The Cardio tile appears on Home, and every cardio activity has its animation.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-34.1 `skill:gym-domain` Cardio catalog: activities, which fields each one logs, calorie estimates, and plausible pace and speed limits
- [ ] GYM-34.2 `skill:postgres` `cardio_logs` table, best-time and distance views for every time range, and cardio leaderboard views
- [ ] GYM-34.3 `skill:expo-app` Cardio Exercise page: timer, manual entry, per-activity fields, and the Cardio tile on Home
- [ ] GYM-34.4 `skill:device` GPS tracking for outdoor runs and rides with a clear permission screen; optional Apple Health and Health Connect import
- [ ] GYM-34.5 `skill:charts` Cardio stats: best times, distance totals and pace trends
- [ ] GYM-34.6 `skill:postgres` Cardio no-cheating checks: impossible paces, more than 10% faster than previous best, held for review
- [ ] GYM-34.7 `skill:3d-player` Studio clay animations for each cardio machine
- [ ] GYM-34.8 `skill:qa` Cardio tests: logging offline, GPS on both phones, stats accuracy, held entries

---

## GYM-46 Leaderboard privacy switches
**Layer:** 4 (Social and AI)
**Skills:** `skill:postgres`, `skill:expo-app`, `skill:qa`
**Storyboard step:** Social
**Build**
- By default only the user sees their own row on any leaderboard.
- Three separate switches, all off by default, under the ranking and again in Profile under privacy: "Show me to the whole world" (name, tag and how much was lifted), "Show me in weight class rankings" (off means the user only appears in the everyone ranking, because a class reveals body weight to within 10 lb), and "Show my lift divided by body weight" (off means others see how much was lifted and a dash in the ratio column).
- Hidden values are never sent to other users' devices; the server leaves them out.
**Acceptance**
- [ ] A new account is invisible to everyone else on every leaderboard until a switch is turned on.
- [ ] With the ratio switch off, other users see a dash and the ratio is not in the data sent to them.
- [ ] With the weight class switch off, the user never appears inside any class for other users.
- [ ] The switches under the leaderboard and in Profile always show the same state.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-46.1 `skill:postgres` Three sharing settings per user, off by default, enforced in the leaderboard views and row-level rules so hidden rows and ratios never leave the server
- [ ] GYM-46.2 `skill:expo-app` The three switches under the ranking and in Profile, the "only you see this row" label, and the dash for hidden ratios
- [ ] GYM-46.3 `skill:qa` Follow-up validation: with two test accounts, check every combination of the three switches from the other account's view, and inspect the data sent to confirm nothing hidden is included

---

## GYM-47 AI coach: talk and video form check
**Layer:** 4 (Social and AI)
**Skills:** `skill:research`, `skill:ai`, `skill:expo-app`, `skill:qa`
**Storyboard step:** Coach
**Build**
- Coach is a button in the bottom bar (GYM-02), so it is always one tap away.
- Talk: a microphone button lets the user speak to the coach and hear the answer, as well as typing.
- Add a video: the user sends a clip of a lift. The coach analyses the form and answers with what looks good, what to fix and at which moments in the clip, and compares with the next video of the same exercise.
- Consent before the first upload, with a plain statement of where the video is kept and for how long, and a way to delete it. The not-medical-advice line stays under every answer.
- Research first: which speech and video analysis services work in an Expo app, what they cost per use, how accurate form feedback is, and the privacy rules for storing workout videos.
**Acceptance**
- [ ] A spoken question gets a spoken and written answer on iPhone, Android and web.
- [ ] A video of a lift gets feedback tied to moments in the clip, and the user can delete the video afterwards.
- [ ] No video is uploaded before consent is given.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-47.1 `skill:research` Compare speech and video form-analysis options for Expo: accuracy, cost per use, video length limits, storage and privacy rules; recommend one of each
- [ ] GYM-47.2 `skill:ai` Coach video analysis: send the clip, return feedback with timestamps, compare with the previous video of the same exercise, and keep the safety rules
- [ ] GYM-47.3 `skill:expo-app` Talk button, Add a video (record or choose), the consent screen, the video message and the form check reply per the mockup
- [ ] GYM-47.4 `skill:qa` Follow-up validation: test talk and video on iPhone, Android and web with good-form and bad-form clips, check the feedback is sensible, consent is asked first, and deleted videos are really gone

## GYM-78 Leaderboard after a workout: Finish or Ask AI for a critique, and a back button
**Layer:** 4 (Social and AI)
**Skills:** `skill:expo-app`, `skill:ai`, `skill:qa`
**Storyboard step:** 7 Leaderboard (after 6 Stats), leading to 3 Home or 10 AI coach
**Build**
- Asked for by Ryan on 2026-12-02: when you get to the Leaderboard there should not be a Resume button. It should say Finish, which brings you back Home, or let you ask the AI for a critique that reviews your workout and sets up your next workout. There should also be a back button in the upper left. Mockup boards: "7 Leaderboard" and "10 AI coach".
- When the Leaderboard is reached at the end of a workout (Finish, then Stats, then Done, GYM-72, GYM-76, GYM-73), the "workout in progress, Resume" bar is not shown.
- In its place a bar floats above the bottom bar (bottom right on tablet and web) with two buttons: "Finish" and "Ask AI for a critique".
- Finish closes out the workout and goes Home.
- Ask AI for a critique opens the AI coach with the workout just done already loaded. The coach opens with a critique of that workout in plain words (what went well, what to change, anything that looks off against earlier sessions) and a proposed next workout (exercises, sets, reps and weights) for the next time.
- The user can accept the proposed workout as it is, change it by talking to the coach, or leave it. An accepted workout is saved and offered on Home and on the Workout tab the next time.
- The critique is advice, not medical advice, and says so. It follows the references rule (physical therapist recommended sources) for any claim about exercise technique.
- A back button sits in the upper left of the Leaderboard and returns to Stats for that workout.
- When the Leaderboard is opened from the bottom bar with no workout just finished, the floating bar is not shown and the top bar is the normal one. (The mockup always shows the bar and the back button, because it cannot tell how the screen was opened.)
**Acceptance**
- [ ] After a finished workout the Leaderboard shows no Resume bar.
- [ ] Finish goes Home and the workout is closed.
- [ ] Ask AI for a critique opens the coach with a critique of the workout just done and a proposed next workout.
- [ ] Accepting the proposed workout saves it and it is offered the next time.
- [ ] The back button returns to Stats for that workout.
- [ ] Opened from the bottom bar with no workout just done, the Leaderboard shows no floating bar.
- [ ] It works on phone, tablet and web.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-78.1 `skill:expo-app` Leaderboard after a workout: no Resume bar, floating Finish and Ask AI for a critique, back button to Stats, shown only when arriving from a finished workout
- [ ] GYM-78.2 `skill:ai` Critique of the workout just done and a proposed next workout, with accept, change and save
- [ ] GYM-78.3 `skill:expo-app` AI coach screen opened from the Leaderboard shows the critique and the proposed workout, and an accepted workout is offered on Home and the Workout tab
- [ ] GYM-78.4 `skill:qa` Follow-up validation: on phone, tablet and web, finish a workout, reach the Leaderboard, check there is no Resume, check Finish goes Home, check the critique matches the workout done and the proposed workout can be accepted and shows up next time, and check the back button

## GYM-79 AI coach: the name everywhere, and every button on the page works
**Layer:** 4 (Social and AI)
**Skills:** `skill:expo-app`, `skill:ai`, `skill:device`, `skill:qa`
**Storyboard step:** 10 AI coach
**Build**
- Asked for by Ryan on 2026-12-02 while using the AI coach page on his phone: call it AI coach, and make sure all the buttons work. It builds on the earlier AI coach tickets and on GYM-78 (critique and next workout). Mockup board: "10 AI coach".
- The name is "AI coach" everywhere: the bottom bar tab (it said "Coach"), the side navigation on tablet and web, the page title, the message box ("Message the AI coach") and any button that leads there ("Ask the AI coach" on the Leaderboard).
- Quick questions: "Plan my week", "Swap an exercise" and "How many sets?" each send that question and the AI coach answers it from the user's logs, routine and favorites.
- Message box and Send: typing a message and pressing Send, or Enter, sends it. The message shows in the chat, the answer follows, and the box clears. An empty message is not sent.
- Talk: tapping it starts listening and shows that it is listening. Tapping again stops, and what was said is put in the message box so the user can check it before sending. Microphone permission is asked the first time, and a refusal shows a clear message.
- Add a video: opens the device's video picker or camera. The chosen video shows in the chat, and the AI coach replies with a form check that names what looks good and what to fix, with the time of each point. Size and length limits are stated before upload.
- Add to today's workout: on an answer that suggests exercises, adds them to today's workout and can be undone.
- Use this next time, Change it, Undo, and Finish and go Home on the next-workout card work as described in GYM-78.
- Every answer carries the "not medical advice" line where it gives training advice.
- Function review: before this ticket is closed, every control on the AI coach page is listed and checked (it does what its label says, it shows a clear message when it cannot, and it works on a slow connection), and the list with the result of each check is written in `docs/reviews/`.
**Acceptance**
- [ ] No screen says "Coach" alone; the tab, navigation, title and buttons all say "AI coach".
- [ ] Each of the three quick questions gets an answer based on the user's own data.
- [ ] Send and Enter both send; an empty message does not.
- [ ] Talk listens, shows that it is listening, and puts the words in the message box.
- [ ] Add a video uploads a chosen video and returns a form check.
- [ ] Add to today's workout adds the suggested exercises and can be undone.
- [ ] The function review is written, lists every control on the page, and every control passed.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-79.1 `skill:expo-app` Rename to "AI coach" in the bottom bar, side navigation, titles, message box and buttons
- [ ] GYM-79.2 `skill:ai` Quick questions and typed messages answered from the user's logs, routine and favorites
- [ ] GYM-79.3 `skill:device` Talk: microphone permission, listening state, and speech to text into the message box
- [ ] GYM-79.4 `skill:device` Add a video: picker or camera, limits, upload, and the form-check reply
- [ ] GYM-79.5 `skill:expo-app` Add to today's workout from an answer, with undo
- [ ] GYM-79.6 `skill:qa` Function review and follow-up validation: list every control on the AI coach page, check each one on phone, tablet and web, and write the result in `docs/reviews/`

---
# Layer 5: Future
Ideas for later; explore before committing.

## GYM-50 Bring your own AI account for photos and videos (future idea)
**Layer:** 5 (Future)
**Skills:** `skill:research`, `skill:auth`, `skill:ai`, `skill:qa`
**Storyboard step:** Coach and Progress photos
**Build**
- Far down the line, an idea only: let a user connect their own Claude, ChatGPT or Grok account, so their progress photos (GYM-12) and coach videos (GYM-47) are sent to and handled by their own AI account with a prompt from the app, and not kept on our servers.
- This links back to the open decision on GYM-47 and GYM-19: where coach videos and photos are stored, for how long, and with what consent.
- Known snags to research before anything is built: these accounts are not storage (a clip can be analysed there but not pulled back later); a normal subscription cannot be plugged into another app, so users would need a developer key; and each provider has its own rules on images of people.
- An alternative with the same privacy benefit to compare against: keep the media on the user's phone or in their own iCloud or Google Drive, and only send a clip out when they ask for a check.
**Acceptance**
- [ ] A written recommendation: go ahead, use the on-device or own-cloud alternative, or drop the idea, with the reasons.
- [ ] Nothing is built until Ryan approves the recommendation.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-50.1 `skill:research` What each provider (Claude, ChatGPT, Grok) allows: connecting a user's own account or key from a third-party app, image and video limits, cost to the user, and privacy rules
- [ ] GYM-50.2 `skill:auth` Design sketch for connecting a user's own AI key safely, compared with on-device and own-cloud storage
- [ ] GYM-50.3 `skill:ai` Prompt design for photo comparison and video form checks that works across the providers
- [ ] GYM-50.4 `skill:qa` Follow-up validation, if built: a connected account receives the media, our servers keep none of it, and disconnecting removes access

---

## GYM-27 360° walkaround video turns into a new exercise (future)
**Layer:** 5 (Future)
**Skills:** `skill:3d-player`, `skill:ai`, `skill:research`
**Storyboard step:** suggestion box, new "Submit a new exercise" option
**Build (exploration first)**
- A user records a 360° walkaround video of someone doing an exercise on a machine and submits it as a new-exercise suggestion.
- AI checks whether the exercise is already in the library. If it's new, a pipeline estimates the body pose from the video, retargets it onto the Studio clay rig, and drafts an animation with a name and muscle map.
- Every draft goes to you for review in the admin view; nothing is added to the library automatically.
**Acceptance (for the exploration)**
- [ ] A written feasibility report: which pose-estimation and video-to-3D tools fit, accuracy on 5 test videos, cost per submission.
- [ ] A prototype that turns one test video into a draft Studio clay animation you can review.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-27.1 `skill:research` Feasibility: compare pose-estimation and video-to-3D tools on 5 test walkaround videos, with accuracy and cost per submission
- [ ] GYM-27.2 `skill:ai` Pipeline prototype: video → pose → duplicate check against the library → draft name and muscle map
- [ ] GYM-27.3 `skill:3d-player` Retarget an estimated pose onto the Studio clay rig as a draft animation for admin review
- [ ] GYM-27.4 `skill:qa` Follow-up validation: check every function in this ticket (360° walkaround video turns into a new exercise (future)) works on phone, tablet and web before it goes to production, and write the result in `docs/validation/`

## GYM-64 Review ACSM as our main reference source (later in the project)
**Layer:** 5 (Future)
**Skills:** `skill:research`, `skill:gym-domain`, `skill:qa`
**Storyboard step:** 5 (Exercise page, "Why it works") and the coach
**Build**
- Asked for by Ryan on 2026-12-01: a physical therapist recommended the American College of Sports Medicine (ACSM, https://acsm.org/) as a really good website, and we should use it as references if we can. Ryan wants it used as a skill, written in the Claude notes, and reviewed later, way further into the project. This ticket is that later review.
- Already done on 2026-12-01: the skill `.claude/skills/acsm-references/SKILL.md` (look at ACSM first, then other peer-reviewed sources, then reputable websites, with the checking rules), a note in CLAUDE.md, and the skill added to the routing table for the research, gym-domain and AI lanes. CLAUDE.md, GYM-35 and GYM-39 already listed ACSM among the sources; the new part is that ACSM comes first.
- The review, when the project gets there:
  - Go through what ACSM publishes (position stands, guidelines, consensus statements, its journals, Exercise is Medicine) and list what applies to the app: which exercises, which set, rep, load and rest rules, which coach topics.
  - Measure how many exercises in the library have an ACSM source for the exact exercise, the closest movement, or general guidance only.
  - Check every ACSM reference already in the app still opens and still says what we say it says.
  - Check how ACSM lets its material be linked, quoted and summarized, and whether any of it needs permission.
  - Ask the physical therapist to look at a sample of "Why it works" summaries that use ACSM, and for any other sources she would put at the same level.
  - Update the `acsm-references` skill and the `exercise-science` skill (GYM-24.13) with what was learned.
- Related: GYM-35 (exercise guide), GYM-39 (research links for every exercise), GYM-58 (references for the four demo exercises), GYM-19 (AI coach).
**Acceptance**
- [ ] A written review lists what ACSM covers for the app and how many exercises have an ACSM source at each level of closeness.
- [ ] Every ACSM reference in the app has been reopened and confirmed.
- [ ] The rules for linking and summarizing ACSM material are written down.
- [ ] The physical therapist's feedback is recorded, and any change to the source order is put to Ryan for approval.
- [ ] The `acsm-references` skill is updated to match.
**Skill tasks** (each becomes its own issue)
- [ ] GYM-64.1 `skill:research` Review what ACSM publishes, what applies to the app, the linking and quoting rules, and write the review
- [ ] GYM-64.2 `skill:gym-domain` Count how many library exercises have an ACSM source for the exact exercise, the closest movement, or general guidance only
- [ ] GYM-64.3 `skill:research` Collect the physical therapist's feedback on a sample of summaries and update the `acsm-references` and `exercise-science` skills
- [ ] GYM-64.4 `skill:qa` Follow-up validation: reopen every ACSM reference used in the app and confirm each loads and says what the app says it says
