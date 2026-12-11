# r01-feature-list: the full openGym feature list, its release history, and what gymbro has

Researcher: r01-feature-list. Date: 2026-12-11.
Sources read: the opengym.ch home page, docs, routines catalogue and one routine page, about, privacy, brand, the Italian home page and the API reference; the App Store listing; the Garmin Connect IQ listing; the AlternativeTo page.
Not read: the Google Play testing page (Play blocks automated reading), the GitHub CHANGELOG (the brief says another team covers the repo), and the body of the browser demo (it is a JavaScript app, and the fetch only got its page header). The App Store copy I could read was saved on 2026-11-27, so it may not show a version released since then.

How "gymbro has it?" was checked: I searched the ticket titles in /home/user/work/gym-issues.txt and gym-ticket-headings.txt, then the ticket text in /home/user/gym/frontend-tickets.md, and the pending idea list in research/idea-tickets.md (IDEA-01 to IDEA-12, all still waiting for approval).
- COVERED GYM-n means a ticket exists.
- IDEA-n means it is only a pending research idea.
- NO means no ticket.
- REMOVED means Ryan chose to take it out.

---

## 1. What I found about openGym

### 1.1 Who makes it, how it is paid for, and how recent it is
- One developer, Duarte Santos (Switzerland), builds it with Claude Code. It started in early summer 2026 as a page for one user on his home server. Source: https://opengym.ch/about.html
- v1.0.0 was open-sourced on 20 July 2026 under the AGPL-3.0 licence, with a library of 1,324 exercises. Source: https://opengym.ch/about.html
- It is free, with no paid tier, no ads, no account and no telemetry. "There is no commercial edition waiting behind a curtain." The only income is donations: Buy me a coffee, Ko-fi and GitHub Sponsors. The managed host ElfHosted sponsors it and sells hosting at 1 dollar for a 7-day trial. Sources: https://opengym.ch/ and https://opengym.ch/docs.html
- What it costs to run: the mobile app needs no server at all, because all data stays on the phone. The optional self-hosted server is plain Node with two dependencies and stores everything in JSON files. The AI coach uses the user's own API key, or a local Ollama model. Source: https://opengym.ch/docs.html
- Popularity: the meta description says "8,000+ on GitHub". AlternativeTo shows 8,317 stars, 1,047 forks and 156 open issues. The App Store shows 5.0 stars from 47 ratings, and every review shown is 5 stars. Garmin shows 3.8 stars and more than 1,000 downloads. Sources: https://opengym.ch/, https://alternativeto.net/software/opengym/about/, https://apps.apple.com/app/id6822275400 and https://apps.garmin.com/apps/62e66310-66de-4bdd-8e40-5d2c0d853a08

### 1.2 Release history (it ships very fast)
| Version | Date (2026) | What came in | Source |
|---|---|---|---|
| 1.0.0 | 20 July | Open source; Docker self-hosting, passkey profiles, guided workouts, 1,324 exercises | about.html |
| 1.4.0 | before late October | Exercise images moved into the image (the docs mention "older than v1.4.0") | docs.html |
| 1.4.2 | 23 October | First App Store release, for iPhone and Apple Watch | App Store and the docs FAQ |
| 1.4.3 | 26 October | Fixes an iOS 15.5 to 16.3 launch bug; adds a Halloween theme and icons, gym-arrival reminders, Lock Screen rest controls, RPE/RIR on the Watch, Apple Health heart rate and weigh-in import, CSV export, a one-tap backup exercise, and Swedish | App Store |
| Play closed test | 3 November | Google Play closed testing starts (12 testers for 14 days are needed) | docs.html FAQ |
| 1.4.4 | 3 November | Redesigned Home and Stats; optional modules that hide unused features without deleting data; per-set comparison with last session; weekly sets per muscle; spoken cues; strength levels; monthly challenges; NFC stickers; Siri and Shortcuts; new widgets; imports from Liftosaur, Liftoff, StrongLifts, Fitbod and JEFIT | App Store |
| Garmin 1st | 9 November | Garmin Connect IQ watch app | Garmin listing |
| 1.4.5 | 15 November | Watch redesign and a rest timer shared between Watch and phone; Live Activity and widgets; circuits, AMRAP, EMOM, Tabata and run/walk; an AI coach that builds routines as a preview you approve; voice cues; share cards; resistance bands; drop sets; tempo; a daily check-in; a journal; six new languages. The docs also list trainers and gyms, OIDC sign-in, Strava and MCP over HTTPS | App Store and docs.html |
| 1.4.6 | about 24 November (the Garmin build is dated then) | The current site download. The docs say it aims at Google Play availability, F-Droid, Wear OS leaving beta, marking sets on the watch, and routine folders | opengym.ch and the Garmin listing |
| Later (roadmap) | n/a | The rest of the progression engine, a free AI coach that runs on the phone, database storage | docs.html FAQ |

