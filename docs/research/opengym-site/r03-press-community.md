# r03-press-community: press, blogs, community and traction for openGym (opengym.ch)

Researched 2026-12-11 with WebFetch and WebSearch only. I didn't open the openGym GitHub repo. Star counts below come from third-party pages (Trendshift, Star History, AlternativeTo, and blog posts), not from the repo itself.

## 1. What I found about openGym

### Who made it and why
- It was made by Duarte Santos, who is based in Switzerland. The privacy policy names him as the data controller under Swiss data protection law (FADP), plus GDPR where it applies. Source: https://opengym.ch/privacy.html
- StewardAI describes him as "a software developer in training at Sunrise UPC in Switzerland", which means he is early in his career. Source: https://www.stewardai.ai/blog/opengym-self-hosted-gym-app-claude-code
- Why he built it: he wanted to log workouts, track body weight and see whether his training was working. Every app he tried wanted a subscription, an account, or his data on someone else's server. So he started with a small mobile web page on his own homelab server.
  - Timeline: a vanilla-JS app for one user in early summer 2026, then friends asked for it, which led to passkey profiles and sync and a React rewrite.
  - v1.0.0 was open-sourced under AGPL-3.0 on 20 July 2026.
  - He says he logs every session in it himself and is the first user of every release.
  - Source: https://opengym.ch/about.html
- It is built largely with Claude Code. The author reviews the work, tests it on staging and on his own phone, and then ships. Source: https://opengym.ch/about.html
  - The repo's CLAUDE.md treats "Dependency-light is a hard constraint, not a preference". It uses only React, Router and Zustand, with no TypeScript, linter or formatter, and every piece of planning logic is a pure function with a test. Source: StewardAI, URL above.

### Positioning: free, no account, privacy, open source
- The site's tagline is "free, open-source gym and body-weight tracker; no subscription, no account required, no telemetry". It has no ads.
  - Support is optional through Buy me a coffee or Ko-fi.
  - The license is AGPL-3.0 and there is "no commercial edition".
  - Source: https://opengym.ch/
- On a phone, all data stays on the device. A self-hosted copy keeps data on your own server with passkey sign-in, and the setup is one `docker compose up`. Data is stored as plain JSON files, with no database. Sources: https://opengym.ch/ and https://fossfeed.com/noted/opengym
- The privacy policy (changed 31 October 2026) lists no account, no analytics, no ads and no crash reporting.
  - The website runs on his own server in Switzerland, behind Cloudflare, and counts page views with a cookieless, self-hosted Umami.
  - The AI coach is off until the user adds their own API key. It shows a consent screen before the first request, and requests go straight from the phone to the provider the user chose.
  - Source: https://opengym.ch/privacy.html
- Its principles are local-first and no lock-in: a backup is one file, and leaving takes one export. It ships no feature that needs analytics to justify itself, has two backend dependencies, and AI is optional. Source: https://opengym.ch/about.html
- Directories position it as the open-source alternative to Hevy, Strong and JEFIT. Source: https://www.opensourcealternatives.to/item/opengym

### Features the press and directories highlight
- A 5,632-exercise library with pictures and animations. It was 1,324 exercises at v1.0. Source: https://opengym.ch/
- Weekly plans and rotating plans, guided workouts, and rest timers. Sources: https://opengym.ch/ and fossfeed.
- Progression rules (linear, Greyskull, double and triple progression), and next weights suggested from earlier sessions. Sources: https://swifthost.ca/blog/self-hosted-opengym-workout-tracker and https://docs.elfhosted.com/app/opengym/
- A muscle map showing which muscles are trained, fatigued or detrained. Source: https://alternativeto.net/software/opengym/about/
- Charts for body weight and strength, estimated 1RM, and progress photos with a compare slider. Source: https://fossfeed.com/noted/opengym
- Import from Strong, Hevy, FitNotes, CSV and Apple Health weight, and export to JSON or CSV. Sources: https://opengym.ch/ and https://docs.elfhosted.com/app/opengym/
- A public routine library, https://opengym.ch/routines/, headed "Routines worth stealing".
  - It has 21 plans, from openGym and from users.
  - Filters cover goal, days a week, session length, equipment, level, muscle focus, split and language. Sorts are newest, most copied, A to Z and shortest.
  - On a phone you tap a day to add it next to your own routines. You can also download the whole week as a plan file, or scan a QR code from a computer.
  - It covers gym, home, pull-up bar, dumbbell, kettlebell, band and hotel-room setups.
- 27 languages, an iPhone app with Apple Watch support, Android APKs including Wear OS, a Play closed test, and an optional read-only MCP server. Source: https://opengym.ch/

