# a03-workout-ideas: how openGym helps you pick what to train, compared with gymbro

Area: picking what to train and getting new workout ideas (Ryan's number one goal: "go through a list of workouts to get ideas when I'm tired of my routine"), judged against "basically free to run".

## 1. What openGym does (facts, with sources)

Routines library on the website (https://opengym.ch/routines/)
- 21 ready-made routines, each a card with name, goal, level, split, days a week, session length, exercise count, equipment and a Mon to Sun day strip. Examples: "Push, pull, legs", "Upper / lower", "5x5 strength", "Ten sets of ten", "Dumbbells only", "Hotel room", "Twenty-five minute circuit", "Twenty minutes for desk backs", "Pull-up bar basics", "One kettlebell, three days", "Lower body, glutes first".
- Named in plain everyday language, often by situation ("Hotel room", "Twice a week, still counts") rather than by split.
- Quick chips: "No equipment", "At home", "Beginner friendly", "30 minutes or less". Search "Search routines". Sort: "Newest", "Most copied", "A to Z", "Shortest sessions". Filters: Goal, Days a week, Session length, Equipment ("Only what I picked", "Hide routines that need anything else"), Level, Muscle focus, Split, Language.
- Each routine has its own static page (example https://opengym.ch/routines/ppl/): every day ("Push Day", "Pull Day", "Leg Day") with exercises and sets x reps, weekly sets per muscle ("main muscle counts as a full set, each helper muscle as half"), equipment, a "Copy to openGym" section with one button per day ("Add Push Day to openGym") plus "Get the plan file". Free, no account. Routine text is CC BY 4.0; exercise pictures are Gym visual, licensed for openGym only.
- "Share yours" lets people submit routines (https://opengym.ch/routines/submit/).
- The site is static pages: costs almost nothing to host.

In the app (https://opengym.ch/, https://opengym.ch/docs.html, App Store https://apps.apple.com/app/id6822275400, release notes v1.4.4 and v1.4.5 via https://newreleases.io/project/github/DuarteSantos8/openGym/release/v1.4.4 and .../v1.4.5)
- Four starter plans built in: "Push/Pull/Legs, Upper/Lower, Full Body, 5x5, or build your own" (App Store).
- Weekly plan (a routine per weekday) or a rotation "A, B, C, A ..." for people without a fixed week; a day can be moved without touching the plan. On a rest day Home names the next day with something to train.
- "Choose a different workout" on Home, and holding Start (or setting Start button to "Let me pick") opens a picker with today's plan on top and every other routine below (v1.4.5).
- "Build a session from the muscle map: tap muscles or groups, pick 20, 40 or 60 minutes"; it "leaves out muscles still recovering" (v1.4.5). Rule based, no AI.
- Recovery hints: "Now and then a small card tells you what has rested and what has not, from the same recovery data as the muscle map"; if today's plan hits a tired muscle it suggests going lighter or swapping, never skipping; one hint at a time, dismissable, can be switched off (v1.4.4).
- Muscle map with three views: Balance (volume per muscle, names "which muscles got nothing"), Fatigue (what is still recovering, "Stats -> Muscles -> Fatigue lists every tired muscle and when it is ready again"), Strength (time since each muscle was trained). "Every routine shows a tiny body map of what it hits" (v1.4.3). "Home ... shows weekly sets per muscle" (v1.4.5).
- Swaps without AI: "Swapping an exercise now leads with up to three suggested substitutes that fit your equipment" (same movement first, then same muscle and type, flags a different kind of exercise); "Machine taken? One tap to your backup exercise"; "No Coach? The Backups sheet suggests a few in one tap".
- Freestyle sessions: pick exercises as you go, each prefilled from last time.
- Three small monthly goals picked from your own recent training; "Your week" and "Your month" recap cards (v1.4.4).
- Library: 5,632 exercises with animated demos on a male or female figure, typo-tolerant search, filters by body part, type and "the equipment you actually own", favourites sort first, custom exercises.
- AI coach is optional and off by default, using the person's own API key (Anthropic, OpenAI, Gemini) or a Claude Code or Codex runtime; it drafts a week of routines as a preview to approve. So openGym's AI costs the developer nothing.
- Price: free, no account, no ads, donations only.

The one exact phrase "your back hasn't had any work in 7 days" was not found on the site or store page; the nearest are the recovery card, the Balance view ("which muscles got nothing") and the Strength view (time since each muscle was trained).

## 2. Comparison with gymbro

How gymbro picks a workout today (code read in /home/user/gym/gymbro/src)
- Home Today card: with nothing picked it says "Build today's workout"; no Start until exercises are picked (home/today-card.tsx, GYM-118).
- Pick exercises is three steps: Muscle groups -> Exercises -> Your workout (pick/step-switch.tsx). You must tick a group first ("Pick a muscle group first.").
- Exercise step: filter by group and equipment (Barbell, Dumbbell, Cable, Machine, Bodyweight, Other), Starred only, Picked only; order is starred, then top 50, then the next 200 of the top 250, then A to Z; 40 rows a page with Show more; still pictures only for the top 250 (pick/exercise-step.tsx). Library: 2,871 exercises (Core 555, Legs 548, Back 389, Shoulders 379, Arms 347, Glutes 330, Chest 323).
- Saved workouts list at the top of the groups step: only what the person saved themselves, plus one AI coach workout (pick/saved/saved-store.ts; stand-ins "Push day" etc.).
- Workout settings: a goal and one of six set styles (Straight sets, Pyramid, Reverse pyramid, 5x5, Drop sets, Supersets). These set reps, not which exercises (workout-settings/options.ts).
- AI coach: the only thing that actually suggests exercises ("Plan my week", "Swap an exercise"). Today a canned stand-in (coach/stand-in.ts); planned on Claude Sonnet, 30 messages a day per Pro user (decisions 2026-12-08). Pro only.
- Search all exercises: Starred, Recent, A to Z, nickname aware (search-all/filter.ts).
- The plan folder is the Pro plan and ads (billing), not workout plans.
- Already decided: Ryan removed the suggested day plan and the four split styles on 2026-12-05 (GYM-118, GYM-180): "I don't really like to say if it's legs or push or whatever type of a day". Repeat a recent workout was removed (GYM-81). Favorites show "Not done in N days" per exercise (GYM-143).

What openGym has that gymbro lacks
- A browsable list of whole workouts made by someone else. gymbro only has your own saved workouts, so a bored person with nothing saved gets no ideas at all except the paid AI coach.
- Any non-AI suggestion: time-boxed "build me a session", "rested longest" hints, one-tap substitutes, "choose a different workout".
- Muscle level "when did I last train this" and weekly sets per muscle.
- Filters by situation (no equipment, at home, 30 minutes or less) and a saved "equipment I own".
- Pictures on every exercise in the list (gymbro shows pictures for 250 of 2,871).

What openGym does better in flow
- One tap from Home to a full workout (today's plan, or "Choose a different workout"). gymbro needs group -> exercises -> Your workout every time unless you saved one.
- Ideas are free and cheap: static web pages plus rules on the phone. gymbro's idea engine is an AI service that costs money per message and sits behind Pro.

What gymbro does better
- The 3D Studio clay animations with working muscles highlighted make browsing exercises far more useful than flat pictures; this is the right showcase for an ideas list.
- Muscle groups in everyday words with nickname search (pecs, lats, abs).
- Pick flow keeps picks across steps; saved workouts load with an ask first and a 30-day restore.
- The easier, harder and similar exercise cards (GYM-62) are richer than openGym's substitutes once built.

Comment on GYM-272 (week strip): the dots could carry the muscle groups trained that day (a letter or tiny group icon), so the same strip also answers "what haven't I hit this week". No extra data.

## 3. Ideas (cheap, no AI) for "I'm bored of my routine"

Ranked by value to Ryan's core goal.

1. Workout ideas list ("Ideas" row above Saved workouts in Pick exercises, and "Choose a different workout" on the Today card). 20 to 30 hand-written workouts in a static JSON file shipped from the content CDN (no server code, no AI): name in plain words ("Hotel room", "Dumbbells only", "25-minute circuit", "Back and biceps", "5x5", "Glutes first"), muscle groups, equipment, minutes, and exercises with sets x reps, all mapped to gymbro library ids. Quick chips: No equipment, At home, 30 minutes or less, by muscle group. Tap to preview (exercises with their animated previews), then "Use this workout", which reuses loadSaved (pick/saved/saved-store.ts) and opens Your workout. Framed as one-off ideas, not a weekly schedule, so the app still never plans what day it is (GYM-118); still needs Ryan's OK because he dropped day labels. openGym's routine texts are CC BY 4.0, so their exercise lists could be adapted with credit; their pictures cannot be used. Value: high. Build: low to medium (content work by Kate, one list screen). Run: about zero (static file). NEW (nearest: GYM-192 saved workouts, GYM-25 sharing).

2. Muscle groups show when you last trained them. Each Home and Pick tile gets a second line "7 days ago" or "Not yet", an optional sort "Rested longest first", and one Home line when a group passes 7 days: "Your back hasn't had any work in 7 days. Train back?" (tap ticks Back and opens Pick). Computed on the phone from history already loaded; no new table. Value: high. Cost: low, run zero. NEW at group level (extends GYM-143, which does this per favourite exercise; the heat map version is IDEA-03, not yet approved).

3. "Surprise me" / Shuffle on the exercise step. Fills today with N exercises (default 5) from the ticked groups, weighted to the top 250, respecting the equipment filter, skipping anything done in the last 7 days and at most one per movement. A "Shuffle again" button rerolls; picked rows can be locked before rerolling. Pure client code. Value: high. Cost: low, run zero. NEW.

4. "New to you" in the library. A filter chip "Not done yet" on the exercise step and Search all, and a small "New to you" tag on rows never logged. Turns the 2,871 library into the idea source. Value: high. Cost: low (history already there), run zero. NEW.

5. Build a session from groups and time. After ticking groups, a "Build it for me" button with 20, 40 or 60 minutes fills the picks (about one exercise per 8 minutes at the person's style), spread across ticked groups, rested groups first, favourites and top 250 preferred, varied from last time. This is what openGym ships without AI and it covers most of what "Plan my week" in the AI coach would do. Value: high. Cost: low to medium, run zero. NEW (GYM-09 sequencer was about splits and was cut back by GYM-118 and GYM-180).

6. Try something new card on Home. One exercise a day from the top 250 you have never done, in your longest-rested group, with its looping animation and Add to today. Seeded by date so it is the same all day on every device. Shows off the 3D library. Value: medium. Cost: very low, run zero. NEW.

7. One-tap substitutes without the coach. On the Exercise page and in Your workout, "Swap" lists up to three same-group, same-equipment alternatives (prefer never done), from the GYM-45 rules. Value: medium. Cost: low once GYM-45 data exists. COVERED by GYM-62 and GYM-45 (add "prefer never done" and an equipment match as a note).

8. Saved equipment ("What I have"). Remember the equipment filter as a setting so every list, Shuffle and Build it for me only shows what you can do. Value: medium. Cost: low (equipment already tagged per exercise in data/exercise-groups.json). COVERED by IDEA-04 (awaiting approval) and in part GYM-51.2 (per-session filter).

9. Weekly sets per muscle group. A small bar list on Stats or under the week strip: "This week: Chest 12 sets, Back 3 sets, Legs 0". Doubles as an ideas prompt and as tracking (goal two). Value: medium. Cost: low, run zero. NEW.

10. Rotate your saved workouts. Optional "Next up: Workout B" on the Today card cycling through saved workouts in the order the person set. Person-made, so it does not break GYM-118, but it serves routine more than boredom. Value: low to medium. Cost: low. NEW.

11. Community workouts (people submit, others copy). Value: medium later. Cost: medium (moderation, storage). COVERED in part by GYM-25 (share by link or QR); park until after launch.

Cost note for Ryan's "basically free" goal: ideas 1 to 6 together replace most of the AI coach's day-to-day job at no running cost. openGym keeps its AI coach optional, off by default and on the person's own key. Worth asking Ryan whether gymbro's coach should become optional or bring-your-own-key rather than a Sonnet bill per Pro user (pricing analyst to weigh in).

Open points for Ryan (through Steve): are named whole-workout ideas OK given he dropped day labels on 2026-12-05? Should the "hasn't had any work in 7 days" line show on Home, and is 7 days the right threshold (GYM-143 uses 7 for exercises)?
