# a07-pricing-cost: openGym's pricing, business model and cost model vs gymbro

Analyst: a07-pricing-cost. Date: 2026-12-11. Sources: opengym.ch pages, the App Store listing, AlternativeTo, Supabase, Cloudflare and Fly.io price pages, and gymbro's repo (read only). Figures from vendor price pages were read on 2026-11-27 to 2026-12-11 and should be checked again before anything is bought.

## 1. What openGym does (facts)

### Price and business model
- Free, open source, no ads, no subscription. The home page says it "stays free" and that there is "no commercial edition waiting behind a curtain". https://opengym.ch/
- The only money: optional tips through Buy Me a Coffee and Ko-fi. https://opengym.ch/ and https://opengym.ch/about.html
- Licence AGPL-3.0 (forks must stay open). https://opengym.ch/ and https://opengym.ch/about.html
- One developer. It started as an app "built for exactly one user: me", because he didn't want to pay a subscription, make an account or keep his training data on someone else's server. The developer says he drafts code, tests and docs with Claude Code and reviews and ships each release himself. https://opengym.ch/about.html
- App Store: free, no in-app purchases listed, privacy label "The developer does not collect any data from this app", 5.0 from 47 ratings, size up to 425.1 MB. https://apps.apple.com/app/id6822275400
- The site's iPhone wording disagrees with itself: the banner says the app is in every App Store country, the Download section says it still waits for Apple. https://opengym.ch/

### Where data lives (this is why it costs the developer nothing)
- Phone app: no account, no server, no setup. All data stays on the phone, no sync between devices. Backup is an "Export backup (JSON)" file sent through the share sheet; "Import backup" restores it. https://opengym.ch/ and https://opengym.ch/docs.html
- Self-hosted option for sync: Docker, "two small containers (web + API) and a folder of your data". No database server: the API keeps each user's data in plain JSON files (db.json, one state-<user>.json per user). Images for amd64 and arm64. Backup is one tar command on the data folder. https://opengym.ch/docs.html
- Sync when self-hosted: the server copy is the truth, the app polls every 30 seconds and when it comes back to the front, fetches only changes, and keeps every workout and weigh-in from both devices (settings: newer copy wins). https://opengym.ch/docs.html
- Guest mode in the browser: data stays in that browser and never reaches the server. https://opengym.ch/docs.html
- No telemetry, no analytics, no ads and no crash reporting SDKs in the app. The developer runs no server that receives app data. https://opengym.ch/privacy.html
- The website runs on the developer's own server in Switzerland behind Cloudflare, with a self-hosted page counter (Umami). Email on Zoho. https://opengym.ch/privacy.html
- Imports from FitNotes, Strong, Hevy and Gravl CSV files, Apple Health body weight, and Hevy over its API. Imports don't make duplicates if run twice. https://opengym.ch/docs.html

### Exercise media
- The animations are built into the app, so there is nothing to download and no media server. Android comes in three sizes that differ only in animation quality: Standard 180 px (317 MB), Plus 240 px (426 MB), HD 360 px (761 MB). https://opengym.ch/ and https://opengym.ch/docs.html
- Exercise count differs by page: 5,632 on the home page, 1,324 on the About page and on AlternativeTo. https://opengym.ch/ , https://opengym.ch/about.html , https://alternativeto.net/software/opengym/about/
- Users' own photos and videos on a self-hosted server have a quota (MEDIA_QUOTA_MB, default 200 per profile) and uploads stop when the disk falls under 512 MB free. Photos are shrunk and location data removed on the phone first. https://opengym.ch/docs.html and https://opengym.ch/

### AI coach
- Off by default. Bring your own key: Anthropic, OpenAI, Google Gemini, or any OpenAI-compatible endpoint (Ollama, LM Studio, OpenRouter...). On the phone the key sits in the phone's secure storage and the request goes straight from the phone to the provider, "ten runs a day". A local model on your own hardware also works (their example: a 3B model in a 4 to 6 GB container, one to a few minutes per answer). The developer pays nothing for AI. https://opengym.ch/docs.html and https://opengym.ch/privacy.html
- A consent screen lists what data is sent; names and account details are never sent. https://opengym.ch/privacy.html

### Routines library (free workout ideas, no server logic needed)
- 21 free routines with filters (goal, days per week, session length, equipment, level, muscle focus, split), copied into the app by import file or QR code, no account. https://opengym.ch/routines/

## 2. gymbro's current cost model (from the repo)