Releases come "every one to two weeks". Today (11 December) the site still shows v1.4.6, about 17 days after its build. The brand guide was updated on 9 November and the privacy policy on 31 October.

### 1.3 Platforms
- iPhone, iPad, Apple Watch, Mac on Apple silicon and visionOS (App Store, iOS 15.5 or later, 425 MB).
- Android 7.0 or later, as signed APKs in four builds: Standard 317 MB, Plus 426 MB, HD 761 MB, and Offline, which has no internet permission at all.
- Google Play is in closed testing.
- Wear OS (beta) and Garmin Connect IQ (102 KB).
- A web app you host yourself with Docker, which also installs as a home-screen app (PWA).
- A browser demo that keeps its data in the browser and doubles as a free plan editor.
- 27 interface languages.
Sources: https://opengym.ch/, docs.html and the App Store.

### 1.4 Full feature list, with gymbro status
In the "gymbro has it?" column:
- C GYM-n = COVERED by that ticket.
- IDEA-n = only a pending research idea.
- NO = no ticket.
- REMOVED = Ryan took it out.
- PART = partly covered.

**A. Workout ideas and plans (Ryan's number one goal)**
| openGym feature | Source | gymbro has it? |
|---|---|---|
| Public routines catalogue on the website: 21 free routines (PPL, 5x5, upper/lower, kettlebell, hotel room, bands, desk backs and more). Each shows goal, level, days a week, minutes, exercise count and equipment | opengym.ch/routines/ | NO. gymbro has styles (GYM-38, GYM-180) and Saved workouts (GYM-125 to 128), but no browsable library of ready routines |
| Catalogue filters: goal, days a week, session length, equipment (with "hide routines that need gear I didn't tick"), level, muscle focus, split and language; quick chips (No equipment, At home, Beginner friendly, 30 minutes or less); sort by Newest, Most copied, A to Z or Shortest | routines/ | NO |
| Each routine page: days with exercises and sets x reps, weekly volume per muscle (main movers count 1 set, helpers half a set), equipment list, related routines, licence CC BY 4.0, date added | routines/ppl/ | NO |
| One-tap "copy this day into the app", a JSON plan file for the whole week, and a QR code per day | routines/ppl/ | PART. GYM-25 covers sharing by link or QR |
| "Share yours": users submit routines | routines/ | NO |
| 4 starter plans in the app | App Store | NO (closest is GYM-38 styles) |
| Weekly plan, one routine per weekday, one-tap start of today's session | docs.html | NO (Start workout is GYM-118; there are no weekday plans) |
| Rotating schedule for irregular weeks (a reviewer praised this) | App Store | NO |
| Move one date without editing the plan | docs.html | NO |
| Week starts on Monday or Sunday, and every weekly total follows it | docs.html | NO (GYM-272 may need this) |
| On rest days, Home names the next training day | docs.html | NO |
| Muscle body diagram on Home, on the plan and on each routine, showing what the session trains | docs.html and App Store | PART. The player highlights muscles (GYM-07) and group tiles have pictures (GYM-236) |
| Replace an exercise in a routine but keep its sets, reps and weight; a one-tap "backup exercise" | docs.html and App Store | PART. GYM-45 and GYM-62 cover easier, harder and similar exercises |
| Routine folders (in 1.4.6) | docs.html | NO |
| AI coach Plan mode: a short intake, then it builds a week; also Review, Debrief and Improve one routine; changes come as cards you accept, and can be undone | docs.html | C GYM-19, GYM-196, GYM-177 |
| Freestyle session with no routine, prefilled from last time | docs.html | C (gymbro's pick flow is freestyle by design: GYM-44, GYM-118) |
| Share a routine as a small file or a printable PDF; importing merges rather than overwrites | docs.html | C GYM-25 for file or link; NO for PDF |

**B. Logging a workout**
| openGym feature | Source | gymbro has it? |
|---|---|---|
| Weights prefilled from last session | docs.html | C GYM-07, GYM-08, GYM-89 |
| Per-set comparison with last session | App Store 1.4.4 | C GYM-226, GYM-61 |
| PR detection and call-out | docs.html | C GYM-203 |
| Rest timer: pausable, per exercise, works with the screen locked, ±15 s from the notification, Lock Screen and Watch controls, optional screen flash | docs.html and App Store | REMOVED GYM-85 (Ryan, 2026-12-02); also IDEA-05 |
| Progression rules: linear, Greyskull LP, double progression, timed; per routine with per-exercise override; deloads on stalls; planned deloads; targets explain why | docs.html | NO (GYM-78 uses the AI coach for "go up next time") |
| Supersets, planned or made mid-session, with one rest per round | docs.html | PART. A superset style exists (GYM-38, GYM-180); IDEA-06 |
| Drop sets and rest-pause from a menu on each set | docs.html and App Store | PART. A drop-set style exists (GYM-38); NO menu per set |
| Warm-up sets left out of 1RM, progression and fatigue | docs.html | NO (IDEA-08) |
| Timed sets (planks, hangs, carries) with a work timer | docs.html | PART. GYM-36 has hold timers for stretches only |
| Bodyweight exercises with no load column; dip belt adds load | docs.html | NO ticket found |
| Reps per side for one-arm or one-leg work | docs.html | NO (GYM-36 covers left and right for stretches) |
| Plate math per side, and plates per set from the plates you own | docs.html | NO (IDEA-08) |
| RIR or RPE per set, optional | docs.html | NO |
| Tempo | App Store 1.4.5 | NO |
| Circuits, AMRAP, EMOM, Tabata, run/walk | App Store 1.4.5 | NO |
| Cardio logged as time and speed | docs.html | C GYM-34 (built last) |
| Add or remove an exercise mid-session | docs.html | C GYM-91 for sets; PART for exercises |
| Edit a saved workout (weights, sets, exercises, date, time, duration) | docs.html | PART. GYM-90 edits sets during a workout; NO for editing finished workouts |
| Log a past or paper workout with date and time; ask if one exists that day; backfilled workouts don't claim PRs | docs.html | NO |
| Attach up to 6 photos or videos to a workout | docs.html | PART. GYM-26 (form video per exercise) and GYM-12 (progress photos) |
| "Don't count for progression" switch | docs.html | NO |
| Screen stays awake during a workout | docs.html | NO |
| Voice cues and spoken cues | App Store 1.4.4 and 1.4.5 | NO (GYM-47 is voice for the AI coach) |
| Animation shown full size, small or hidden | docs.html | NO |
| In-workout history: best sets, estimated 1RM, and the last 10 sessions | docs.html | C GYM-61 |
| Body weight asked for at the first session | docs.html | PART. GYM-11 (Profile) |
| Copy a workout as text, or save it as a routine | docs.html | C GYM-141, GYM-192 for saving; NO for copy as text |
| Daily check-in and journal | App Store 1.4.5 | NO (GYM-76 is a private workout note on Stats) |

**C. Tracking over time (Ryan's number two goal)**
| openGym feature | Source | gymbro has it? |
|---|---|---|
| Week strip on Home with dots on trained days | Ryan's screenshot | C GYM-272 |
| Yearly activity heatmap shaded by session length, with streaks | docs.html | NO (GYM-272 option C is a month view) |
| Streaks, weekly workout counts, totals, badges | docs.html | PART. Streaks only on leaderboards (GYM-21) |
| Estimated 1RM per exercise, with a calculator (no estimate above 12 reps) | docs.html | C GYM-61, GYM-65; IDEA-07 |
| PR list per exercise | docs.html | C GYM-203, GYM-226 |
| Muscle map with three views: Balance (volume and untrained muscles), Fatigue (recovery weighted by effort) and Strength (time since trained) | docs.html | NO (IDEA-03 heat map). "Not done in N days" is GYM-143 |
| Weekly sets per muscle | App Store 1.4.4 | NO |
| Strength levels | App Store 1.4.4 | PART. Strength ÷ body weight (GYM-21, GYM-33) |
| Structural Balance: lift ratios against Poliquin, Thibaudeau and ATG, naming the weakest link | docs.html | NO |
| Body weight chart with a goal line and colours for progress | docs.html | PART. GYM-11 has the body weight trend; NO goal line |
| Side-by-side progress photos | App Store | C GYM-12, GYM-173 |
| Stats by week, month, quarter and year | n/a | C GYM-33, GYM-65 (gymbro is stronger here) |
| Monthly challenges | App Store 1.4.4 | C GYM-21; put off to later in GYM-153 |
| Share cards (an image of a workout) | App Store 1.4.5 | PART. GYM-139 shares a workout |

**D. Exercise library**
| openGym feature | Source | gymbro has it? |
|---|---|---|
| 5,632 exercises with licensed Gym Visual animations (male or female) | docs.html | C. 2,871+ own 3D Studio clay animations with muscles highlighted (GYM-235, GYM-240); male only, with a hook for female |
| Descriptions and step-by-step instructions in 17 languages | docs.html | C GYM-35, GYM-57 (English) |
| Typo-tolerant search; filters by body part, type and owned equipment | docs.html | C GYM-13 search with nicknames; equipment filter in GYM-51 and GYM-70; owned-equipment profile is IDEA-04 |
| Custom exercises (name and body part, plus a photo, GIF or video and a link; location data stripped) | docs.html | NO (CLAUDE.md: nothing joins the library without Ryan's approval) |
| YouTube video cards that load only when tapped | privacy.html | C GYM-40, GYM-56, GYM-135 |
| Favourites sort first everywhere | docs.html | C GYM-14, GYM-206 |

**E. Data, import and export**
| openGym feature | Source | gymbro has it? |
|---|---|---|
| Import from FitNotes, Strong, Hevy (CSV and the Hevy API), Gravl, Liftosaur, Liftoff, StrongLifts, Fitbod, JEFIT, Apple Health weight, and any CSV; preview first; running it twice makes no duplicates | docs.html and App Store | NO (IDEA-09) |
| One-tap JSON backup, CSV export, restore on any device | docs.html | NO (IDEA-09) |
| kg or lb, converting all values or only the label | docs.html | C GYM-202 |
| Optional read-only MCP server (8 tools) so Claude Desktop can read your history | docs.html | NO |
| Webhooks, Strava, scoped API tokens, iCalendar feed of planned sessions | api.html | NO |

**F. Reminders, phone and watch features**
| openGym feature | Source | gymbro has it? |
|---|---|---|
| Workout-day reminder on planned days with no workout logged | docs.html | NO |
| Missed-workout nudge in a chosen tone (Friendly, Guilt trip, Drill sergeant); stops after 3 missed days | docs.html | NO |
| Gym-arrival reminder by geofence; locations stay on the phone | docs.html | NO |
| Apple Watch, Wear OS and Garmin apps (log sets, rest timer, heart rate per set) | App Store and Garmin | NO |
| Widgets, Live Activity, Dynamic Island, Lock Screen controls | App Store | NO |
| Apple Health and Health Connect (weight, heart rate, sleep) | privacy.html | NO (GYM-34 mentions it for cardio) |
| NFC stickers, Siri and Shortcuts | App Store 1.4.4 | NO |
| Gym membership code shown in the app for check-in | App Store | NO |
| Optional modules that hide unused features without deleting data | App Store 1.4.4 | NO (this matches Ryan's "may roll back features") |

**G. Accounts, looks and other**
| openGym feature | Source | gymbro has it? |
|---|---|---|
| No account needed; passkey sign-in when self-hosted; OIDC; separate profiles | docs.html | gymbro takes a different path: email, magic link and OAuth (GYM-03, GYM-97 onward) |
| Light and dark themes, 8 accent colours or your own, 9 alternate iPhone icons, a seasonal theme | docs.html and brand | NO (gymbro has a fixed black, orange and white look) |
| 27 languages, including right-to-left | docs.html | NO |
| AI coach with your own key (Anthropic, OpenAI, Gemini or local Ollama), 10 runs a day on the phone; consent screen; admin daily caps | docs.html | PART. gymbro's coach runs in server edge functions on Ryan's key (GYM-19). Your own key is GYM-50 (future) |
| Admin dashboard, invite codes, audit log | docs.html | C GYM-43 developer panel |
| Trainers and gyms, and a community | api.html | PART. Friends and leaderboards (GYM-20, GYM-21) |
| Ads, a paid tier, leaderboards, comments, a suggestion box | n/a | gymbro has them (GYM-42, GYM-94, GYM-15, GYM-16); openGym has none |

---

## 2. Comparison with gymbro

**What openGym has that gymbro lacks (in the areas that matter most for Ryan's goal)**
1. A routine catalogue you can browse and filter, with one-tap copy into the app. This is the most direct answer to "give me ideas when I'm tired of my routine", and gymbro has nothing like it.
2. A weekly plan with today's workout ready, rotating schedules, and moving a single day.
3. Long-term views of history: a yearly heatmap, streaks, weekly sets per muscle, and a recovery or "time since trained" muscle map.
4. Getting data in and out: imports from about ten apps and a one-file backup. That makes switching in cheap, and Ryan could bring his own history from another app on day one.
5. Logging basics gymbro has dropped or not ticketed: the rest timer (removed in GYM-85), logging and editing past workouts, warm-up sets, plate math, progression rules, and keeping the screen awake.

**Where openGym's flow is better or cheaper**
- Running cost is near zero. Data stays on the phone, there is no account and no server, and the AI uses the user's own key. gymbro's design (Supabase, Rust services, edge-function AI on Ryan's key, ads and Pro) costs money to run every month, which goes against "basically free".
- The routine catalogue is static web pages plus a JSON file per routine. That costs nothing to host and nothing to scale.
- "Optional modules" hide features without deleting data, which is a safe way to roll features back.

**Where gymbro is better**
- Its own 3D animations with the working muscles highlighted. openGym licenses flat Gym Visual animations that can't be reused outside openGym, and its APKs are 317 to 761 MB. gymbro streams models and keeps a 50 MB install budget.
- Muscle groups use everyday names, and search understands nicknames.
- Stats by week, month, quarter and year, plus the time slider.
- Research-backed exercise guides (ACSM and others).
- Social features (friends, leaderboards, comments). These are not part of Ryan's core goal right now, though.

---

## 3. Ideas
In each idea, "Value" is the value for Ryan's core goal, and "Cost" is the cost to build and then to run.

1. **Routine catalogue (browse ready routines and copy one into today's workout).**
   - Value: HIGH, because this is goal number one.
   - Cost: medium to build, low to run. It can be a static JSON list served from Supabase Storage or the CDN, with filters for goal, days, minutes, equipment and muscle focus, and "Add to today" fills Pick exercises.
   - Status: NEW. GYM-25 only covers sharing, and GYM-38 only covers styles.
2. **"Not done lately" and "time since trained" ideas list:** show muscle groups and favourite exercises not trained in N days, as a source of fresh picks.
   - Value: HIGH (both goals).
   - Cost: low to build, low to run (computed on the phone from logs).
   - Status: PART COVERED. GYM-143 does this for favourites; the muscle map is IDEA-03.
3. **Yearly heatmap and streak line on Stats.**
   - Value: HIGH, because this is goal number two.
   - Cost: low to build, low to run (computed on the phone).
   - Status: NEW. It goes beyond GYM-272's week strip and month view.
4. **Log or edit a past workout** (forgot to log it, or did it on paper).
   - Value: HIGH (goal two).
   - Cost: low to build, low to run.
   - Status: NEW. GYM-90 only edits sets in a running workout.
5. **Import from Strong, Hevy or CSV, and a one-file export or backup.**
   - Value: MEDIUM to HIGH. Ryan gets his old history in on day one, and nobody is locked in.
   - Cost: medium to build, low to run.
   - Status: IDEA-09 (not approved).
6. **Weekly plan, one routine per weekday, with today's workout ready on Home, and a rotating option.**
   - Value: MEDIUM.
   - Cost: medium to build, low to run.
   - Status: NEW.
7. **Optional modules switch** (hide Social, Leaderboard, AI coach and so on without deleting data).
   - Value: MEDIUM. It lets Ryan roll features back safely and cut running cost.
   - Cost: low to build, low to run.
   - Status: NEW.
8. **Rest timer, which Ryan removed (GYM-85).** openGym users count it as a core feature, and the App Store notes keep improving it. Only bring it back if Ryan asks.
   - Value: LOW for the stated goals.
   - Cost: low.
   - Status: REMOVED GYM-85; IDEA-05.
9. **Simple progression rule** ("hit all reps, add 5 lb next time") as a cheap rule on the phone instead of an AI call.
   - Value: MEDIUM.
   - Cost: low to build, and it saves AI cost.
   - Status: NEW (GYM-78 relies on the AI coach for this).
10. **Bring your own AI key, or no coach at all, to keep running costs near zero.**
    - Value: MEDIUM for the cost goal.
    - Cost: medium to build, zero to run.
    - Status: PART COVERED by GYM-50 (future).
11. **Warm-up sets, plate math, timed sets, keeping the screen awake.** These are small logging comforts.
    - Value: LOW to MEDIUM.
    - Cost: low.
    - Status: IDEA-08 for plate math and warm-ups; the others are NEW.
12. **Comment on GYM-272:** openGym lets the user pick whether the week starts on Monday or Sunday, and every weekly count follows that setting. GYM-272 should settle which day starts the week, and could add a setting for it.
