# Decisions log: what Ryan has said he wants

Steve (the project manager) checks every change against this file. Newest entry wins. Add entries only from Ryan's own words, with the date and where it came from.

## Earlier decisions (exercise animation library, before 2026-11-29)
- A scalable library of custom, truly 3D exercise animations across the whole exercise catalog, able to live inside a 3D model.
- A realistic, human-like figure with real muscle definition and body type, not cartoonish or a faceless mannequin; no shirts, so the muscles show; muscles highlighted per body group so you can see which ones fire.
- Chose the light-gray "Studio clay" character (option 9 of 10 athlete designs); male only for now, male/female switch later.
- Work through roughly 1,600+ GymVisual exercises as a to-do list for building original animations (no GymVisual membership; animations are our own). The library reached 2,871 exercises in November 2026.
- Separate exercises when movements differ (e.g. straight-arm reach back rotation stretch vs hand-behind-head quadruped thoracic rotation).
- A daily scheduled review ("Gym app daily review") of the exercise models: correct naming, correct movement, correct muscles firing, with fix prompts I can paste into chat.
- Batches must be much faster than batch 8 (about 20 hours): use the full set of 20 parallel helpers end to end, including packaging and video rendering.
- Render videos on my own PC (more horsepower and GPUs), not the sandbox; split CI into parallel jobs.
- Keep skills.md and memory.md in the repo with lessons from building the library, plus a 20+ agent playbook, a rollback tag, a status file and a new-chat starter prompt.
- Next step after the library: a front end to display and test every exercise, using the first "Exercise page" layout with the Studio clay character.