- Supabase: free dev project now, "a paid Pro production project before real users" (decisions.md 2026-12-08, GYM-214). Supabase Pro is 25 dollars a month and includes 100 GB storage, 250 GB egress and 250 GB cached egress; overage 0.09 dollars per GB egress, 0.03 per GB cached egress. Supabase Free: 500 MB database, 1 GB file storage, 5 GB egress, and projects pause after a week with no activity. https://supabase.com/pricing.md
- Animations: Supabase Storage behind the CDN, not bundled, 50 MB install budget (CLAUDE.md; project-report.md; GYM-54.2, GYM-241).
  - Measured today in /home/user/gym/exports: 2,871 GLB files, 4.0 GB in total, 1.45 MB on average, largest about 2.1 MB.
  - Inside three sampled GLBs, the mesh (the Studio clay body plus equipment) is 1.1 to 1.2 MB of each file and the animation data only 180 to 870 KB. No mesh compression (no Draco or meshopt). So most of every download is the same body sent again.
  - 4.0 GB is four times Supabase Free's 1 GB storage, so the library alone forces the 25 dollar plan.
- Rust services on Fly.io in San Jose (GYM-215, GYM-219): services/fly.toml runs gymbro-api with min_machines_running = 1 (always on) and gymbro-worker always on, each shared-cpu-1x 256 MB. Fly lists that machine at 2.62 dollars a month in sjc, so about 5.24 dollars for both; Fly's free plan gives 5 dollars of usage a month. https://fly.io/pricing.md . The server plan estimated 5 to 15 dollars a month (docs/plans/server-plan.md).
- AI coach: Claude Sonnet 5.5, capped at 30 messages a day per Pro user (decisions.md 2026-12-08, GYM-19). List price 2 dollars per million tokens in, 10 out. The server plan's estimate: about 3,000 tokens in and 300 out, about 0.9 cents a message, worst case about 27 cents per user per day (about 8 dollars a month per heavy Pro user, against a 10 dollar subscription before the store's cut).
- Money in: Pro at 10 dollars a month or 100 a year through RevenueCat, AdMob ads on phones (non-personalized), a once-a-day video ad plus banners for Free users (GYM-42, GYM-74, GYM-94).
- Web: gymbro/app.json sets web "output": "server". That needs a server host (for example EAS Hosting). I found no API routes and no loaders in gymbro/app or gymbro/src, so a static export may be enough (to be confirmed by a build).
- Fixed costs that can't be avoided for store apps: Apple developer program 99 dollars a year (about 8.25 a month), Google Play 25 dollars once, a domain about 1 dollar a month.
- Rough total before the first real user, as planned: Supabase Pro 25 + Fly about 0 to 5 + Apple about 8 + domain about 1 = roughly 35 to 40 dollars a month, plus AI and egress growing with users.
- Recurring AI spend outside the app itself: the daily feedback report (GYM-17), the daily full-app walkthrough (GYM-28) and the daily meetup (GYM-37) each run Claude every morning. These are Ryan's Claude usage, not hosting, but they are a daily cost that keeps running whether or not anyone uses the app.

## 3. Comparison

### What openGym has that gymbro lacks
- A mode that needs no account and no server: everything on the phone. gymbro requires sign-in (CLAUDE.md flow step 1) and puts every set on Supabase.
- Backup and moving to a new phone by a JSON file through the share sheet. gymbro has no export or import ticket.
- CSV import from Strong, Hevy, FitNotes (lets people bring their history, which serves "track over time").
- Bring-your-own-key AI coach, so the developer never pays for AI. gymbro pays for every coach message (GYM-50 covers own accounts only for photos and videos, as a future idea).
- Media inside the app, so no media bandwidth bill at all (at the price of a 317 MB to 761 MB app).
- Self-host option with no database server (JSON files).
- Tip jar instead of a paywall.

### What openGym does better for cost
- Running cost to the developer is close to zero at any number of users: no app servers, no media server, no AI bill, website on a home server behind Cloudflare's free CDN.
- Nothing grows with users except downloads from the app stores, which the stores pay for.

