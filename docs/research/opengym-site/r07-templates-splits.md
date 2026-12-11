# r07-templates-splits: workout templates, splits, weekly targets and scheduling

Researcher: r07-templates-splits. Date: 2026-12-11. Sources: opengym.ch pages, the openGym App Store listing, AlternativeTo, and public pages on popular programs and exercise variety. The openGym GitHub repo was not opened. No posting, sign-ups or purchases.

## 1. What openGym does (facts, with sources)

### Plans and splits
- openGym's plan is "a routine per weekday". Home shows today's session and starts it with one tap. Weights are filled in from last time. (https://opengym.ch/docs.html, https://opengym.ch/)
- **Rotation mode**: instead of fixed weekdays, routines can run as a rotation (A, B, C, A...). "The next session is the next one you haven't done." Reviewers mention the rotation feature by name. (App Store https://apps.apple.com/app/id6822275400, AlternativeTo https://alternativeto.net/software/opengym/about/)
- **Moving a day**: "Reschedule any day" moves one session to another date without editing the plan. "The override applies to that date only." There is no skip button; rescheduling covers that. (https://opengym.ch/docs.html)
- **Week start** can be Monday or Sunday. The plan, the day strip, the calendar grid and every "this week" total follow it. (https://opengym.ch/docs.html)
- On rest days Home names the next training day and its routine. (https://opengym.ch/docs.html)
- **Freestyle sessions**: "train without a plan and pick exercises as you go". Each exercise comes prefilled from the last time it was done. A finished workout can be copied as text or saved as a routine. (https://opengym.ch/docs.html)
- **Four starter plans come with the app**: Push/Pull/Legs, Upper/Lower, Full Body and 5x5. They load as ordinary routines the user can edit. (App Store, AlternativeTo)
- The AI coach (optional, off by default, uses your own API key) can build "a week of routines from a few questions" (goal, days, session length, equipment, limits). It always shows a preview the user approves. (https://opengym.ch/, App Store 1.4.5 notes)

### The free routine library (opengym.ch/routines)
- **21 free routines** on a plain static web page, each with level, split, minutes per session, days per week, equipment and exercise count. Filters: goal (strength, muscle, general fitness, fat loss, endurance), days per week (2 to 6), session length, equipment, level, muscle focus, split, language. Sort: newest, most copied, A to Z, shortest. Quick chips: no equipment, at home, beginner friendly, 30 minutes or less. (https://opengym.ch/routines/)
- Range: classic gym splits (Push pull legs 3 days, PPL twice 6 days, Upper/lower 4 days, Full body 3 days, 5x5, body-part split 5 days, Ten sets of ten), plus short and low-equipment ones (Hotel room 2 days 30 min, Twice a week still counts, Twenty minutes for desk backs, Bodyweight at home, Dumbbells only, Resistance bands, One kettlebell, Pull-up bar basics, 25-minute circuit). (https://opengym.ch/routines/)
- Each routine page lists its days with exercises and sets x reps, a Monday to Sunday grid, and an estimate of weekly sets per muscle (main muscle 1 set, helper muscle half a set). Example: Push pull legs is Push Mon / Pull Wed / Legs Fri, 6 + 5 + 6 exercises, 56 sets a week, bench 4x8, rows 4x8, squat 4x8, accessories 3x10 to 3x12. 5x5 is three days A, B, C of three lifts each, 5x5, "a little more on the bar each time". (https://opengym.ch/routines/ppl/, https://opengym.ch/routines/5x5/)
- Getting one into the app: tap a single day on a phone (it is added beside the user's routines without changing them), import the whole week as a small plan file (Plan, Import plan, optionally with weekdays), or scan a QR code. Importing merges and never overwrites. Users can submit their own routines ("Share yours"). Routine text is CC BY 4.0; the exercise pictures are licensed to openGym only. (https://opengym.ch/routines/, https://opengym.ch/routines/ppl/)
- Each page ends with "If you like this one", linking three similar routines. (https://opengym.ch/routines/ppl/)

### Progression, swaps, variety
- Per-routine progression rule, overridable per exercise: linear, Greyskull LP, double progression, or added time. Missed reps never raise the load; stalls trigger a deload; each target explains why it has its value. A routine can be marked as a deload so it never becomes the baseline. (https://opengym.ch/docs.html)
- Replace an exercise in the routine editor and keep its sets, reps and weight; swap from the menu during a workout; add or remove exercises mid-workout; make supersets mid-session. The 1.4.3 notes say "Machine taken? One tap to your backup exercise." (https://opengym.ch/docs.html, App Store)
- No random, shuffle or "surprise me" feature is documented. (https://opengym.ch/docs.html)
- Muscle map "Balance" view shows where the volume went over a week, month or all time, and names muscles you haven't trained. (https://opengym.ch/docs.html)

### Weekly targets ("2 of 3 left this week") and reminders
- The docs do not describe a weekly target setting. They mention "workouts this week", a week streak and totals. The 1.4.4 notes say Home "counts your week down" and show weekly sets per muscle. The count appears to come from the number of planned days in the weekly plan, not from a separate goal number (my reading; not stated outright). (https://opengym.ch/docs.html, App Store)
- Optional reminder on planned days with no workout; opt-in evening nudge after a missed planned day, silent on rest days, stops after three missed days; Android reminders are per calendar date. (https://opengym.ch/docs.html)

### Cost model
- Free, no account, no ads, no subscription, data on the phone, optional self-hosted server. The routine library is a static website with JSON plan files: close to zero running cost. (App Store, https://opengym.ch/routines/)

## 2. Popular free programs lifters actually use, and how other apps handle variety

### Programs (from r/Fitness wiki and lists of Reddit's most popular routines)
- Beginner: r/Fitness Basic Beginner Routine (3 days, barbell, GSLP-style), StrongLifts / Starting Strength style 5x5 (3 days, A/B), 5/3/1 for Beginners (3 days), Metallicadpa PPL (3 or 6 days), Dumbbell Stopgap, r/BodyWeightFitness Recommended Routine, Strong Curves (3 days, lower body focus).
- Beginner to intermediate: GZCLP (3 or 4 days, tiers T1 heavy / T2 medium / T3 light accessories), nSuns (4 to 6 days), 5/3/1 Boring But Big (4 days), PHUL (4 days upper/lower), PHAT (5 days), Greg Nuckols' 28 free programs, Arnold splits (6 days, advanced).
- Sources: https://thefitness.wiki/routines/strength-training-muscle-building/, https://www.boostcamp.app/blogs/most-popular-free-workout-routines-from-reddit
- Most of these are a handful of fixed days (A/B or push/pull/legs or upper/lower) with a few main lifts plus accessories. The exercise list part is simple; the progression rules (5/3/1 percentages, GZCLP stage changes, nSuns AMRAP sets) are the complex part.

### Variety and boredom
- Common coaching advice: keep the main lifts for a 12 to 16 week block, rotate accessories every 4 to 6 weeks (2 or 3 per body part), and swap exercises that stall or hurt joints; do not change everything weekly. (https://elitefts.com/blogs/training/strategic-variation-the-misunderstood-key-to-long-term-growth, https://www.muscleandstrength.com/articles/how-often-should-you-change-your-workouts)
- Fitbod: per-exercise "recommend more / less / don't recommend again" (more is about 40 to 60 percent more often), and a Swap menu to change today's focus (push, pull, upper, lower, full body, another day of the split, a saved workout). Exercise variability is a plan-wide setting. (https://fitbod.me/blog/recommend-more-less-exclude/, https://help.fitbod.me/hc/en-us/articles/38318585683991)
- Hevy: a library of 26 programs and 7 routine categories (at home, travel, dumbbells only, band, cardio and HIIT, gym, bodyweight) with level, goal and equipment filters. "Save Program" makes a folder of its routines. (https://help.hevyapp.com/hc/en-us/articles/36011518408983-How-to-Access-and-Use-Hevy-s-Routine-and-Program-Library)
- Hevy's weekly streak needs only one workout a week; no target number. (https://help.hevyapp.com/hc/en-us/articles/34467766576279)
- Random Workout (App Store): pick minutes and filters (muscle group, type, intensity, tags), preview, shuffle again; filters stay on when you shuffle. $4.99 one-time Pro. (https://apps.apple.com/us/app/random-workout/id6759794529)

## 3. Comparison with gymbro

### Where gymbro stands today (from the repo)
- Workout settings (GYM-38, GYM-180, GYM-183, GYM-195): one goal (5 choices) and one style out of six **set schemes**: Straight sets 4x10 (default), Pyramid 10-8-6-4-2, Reverse pyramid, 5x5, Drop sets 3x10, Supersets 3x10. The style writes its numbers into the gear's standard sets and reps (gymbro/src/workout-settings/options.ts).
- On 2026-12-05 Ryan **removed the four day-type styles** (Push-pull-legs, Upper/lower, Full body, Bro split) and the suggested day plan: "The app never plans which muscle groups a day is for" (docs/decisions.md, GYM-09, GYM-180). So gymbro has no splits, no weekday plan, no rotation and no weekly focus.
- GYM-89: standard sets and reps, "Use what I did last time" (wins) and "Use my standard", per-set weights remembered.
- GYM-192 and GYM-81.4, GYM-125 to GYM-128, GYM-177, GYM-201: Saved workouts exist only when the user taps Save as a workout. The list sits at the top of Pick exercises; loading one asks first and replaces today's picks. The empty list shows how to save one (GYM-128). The AI coach row is the only workout the app gives you.
- GYM-25: share workouts, routines and rep schemes by link or QR; others save an editable copy.
- GYM-45, GYM-62: easier, harder and similar exercises with Swap and Add.
- GYM-143: favorites say "Not done in N days". GYM-129: Recent is every exercise done in the last 30 days.
- GYM-272 (split out today): week strip; weekly target is an open point.

### What openGym has that gymbro lacks (my area)
1. **Ready-made workouts on day one.** openGym ships 4 starter plans and a 21-routine free library with filters. A new gymbro user opens Saved workouts and finds it empty. For Ryan's number one goal (browse workouts for ideas when bored), this is the biggest gap.
2. **Filters by time and equipment** for whole workouts (30 minutes or less, no equipment, dumbbells only, hotel). gymbro filters exercises by equipment (GYM-06.2, GYM-51.2) but not workouts.
3. **Rotation (A, B, C...) and a weekday plan** with one-off reschedule. gymbro dropped this on purpose on 2026-12-05.
4. **Progression rules** (linear, double progression, Greyskull) with a reason shown. gymbro only prefills last time.
5. **"If you like this one"** links between routines: cheap discovery.
6. **Weekly volume per muscle** and a "muscles you haven't trained" view.

### Where openGym's flow is better
- Getting a template in is one tap per day and merges without overwriting. gymbro's GYM-125 load replaces today's picks (after asking), which is fine for a single workout.
- The library lives on a static web page with small JSON files. No server logic, no AI, near-zero cost, and it doubles as marketing pages.

### Where gymbro is better
- The 3D Studio clay animations with working muscles highlighted; a template's exercises would show far better in gymbro than openGym's licensed pictures.
- Set-scheme styles that fill the standard in one place (GYM-183) are simpler than openGym's per-routine sets plus progression rule.
- Similar/easier/harder swaps with selectable cards (GYM-62) are richer than openGym's single backup exercise.
- Fewer screens and no plan to maintain, which suits a lifter who just wants to pick and go.

## 4. Ideas (judged against: ideas when bored, tracking over time, near-free to run)

| # | Idea | Value for core goal | Build cost | Run cost | Status |
|---|---|---|---|---|---|
| 1 | **Workout ideas list (starter workouts)** | High | Low | Low (none) | NEW |
| 2 | **Shuffle / "Surprise me" on Pick exercises** | High | Low | Low (none) | NEW |
| 3 | **"Not done in a while" for every exercise, not just favorites** | Medium-high | Low | Low | NEW (extends GYM-143) |
| 4 | **"Try something new" nudge on a stale exercise** | Medium | Low | Low | NEW (uses GYM-62) |
| 5 | **Shuffle one exercise during the workout** | Medium | Low | Low | COVERED in part by GYM-62 (add a reroll) |
| 6 | **Workout filters: minutes and equipment** | Medium | Low | Low | NEW (exercise-level filters COVERED by GYM-06.2, GYM-51.2) |
| 7 | **"If you liked this" under a loaded idea** | Low-medium | Low | Low | NEW |
| 8 | **Weekly count, then an optional target** | Medium (tracking) | Low | Low | COVERED as an open point in GYM-272 |
| 9 | **Muscles not trained this week** | Medium | Low-medium | Low | NEW |
| 10 | Rotation A/B/C of saved workouts ("Next up") | Low-medium | Medium | Low | NEW, reopens the 2026-12-05 decision |
| 11 | Weekday plan, reschedule, reminders | Low | Medium-high | Low-medium (push) | Not recommended; reopens decision |
| 12 | Progression rules (linear, double progression) | Low for now | Medium | Low | NEW, not recommended now |
| 13 | Import a routine file or QR | Low | — | — | COVERED by GYM-25 |

### Details

**1. Workout ideas list (starter workouts).** A read-only list of 20 to 30 ready workouts, each one a single session in the same shape as a saved workout (name, muscle groups, exercises in order, sets and reps, no weights). Shown as a second section under Saved workouts on Pick exercises ("Workout ideas"), and the empty Saved workouts state (GYM-128) points to it. Tapping one loads it through the existing GYM-125/126 path (ask, then replace today's picks, land on Your workout). The user can then Save as a workout to keep an edited copy.
- Content: written by Kate (gym-domain) from the structure of well-known free programs, using exercise names already in the library: Push day, Pull day, Leg day, Upper A/B, Lower A/B, Full body A/B/C, 5x5 A/B, a GZCLP-style day (one heavy main lift, one medium, accessories), Bro split days (chest, back, shoulders, arms, legs), Dumbbells only, Bodyweight at home, Hotel room 30 minutes, 20-minute quick session, Glutes first. Group related days by a light label ("from a push-pull-legs week") without scheduling them.
- Keep Ryan's 2026-12-05 decision intact: these are single workouts to browse, not a plan. The app still never says which day to do which. Steve should still ask Ryan whether day labels like "Push day" are fine, since he removed the PPL style.
- Cost: a small JSON file shipped with the app, or one public read-only Supabase table (`workout_ideas`) so Ryan can add ideas without an app update. No AI, no per-user rows. Practically free.
- Licensing: don't copy openGym's routine pages word for word (their text is CC BY 4.0 and would need credit; their pictures are not usable). Program names such as "5/3/1" belong to their authors; use plain names ("Heavy 5x5 day") and skip progression rules.
- Why high: it gives a bored lifter something to scroll on day one, and it is exactly how openGym and Hevy fill that need.

**2. Shuffle / "Surprise me" on Pick exercises.** With one or more muscle groups selected, a Shuffle button picks 4 to 6 exercises from the library for those groups (respecting the equipment filter), and each picked row has a small reroll icon. Prefer exercises not done in the last 30 days (data already planned for GYM-129 and GYM-143) and mix in at most one favorite. Runs in the app on the local catalog: zero server cost. Nothing like it exists in openGym; Random Workout charges for a similar idea. Fits the number one goal directly and shows off the 2,871-exercise library.

**3. "Not done in a while" for every exercise.** GYM-143 already says "Not done in N days" on favorites. Extend the same line to rows in the muscle group list on Pick exercises, plus an optional sort "Not done lately" that puts exercises done before but not in 30+ days at the top. One query over existing set logs. Turns the user's own history into idea fuel.

**4. "Try something new" nudge.** When an exercise has been in the last 6 or more workouts of its group (coaching advice: rotate accessories every 4 to 6 weeks), its row on Your workout shows a quiet "Done 6 times in a row. Try a similar one?" that opens the GYM-62 similar cards. No new data, no server work.

**5. Shuffle one exercise during the workout.** openGym's "Machine taken? One tap to your backup exercise". GYM-62 already has Swap with similar cards; add a single "Shuffle" that swaps in a random similar exercise. Tiny addition.

**6. Workout filters: minutes and equipment.** For idea 1 only: chips "30 min or less", "No equipment", "Dumbbells only", "Gym". Minutes estimated from sets (for example 2.5 minutes per set). Cheap and copied straight from openGym's routines page.

**7. "If you liked this".** Under a loaded workout idea, show two or three related ideas (same groups, different exercises). Static links in the JSON.

**8. Weekly count, then an optional target (comment on GYM-272).** openGym's "left this week" seems to come from its weekday plan, which gymbro does not have. Hevy only asks for one workout a week. Suggest GYM-272 starts with "N workouts this week" (no setting), and adds "N of M left this week" only if Ryan asks, as one number in Workout settings (workouts per week, default off). Also copy openGym's single Monday/Sunday week-start setting so the strip, Stats and any weekly totals agree.

**9. Muscles not trained this week.** A line on Home or Pick exercises: "Not trained this week: Back, Glutes", from this week's logged sets and each exercise's group. Tapping a group opens Pick exercises with it selected (GYM-120 path). It answers "what should I do today" without any plan. Low cost; openGym's Balance view is the model.

**10. Rotation of saved workouts ("Next up").** openGym's most praised plan feature: order saved workouts A, B, C; Home suggests the next one not done. It is a split in disguise, so it reopens Ryan's 2026-12-05 decision. Only raise it if Ryan says he wants structure; it does not help the "bored of my routine" goal.

**11. Weekday plan, reschedule and reminders.** Not recommended: reopens the decision, adds push notification work and cost, and serves neither core goal.

**12. Progression rules.** openGym's strongest planning feature, but medium build cost and not part of the current goal. GYM-89's "last time" prefill covers most of the need. Revisit later.

**13. Import a routine by file or QR.** COVERED by GYM-25.

### Notes for Steve
- Ideas 1 and 2 are the cheapest, highest-value ones in this area and can be built from data the app already has.
- Ideas 1, 10 and 11 touch Ryan's 2026-12-05 decision to remove splits and day plans; idea 1 is designed not to reopen it, but ask him before adding day labels.
- No ticket was created and nothing was posted.
