# r10-exercise-library: openGym's exercise library compared with gymbro

Researcher: r10-exercise-library. Date: 2026-12-11. Sources: the openGym website, App Store listing, two third-party write-ups, and gymbro's repo (read only). The openGym GitHub repo was not read (another team covers it).

## 1. What openGym's exercise library is (facts and where each came from)

Size and media
- "5,632 exercises" (section heading on https://opengym.ch/). The App Store says "Over 5,600 exercises with animated demos, in 19 languages" (https://apps.apple.com/app/id6822275400). An older AlternativeTo listing said "a library of 1,324 exercises with animated demos, searchable and browsable by muscle on a body map" (https://alternativeto.net/software/opengym/about/), so the library roughly quadrupled during 2026.
- "Animated demos on a male or female figure" (https://opengym.ch/).
- The animations are licensed, not made in-house: "Exercise animations (c) Gym visual (gymvisual.com), licensed for openGym" (App Store). The routines page also credits the exercise pictures to Gym visual (https://opengym.ch/routines/). A Nov 4 2026 review notes the bundled images and animations have "separate usage restrictions" from the open-source code (https://fossfeed.com/noted/opengym). Gym visual's own site lists no prices (https://gymvisual.com).
- The animations ship inside the app, not from a server. Android builds: "Standard, 317 MB, light and quick", "Plus, 426 MB, crisper animations", "HD, 761 MB, every rep in high definition. Bring storage." "Same app, same data, only the exercise animations differ." (https://opengym.ch/). The iPhone app is 425.1 MB (App Store). There is also an Offline build with no internet permission at all.

Instructions
- Each exercise has the animation, a short description and step-by-step instructions (https://opengym.ch/docs.html).
- Instructions in 17 languages, names in 23 (https://opengym.ch/); missing translations fall back to English (docs).

Search
- "a search that forgives typos" (https://opengym.ch/); the docs say "typos and gym shorthand welcome" (https://opengym.ch/docs.html).

Filters and browsing
- "filters by body part, type and the equipment you actually own" (https://opengym.ch/).
- Equipment filter shows only exercises for equipment you own, and "The filter options adapt to what you've picked, so every combination on screen has results." (docs).
- Starring an exercise sorts it first in the picker, the library and the "muscle explorer" (docs). The older listing describes browsing "by muscle on a body map" (AlternativeTo).
- Equipment is set "per gym" (App Store, 1.4.4 notes). Resistance bands were added as equipment in 1.4.5 (App Store).
- "Machine taken? One tap to your backup exercise." (App Store, 1.4.3 notes).
- "Every routine shows a tiny body map of what it hits." (App Store, 1.4.4 notes).

Muscle tags and the muscle map
- The docs mention primary and secondary muscles per exercise: secondary muscle credit defaults to 0.4 of a set (https://opengym.ch/docs.html).
- One body diagram, three views (https://opengym.ch/): Balance "Where the volume actually went, and which muscles got nothing"; Fatigue "What is still recovering, weighted by how hard each set was"; Strength "How long since you trained it, and the lifts behind it with their estimated 1RM".

Custom exercises
- "Add your own and they behave like the rest." (https://opengym.ch/). "a name and a body part is enough" (docs).
- You can give any exercise your own photo, GIF or short video and a link to a guide; media is "Shrunk and stripped of location data on the phone before it goes anywhere" (https://opengym.ch/). It syncs when signed in and still shows offline (docs).
- The app can "merge duplicate exercises" (App Store, 1.4.4 notes).
- Importing from other apps: "Exercise names are matched against the library"; unclear names become custom exercises rather than guesses, nothing is dropped (docs).
- The catalogue is "one JSON file per exercise" with translations alongside; anyone can fix an entry by pull request (docs).

What users say
- 5.0 from 47 ratings. "OpenGym has pretty much all the exercises and machines I like to use in my routines." "You can tailor exercises and routines to fit your personal workout style." (App Store reviews.) The fossfeed reviewer liked the body map for spotting muscles trained too often (https://fossfeed.com/noted/opengym). No complaints about finding exercises were found.

Not found anywhere on the site, store page or reviews: a random or "surprise me" exercise, a "never tried" filter, a difficulty filter, or exercise videos for built-in exercises. The live demo (https://opengym.ch/demo/) is a script-driven app and could not be read without a browser.

## 2. Comparison with gymbro

What gymbro has today (from the repo)
- 2,871 exercises (gymbro/src/data/exercise-index.json), each a custom 3D Studio clay animation with working muscles highlighted. Every exercise has 1 to 3 other names (aliases) such as "Barbell OHP", "Banded RDL", "DB" (checked in exercise-index.json), so shorthand search already works.
- Seven everyday muscle groups plus Cardio and Stretching coming soon (gymbro/src/pick/library.ts, GYM-06, GYM-123).
- Six coarse equipment types, one per exercise: Barbell 515, Dumbbell 299, Cable 195, Machine 249, Bodyweight 932, Other 681 (counted from gymbro/src/data/exercise-groups.json).
- The Pick exercises Equipment drop-down offers only the first five types (gymbro/src/pick/exercise-step.tsx line 136: equipmentNames.slice(0, 5)), so the 681 "Other" exercises (kettlebells, bands, stability ball, medicine ball, Smith machine and so on) cannot be filtered to at all.
- The server catalog already stores much richer data for every exercise (supabase/migrations/3000_catalog.sql and supabase/scripts/catalog/seed.sql): difficulty (Beginner 1,287, Intermediate 1,194, Advanced 307), type, target muscles, secondary body parts, and a free-text equipment_items list (621 different spellings, for example "kettlebell" 80, "resistance band" 122, "smith machine" 45, "stability ball" 41). None of these is offered as a filter yet.
- Search: Home search finds muscle groups first, then exercises, with nicknames (GYM-13, gymbro/src/home/search.ts). The server search adds close spellings by trigram only when nothing matched exactly (supabase/migrations/3010_catalog_search.sql), so it is typo tolerant like openGym's.
- Search all exercises sheet (GYM-70, GYM-129, GYM-131): Starred, then Recent (every exercise done in the last 30 days, newest first), then A to Z, narrowed by a muscle group checkbox list. It has no equipment filter.
- Easier, harder and similar exercises and a Swap button (GYM-45, GYM-62); favorites with "Not done in N days" (GYM-143); stills for the top 50 and model downloads (GYM-237, GYM-241); muscle group pictures on tiles (GYM-236); the exercise guide with steps tied to the animation and research-backed science (GYM-35).
- Media is streamed from Supabase Storage and a CDN, with a 50 MB install budget (CLAUDE.md).

What openGym has that gymbro lacks
- A saved "equipment I own" setting (per gym) that filters everything. gymbro only has a one-visit drop-down. A saved equipment profile exists only as research idea IDEA-04 (research/idea-tickets.md), waiting for approval, with no GYM number.
- Fine equipment choices (bands, kettlebells and so on). gymbro lumps 681 exercises into a hidden "Other".
- Filters that adapt so no combination is empty. gymbro shows a "no matches" message after the fact (GYM-51.2).
- A "type" filter. gymbro has the data (type, difficulty) but no filter.
- A muscle map whose Balance view shows "which muscles got nothing". gymbro has only research ideas IDEA-01 (tap a muscle to find exercises) and IDEA-03 (recovery heat map).
- Custom exercises with your own photo, GIF or video. gymbro has none (only "editable custom exercises" in research/ideas.md).
- Female figure. gymbro is male only, with a hook left for a switch (CLAUDE.md).
- Translations (low value for Ryan).

What openGym does better in flow
- Set your equipment once, and every list, picker and routine respects it. In gymbro you pick equipment again each time, and the Search all sheet ignores it.
- Body map on each routine: you see at a glance what a plan hits before you start it.

What gymbro does better
- Its own library: 2,871 original 3D animations it owns, against openGym's licensed third-party animations with usage restrictions. Gymbro can fix or add exercises itself and pays no licence.
- Working muscles highlighted on a 3D body for every exercise; openGym shows a flat figure and a separate muscle diagram.
- Aliases on every exercise and a nickname table, so "pecs", "RDL", "DB bench" all work.
- Easier, harder and similar exercises with Swap (GYM-45, GYM-62) is richer than openGym's single backup exercise.
- Recent (GYM-129) and "Not done in N days" on favorites (GYM-143).
- Install size: openGym is 317 to 761 MB because every animation is bundled; gymbro aims for under 50 MB. The trade-off is cost: openGym has zero media serving cost, while gymbro pays CDN and storage egress for every animation streamed (see idea 10).

## 3. Ideas for Ryan (judged against: workout ideas when bored, tracking over time, near-free to run)

Ranked by value for the core goal, then by cost.

1. Shuffle: "Give me something new for this muscle group"
   - A button on Pick exercises (and in the Search all sheet) that picks 3 random exercises from the checked muscle groups and equipment, preferring ones never done, with Re-roll and "Add to today". openGym does not have this; it is the most direct fix for "tired of my routine".
   - Value high. Build cost low (client-side pick from the cached catalog and the user's set history). Run cost zero: no AI call, unlike asking the AI coach (about 0.9 cents a message per GYM-224).
   - NEW.

2. "Never tried" filter and section
   - A switch or a section in Search all and Pick exercises: exercises the user has never logged a set for. Same data as GYM-129 Recent, inverted.
   - Value high. Build cost low (one query on set_logs, or local history). Run cost zero.
   - NEW.

3. My equipment, set once, used everywhere
   - Save the equipment the user has (Full gym, Home, Bodyweight, or a tick list) in Workout settings; Pick exercises, Search all, Shuffle and the AI coach start from it. This is openGym's strongest library feature.
   - Value high (filters 2,871 down to what Ryan can actually do today). Build cost low to medium. Run cost zero.
   - NEW as a saved setting (research IDEA-04 waits for approval, no GYM number). The per-visit drop-down is COVERED by GYM-51.2 and GYM-06.2.

4. Split "Other" into real equipment and show it in the drop-down
   - Today 681 exercises can only be found under "All equipment". Normalise the 621 free-text equipment_items in the catalog into about 15 to 20 items (kettlebell, band, Smith machine, stability ball, medicine ball, pull-up bar, bench, TRX and so on) with a one-time script. Also fixes the drop-down bug that hides "Other".
   - Value medium to high (bands and kettlebells are where new ideas hide). Build cost low (one script plus a data check). Run cost zero.
   - NEW (the bug is in GYM-51.2's build, exercise-step.tsx line 136).

5. Rediscover: exercises you have not done in a while
   - A section after Recent in Search all: exercises done before but not in the last 30 days, oldest first. GYM-143 does this only for favorites.
   - Value medium to high (old favorites are the easiest "new" ideas, and it uses tracked history). Build cost low. Run cost zero.
   - NEW (extends GYM-129 and GYM-143).

6. Equipment and difficulty filters inside the Search all sheet
   - GYM-70's sheet only filters by muscle group. Add the same Equipment drop-down and a Beginner / Intermediate / Advanced filter; the difficulty data is already in the catalog for every exercise.
   - Value medium. Build cost low. Run cost zero.
   - NEW (extends GYM-70).

7. Filters that never show an empty result, with counts
   - Each drop-down option shows how many exercises match given the other filters, and options with zero are greyed out, as openGym does.
   - Value medium. Build cost low. Run cost zero.
   - NEW (GYM-51.2 has only the no-matches message).

8. "Muscles that got nothing" card with suggestions
   - A simple version of openGym's Balance view: on Stats or Home, list the muscle groups not trained in the last 7 or 14 days, each with "Show exercises" (opens Pick exercises on that group, or Shuffle). Uses the 7 groups, not a 3D heat map, so it is cheap.
   - Value medium to high (serves both goals: ideas and tracking). Build cost low. Run cost zero.
   - NEW (research IDEA-03 recovery heat map is the bigger, costlier version; not a GYM ticket).

9. Tiny body map on saved workouts
   - A small outline picture of the groups a saved workout hits, reusing GYM-236's group pictures.
   - Value low to medium. Build cost low. Run cost zero.
   - NEW.

10. Cheaper lists: stills by default, animate on demand
   - openGym pays nothing to serve media because it bundles everything. Gymbro streams, so every looping preview in a long list costs egress. Show the still picture (GYM-237 style) in lists and play the preview only for the row in focus or on tap; keep full models for the Exercise page with the offline cache (GYM-241).
   - Value for the core goal low, but directly serves "basically free to run". Build cost low. Run cost goes down.
   - NEW (GYM-06.2 and GYM-06.3 plan looping previews in every row, lazy-loaded).

11. Exercise guide, cheap first
   - openGym gets by with a short description and plain steps. GYM-35 plans steps tied to the animation plus research-backed science checked by a physical therapist, which is expensive. For the "basically free" goal, ship plain numbered steps first and leave the science and PT review for later.
   - Value medium. Build cost: lower than planned if split. Run cost zero.
   - COVERED by GYM-35 (suggest phasing it).

12. Custom exercises
   - openGym lets users add their own with photo or video. For Ryan, the library is his and he adds exercises through his own pipeline, and user media costs storage. If wanted at all, a name plus muscle group only, no media.
   - Value low. Build cost medium. Run cost medium if media is allowed.
   - NEW (only "editable custom exercises" in research/ideas.md). Recommend skipping for now.

Already covered, no new ticket needed
- Typo-tolerant search and gym shorthand: COVERED by GYM-13.1 (trigram fallback, nicknames) and the per-exercise aliases.
- Starred first everywhere: COVERED by GYM-14, GYM-51.1, GYM-131, GYM-206.
- Backup exercise when a machine is taken: COVERED by GYM-45 and GYM-62 (similar exercises and Swap).
- Male or female figure: COVERED as a future hook in CLAUDE.md (male only for now).
- Week calendar strip: already split out as GYM-272; not repeated here.