## 2026-11-29 (planning session, voice and chat)
- Front end: after sign-in, a ☰ (hamburger) menu at the top to navigate anywhere; below it, muscle group tiles; tapping a group lists its exercises with small animated previews; tapping one opens the Exercise page layout.
- The player uses the Studio clay character (male only for now; male/female switch later).
- In the player, pick sets and reps, log the exercise to the profile, then go on to the next one; flow from one exercise to the next easily.
- (Earlier, now replaced by the evening decision below) Workout style routine (push-pull, pyramid 10-8-6-4-2, reverse pyramid 2-4-6-8-10) chosen in profile settings and asked as "What is your workout style routine?".
- Home is an endless scroll: muscle groups, then recent workouts, then a small stats section, all clickable.
- Stats: weight per set, reps, where I left off, and a graph of the previous session.
- Profile: first and last name, login email, custom profile picture, height, body weight tracked over time, and a progress photo tracker.
- Muscle groups are generic everyday body areas, not scientific.
- A search bar at the top of Home that searches muscle groups and exercises.
- Star favorite workouts and muscle groups; starred ones show at the top.
- Comment form at the bottom of each exercise; comments are open and visible to other users.
- Comments are never hidden; reports notify me, and I can reply to users about how we adapted the app.
- Suggestion box on every workout for "this isn't correct" feedback; AI researches it and gives me a daily report with how to fix each one.
- Database: Postgres (Supabase), not NoSQL.
- Exercises are pulled from my server; keep the app small; users can pre-download workouts for gyms with no reception.
- AI coach I can talk to for workout, set and rep suggestions.
- Friends: add users and friends, see friends' stats only if they opt in; competitions.
- Facebook as an optional login; Facebook friends as suggestions; phone contacts as another way to find and share.
- Permission and sharing screens must be very clear and concise.
- Bottom tab bar on every page: Home, Social, Workout, Exercises (back to the exercises for the group I'm working on).
- Works on Chrome and Edge on Windows and Mac, all iPhones and Android phones, and larger tablets; responsive.
- Build in layers, most important first; tickets importable into GitHub issues; the issue tracker comes first.
- Research other apps and bring back suggestions; nothing added without my approval.
- Design and mock up every page and storyboard it before building; I want to move things around first.
- Tickets must be very granular and specific, grouped by skill; each agent focuses on one skill set, then moves on; set up the skills first.
- Share workouts, routines and rep sets.
- Users can upload a YouTube video or a video of themselves doing the exercise.
- Future: 360° walkaround video of a new exercise; AI turns it into a new exercise if it's not in the library.
- Every edit comes with screenshots and/or video, a visual diff, and a document describing it.
- An extra, independent validation layer tests everything before I see it, plus a daily walkthrough of every button, video, link, doc, the chat, the forum (comments) and all selections.
- Steve, the project manager, checks every push against what I've said; if I haven't said it, he asks me (push notification), I approve, and he tells the builder.
- Colours: black, orange and white. White lettering, black as the main background, bright orange behind the lettering (chosen over a deeper orange).
- Keep a CLAUDE.md / guardrail file in the repo summarising my goals, so a new chat knows what I'm trying to achieve.
- Run the tickets through Claude's Dispatch feature (from my phone, on my desktop).
- Write it all up in the repo README so we understand what we're looking for.
- Start order: update all Claude plugins first, then GitHub issues, then update the tickets, then review and approve the flow (storyboard) and mockups, then start building.


## 2026-11-29 (evening, voice, from the gym's point of view)
- The core loop at the gym: see the body groups, tap one, scroll its exercises, pick one, and land on that exercise's page.
- The player screen is called **Exercise**: it opens the exercise I selected (the "RepRig" player name is dropped).
- On the exercise page, below the workout: the forum (open comments), then suggestions, then the stats.
- A separate stats page for each exercise with weekly, monthly, quarterly and yearly stats.
- Entering weight and reps must be easy, and the app remembers my previous weights.
- Skills wanted: a good UI skill, a Postgres skill, exercise science (physical therapist / kinesiologist) knowledge, project management, validation of apps and logins, and web crawling and research (see docs/skills-shortlist.md).
- Use OAuth as a login option, and offer two-factor authentication.
- Every user has a profile name followed by a #tag number (e.g. TheBigOso#7777), so two people can share a name; the name and number together are unique, and users can pick their own number.
- A world ranking leaderboard, for users who want it (opt-in).
- Approved the round 2 skills list (docs/skills-shortlist.md): official Supabase, Expo, Vercel, Anthropic, Microsoft Playwright, Maestro, GitHub, Firecrawl, Exa and Sentry tools first; community skills only after review; our own exercise-science skill grounded in open data and ACSM guidelines, reviewed by a kinesiologist or physical therapist; no non-commercial skill packs.
- Leaderboard columns: total weight moved (weight × reps × sets, e.g. 100 lb × 10 × 5 = 5,000 lb) and strength relative to body weight (lift ÷ body weight), so a 109 lb lifter squatting 300 lb ranks above a 350 lb lifter squatting 300 lb.
- An overall weight score for 30 days, 90 days, 180 days, 270 days, 1 year, 2 years, 5 years and all time, in both the leaderboards and personal stats.
- The main leaderboard shows the last 90 days by default.
- Compare the stats other apps show and use them as a reference for ours.
- Each kind of work has its own named specialist who does only that job (e.g. a note taker only takes notes); easy-to-spell common names, referred to as title / name.
- No cheating on leaderboards: a lift more than 20 lb above someone's previous best is held for review before it counts.
- The overall weight score and the strength ratio appear in all the statistics as well as the leaderboards.
- Add cardio exercises (running a mile and a quarter mile, StairMaster, bike, stationary bike and the like), built at the end.
- Web design gets its own named specialist (Designer / Jane), separate from the person who builds the screens.
- The Exercise page keeps the step-by-step description of what you do in each step (loved it).
- Show scientific documentation (kinesiology and physical therapy studies) on why each exercise is beneficial.
- Add stretching, with all the different stretches.
- Each specialist has an L1 (base model), an L2 (one model up, high effort) and an L3 (Fable or Mythos) for design, groundwork and checking tickets; L3 works with Steve so every worker has tickets and no one sits idle. (Mythos isn't publicly available, so L3 uses Fable.)
- Stretching comes later (moved to the end, before cardio).
- A daily meetup where the specialists talk to each other, come up with storyboard ideas, and research other apps, the web and forums, going deeper every day.
- OAuth covers Apple, Facebook and Google sign-in.
- The team (each referred to as Title / Name): Project Manager / Steve, Note Taker / Nancy, Designer / Jane, Database / Dave, App Screens / Amy, Sign-in and Security / Sam, Builds and Releases / Mike, 3D Animation / Tom, Exercise Expert / Kate, Offline and Sync / Ben, Phone Features / Lisa, Charts and Stats / Emma, AI Coach / Max, Tester / Jill, Validator / Rachel, Researcher / Rob.


## 2026-11-29 (night, voice and chat)
- Don't ask the workout routine question at sign-in. Goal and style belong in **Workout settings** in my profile (also in the ☰ menu), because my focus changes week to week.
- Goal question: "What are you looking for?" with Strength, Endurance, HIIT (high-intensity interval training), One-rep max, Muscle size.
- Style options: push-pull-legs, upper/lower, full body, bro split, pyramid 10-8-6-4-2, reverse pyramid, 5x5, straight sets, drop sets, supersets.
- A quick **This week's focus** switch at the top of the Workout tab.
- Every mockup screen at phone (390 px), tablet (1024 px) and desktop (1440 px) sizes, done before I review the flow and mockups. Proof screenshots must show all three sizes.
- This all goes in a ticket (GYM-38), done before my review (GYM-32).

## Parked (decide later)
- Signing in with GitHub, ChatGPT or Claude so the AI builds stats and I don't have to store the data.
- Supporting phones older than iOS 16 / Android 8.

## 2026-11-29 (night, push)
- Ryan approved the GYM-38 update for pushing to TheBigOso/gym.
- The repo already has a README.md for the animation library, so it stays. The project report goes in as `docs/project-report.md`, and CLAUDE.md links to it.

## 2026-11-30 (voice, after reviewing the reworked mockups)
- Home, Social, Workout and Exercises float while I scroll, so I can always click them. They stay fixed in place on every screen at phone, tablet and desktop sizes (GYM-02).
- The reworked mockups (new design system, real exercise stills, tablet and desktop layouts) look great. (no ticket needed: approval of the mockups)
- On the leaderboard, I can pick a workout (an exercise) and compare on it against my friends and the world (GYM-21).
- Leaderboard weight classes: someone who is 300 lb should see their friends and also how they rank against everyone in the world who is 300 lb. Classes are divided like wrestling, every 10 lb, in a drop-down from 100 to 500 lb (the class name is the top weight). I can switch "my class" off to see everyone. (GYM-21)
- Leaderboard order: Friends / World, then All exercises / pick an exercise, then the time range, then the ranking, then the weight class below it, out of the way but still visible. (GYM-21)
- Time ranges now start at 1 day and 7 days: 1 day, 7 days, 30 days, 90 days, 180 days, 275 days, 1 year, 2 years, 5 years and all time (275 replaces 270), shown as a slider I slide back and forth. (GYM-21)
- Sets and reps: I want to add weight without typing. Chose Option A: tap a set to open it, with big plus and minus buttons next to the weight and the reps; weight steps by 5 lb and reps by 1 (GYM-08).
- The leaderboard's "Pick an exercise" picker (search, body-area chips, starred, recent, then the whole library) looks great (GYM-21).
- Weight class: I may want to select weight classes close to mine, so more than one can be picked. In the drop-down I can star the classes I want to show up. When it's open there is a Clear weight class button. (This replaces the "only my weight class" switch.) (GYM-21)
- The layout is fantastic. One add: a place on the Exercise page, down near the bottom of the scroll, for YouTube videos of how the exercise is performed. One or several videos can be linked, and they play in the app (GYM-40).
- Below the videos: scholarly journals and links to websites that talk about that exercise and why it is beneficial (GYM-39).
- Two tickets: look up every exercise in scholarly studies and websites that show its benefits (GYM-39), and look up every exercise on YouTube to find every video we could match to it (GYM-40).
- The flow is confusing in places: it is not clear how to get from one section to the next and back, and there are not enough buttons to bring me back. Five reviewers (coder, a gym guy who doesn't know the app, a doctor, a therapist, an app builder) went through it; results are in docs/reviews/2026-11-30-flow-review.md. (GYM-48)
- Future ticket, not now: a recurring walkthrough with different perspectives, possibly different bots or agents, comparing other apps. Daily at first, then weekly, then monthly once things are worked out (GYM-41).
- Money: I want this to be almost a free app. Free: create your workout, see how many reps, look through every muscle group. Paywall: statistics, leaderboards and the advanced features (GYM-42).
- Ads, two kinds: a video ad, and small banner ads you see while scrolling. The video ad shows when a free user is about to start a workout: they can't pick their workout until they watch it, once a day (GYM-42).
- Exercise page: at the bottom, a Similar exercises section, and above it Easier and harder versions of the exercise (GYM-07).
- Exercises tab: it now opens all nine muscle group tiles first, with search; the Chest list is one level down with a back button to Exercises. Two reviewers asked for this and I agreed. This replaces opening the last group worked on (GYM-02).
- Leaderboard privacy: by default only I see my own row. If I want to share to the whole world I turn that on. A separate switch covers the weight ratio: I can share how much I lifted without showing the ratio, and it shows as a dash (GYM-21).
- Group for the day: on the Exercises tab I pick the muscle group I am training today, or two together like chest and back, bis and tris, or legs and glutes. The exercises stay tailored to that pick just for that day. The next day I have to select again, and I can unselect it any time (GYM-02, GYM-06).
- Weight class on leaderboards gets its own separate switch, off by default, because showing my class reveals my weight to within 10 lb. With it off I only show in the everyone ranking. The switch sits under the leaderboard and in Profile (GYM-21).
- Working muscles on the Exercise page gets a Change button that brings me back to where I pick today's muscle groups (GYM-07).
- In the exercise list, my starred exercises are my favorites and go at the top. The exercises I selected for today show a thin orange banner around them saying they are picked for today, and they also show on the Exercise page where I put in my reps and weight (GYM-06, GYM-07).
- On the Exercise page I can go back and select more exercises. If I change the workout or add something, I should not lose what I picked for today (GYM-06, GYM-07).
- The AI coach someone can talk to should be a button at the bottom, so it is now a fifth button in the bottom bar (GYM-02).
- Because this is ongoing development, I need a place just for me for the meantime: a developer panel where I can talk to Claude or add tickets. It needs to be hidden, under the hamburger menu, and only my account sees it (GYM-43).
- The developer panel should be a developer status and not just me, because I may have my friends use this and they may want to give suggestions (GYM-43).
- AI coach: I should be able to give it a video and it should be able to analyze it. It also gets a microphone so I can talk to it (GYM-19).
- Flow fixes I chose after the five-reviewer walkthrough, all three: a workout strip with Finish and a summary, a Resume bar on every screen, and smarter labelled back buttons with jump chips (GYM-48).
- I need a summary of everything I talked about today, tickets for it, and those tickets need follow-up validation making sure everything is working correctly. Summary: docs/summaries/2026-11-30.md. Tickets GYM-44 to GYM-49; every ticket ends with a validation task.
- People like being able to pose and post a picture. It should be private unless they want to post. An area where the person takes a picture of themselves and it compares it to the previous picture and shows where they have gained muscle or toned up (GYM-12).
- An idea, not done yet and way farther down the line: allow people to add their Claude, ChatGPT or Grok account, and the pictures and videos would be housed there with a prompt. I don't know how that will work yet. Ticket it and reference it back to the video storage decision (GYM-50).
- After logging in I should be able to select multiple muscle groups, and then I should have a button that says something like Next to select workouts. This replaces the limit of one or two groups (GYM-44).
- The next page (picking exercises) should have the same functionality as picking muscle groups. There might be a small phone or a long list, and both should show the button at the bottom but above the home buttons. Once I have selected something it should appear, to show me I did something. Selecting the workouts gets a button that says Let's go to the workout (GYM-44).
- If I select an exercise it should hold what I selected and allow me to go to different muscle groups (GYM-44).
- What I selected should go to the next slide or page where I can enter the number of reps (GYM-44).

## 2026-12-01 (walking through the mockups)
- When I click on a star it should favorite it and put it at the top (GYM-44).
- The scroll bars should not be on the Today's workout screen, and the buttons should not be cut off (GYM-44).
- The muscle group and equipment choices are better as a pop-up or drop-down, because there may be more of them and they could grow too big to fit on the page. Went with drop-downs (GYM-44).
- Setting sets, reps and weight was a little hard and the arrows were too small. Now I tap a number and it expands with a big minus and plus (GYM-44, GYM-08).
- At the bottom of the muscle group screen, show the last 10 workout plans we put together. Picking one brings that same plan up on Today's workout, already selected and displayed, so I can review it, edit it and confirm (GYM-44).
- Make the things we improved today into a ticket and add it to the ticket list: GYM-51.
- On Your workout I do not need an OK button. I should just be able to select the next exercise, and the confirmation button is Start workout (GYM-51).
- I can name the workout if I want. If I leave the name blank it shows as the workout groups and the date (GYM-51).
- Only one exercise's plus and minus should be open at a time, to reduce the expansion. When I select another exercise, the plus and minus go away on the first, the sets, reps and weight I set stay, and the plus and minus show on the one I selected (GYM-51).
- After pressing Let's go to the workout, the back button should not bring me all the way back. It should bring me to the pick screen, because I want to add more, and it should show what I have already selected. I can change the muscle group and equipment and my picks stay (GYM-51).
- On Your workout, selecting an exercise's tile should bring me to that exercise with the minus and plus displayed, without having to press the sets, reps or weight button first (GYM-51).
- On the Exercise page the video needs to work: I press play and it puts me in the demo where the guy is moving on repeat, and I can move it 360 (GYM-52).
- The type of day needs to be removed from the Exercise page. Push day goes; just the number of exercises (GYM-52).
- When I press Fill on the phone I should not have a white bar (GYM-52).
- Instead of Previous and Skip, use Previous and Next, and it goes in a circle: at the beginning I can press Previous and go to the back. Keep Finish; pressing Finish goes to the overall workout and stats (GYM-52).
- When I press Next or Previous it should change workouts (GYM-52).
- We should start downloading the 3D assets onto the phone once they have favorited them or picked them for the workout, but it should not slow the whole process down (GYM-53).
- Make 4 example 3D renderings for a test, and just load those for now no matter what is selected (GYM-52).
- We need another ticket to bring in all the 3D models (GYM-54).
- Very important: everything we have said goes into tickets, all the changes (GYM-51 to GYM-54).
- On the Workout done screen I need a button to go back to the previous screen and continue with the workout (GYM-52).
- Sets and reps are tailored to the workouts. I should be able to switch between workouts and the reps and sets change. Make a ticket for this (GYM-55).
- On the Exercise page, when I select a set it should expand with the plus and minus. I should be able to go back, select a set and change things, and the expansion should not happen until I press on one of the boxes (GYM-55).
- Find two videos for each of the 4 model exercises loaded. I would love them to be from different people on YouTube (GYM-56).
- Have YouTube baked in with their thumbnail photos (GYM-56).
- The YouTube thumbnails and showing the correct videos needs to work, be documented, and be in a ticket (GYM-56).
- Review what we talked about the last two days and make sure I have not missed any tickets. That should be a part of our building once we start, because right now we are just in the mockup phase (GYM-59).
- We need to build the cited references. We need cited references for the four exercises we have preloaded for the demo (GYM-58).
- Put how to do the exercise right below the tiles where I select the exercise, with sets and reps, and make it collapsed: I press the button and it expands. Make a ticket for that too (GYM-57).
- The comments should be at the very, very, very bottom (GYM-60).
- The why it works should be filled in with different studies and different articles for each exercise that is preloaded for the demo, and it should be moved up right under the sets and reps (GYM-58, GYM-60).
- Below that should be your stats, below that harder and easier versions, and similar exercises below that (GYM-60).
- Make sure the easier and harder versions work and can be selected, and the similar exercises work and can be selected (GYM-62).
- Make sure the stats are live and working correctly. When I do a current workout it shows me the progress of where I am compared to the rest of the weeks I have been doing it (GYM-61).
- Stats are shown with the slider like we talked about: 1 day, 7 days, 30 days, 90 days, 180 days, 275 days, 1 year, 2 years, 5 years and all time. The stats change depending on the exercise I pick, because right now it is exercise focused. These stats are also displayed once I complete the workout (GYM-61).
- Make sure the comments are working and I can add a comment (GYM-63).
- Make tickets for each and every item I just talked about, and list the tickets (GYM-57 to GYM-63).
- A physical therapist recommended https://acsm.org/ (the American College of Sports Medicine) as a really good website, and we should use it as references if we can. Use it as a skill, make sure it is in the Claude notes, and put in a ticket to review it later, way further in the project (GYM-64; skill: .claude/skills/acsm-references).

## 2026-12-02
- When I get to the stats page I should see the overall workout, the total workout, and then also the exercises that I chose (GYM-65).
- I do not like the scroller of exercises on the stats page. Make it a drop-down that lets me select the total workout, and it should be shown for that day (GYM-65).
- The time range should be the slider, kept congruent everywhere: 1 day, 7 days, 30 days, 90 days, 180 days, 275 days, 1 year, 2 years, 3 years, 4 years, 5 years (GYM-65, GYM-21, GYM-61).
- It looks like there are two home pages on the mockup. The second one can be removed (no ticket needed: mockup board removed).
- On the My profile page I cannot edit the profile name or the tag number, or the private details: first name, last name, email address, phone number. I cannot edit my body weight (GYM-66).
- Progress photos I cannot edit (GYM-66).
- Under What friends can see I cannot choose anything, and Preview what friends see does nothing (GYM-66).
- Two-factor sign-in: I do not think we need to set that up quite yet. Sign out should work (GYM-66).
- My suggestions is cut off (GYM-66).
- Make all of these a ticket, and the ticket needs to say we review the function (GYM-66).
- For the tag number, make sure it is unique. It can be #1, #12, #777 or #7777. The most it can be is 9999 (GYM-66).
- I do not know how to get to the leaderboards from the flow we have been using. Put it on a button at the bottom so people can get there: replace Exercises with Leaderboard (GYM-67).
- On the leaderboard, the Compare on buttons need to work, Pick an exercise should work, the time range should work, and the ranks should work (GYM-68).
- Changing the weight class should also work, and I can clear my weight class (GYM-68).
- The screen list: 1 should be sign in, 2 should be home, 3 should be pick exercise, 4 should be workout, not 5-7 exercise page, 5 should be the stats of that workout, 6 should be the leaderboard page (GYM-69).
- 8 is profile, 9 should be the AI agent, 10 should be settings. I did not name 7, so Social sits there until I say otherwise (GYM-69).
- Under my muscle groups and my equipment there should be a button that says pick the exercise or search the exercise, you choose the better name. It should pull up what was Pick an exercise with the search bar, and I should see the exercises on a long list (GYM-70).
- I don't think we need to delete the Pick an exercise screen right now. We need to incorporate it into our stream (GYM-70).
- Download for offline should be below the ad (GYM-70).
- On Search all exercises, the muscle groups that I selected on the previous page should all already be checked. You should also be able to check All. And this should be a drop-down because I can see it's getting cut off (GYM-70).
- 3a (Search all exercises) goes under 3, so the list goes 3, 3a, 4 (GYM-69).
- The weight class screen should be 6a, under Leaderboard, so it goes 6, 6a, 7. It should be working where I can select everything, and I need a way to press confirm (GYM-71).
- On the workout screen I want a big Finish workout right above the bottom buttons that always stays there, floating, always ready to be pressed, because I may finish the workout early and I want a way to finish it quickly (GYM-72).
- After pressing Done on Workout done, we should be brought to the leaderboard to review and compare. Just to be clear, it should go to the same leaderboard that we've built before (GYM-73).
- I love the button that says see how you compare, but I would like it floating just like we did with the finish (GYM-73).
- The free plan ad should go after you sign in, it should be displayed just once a day, and it can be removed if you pay (GYM-74).
- We also need to change the order of everything: the ad should be number two and home should be number three (GYM-69).
- If you click the Go Pro button, you should be sent to the Go Pro page where you can choose your subscription. It should be listed as 2a and go right underneath the ad (GYM-75).
- What's the difference between Stats for that workout and Workout done? They look the same. Let's keep number 6: merge Workout done into Stats, so Finish opens Stats with the note, share and the floating Done (GYM-76).
- After 11 should come the developer page. Everything should be working on the page, and each function should have a ticket to verify that the function works when we put it into production (GYM-77).
- When you get to the leaderboard page you shouldn't have a Resume button. It should say Finish and bring you back home, or ask AI for a critique to review your workout and set up your next workout for the next time (GYM-78).
- There should also be a back button in the upper left of the leaderboard (GYM-78).
- Let's call it AI coach, and let's make sure all these buttons on the AI coach page work (GYM-79).
- Let's make sure everything I've said has a ticket where we can check if the function works before putting it into production (GYM-80).
- 3a, 3b and 3c (the Workout tab, the muscle group page and Repeat a recent workout) should be removed. Delete them from the mockup (GYM-81).
- Approved after seeing the picture sheet: Consent is 8a, Progress photos is 9a, the Menu is 13, and the three Options boards are removed (GYM-81, GYM-69).
- For the free plan ad, make a quick 12 second countdown saying this would be an ad (GYM-82).
- Put a button there for now if I want to skip, just for testing. That button will have to be removed (GYM-82).
- When I press Change on the workout screen, it doesn't remember what I selected for the number of reps or what exercise I selected. Change is fine, but it should remember how many reps and what exercises I picked (GYM-83).
- The back button on the workout screen says Today. It should say Exercises (GYM-83).
- Legs and Glutes have no exercises in the mockup right now. That's fine for now, but they will when it goes live. Make sure that's a ticket (GYM-83).
- In Your stats we show pounds but not the number of reps. Do a bar graph for the pounds, like we have now, and the reps as a line graph on top of the bar graph (GYM-84).
- On the workout screen, remove the rest timer and the go up 5 lb next time note. Also remove Your last note and the rest time in the workout-in-progress bar (GYM-85).
- When I get to the home screen after the ad and click on a muscle group, the screen immediately changes and pushes me to another part of the app. It should just allow me to select. Fix that on all platforms: phone, tablet and computer (GYM-86).
- The walkthrough found buttons that do nothing when tapped. Make them all work (GYM-87).
- On the Workout screen, these set check buttons should be unchecked as you are first starting out (GYM-88).
- Create a settings gear in the right corner of Your workout to set the user's standard sets and reps. Also a setting that saves the sets, reps and weights used the previous time. If it is your first time you might want the standard to be 10 sets and 12 reps (GYM-89).
- Both options can be checked: a standard for an exercise you have never used before, but if there is data on what the sets were last time, use that (GYM-89).
- The sets and reps are not working correctly: I selected 10 sets and only see 5. If I select 10, I should have all 10 and it should not cut them out (GYM-89).
- It needs to remember the pounds I used the previous round per set, like 40, 45, 50, 50, 50. Another workout may be different, like 10, 15, 20, 25, 25, 25 (GYM-89).
- Both screens should have the same settings. Once you set the number of sets, you can go in and edit all the sets. On Your workout the sets should be shown expanded like the Workout screen, and collapse when I click on the next one so it does not take up the whole screen (GYM-90).
- Change the Muscle size button on Sets and reps to the gear we created on the previous screen, so it goes into the same settings (GYM-90).
- When you press add or remove a set nothing happens (GYM-91).
- If I accidentally remove a set it removes my previous lift (GYM-91).
- If we are logging back into the app and a workout is in progress, Home needs a button that says Stop workout, and it should then show the Start workout button. The muscle groups should already be selected because I already selected them with the current workout (GYM-92).
- We do not need the Resume at the bottom of Home: the Resume at the top and Stop workout are all we need. We need it on the following pages because we are still in the middle of the workout (GYM-92).
- If we press Next: pick your exercises during a workout, it should pop up asking: do you want to resume your workout or stop your workout (GYM-92).
- For testing, the sign-in screen has a button to sign in as a new session or use the current session. A new session removes the user from the current workout, and the current session brings the user into the current workout (GYM-93).
- If a user leaves the old session on from the previous workout without completing it, he still sees the selection and needs to finish the workout before starting a new one (GYM-93).
- Real users do not get the new session button: they close the last workout and that gives a new one. The two buttons are test only. No separate button for a workout left from days ago, the app just remembers the current session (GYM-93).

## 2026-12-04 (voice, going through the open questions)
- We are just going to keep Home. Home is perfect how it is: the weekly focus stays as the tag on Home, no weekly row of days (GYM-81).
- Repeat a recent workout: leave it out (GYM-81).
- Saved workouts in the menu and Save as a workout on Stats lead inside Pick exercises (GYM-81).
- Today we work through the foundation: set it, draw it out, connect all the dots, look at each and every ticket and make sure all the tickets are there. Once we have all the tickets, draw up a wire diagram of how everything flows (GYM-100).

## 2026-12-03 (voice, driving home; written up on 2026-12-04 from notes, not word for word)
- The mockup is good enough. Start building the app foundation instead of perfecting the mockup, so nothing is built and tested twice (GYM-100).
- First a flowchart of how everything fits together, with a ticket for every button (GYM-100).
- Stack: Rust for backend services, React Native with Expo for the app, TypeScript for the app and edge functions, Postgres on Supabase for data. Standard responsive layouts (GYM-100).
- Every ticket says what I said, how to build it with code, and its testing. Every function is tested 10 times, and formatting is checked 10 times at phone, tablet and desktop, before the flowchart and foundation (GYM-100).
- Free and Pro: Stay on Free keeps ads and the paywall. Free gets muscle groups, sets, reps, weight, every 3D model and adding workouts. Pro gets stats, leaderboards, progress photo compare and the AI coach (GYM-94).

## 2026-12-04 (voice, the Pro plan)
- The Pro subscription: let's make it ten dollars. Chosen: 10 dollars a month, 100 dollars a year (GYM-94).
- Stats and leaderboards should be added to the Pro plan. Picture comparison and profile picture should also be added (GYM-94).
- Making a custom number extension for your username should be another part of the Pro plan (GYM-94).
- If they paid for the Pro plan and changed their ID and their username, it should just stay, even if they go back to the Free plan (GYM-94).
- Profile picture is Pro only and goes back to the default on Free; the old picture comes back when they pay for Pro again (GYM-94).
- Make it a ticket too, so we can follow up on all these things (GYM-94).

## 2026-12-04 (the ticket check and its gap tickets)
- After Finish workout, a Free user sees a short summary (sets done, Save as a workout, Done) with the stats charts and the Leaderboard as locked cards (GYM-94, GYM-98).
- Muscle groups: nine, as the mockup shows: Chest, Back, Shoulders, Arms, Legs, Glutes, Core, Cardio, Stretching (GYM-96, GYM-99).
- Two-factor sign-in: later, not in the first build (GYM-97, GYM-99).
- Approved writing the six gap tickets from the ticket check: navigation, search everywhere, sign in, every unclear button screen by screen, the ticket clean-up, and the foundation (GYM-95, GYM-96, GYM-97, GYM-98, GYM-99, GYM-100).
- Where a ticket does not say what a control does, follow the newest ticket first and the mockup second; anything neither settles is a question for Ryan and is not guessed (GYM-98, docs/reviews/open-questions-2026-12-04.md).

## 2026-12-04 (voice while driving: the 14 decisions from the open questions)
- A brand new Free user picks a profile name, then goes to Home, with no ad on the very first sign-in (GYM-97, GYM-74).
- If a Free user taps Go Pro on the ad and leaves without paying, today's ad counts as shown (GYM-98, GYM-74).
- Start workout on Home begins with the exercises I last picked, and the plan on the card if I picked none (GYM-98, GYM-92).
- Start workout ignores the muscle group tiles selected on Home; Next uses them (GYM-98, GYM-86).
- The Last session card on Home is a locked card with Go Pro on the Free plan (GYM-98, GYM-94).
- Cardio and Stretching show Coming soon until their lists are built (GYM-98).
- Save as a workout saves and stays on Stats (GYM-98, GYM-81).
- Challenges are going to be a future thing after we see progress. Push that way far out, after the app is even built and published (GYM-98, GYM-21).
- A posted photo comparison shows friends the photos and the text (GYM-98, GYM-12).
- Posting one comparison and sharing the photo list are separate (GYM-98, GYM-12).
- Ask permission before the first photo comparison (GYM-98, GYM-12).
- Side by side photos are locked on the Free plan (GYM-98, GYM-94).
- A new exercise starts at the gear's standard sets and reps. The style picked in Settings is a label and is used by the AI coach (GYM-98, GYM-89).