### Traction
- The repo was created 18 July 2026. Its best GitHub Trending rank was number 1, on 6 October 2026. Source: https://www.star-history.com/duartesantos8/opengym
- Star growth:
  - About 3,000 stars by 5 October. Source: https://thegenaimagazine.com/opengym-self-hosted-gym-tracker
  - About 4,201 stars by 6 October, with 1,433 of them in 24 hours. Source: StewardAI.
  - About 14k stars by 20 October. Source: Swift Host.
  - 26.2k to 26.3k stars and about 3.5k forks by 11 December, with 177 contributors (Star History). Trendshift shows +16.5k stars and 116 merged PRs over 12 October to 11 December, with daily gains slowing from about 700 a day to about 72 a day. Sources: https://trendshift.io/repositories/88268 and Star History.
- A post by developer Tom Dörr on X drew close to 200,000 views in under a day. That was the launch spark. Source: The GenAI Magazine.
- Trendshift also logs a Hacker News post on 7 December and an X post on 9 December. I couldn't find the HN thread itself; the two HN threads that searches returned were about other apps.
- App Store "openGym: Workout Tracker" is free, rated 5.0 from 47 ratings, and its privacy label says no data is collected. The current version is 1.4.5, from 15 November. Source: https://apps.apple.com/app/id6822275400
- It is listed on ElfHosted (paid managed hosting with a 7-day trial), on Proxmox community scripts (added 16 October 2026; the app needs about 150 MB of RAM to run), on Unraid apps and on AlternativeTo (5 likes, no reviews). Sources: https://docs.elfhosted.com/app/opengym/, https://community-scripts.org/scripts/opengym, https://alternativeto.net/software/opengym/about/
- Its community is Discord and GitHub Discussions. There is no press page. Source: https://opengym.ch/

### Swiss tech coverage
- I found none. Searches in German, and for Swiss outlets, turned up only mirrors and forks. The Swiss angle is only the author, the Swiss hosting and the .ch domain.

### Reddit
- Reddit refused my fetch (site blocked), and web searches surfaced no Reddit threads, so I couldn't check Reddit reactions.

