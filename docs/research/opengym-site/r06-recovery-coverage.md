# r06: Recovery and muscle coverage (openGym, similar apps, evidence, cheapest gymbro version)

Researcher: r06-recovery-coverage. Date: 2026-12-11. Website, app store and help pages only (no openGym GitHub).

## 1. What I found about openGym

- The website describes "a muscle map that reads three ways" on one body diagram (https://opengym.ch/ and https://opengym.ch/#screens):
  - Balance: "Where the volume actually went, and which muscles got nothing."
  - Fatigue: "What is still recovering, weighted by how hard each set was." Warm-up sets are left out; RIR/RPE ratings are optional in logging.
  - Strength: "How long since you trained it, and the lifts behind it with their estimated 1RM."
- The site does not explain the maths (no hours, no decay curve). The only stated input is set effort (RIR/RPE). https://opengym.ch/about.html only repeats "reads three ways". The API page (https://opengym.ch/api.html) shows no muscle or recovery routes in the parts I could read; the closest is `GET /api/nudge-check` (whether a day was trained, not which muscles).
- App Store listing, openGym: Workout Tracker, free, no subscription, no ads, version 1.4.5 (https://apps.apple.com/app/id6822275400):
  - Description lists "volume per muscle, a recovery map".
  - 1.4.3 notes: "Every routine shows a tiny body map of what it hits." (this is the body-figure icon on workout/routine cards).
  - 1.4.5 notes: Home "shows weekly sets per muscle", with a week or month recap; Apple Watch got "Zones and Muscles pages".
  - A review (Nyan P, Oct 26) singles the body map out: "I'm particularly obsessed with the map of the body parts that are being worked out because I'm a visual learner."
- The public routines page (https://opengym.ch/routines/) shows no body map on routine cards; it has a muscle-focus filter (Chest, Back, Shoulders, Arms, Legs, Glutes, Core, Conditioning, Balanced). So the tiny body map is inside the app only.
- Not verified: the exact card wording "Your back hasn't had any work in 7 days". It is not on any page I could read. The live demo (https://opengym.ch/demo/) is a script app WebFetch cannot run, and the screenshots could not be downloaded (the host is blocked for direct downloads in this sandbox). The website's "which muscles got nothing" and "how long since you trained it" match that card's idea, so I treat the card as real but the exact wording as unconfirmed.
- Note: openGym's muscle groups are almost the same as gymbro's seven (Chest, Back, Shoulders, Arms, Legs, Glutes, Core), so a "days since" card maps one to one.

## 2. Similar apps: how they show it and how they compute it

| App | What the user sees | How it is computed (as published) | Cost to user |
|---|---|---|---|
| Fitbod | Recovery avatar (front/back), 0 to 100% per muscle group, "[#] Fresh Muscle Groups", post-workout heat map, editable percentages | Sums sets, reps and weight of every exercise hitting a group; body stats and Apple Health can adjust. "Fully recovered after six days" (help page) / "back to 100%) after seven days of rest" (blog). Blog also says "wait 48–72 hours between workouts that target the same muscle group." No studies cited. Feeds its workout generator. | Paid app |
| Hevy | "Last 7 days" body graph (trained parts shaded blue), Body Distribution (total sets per muscle group, one calendar week, arrows to page weeks), Set count per muscle group chart | Counts sets per muscle using each exercise's primary and secondary muscle targets; the page does not say whether secondary counts as half. | Body graph and Body Distribution free; history beyond 3 months is Pro ($2.99/mo) |
| Jefit | Full-body map with recovery rate and recovery time per muscle; dark = still recovering, light = recovered | From logged workouts: how hard each muscle was trained and how long ago; compound lifts update several muscles. "There's nothing to enter." No hours published. | "Included in every account" |
| openGym | Balance / Fatigue / Strength views of one body map; weekly sets per muscle on Home; tiny body map per routine | Fatigue weighted by set effort (RIR/RPE); warm-ups excluded. Nothing else published. | Free |

Sources: https://help.fitbod.me/hc/en-us/articles/360006269014-Muscle-Recovery , https://fitbod.me/blog/muscle-recovery/ , https://www.hevyapp.com/features/muscle-group-workout-chart/ , https://www.hevyapp.com/features/sets-per-muscle-group-per-week/ , https://www.jefit.com/features/muscle-recovery

Pattern: every app has two simple numbers under the pictures: (a) how long since a muscle was trained, and (b) how many sets it got this week. The "recovery %" layer on top is each company's own made-up curve (Fitbod openly says its 7 days is how the algorithm works). None publishes research behind its percentages.

## 3. Is it evidence based? (ACSM first, per .claude/skills/acsm-references)

- ACSM 2026 position stand: Currier BS, ... Phillips SM. "Resistance Training Prescription for Muscle Function, Hypertrophy, and Physical Performance in Healthy Adults: An Overview of Reviews." Med Sci Sports Exerc 2026;58(4):851–872. https://pmc.ncbi.nlm.nih.gov/articles/PMC12965823 and ACSM summary https://acsm.org/resistance-training-guidelines-update-2026/
  - Train "at least twice weekly, with all major muscle groups being engaged" (summary page: "Training all major muscle groups at least twice a week matters far more than chasing the idea of a 'perfect' ... plan").
  - Hypertrophy: "≥10 sets/wk" per muscle group (dose-response), diminishing returns past roughly 18–20 weekly sets.
  - Frequency did not change muscle growth when weekly volume was equal.
  - It does not set a minimum rest time between sessions for the same muscle and does not discuss recovery percentages (full text read, sections 0–120k characters). Closeness: general guidance, not per exercise.
- ACSM 2011 position stand: Garber CE, et al. "Quantity and quality of exercise for developing and maintaining cardiorespiratory, musculoskeletal, and neuromotor fitness in apparently healthy adults." Med Sci Sports Exerc 2011;43(7):1334–1359. Abstract (https://researchconnect.buffalo.edu/en/publications/quantity-and-quality-of-exercise-for-developing-and-maintaining-c/): resistance exercise for each major muscle group "On 2-3 d·wk-1". The "48-hour rest between sessions for muscle groups" line is in the full paper's table according to a university summary by Len Kravitz (https://www.unm.edu/~lkravitz/Article%20folder/ACSMGuidelinesUNM.pdf); I could not open the full paper itself (PubMed served a browser check), so record it as "confirmed through a secondary summary".
- ACSM 2009 progression position stand (Med Sci Sports Exerc 2009;41(3):687–708, https://pubmed.ncbi.nlm.nih.gov/19204579/): 2–3 days/week novice, 3–4 intermediate, 4–5 advanced; split routines so "each major muscle group" is trained "twice" a week. No session-to-session rest rule in what I read.

Verdict:
- Evidence based: "days since you trained this group" plus a nudge when a group goes past about a week (it means the group is below ACSM's twice-a-week), and "sets this week per group" against ACSM's about 10 sets/week for muscle size.
- Loosely evidence based: "trained in the last 48 hours" as a soft "recently trained" label (ACSM 2011 via summary). Fine as a label, not as a block.
- Not evidence based: recovery percentages, fatigue curves and "fully recovered after 6/7 days". These are app-made models. Skip them.

## 4. Comparison with gymbro

What gymbro already has that makes this nearly free:
- Every one of the 2,871 exercises has exactly one of the seven groups (`exercises.muscle_group`; Core 555, Legs 547, Back 390, Shoulders 379, Arms 347, Glutes 330, Chest 323), and the app already ships it offline in `gymbro/src/data/exercise-groups.json` read by `gymbro/src/pick/library.ts`.
- Finer `target_muscles` region ids exist too (about 25 ids such as pec, lats, rhomboids_midtrap, ant_deltoid, quads, glute_max, hamstrings, core), used by the player's highlights.
- Home already loads per-exercise history with `daysAgo` (`gymbro/src/home/history.ts`, `home/server.ts`: up to 30 distinct exercises over at most 3 pages of 20 sessions).
- `workout_sessions.groups` and `set_logs` (with exercise_id and set count) are in Postgres (`supabase/migrations/2010_workout_sessions.sql`).
- Group body pictures already exist: an outline per group with the area in orange (`gymbro/src/home/group-pictures.ts`, GYM-236), shown on the Home and Pick tiles.

What openGym has that gymbro lacks: a "this group got nothing / how long since" view, weekly sets per muscle on Home, and a tiny body map on each routine card.
What openGym does better in flow: the coverage view turns history into a suggestion ("your back got nothing"), which is exactly Ryan's goal one (ideas when tired of the routine).
What gymbro does better: the group pictures and 3D muscle highlights are already better looking than a flat map; gymbro's seven everyday groups make the card wording plain.

Existing tickets: no ticket covers recovery or coverage. The only related item is research IDEA-03 "Muscle recovery heat map" (research/idea-tickets.md, needs approval), which colours the 3D Studio clay body by hours since trained (red under 24 h, yellow 24–48 h, green over 48 h). research/stats-benchmark.md also lists it as "Idea IDEA-03 (needs approval)". GYM-24.4 (gym-domain skill, muscle map) is the mapping source, not a feature.

## 5. Ideas (cheapest first)

### Idea A. "Due for a turn" card on Home (days since each group)
- What: one Home card listing the 1 to 3 groups with the longest gap, e.g. "Back: 8 days since you trained it", "Glutes: not in your last 30 exercises". Each row has the existing group picture and taps straight into Pick exercises filtered to that group. When every group was trained in the last 7 days, the card hides (or says "Every group trained this week").
- How (no new server calls, no new table): group = `library` lookup of each `HistoryEntry.id`; days since group = smallest `daysAgo` among that group's entries. A group absent from the loaded history shows as "not in your recent workouts". Cardio and Stretching are skipped (coming soon). Optional: label groups with `daysAgo <= 1` as "Trained recently" (48 hours, ACSM 2011 via summary).
- Threshold: flag at 7+ days (below ACSM's at least twice a week); the number is a setting detail Ryan can change in a word.
- Wording rule (ACSM skill): no recovery claims; say "days since you trained it", not "fully recovered".
- Value for Ryan's core goal: HIGH (goal one: it hands him an idea when he is bored and lands him in that group's list; goal two: it reads his own history).
- Cost to build: LOW (one pure function plus one card, about a day with tests). Cost to run: none (uses data Home already loads).
- Status: NEW (closest is research IDEA-03, which is the heavier 3D version).

### Idea B. Sets per group this week (seven small bars)
- What: on Stats (or under the Idea A card), seven bars: sets logged this week per group, with a faint line at 10 (ACSM 2026 "≥10 sets/wk" for muscle size). Page back by week together with the GYM-272 calendar strip.
- How: count finished `set_logs` rows per primary `muscle_group` for the week. Count primary group only, one set = one set (simplest; Hevy-style secondary counting can come later from `target_muscles`). Either client side from the sets the Stats screen already reads, or one small SQL function `sets_by_group(p_from date, p_to date)` joining `set_logs` to `exercises`, under existing row-level security.
- Value: MEDIUM (goal two; also shows imbalance, which feeds goal one).
- Cost to build: LOW to MEDIUM. Cost to run: very low (one indexed query when Stats opens; free-tier Supabase handles it).
- Status: NEW. Comment on GYM-272: the strip's week paging is the natural control for this, and the dots could take the group picture colour of the day's main group later (optional).

### Idea C. Tiny group pictures on workout cards (openGym's body icons)
- What: on Recent workouts, Saved workouts and shared-routine cards, show the group pictures of the groups the workout hits (up to 3, largest share first).
- How: reuse `groupPictures` (GYM-236) SVGs at small size; groups from `workout_sessions.groups` or from the exercises' `muscle_group`. No new art.
- Value: MEDIUM (lets him scan a list of workouts by body part when looking for something different; matches the review praise for openGym's body map).
- Cost to build: LOW. Cost to run: none.
- Status: NEW.

### Idea D. Skip for now: recovery percentages and the 3D Studio clay heat map (IDEA-03)
- Recovery percent curves are not evidence based (Section 3) and are each app's own model.
- Colouring the 3D body on Home means loading the GLB and a muscle-region shader on the main screen: more battery and data, harder on old phones, and the region-to-group mapping must be maintained.
- Value: LOW for the cheap-app goal. Cost to build: MEDIUM to HIGH. Cost to run: medium (3D asset on every Home open).
- Status: COVERED as research IDEA-03 (needs approval). Recommendation: keep parked; if wanted later, drive it with the same "days since" numbers as Idea A rather than a fatigue model.

## 6. Proposed cheapest version for gymbro (one ticket)

"Due for a turn" card (Idea A), with Idea C as a follow-up, and Idea B only if Ryan wants a stats view:
1. Pure function `groupGaps(history, library) -> [{group, daysSince | null}]` for the seven groups, ordered by longest gap; unit tested 10 ways (empty history, all trained today, a group never seen, ties, exercises missing from the library).
2. Home card under "Last session": up to 3 rows, group picture, "Back: 8 days since you trained it", tap opens Pick exercises for that group. Hidden when nothing is 7+ days.
3. Copy rule: no claims of recovery; a one-line "Why" in Read more can cite ACSM 2026 ("train all major muscle groups at least twice a week").
4. Run cost: zero; no new tables, functions or calls. Works offline from the history already loaded.
Design goes through Jane's mockups first per CLAUDE.md.
