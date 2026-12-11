# a10-scope-rollback: what to keep, park or roll back in gymbro

Area: Ryan said he may roll back features to keep gymbro cheap (close to free to run) and focused on (1) workout ideas when he is tired of his routine and (2) tracking what he has done. This file uses openGym as the yardstick for how small a focused app can be, then sorts gymbro's features into keep, park and roll-back candidates.

Sources: opengym.ch pages fetched 2026-12-10/11 (stored copies), Supabase and Cloudflare R2 pricing pages, gymbro repo (CLAUDE.md, docs/decisions.md, frontend-tickets.md), /home/user/work/gym-issues.txt and gym-ticket-headings.txt, and a byte-level look at the GLB files in /home/user/gym/exports and gymbro/assets/models.

## 1. What I found about openGym (facts, with URLs)

- One builder (Duarte Santos), drafting much of the code with Claude Code; it "still runs on the same homelab server it started on." No funding described beyond Buy me a coffee and Ko-fi. https://opengym.ch/about.html
- Free, AGPL-3.0, no subscription, no account, no ads, no telemetry. https://opengym.ch/
- The phone is the account: the mobile app needs no server at all. Data stays on the phone; one-tap JSON export and import is the backup. A self-hosted server (Docker) is optional, only for sync across devices and passkey profiles. https://opengym.ch/docs.html , https://opengym.ch/
- Exercise library: 5,632 exercises with animated demos, search and filters, plus your own exercises. The demos are licensed from Gym visual and bundled inside the app at a small size (Standard APK 180 px, Plus 240 px, HD 360 px). Text came partly from an MIT dataset (ExerciseDB via a public dataset). No per-view download, so no hosting bill for media. https://opengym.ch/docs.html
- Core flow: a routine per weekday; today's session opens with last time's weights filled in; rest timer; personal records flagged; edit past workouts and records recalculate; progression rules (linear, Greyskull LP, double progression, added time). https://opengym.ch/
- History: body-weight chart with goal line, year heatmap and streaks, muscle map (volume balance, fatigue, recency), estimated 1RM. https://opengym.ch/
- Ideas when bored: a public routine library of 21 free routines at https://opengym.ch/routines/ , filterable by goal, days per week, session length, equipment, level, muscle focus and split; sortable by newest, most copied, A to Z, shortest. Each one can be added to the app (one day beside your plan without changing it, a whole plan file, or a QR code).
- AI coach: off by default, bring your own AI provider key; changes need approval and can be undone; via your own key the phone calls the provider directly, limited to 10 runs a day. So the app owner pays nothing for AI. https://opengym.ch/ , https://opengym.ch/docs.html
- Imports from FitNotes, Strong, Hevy and Apple Health. https://opengym.ch/
- What openGym does not have: no social feed, no friends, no leaderboards, no comments, no paid tier, no cloud account in the mobile app ("No sync across devices"), no 3D model, no working-muscle highlight on a body (it has a muscle map of your training instead). https://opengym.ch/

The lesson: a full-featured tracker that people praise can run on one home server, or on no server at all, because all the expensive parts (accounts, sync, media hosting, AI, moderation) are either left out, optional, or paid for by the user.

## 2. Comparison with gymbro for this area

### What openGym does cheaply that gymbro could copy
- Local-first logging. gymbro already logs offline and syncs later (GYM-89.5, GYM-92.3). openGym goes one step further: the server is optional. For Ryan's own use, a "no account needed, history on the phone, export a file" mode would cost nothing to run.
- Bundled small demo media, big 3D only on demand. openGym ships small looping demos inside the app; gymbro already plans a still picture per exercise (GYM-237) and muscle group pictures (GYM-236). Those stills are the cheap way to browse; load the 3D model only when someone opens the exercise.
- AI as bring-your-own-key, off by default. gymbro pays for Claude Sonnet calls for every Pro user (30 a day, decisions 2026-12-08). openGym's model costs the owner nothing.
- A ready-made routine library for "I'm bored, give me something new." gymbro has nothing like the 21 browsable routines.
- JSON export and import of your whole history (and imports from Strong and Hevy). gymbro has neither (grep found no export or backup ticket).

### What gymbro does better
- The 3D Studio clay library (2,871 exercises with working muscles) is far richer than 180 px licensed GIFs. It is the real differentiator and should stay.
- Prefilled weights from last time, per-set editing, standard sets and reps (GYM-89, GYM-90) already match openGym's guided session.
- Stats by week, month, quarter and year with a combined pounds and reps chart (GYM-33, GYM-65, GYM-84).