### What people found compelling
- **Data ownership.**
  - "workout history is personal information too" (fossfeed, 4 November 2026).
  - "a diary you will want in ten years" (Swift Host).
  - "If the project ever stops being maintained, you still have everything" (opensourceprojects.dev, https://www.opensourceprojects.dev/post/opengym, 13.9k views).
- **Free, no subscription, no ads.**
  - "no subscription pitch at the end of a set" (Swift Host).
  - App Store reviewers call it free, easy to use and regularly updated.
- **Responsive developer.** "gets things fixed and improvements implemented usually within a month" (App Store review).
- **Broad features for a free app:** importers, progression, muscle map and a big library (every article).
- **AI is optional and on the user's terms:** bring your own key or a local Ollama model, and "every change needs your approval" (GenAI Magazine).
- **The open Claude Code workflow.** StewardAI liked that the AI rules are published, so you can see what the agent is trusted to do.

### Criticism and caveats
- **Exercise media rights are murky.**
  - StewardAI: NOTICE.md says ownership of the images and animations is disputed between two third-party sources.
  - fossfeed and GenAI Magazine say the bundled media sits outside the AGPL and carries its own restrictions.
- **One maintainer is a bottleneck:** 65 open PRs against one reviewer (StewardAI). opensourcealternatives.to also flags the open issues on a young project.
- **Self-hosting has an ops cost.**
  - Passkeys need HTTPS, and you must back up ./data yourself. Swift Host says it's "not for people who want zero ops" and suggests 1 to 2 GB of RAM.
  - Over plain HTTP, the Proxmox script sends passwords unencrypted (community-scripts).
- **Missing integrations.** One App Store review asks for a Garmin integration.
- **Coverage is mostly promotional.** Most articles are hosting-company marketing or directory write-ups with little independent testing; GenAI Magazine and opensourceprojects.dev barely critique it.
- **The site contradicts itself on iPhone.** One banner says the app is available in every country, while another says it's still waiting for Apple approval. Source: https://opengym.ch/

## 2. Comparison with gymbro (press and positioning)

### What openGym has that gymbro lacks
- A browsable public routine library with filters and a "most copied" sort, where one tap adds a day. That is exactly Ryan's goal number 1, getting ideas when he's tired of his routine. gymbro's GYM-25 shares routines between users, but it has no curated library to browse.
- A local-first design with no account needed, which is almost free to run: data sits on the phone and the website is static.
  - gymbro needs a sign-in (GYM-97), plus Supabase, Rust services and a CDN.
- Import from Strong, Hevy and FitNotes, and export to JSON or CSV. I found no gymbro ticket for import or export.
  - Importing old logs gives goal number 2 (tracking over time) a full history from day one.
- Progression rules that suggest the next weight. gymbro prefills last time's numbers, but I found no progression ticket.
- A history muscle map (trained, fatigued, detrained). gymbro highlights muscles per exercise, but has nothing that shows which groups you have neglected lately.
- An AI coach that runs on the user's own key or a local model, so it costs the developer nothing. gymbro's AI runs in server-side edge functions (paid by Ryan), and GYM-50 only covers the user's own AI account for photos and videos.

### What it does better in flow and positioning
- Its whole pitch fits in one line ("free, no account, no ads, your data"), and it went viral on that line alone.
  - gymbro's current plan points the other way: an ad on every sign-in (GYM-74 and GYM-82), the Pro plan at 10 dollars a month (GYM-94), and locked cards on Free (GYM-121, GYM-150, GYM-176).
  - Surprise charges and pushy upsells are the complaint the press praises openGym for avoiding.
- It funds itself with optional tips (Ko-fi and Buy me a coffee) instead of ads.

### What gymbro does better
- **Its own media.** gymbro has 2,871+ custom Studio clay animations that Ryan owns, while openGym's media rights are disputed. That is a real advantage worth saying out loud.
- **Working muscles on a 3D body,** where openGym uses pictures and a flat muscle map.
- **Social features** (friends, leaderboards, comments) and the suggestion loop. openGym has none of these, but they add running cost and don't serve Ryan's top two goals.
- **One owner-controlled review path.** openGym's single maintainer is drowning in PRs. gymbro runs its validator and Steve process before Ryan, though that process is itself heavy.

### On GYM-272 (week calendar strip)
- No press piece singles out the calendar strip. The features writers praise are the muscle map, progression, importers and the routine library.
- The strip is still cheap and fine to build. The routine library and the importers would matter more for Ryan's goals.

## 3. Ideas

1. **A browsable "routines to steal" library**
   - What it is: 20 to 30 curated routines, filterable by goal, days a week, session length, equipment and muscle focus, with "Add this day to today's workout" and a "most copied" sort.
   - Value for the core goal: **high** (goal 1, ideas when bored).
   - Cost: low to build; low to run (a static JSON file or one small table, read-only).
   - Status: **NEW**. GYM-25 covers sharing between users, not a curated library.
2. **"Surprise me" or "not trained lately" pick**
   - What it is: using logged history, suggest a day or exercises for muscle groups untouched for N days, a simple version of openGym's detrained muscle map.
   - Value: **high** (goal 1, and it reuses goal 2 data).
   - Cost: low to build; zero to run (computed on the device).
   - Status: **NEW**. GYM-45 and GYM-62 cover easier, harder and similar exercises, which is related but not the same.
3. **Import from Strong, Hevy and FitNotes (CSV), and export everything to JSON or CSV**
   - Value: **high** (goal 2: brings in years of old history, and Ryan owns his data).
   - Cost: medium to build; zero to run.
   - Status: **NEW**.
4. **A local-first or guest mode with no account**
   - What it is: logging and history kept on the phone, with an account needed only for social, sync or Pro.
   - Value: **medium to high** (it cuts Supabase and auth running cost, matches "basically free").
   - Cost: medium to high to build, because it changes how the app signs in (GYM-97); running cost drops.
   - Status: **NEW**. It conflicts with sign-in being step 1 in CLAUDE.md, so Ryan would have to decide.
5. **Progression rule suggests the next weight**
   - What it is: linear or double progression, so the prefill becomes last time's weight plus a step once the target reps are hit.
   - Value: **medium** (goal 2).
   - Cost: low to build (one pure function); zero to run.
   - Status: **NEW**. Prefilling last time's numbers is covered on the Exercise page, but progression is not.
6. **AI coach on the user's own key or off by default**
   - Value: **medium** for cost (it removes Ryan's per-call AI spend).
   - Cost: low to medium to build.
   - Status: **partly COVERED by GYM-50**, which covers the user's own AI account for photos and videos only; extend it to the coach (GYM-19).
7. **Fund with an optional tip link (Ko-fi or Buy me a coffee) instead of a daily ad and locked cards**
   - Value: **medium** (press goodwill, simpler app, less to build and test).
   - Cost: low to build; zero to run.
   - Status: **NEW**. It conflicts with GYM-42, GYM-74, GYM-82 and GYM-94, so I'm only flagging it for Ryan.
8. **Routine as a file or QR that opens in the app**
   - Value: low to medium.
   - Cost: low.
   - Status: **COVERED by GYM-25** (GYM-25.3 covers QR and deep links).
9. **Say "we own every animation" in store copy and the about page**
   - Why: it's a clear contrast with openGym's disputed media.
   - Value: low for the core goal, but useful positioning; cost: trivial.
   - Status: **NEW** (marketing copy, no build).