### What gymbro does better
- Small install (50 MB budget vs openGym's 317 MB minimum) with content fixes without an app update.
- Real 3D models with highlighted working muscles vs 180 to 360 px flat animations.
- Sync across devices without the user running a server.
- A way to earn money (Pro and ads) if Ryan ever wants it; openGym has only tips.

## 4. Ways to cut gymbro's running cost (ranked by money saved for Ryan's goal)

Value = value for Ryan's core goal (ideas when bored of the routine, tracking over time, near-free to run). Build and run cost = low/medium/high. Monthly figures are rough.

1. **Shrink every animation file: ship the Studio clay body once, download only the movement and equipment, and compress.**
   Value: high (cheaper and faster browsing of the whole library, which is goal one). Build: medium. Run: low.
   Reasoning: about 1.1 to 1.2 MB of each 1.45 MB file is the body sent again. Keeping one body in the app (about 1.2 MB, fits the 50 MB budget) and compressing the rest should take the library from 4.0 GB to roughly 0.3 to 0.6 GB and each exercise download from about 1.45 MB to roughly 0.1 to 0.3 MB (5 to 10 times less bandwidth). Needs a check from 3D Animation / Tom that muscle highlights still work when the body is shared (the body has its own material, "reprig_body").
   COVERED by GYM-54.1 (size test: shared character plus per-exercise movement versus compressing each file). Add the measured numbers above to that ticket and make it a priority.

2. **Host the exercise library on Cloudflare R2 or Cloudflare Pages instead of Supabase Storage.**
   Value: high for cost. Build: low (a different upload target for the GYM-54.2 batch upload and a different base address in the catalog). Run: about 0 dollars.
   Reasoning: R2 gives 10 GB a month of storage, 10 million reads and 1 million writes free, and egress is always free. https://developers.cloudflare.com/r2/pricing/index.md . Even the 4.0 GB uncompressed library fits. On Supabase the 4 GB library needs the 25 dollar plan, and bandwidth past 250 GB costs 0.03 to 0.09 dollars per GB. Rough bandwidth: if an active user opens about 40 new exercises a month (cached after), that is about 60 MB uncompressed or about 10 MB after idea 1. At 1,000 users that is about 60 GB (inside Supabase Pro, far over Supabase Free's 5 GB); at 10,000 users about 600 GB, about 10 to 32 dollars a month extra on Supabase and 0 on R2. Once media leaves Supabase, Supabase Free may be enough for sign-in and synced logs for a long time.
   NEW (changes the "Supabase Storage + CDN" decision in CLAUDE.md, GYM-54.2 and GYM-241; ask Ryan).

3. **Put a small still picture (or tiny preview) of every exercise inside the app.**
   Value: high (scrolling the whole list for ideas costs nothing and works offline, which is goal one). Build: low. Run: 0.
   Reasoning: openGym puts all its animations in the app. gymbro can't at 4 GB, but the 250 still pictures already in gymbro/assets/exercises take 1 MB together (about 4 KB each), so all 2,871 would be about 12 MB, inside the 50 MB budget. Only opening the 3D player then needs the network.
   NEW as an extension of GYM-237 (stills of the top 50 only) and GYM-18.2 (previews under 300 KB on Supabase).

4. **Keep the log on the phone first, and make an account optional (openGym's no-account mode).**
   Value: high (tracking over time with no server needed; no sign-in in the way when you just want to train). Build: medium (expo-sqlite is already in gymbro/package.json and the sync work in GYM-08.3, GYM-89.5 and GYM-92.3 already keeps sets on the device). Run: close to 0 per user who never signs in.
   Reasoning: a user who only browses and logs never touches Supabase or Fly, so they cost nothing. Sign-in is then needed only for sync, friends, leaderboards and Pro. This also keeps the database under Supabase Free's 500 MB much longer.
   NEW (changes CLAUDE.md flow step 1, which makes sign-in the first screen; ask Ryan).

5. **JSON backup export and import through the share sheet, plus CSV import from Strong, Hevy and FitNotes.**
   Value: high for tracking over time (history is safe and portable; new users can bring years of logs). Build: low to medium. Run: 0.
   Reasoning: Supabase Free has no backups; a user-held file covers the phone-only mode in idea 4 and makes moving phones possible without a server. The JSON format can be the same shape the sync uses.
   NEW (no export, import or backup ticket found).

6. **Make the AI coach bring-your-own-key, or switch it to Claude Haiku 5.5, or leave it out of the first release.**
   Value: low for the core goal (ideas come from the library list; tracking doesn't need AI). Build: low for the model switch, medium for own keys. Run: from about 0.9 cents to about 0.05 cents a message, or 0.
   Reasoning: Sonnet 5.5 is 2 dollars in and 10 out per million tokens; Haiku 5.5 is 0.10 in and 0.50 out. With the server plan's 3,000 in and 300 out, a message drops from about 0.9 cents to about 0.045 cents (20 times less); the 30-a-day worst case drops from about 8 dollars a month per user to about 40 cents. Caching the fixed system prompt cuts input further. With own keys (openGym's way) or with the coach off, Ryan pays nothing. Any coach use by Free users would be pure cost.
   COVERED in part: GYM-19 (model and cap decided as Sonnet 5.5, 30 a day; changing it needs Ryan), GYM-50 (own AI account, photos and videos only, future). Own key for the coach chat is NEW (extend GYM-50).

7. **Stop the always-on server machines, or skip the Rust services for the first release.**
   Value: medium for cost. Build: low (config) to medium. Run: about 5 dollars a month down to 0.
   Reasoning: services/fly.toml keeps gymbro-api on all the time (min_machines_running = 1) and the worker always running: about 5.24 dollars a month, just over Fly's 5 dollar free plan. Setting the api to 0 machines when idle (a small Rust binary starts in about a second) and running the daily jobs from Supabase's built-in cron or a scheduled GitHub Actions run brings it inside the free plan. Going further, plain logging, favorites and history can go straight to Supabase with row-level security, with no Rust in the way; the Rust api is then needed only for billing webhooks, the coach and the developer panel, which can all wait if Pro and the coach are rolled back. openGym's whole backend is a small API that writes JSON files.
   NEW (changes the "Rust from the start" decision of 2026-12-08, GYM-215 and GYM-219; ask Ryan).

8. **Keep progress photos on the phone only.**
   Value: low for the core goal. Build: low. Run: saves Storage space and bandwidth that grow with every photo.
   Reasoning: openGym keeps users' photos and videos on the device. Photos are the biggest user files gymbro stores; the side-by-side compare can run on the phone.
   COVERED as the opposite choice by GYM-12.2 (private storage bucket for progress photos); keeping them on the phone is NEW (ask Ryan).

9. **Host the web version as static files for free.**
   Value: low for the core goal. Build: low (switch web output from "server" to "static" and confirm with a build). Run: 0 on Cloudflare Pages or GitHub Pages instead of a paid server host.
   Reasoning: app.json uses "output": "server", but I found no API routes or loaders that need a server.
   NEW.

10. **Drop or pause the ads and the Pro paywall while the goal is "basically free for Ryan"; offer a tip link instead.**
    Value: medium (no daily video ad before a workout, fewer locked cards between Ryan and his own stats). Build: low (both already sit behind the plan switch). Run: removes the AdMob and RevenueCat SDKs' upkeep; RevenueCat and the store's 15 to 30 percent cut only matter once there is revenue.
    Reasoning: openGym earns only tips and spends almost nothing, so it needs no revenue. At gymbro's planned near-zero cost (about 9 dollars a month, mostly Apple's fee, after ideas 1 to 7), ads and Pro aren't needed to cover running costs. Note: under the current plan, stats (the core goal two) are Pro only (GYM-94), which works against Ryan using his own app for free tracking unless he is Pro.
    COVERED by GYM-42, GYM-74, GYM-94 (rolling them back is Ryan's call). Tip link: NEW.

11. **Count the daily AI runs as a running cost.**
    Value: medium for cost. Build: low. Run: whatever the daily runs use.
    Reasoning: the daily feedback report (GYM-17), daily full-app walkthrough (GYM-28) and daily meetup (GYM-37) run every morning. The feedback report already skips days with nothing new; the walkthrough and meetup could run only on days with new commits.
    COVERED by GYM-17, GYM-28, GYM-37 (the "only when something changed" rule for GYM-28 and GYM-37 is NEW).

## 5. Rough monthly cost, before and after

| Item | As planned now | Cheapest path (ideas 1 to 7) |
|---|---|---|
| Supabase | 25 dollars (Pro, needed for the 4 GB library) | 0 (Free plan for sign-in and synced logs; watch the 500 MB database and the pause after a week with no activity) |
| Exercise media | inside Supabase Pro up to 250 GB, then 0.03 to 0.09 per GB | 0 on R2 or Cloudflare Pages |
| Rust services | about 5.24 dollars, about 0 to 0.24 after Fly's free 5 dollars | 0 (scaled to zero, or not deployed yet) |
| AI coach | about 0.9 cents a message, up to about 8 dollars per heavy Pro user | 0 (off or own key) or about 0.045 cents a message on Haiku |
| Web hosting | a server host for "output": "server" | 0 (static) |
| Apple, Google, domain | about 9 dollars | about 9 dollars (can't avoid for store apps) |
| Total with few users | roughly 35 to 40 dollars | roughly 9 dollars |

## Sources
- https://opengym.ch/
- https://opengym.ch/docs.html
- https://opengym.ch/about.html
- https://opengym.ch/privacy.html
- https://opengym.ch/routines/
- https://apps.apple.com/app/id6822275400
- https://alternativeto.net/software/opengym/about/
- https://supabase.com/pricing.md
- https://developers.cloudflare.com/r2/pricing/index.md
- https://fly.io/pricing.md
- Claude model prices from the claude-api reference (Sonnet 5.5: 2 and 10 dollars per million tokens in and out; Haiku 5.5: 0.10 and 0.50).
- gymbro repo: CLAUDE.md, docs/decisions.md, docs/plans/server-plan.md, services/fly.toml, services/fly.worker.toml, gymbro/app.json, gymbro/package.json, exports/*.glb (measured), gymbro/assets/exercises (measured).