### Big finding on the 3D library's hosting cost
- The full library in /home/user/gym/exports is 2,871 GLB files, about 4.0 GB (median 1.45 MB, max 2.2 MB each, no Draco or meshopt compression). The 50 bundled in the app are about 70 MB, already over the 50 MB install budget (noted in GYM-238 and GYM-241).
- About 79 percent of every file is the same character body. In barbell-bench-press, bench-dip and barbell-deadlift the body mesh is byte-identical (same position, normal, skin and color data, 1.14 MB). The animation itself is only about 180 KB, and equipment meshes are a few KB.
- So the library ships the same body roughly 2,871 times (about 3.3 GB of repeats). Shipping the body once inside the app (about 1.1 MB, less compressed) and downloading only animation plus equipment per exercise would likely cut each download to roughly 200 to 300 KB and the whole library to under 1 GB. Mesh compression would cut more. This needs a 3D lane check (Tom / GYM-238, GYM-241) before anyone relies on it, but it is the single biggest cost lever.
- Hosting numbers (pricing pages fetched 2026-12-10/11):
  - Supabase Free: 1 GB storage, 5 GB egress a month, 50 MB max file, projects pause after a week of inactivity. The full 4 GB library does not fit; the top 250 (about 360 MB) does. 5 GB egress is about 3,400 full-size model downloads a month. https://supabase.com/pricing.md
  - Supabase Pro: 25 dollars a month, 100 GB storage, 250 GB egress (cached egress 250 GB, then 3 cents per GB; uncached 9 cents per GB). Ryan already decided a paid Pro production project before real users (GYM-214). https://supabase.com/pricing.md
  - Cloudflare R2: 10 GB storage free each month, 10 million reads free, and no egress charge at all; 1.85 cents per GB-month after that from 2027-01-01. The whole library fits in the free tier today and its downloads are free. https://developers.cloudflare.com/r2/pricing/index.md
- Takeaway: keep the library, but host models on R2 (or similar zero-egress storage), split out the shared body, and use stills for browsing. That makes the differentiator close to free to serve.

## 3. Sorted feature list

Legend: value to Ryan's goal (ideas = goal 1, history = goal 2). GYM numbers from gym-issues.txt and gym-ticket-headings.txt.

### A. Core: keep

| Feature | GYM | Why keep (one line) |
|---|---|---|
| 3D exercise library and player (Studio clay, top 50, then top 250) | GYM-07, GYM-52, GYM-54, GYM-235, GYM-238, GYM-240 | The differentiator and the main source of workout ideas; flag: hosting cost, fix via R2 and shared body (above). |
| Still picture per exercise and muscle group pictures | GYM-236, GYM-237 | Cheapest way to browse ideas; lets lists skip 3D loading. |
| Models from storage, saved on the phone after first open | GYM-241, GYM-53 | Keeps install under 50 MB and each model is fetched once; point the bucket at zero-egress storage. Note: this is a download-on-open cache, which fits the 2026-12-05 "no offline downloads" decision (GYM-124) only if the explicit Download all button stays out. |
| Home with muscle group tiles, favorites, recent workouts | GYM-05, GYM-86, GYM-14, GYM-206 | Fast way into the library; no running cost. |
| Pick exercises, muscle group list, Search all exercises, nickname search | GYM-06, GYM-70, GYM-83, GYM-13, GYM-96, GYM-120, GYM-122, GYM-129, GYM-131 | This is the "go through a list for ideas" flow. Keep search simple (Postgres text search, no AI). |
| Easier, harder and similar exercises | GYM-45, GYM-62 | Directly answers "tired of my routine"; data job, no running cost. |
| "Not done in N days" on favorites | GYM-143 | Cheap nudge toward variety. |
| How to do it (collapsed), basic steps | GYM-57 | Helps try a new exercise safely; static text. |
| Set logging, prefilled from last time, per-set edit, add or remove sets, limits | GYM-08, GYM-88, GYM-89, GYM-90, GYM-91, GYM-137, GYM-138 | Goal 2 itself. |
| Workout in progress, Finish, Undo | GYM-72, GYM-76, GYM-92 | Needed to log reliably. |
| Offline logging with sync, no duplicates | GYM-89.5, GYM-92.3 | Logging in a basement gym; small cost. |
| Stats: week, month, quarter, year; chart; where you left off | GYM-10, GYM-33, GYM-61, GYM-65, GYM-84, GYM-141, GYM-142, GYM-144 | Goal 2. Flag: GYM-94 locks Stats behind Pro. For Ryan's own goal, history should be free; consider moving Stats to Free (see roll-back list, Pro plan). |
| Records and comparison with last time; record celebration | GYM-226, GYM-203 | Cheap and motivating; computed from the user's own log. |
| Saved workouts (save, load, remove, restore) | GYM-81.4, GYM-125, GYM-126, GYM-127, GYM-128, GYM-192, GYM-201 | Lets him keep and rotate routines. |
| lb and kg | GYM-202 | Basic correctness. |
| Postgres data model, row-level security, one minimal sign-in | GYM-01, GYM-03 (email link or Apple only), GYM-208 | Needed if the server stays; Delete account is required by Apple when accounts exist. |
| Workout settings, one goal and one style setting sets and reps | GYM-38, GYM-180, GYM-183, GYM-194, GYM-195 | Helps vary training; keep it to one screen as decided. |
| Navigation shell | GYM-02, GYM-95 (trimmed to fewer lines once social items go) | Needed. |
| GYM-272 week calendar strip | GYM-272 | Already split out; fits goal 2 well and costs nothing (data is already logged). |

