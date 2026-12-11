# a02-screens: every openGym screen and screen element, mapped to gymbro

Agent: a02-screens (analyst). Date: 2026-12-11.

## How this was gathered, and its limits
- Sources read with WebFetch: https://opengym.ch/ (home page, screenshot section, feature blurbs), https://opengym.ch/docs.html (screen-by-screen docs), https://opengym.ch/routines/, https://opengym.ch/about.html, https://opengym.ch/demo/, and the App Store listing https://apps.apple.com/app/id6822275400.
- The screenshot pictures themselves could not be viewed: this sandbox cannot reach opengym.ch directly (only through WebFetch, which returns text), the demo page returned only its page header (it is a script-driven app), and the App Store page returned blank screenshot placeholders. So the inventory is built from the screenshots' alt text and captions, the docs, the App Store description and release notes, and the one openGym screenshot Ryan saved (gym repo `docs/research/media/opengym-week-calendar.png`, the Home week card).
- gymbro side: read from `/home/user/gym/gymbro/src/app` (routes), `src/shell/routes.ts` (the 18 numbered screens, the five main buttons and the Menu lines) and the screen folders (home, pick, workout, stats, profile, workout-settings, social, leaderboard, coach, plan). Ticket numbers from `/home/user/work/gym-issues.txt` and `gym-ticket-headings.txt`.

## 1. What openGym shows (facts, with sources)

### 1a. The screenshot set (https://opengym.ch/, section "Five screens, and that's the app.")
| Caption | Image | Alt text (verbatim) |
|---|---|---|
| Home | img/home-v2.png | "Home screen with the weekly overview and body-weight chart" |
| Workout | img/workout-v2.png | "Guided workout screen with sets, rest timer and pre-filled weights" |
| Stats | img/stats-v2.png | "Stats screen with the workouts, streak and badges at a glance" |
| Plan | img/plan-v2.png | "Weekly plan screen with a routine per weekday" |
| Library | img/library-v2.png | "Exercise library with search and filters" |
- Hero image alt: "openGym home screen: the week at a glance, today's session and a body-weight chart". Social image alt: "Two phones showing the home and workout screens."
- The pitch is literally "Five screens, and that's the app." Page title: "openGym: Free Gym Tracker, No Ads, No Subscription". Hero: "No subscription, no account required, and no telemetry."
- App Store (https://apps.apple.com/app/id6822275400): "openGym: Workout Tracker", subtitle "Open source gym log, no ads", free, no in-app purchases, 5.0 from 47 ratings, "Data Not Collected". iPhone, iPad, Mac, Vision and Apple Watch. Description groups: PLAN, TRAIN, TRACK, YOURS, IPHONE AND APPLE WATCH.

### 1b. Ryan's saved openGym screenshot (Home, top of screen)
- Title "openGym", date line "Wednesday 28 October", settings gear top right.
- Card "This week" with left/right arrows, Mo to Su with dates, today filled in the accent colour, a dot under trained days, line "2 of 3 left this week".
- "Today" card: icon, "Pull Day", small front and back body figures with muscles shaded, "Start" button; under it "Choose a different workout".
- Next card: "Recovery" label, "Your back hasn't had any work in 7 days", with a close X.

### 1c. Screen-by-screen elements from the docs (https://opengym.ch/docs.html) and App Store
Listed in the table in part 2.

## 2. Screen-by-screen table: openGym element, gymbro match, status

Status words: HAVE = gymbro has it built; PARTIAL = something similar; TICKET = not built but a GYM ticket covers it; MISSING = nothing; BY DESIGN = gymbro chose not to.

### Home
| openGym element | Source | gymbro match | Status |
|---|---|---|---|
| Header with date and settings gear | saved screenshot | Top bar with menu button; no date line | PARTIAL |
| Week card: This week, arrows, dots on trained days, today ringed, "N of M left this week" | saved screenshot, docs "Week view", "Day strip" | GYM-272 (mockups A/B/C, not built) | TICKET GYM-272 |
| Today's session card: planned routine name, body figures with muscles, Start, "Choose a different workout" | screenshot, docs "Today's session" | `home/today-card.tsx` "Your workout today", Start workout, Change, Build today's workout | PARTIAL (no body figure, no planned routine of the day) |
| Rest-day row naming the next training day and its routine | docs | none (gymbro does not plan days) | BY DESIGN / MISSING |
| Recovery nudge per muscle group: "Your back hasn't had any work in 7 days", dismissable | screenshot | GYM-143 "Not done in N days" on the Favorites row is per exercise, not per muscle group | PARTIAL |
| Body weight card: latest weigh-in, trend, distance to goal | docs, hero alt | Profile Body card (`profile/body-card.tsx`) has a trend chart; not on Home, no goal | PARTIAL |
| Streaks: training-week streak, workouts this week, totals | docs | none | MISSING |
| Weekly sets per muscle, week countdown, week or month recap | App Store "What's New" 1.4.5 | none | MISSING |
| (gymbro only) Search box, 7 muscle group tiles, Favorites, Recent workouts with All history, Last session, banner ad, Pro ends card, Next bar | gymbro `app/(main)/(home)/index.tsx` | n/a | gymbro extra |

### Workout (in-session)
| openGym element | Source | gymbro match | Status |
|---|---|---|---|
| Pinned header: workout name, running clock, set counter, Discard, Finish | docs | `workout/workout-screen.tsx` "Workout in progress", Finish workout; Stop workout lives on Home; no running clock found | PARTIAL |
| Weights pre-filled from last session | site, docs | "Use what I did last time", "Last time" on Your workout and sets card | HAVE |
| Per-set comparison with previous session | App Store | "Vs last time" on Stats; GYM-226 | HAVE / TICKET GYM-226 |
| Personal record call-out | site | GYM-203 record celebration | TICKET GYM-203 |
| Rest timer (works with screen locked, plus or minus 15 s) | site, docs, App Store | removed on purpose | BY DESIGN GYM-85 |
| Per-exercise menu: note, details, progression, bar weight, warm-up set, superset, swap, move, remove | docs | swap via Easier, harder, similar (GYM-62); Replace and Remove on Your workout; notes removed (GYM-85) | PARTIAL |
| Set-number menu: drop set, rest-pause, remove | docs | Drop sets only as a whole-workout Style in Workout settings | PARTIAL |
| Exercise History: best set, est. 1RM, last ten sessions | docs | "Your stats" on the Exercise page: Best set, Est. one-rep max, time range (GYM-61) | HAVE (Pro-gated in places) |
| Set row: weight, reps, optional RIR/RPE, plate split "Bar 20 kg, 30 kg per side" | docs | weight and reps with plus/minus, half sets (GYM-138); no RPE, no plate math | PARTIAL |
| "Machine taken?" swap to a backup exercise | App Store | Similar list swap (GYM-62) | PARTIAL |
| Full-screen timers: circuits, AMRAP, EMOM, Tabata, run/walk | App Store | none | MISSING |
| Spoken cues with voices | App Store | none | MISSING |
| Screen stays awake during a workout | site, docs | none found | MISSING |
| Animation size setting: full, small, hidden | docs | 3D model always shown | MISSING |
| Animated demo on exercise | site | 3D Studio clay model with working muscles highlighted | gymbro better |
| Body weight prompt before first set | about page | none | MISSING |

### Finish screen
| openGym element | Source | gymbro match | Status |
|---|---|---|---|
| Finish screen: up to six photos or videos on the workout | docs | Finish lands on Stats (GYM-76): How did it feel?, private note, Save as a workout, Share to friends' activity | PARTIAL |
| "Copy as text" | docs | none | MISSING |
| "Save as routine" | docs | "Save as a workout" (GYM-141, GYM-192) | HAVE |
| Share cards in photo, story, feed and square formats | App Store | share to in-app friends only (GYM-139) | MISSING |

### Plan
| openGym element | Source | gymbro match | Status |
|---|---|---|---|
| Weekly plan: a routine per weekday, or a rotation | site alt text, docs | none. Workout settings says "The app does not plan your days. You pick the muscle groups each time." | BY DESIGN |
| Routine list, each with a small body diagram | docs | Saved workouts list (GYM-125 to GYM-128, GYM-201), no body diagram | PARTIAL |
| Routine editor: live muscle preview, Replace, rest per exercise, progression rule | docs | Your workout step (`pick/your-workout`): standard sets and reps, Replace, Remove | PARTIAL |
| Reschedule one date without changing the plan | docs | none | MISSING (follows from no plan) |
| Four starter plans in the app | App Store | none | MISSING |
| Share plan: file, printable PDF, QR; imports merge | docs, routines page | GYM-25 share workouts by link or QR | TICKET GYM-25 |
| Progression rules (Linear, Greyskull LP, double progression, added time) | site | goal and style in Workout settings set reps; no rule-based weight increase | MISSING |

### Library
| openGym element | Source | gymbro match | Status |
|---|---|---|---|
| Search that tolerates typos and gym shorthand | docs | Home search with nicknames (GYM-13), Search all exercises (GYM-70) | HAVE (typo tolerance not confirmed) |
| Filters: body part, type, owned equipment | site, docs | Muscle group and Equipment drop-downs, Picked only (GYM-51.2) | PARTIAL (no "owned equipment per gym") |
| Exercise detail: animated demo, description, steps, History, favourite star | docs | Exercise page: 3D model, How to do it, Why it works, Your stats, star, plus comments, Watch it done videos, Easier/harder/similar, suggestion box | gymbro better |
| Favourites chip in the picker | docs | Starred only switch (GYM-206) | TICKET / HAVE |
| Male or female figure | site | male only, hook for a switch (CLAUDE.md) | BY DESIGN for now |
| Custom exercise with own photo, GIF or video | site, docs | none (library changes need Ryan's approval) | MISSING / BY DESIGN |

### History
| openGym element | Source | gymbro match | Status |
|---|---|---|---|
| Log a past workout: date, start time, duration, routine or freestyle; replace / keep both if the day has one | docs | none (Recent workouts and All history link to Stats) | MISSING |
| Edit a saved workout afterwards | docs, site "Fix a workout afterwards" | none | MISSING |
| Journal and daily check-in | App Store | none | MISSING |

### Stats
| openGym element | Source | gymbro match | Status |
|---|---|---|---|
| At a glance: workouts, streak, badges | site alt text | Stats tiles: Workouts, Sessions, Sets done, Weight moved, Time training, Change in range (`stats/stats-screen.tsx`); no streak or badges; Stats are Pro (GYM-94) | PARTIAL |
| Year activity heatmap, squares shaded by duration, streaks counted | site, docs | GYM-272 option C (2 weeks, month, year history calendar) is the nearest | TICKET GYM-272 (option C) |
| Est. 1RM curve per exercise and a calculator | docs | Est. one-rep max (GYM-61); no calculator | PARTIAL |
| Muscle map: Balance (volume, muscles with none), Fatigue (recovering), Strength (time since trained, e1RM) | site, docs | none; muscles only highlighted per exercise in the 3D model | MISSING |
| Body-weight chart with goal line, colour by direction to goal | site, docs | Profile trend chart, no goal | PARTIAL |
| PR list per exercise | docs | Records (GYM-203, GYM-226) | PARTIAL |
| Structural Balance ratios | site | none | MISSING |
| Strength levels and monthly challenges | App Store | Leaderboard, weight class, world ranking, friend challenges | gymbro has a social version |
| "Your month" and "Your year in openGym" recaps | App Store | none | MISSING |

### Settings, onboarding, other
| openGym element | Source | gymbro match | Status |
|---|---|---|---|
| Sign-in: "Create profile" or "Continue without account", passkeys | docs, site | Sign in: email, magic link, OAuth, 2FA (screen 1), then once-a-day Free plan ad (screen 2) | gymbro heavier |
| Week start Monday or Sunday | site, docs | open point in GYM-272 | TICKET GYM-272 |
| Reminders: workout day, missed-workout nudge (tones Friendly, Guilt trip, Drill sergeant), gym location reminder | docs | only Pro-ending notices (GYM-200) | MISSING |
| Data and backup: Export backup (JSON), Import backup, import from FitNotes, Strong, Hevy, Gravl, Apple Health, Liftosaur, StrongLifts, Fitbod, JEFIT; CSV export | site, docs, App Store | none | MISSING |
| Display: light and dark, eight accents, 27 languages, kg/lb | site, docs | one dark black/orange look, English, kg/lb (GYM-202) | PARTIAL |
| Modules you can switch off, nothing deleted | App Store 1.4.5 | Developer panel stand-in switches only (screen 12), not for users | MISSING |
| AI coach: consent screen, intake questions, proposal cards with a checkbox per change and its evidence, Undo, workout debrief; uses the person's own AI key or local model | docs, site | AI coach tab (screen 10) with cards and Apply to workout; app pays for the AI | HAVE (different cost model) |
| Equipment per gym, gym check-in, NFC stickers, Siri and Shortcuts | App Store | none | MISSING (not core) |
| Apple Watch app, Wear OS app, Lock Screen Live Activity, widgets | App Store, site | none | MISSING (not core) |
| Live demo in the browser with example data | site /demo/ | web export exists, no public demo | MISSING (low) |
| Website routines gallery: 21 free routines with filters (goal, days a week, session length, equipment, level, muscle focus, split), sort (Newest, Most copied, A to Z, Shortest), chips (No equipment, At home, Beginner friendly, 30 minutes or less), weekday strip and exercise thumbnails per card, add one day or the whole week, QR per routine | https://opengym.ch/routines/ | none | MISSING |

### gymbro screens openGym does not have
From `src/shell/routes.ts` and `src/app`:
- Free plan ad (2) and Go Pro (2a), banner ad on Home, Pro ends card: openGym has no ads or paid tier at all.
- Social (8) and its Consent screen (8a): openGym has no friends feed.
- Leaderboard (7) and Weight class (7a): openGym has strength levels and challenges, not ranked boards.
- Developer panel (12): internal.
- Menu (13) as its own screen; openGym uses a settings gear and five areas.
- Pick exercises (4) with the Muscle groups, Exercises and Your workout steps, and Search all exercises (4a): the "pick by muscle group each time" flow. openGym starts from a planned routine instead.
- Workout settings (11): goal and style picker.
- Profile with name#tag and sharing settings (9) — openGym has a plain account ID.
- Exercise page extras: public comments, suggestion box, Watch it done YouTube videos, Why it works with citations, Easier/harder/similar lists, 3D model with muscle highlights.
- Progress photos (9a): openGym also has progress photos with a camera overlay (App Store), so this is shared, not unique.

## 3. Comparison for this area

**What openGym has that gymbro lacks (screens and elements):** a weekly plan with a routine per day; starter plans and a 21-routine gallery with good filters; a "not trained in N days" muscle-group nudge on Home; streaks; a year heatmap; a muscle balance map; log or edit a past workout; JSON/CSV export and import from other apps; screen stays awake; plate math; RPE; warm-up and superset marks; copy workout as text and share cards; reminders; light theme and languages; watch and widgets.

**What openGym does better in flow:** Home opens on "what's today, start it" with the week strip above it, so one tap starts the session. Every stat is free and on its own tab. No account is needed to start. The whole app is pitched as five screens. Two cost lessons: the AI coach runs on the person's own key (zero cost to the developer), and no server is required at all (data stays on the phone, backup is one JSON file).

**What gymbro does better:** the exercise page is far richer (3D model with working muscles, guide, cited "Why it works", videos, easier/harder/similar swaps, comments); search by muscle group and nicknames is the main path in; favorites float to the top everywhere; the pick-by-muscle-group flow suits Ryan's "I want ideas today" better than a fixed plan, as long as there is a list of ideas to pick from.

## 4. Ideas (judged against: ideas when bored, tracking over time, near-free to run)

| # | Idea | Value | Build cost | Run cost | NEW or COVERED |
|---|---|---|---|---|---|
| 1 | Routine ideas gallery: a list of ready workouts (like openGym's 21) filtered by goal, days a week, session length, equipment, muscle focus and split, each card showing day strip and exercise thumbnails; "Use this day" loads it into today's picks, "Save" puts it in Saved workouts. Seed with 20 to 30 routines Kate writes from the library; store as static JSON on the CDN. | High (goal 1) | Medium | Low (static file) | NEW (Saved workouts GYM-125 to 201 and sharing GYM-25 are the plumbing) |
| 2 | Muscle-group "not trained in N days" nudge on Home and on the muscle group tiles (openGym's Recovery card), with one tap to pick that group's exercises. Computed from the local log. | High (goals 1 and 2) | Low | None | NEW (GYM-143 does this per exercise on Favorites only) |
| 3 | Shuffle or "Surprise me" on a muscle group: picks 4 to 6 exercises he hasn't done lately from the group. | High (goal 1) | Low | None | NEW (check with the a03 ideas agent) |
| 4 | Log a past workout and edit a saved one (date, exercises, sets), for gym days he forgot to log. | High (goal 2) | Medium | None | NEW |
| 5 | Make the basic history free: Stats tiles, Recent workouts and Last session without Pro; keep Pro for extras. openGym gives all stats free. | High (goal 2) | Low (remove gates) | None | Changes GYM-94 (needs Ryan) |
| 6 | Year heatmap plus training-week streak and "workouts this week" | Medium (goal 2) | Low | None | COVERED in part by GYM-272 option C; streak is NEW |
| 7 | Export my data (JSON or CSV) and import from Strong or Hevy, so his history is safe and portable without paying for a server backup | Medium (goal 2, cheap insurance) | Medium | None | NEW |
| 8 | Week muscle balance: sets per muscle group this week, with groups at zero highlighted (simple bar list, not a body map) | Medium (goal 1) | Low | None | NEW |
| 9 | Keep the screen awake during a workout | Medium (usability) | Low (expo-keep-awake) | None | NEW |
| 10 | Copy workout as text on the summary, for pasting into notes or a text | Low | Low | None | NEW |
| 11 | User switch-offs for features (Social, Leaderboard, AI coach, ads) instead of deleting code, matching Ryan's "may roll back" | Medium (cost and focus) | Low to medium | None | NEW |
| 12 | AI coach on the person's own key or turned off by default, so it costs nothing to run | Medium (cost) | Medium | Saves money | NEW (changes the AI coach tickets; Ryan to decide) |
| 13 | Today card body figure: small front/back figure shading today's muscle groups | Low | Low (reuse muscle map data) | None | NEW |
| 14 | Plate math, RPE, warm-up and superset marks, full-screen interval timers, reminders, watch app, widgets, share cards, light theme, languages | Low for the current goal | Medium to high | Low | NEW; recommend parking |

On GYM-272: openGym's week card sits directly above a "Today" card with Start and "Choose a different workout"; pairing GYM-272 mockup A with gymbro's existing Today card in the same block would copy the flow exactly. openGym also shows "N of M left this week", which only works with a weekly target; that fits the GYM-272 open point.