### B. Nice later: park (not wrong, just not now)

| Feature | GYM | Why park |
|---|---|---|
| Rest of the 2,871 library beyond the top 250 | GYM-54, GYM-242 | Upload once the shared-body split is done; research and testing per exercise is the real cost. |
| Exercise guide with checked research and citations, ACSM review, research links | GYM-35, GYM-39, GYM-58, GYM-64 | Valuable for trust but heavy human and AI review work; not needed for ideas or history. |
| YouTube videos per exercise (matched), user YouTube links with approval | GYM-40, GYM-56, GYM-135, GYM-26 | Embeds are free to host but need matching and moderation; later. |
| Stretching and mobility | GYM-36 | Off the two goals for now; already "Coming soon" (GYM-123). |
| Cardio | GYM-34 | Already "built last"; keep parked. |
| Share workouts and routines by link or QR | GYM-25 | Fun, cheap-ish, but needs a server endpoint; later. |
| Routine sequencer (next exercise) | GYM-09 | Useful polish; the pick list already orders the workout. |
| Profile basics: body weight log and trend, height | GYM-11 (body section), GYM-165, GYM-166 | Fine to keep small; the name#tag rules only matter with social. |
| Weekly focus switch | GYM-38 (focus part) | Already reduced to one goal (GYM-195); revisit later. |
| Progression rules (linear, double progression) | NEW idea, see section 4 | openGym has it; nice later. |

### C. Cost-heavy or off-goal: candidates to roll back

| Feature | GYM | Why roll back (one line) |
|---|---|---|
| AI coach (owner-paid Claude Sonnet, 30 messages a day per Pro user), critique after workout, talk, video form check | GYM-19, GYM-47, GYM-78, GYM-79, GYM-133, GYM-177, GYM-178, GYM-179, GYM-196, GYM-224 | Biggest per-user running cost and a whole tab; ideas can come from a free "Give me ideas" list instead. If kept, make it bring-your-own-key and off by default like openGym. |
| Daily AI feedback report | GYM-17 | Daily Claude cost for a feature that only matters with many users. |
| Developer panel that drafts tickets with Claude and opens GitHub issues | GYM-43, GYM-77, GYM-184, GYM-185, GYM-223 | Internal tooling inside the app, Claude cost plus security surface; Ryan can file tickets from GitHub or chat. |
| Leaderboards, world ranking, weight classes, age groups, cheat-hold review | GYM-21, GYM-46, GYM-67, GYM-68, GYM-71, GYM-147 to GYM-152, GYM-191, GYM-225 | Off both goals, needs moderation of held lifts and server queries; also occupies a bottom tab. |
| Challenges (already pushed to a future layer) | GYM-153 to GYM-156 | Already deferred; keep it that way. |
| Friends, Social tab, friend requests, QR, Facebook friends, contacts hashing, consent screens, activity feed, kudos | GYM-20, GYM-87.2, GYM-157 to GYM-164, GYM-168, GYM-204 | Off-goal, Meta app review, privacy work and a tab; the biggest scope sink after AI. |
| Progress photos and posted photo comparisons | GYM-12, GYM-66.3, GYM-87.3, GYM-171 to GYM-176, GYM-198, GYM-205, GYM-207 | Photo storage and egress cost plus privacy risk; body weight chart covers progress for goal 2. |
| Open comments on every exercise, replies, reports | GYM-15, GYM-63, GYM-136 | Needs daily moderation by Ryan; off-goal. |
| Suggestion box on every exercise | GYM-16 | Useful only with many users; a single "report a problem" email link is free. |
| Form videos uploaded by users (60 s, 100 MB) | GYM-26 (upload part), GYM-79.4 | Video storage and egress is the most expensive kind of hosting; already out of first release (GYM-47). |
| 360 walkaround video to new animation | GYM-27 | Heavy compute, future anyway. |
| Bring your own AI account for photos and videos | GYM-50 | Only matters if photos and video stay. |
| Pro plan, paywall, ads, Go Pro page, RevenueCat, AdMob, cancel and renewal flows, notifications | GYM-42, GYM-74, GYM-75, GYM-82, GYM-94, GYM-111 to GYM-117, GYM-121, GYM-145, GYM-146, GYM-150, GYM-151, GYM-169, GYM-170, GYM-176, GYM-186 to GYM-189, GYM-197, GYM-199, GYM-200 | If the app is meant to be cheap and personal, billing adds a lot of build and test work; and Pro currently locks Stats, which is goal 2. At minimum move Stats to Free. Roll back fully if he no longer plans to sell it. |
| Custom profile name#tag rules, number picking, profile picture | GYM-11 (tag parts), GYM-94.4, GYM-94.5, GYM-169, GYM-170, GYM-197 | Only needed for social and leaderboards. |
| Rich sign-in: Facebook, Google, Apple, magic link, two-factor for all, password rules, warning emails | GYM-03, GYM-97, GYM-101 to GYM-110, GYM-167, GYM-227, GYM-228 | Each provider is its own review and test burden; one method (Apple on iPhone plus email link) is enough. Keep two-factor only for owner and developer accounts as decided. |
| Rust services on Fly.io (api and worker) separate from Supabase | GYM-215, GYM-216, GYM-217, GYM-219 | A second always-on bill; with AI, billing and social gone, Supabase plus row-level security covers logging and history. |
| Process overhead: daily full-app walkthrough, daily team meetup with research, 10-times testing of every function, Steve, L1/L2/L3 agents | GYM-28, GYM-37, GYM-41, GYM-29, GYM-100 testing rule | Not app running cost, but daily Claude usage and build time; scale it down to match a smaller app. |

## 4. Ideas

| Idea | Value for core goal | Cost to build | Cost to run | Status |
|---|---|---|---|---|
| Host GLB models on zero-egress storage (Cloudflare R2) instead of Supabase Storage | High (keeps the library free to serve) | Low | Low (whole library fits R2 free tier) | NEW (changes GYM-241's bucket) |
| Split the shared Studio clay body out of every GLB; ship body once, download only animation and equipment per exercise; add mesh compression | High | Medium (3D lane check needed) | Low (about 5 times smaller downloads, library likely under 1 GB) | NEW |
| Browse with stills, load 3D only when an exercise is opened (no 3D looping previews in lists) | High | Low | Low | COVERED in part by GYM-237; the "no 3D in lists" rule is NEW (GYM-06 asks for looping animated previews) |
| "Give me ideas" button: pick exercises in today's muscle groups that you haven't done in 30 days or have never done, using easier/harder/similar links | High (goal 1) | Low | Low (a database query) | NEW (builds on GYM-143, GYM-45, GYM-62) |
| Ready-made routine library like openGym's (filters: goal, days, time, equipment, level), each loadable as a saved workout | High (goal 1) | Low to medium (content plus GYM-125 load flow) | Low (static JSON) | NEW |
| Export and import my history as a file (JSON or CSV); import from Strong and Hevy | Medium (goal 2, keeps history safe and portable) | Low | Low | NEW |
| Local-first personal mode: no account needed, history kept on the phone, account only for sync | Medium (cuts auth and server cost to zero for solo use) | Medium | Low | NEW |
| Move Stats from Pro to Free | High (goal 2) | Low | Low | NEW (changes GYM-94) |
| AI coach as bring-your-own-key, off by default | Medium | Medium | Low (owner pays nothing) | NEW (changes GYM-19) |
| Year heatmap and streaks on Stats | Medium | Low | Low | NEW; close to GYM-272, which already covers the week strip |
| Progression rules per routine (linear, double progression) | Medium | Medium | Low | NEW (GYM-183 sets standard sets and reps, not progression) |
