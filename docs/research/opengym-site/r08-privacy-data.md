# r08-privacy-data: openGym privacy and data handling vs gymbro

Researcher: r08-privacy-data. Date: 2026-12-11. Sources: opengym.ch pages and the App Store listing only (no openGym GitHub repo, per the brief). gymbro facts come from /home/user/gym (read only).

## 1. What openGym says about privacy and data (with sources)

### Where data lives, accounts
- Phone app: "everything stays on your phone"; no account needed. The phone app does not sync between devices. (https://opengym.ch/)
- Self-hosted mode (Docker, `docker compose up`, two containers, amd64 and arm64 images): you run the server; sign-in is by passkey (Face ID or fingerprint), password only if the instance turns it on. (https://opengym.ch/, https://opengym.ch/docs.html)
- Self-hosted storage is "plain JSON files under ./data" with "no database server": `db.json` (profiles, public passkeys), one `state-<user>.json` per user, `audit.log`, `secret`, `vapid.json`. Backup = tar the data folder. (https://opengym.ch/docs.html#selfhost, #backup)
- Self-hosted sync: "Signed in, the profile on the server is the truth." The app checks for changes every 30 seconds; when two devices change something, the server merges instead of overwriting. Anyone who reaches the URL can make a profile (admin, invite-only and guest options). (https://opengym.ch/docs.html)
- The author's own instance "still runs on the same homelab server it started on." (https://opengym.ch/about.html)
- Web demo keeps data only in that browser. An "openGym Offline" Android build has no internet permission at all. (https://opengym.ch/)

### Backup, export, import
- Backup: Settings, Data and backup, Export backup writes the whole log (plan, workouts, weights, settings) into one JSON file, sent through the phone share sheet (Files, AirDrop, mail) or downloaded in the browser. Import backup restores it on another phone, a self-hosted server or a fresh install. No automatic backups mentioned. (https://opengym.ch/docs.html#backup)
- Principle: "Leaving openGym must always be one export away." (https://opengym.ch/about.html)
- Import from FitNotes, FitNotes 2, Strong, Hevy, Gravl (CSV exports from each app), Hevy also directly over its API with a Hevy Pro key that is used once and "never saved"; Apple Health XML for body-weight history. RPE and session length carry over. (https://opengym.ch/docs.html#import)
- Import safety: a summary of what will be written is shown before saving; import is idempotent, "running it twice never duplicates a workout"; ambiguous exercise names become the user's own custom exercises "instead of being guessed at". (https://opengym.ch/docs.html#import)
- Your own CSV: headers recognised by name, first match wins (exercise, date, weight kg, reps, rpe, rir). (https://opengym.ch/docs.html#import)
- Other exports: a routine plan as a small JSON file, shared plans as a file or PDF, a workout copied as text. No CSV export of history is described. (https://opengym.ch/docs.html)

### Privacy policy and positioning
- Controller: Duarte Santos, Switzerland. Applies the Swiss Federal Act on Data Protection (FADP) and, where it applies, the EU GDPR. Complaints to the Swiss FDPIC or the user's EU authority. (https://opengym.ch/privacy.html)
- App: no analytics, no ads, no crash reporting; "No telemetry, ever"; a feature that needs analytics to justify itself won't ship. (https://opengym.ch/privacy.html, https://opengym.ch/about.html)
- Website: self-hosted, cookieless Umami page counts; site runs on the author's Swiss server behind Cloudflare (US), which sees IP addresses. Email at Zoho's EU data centre. (https://opengym.ch/privacy.html)
- Health data (body weight, composition, heart rate, sleep, steps, check-ins, workouts) is treated as GDPR Article 9 data; stays on the device unless the user turns on a sync, health-store link, AI provider or watch; turning it on counts as explicit consent, off withdraws it. Vitals read from Health Connect or Apple Health are kept on the phone up to 120 days. (https://opengym.ch/privacy.html)
- AI coach: off until the user adds their own API key for a provider they pick (Anthropic, OpenAI, Gemini, OpenAI-compatible or local). Before the first request the app shows exactly what it will send and to whom and asks; health data is a separate switch, off by default. With a key on the phone, calls go phone to provider directly. Keys stored encrypted. (https://opengym.ch/, https://opengym.ch/privacy.html)
- Third parties listed: Cloudflare, Zoho, Google and Apple (stores, Health Connect, Apple Health, Wear OS), youtube-nocookie.com only when a video is tapped, OpenStreetMap or Apple Maps for the gym reminder, GitHub (update check, APK only). Nothing sold or used for ads. (https://opengym.ch/privacy.html)
- Retention: on-device data until Reset or uninstall; on a server, Settings, Delete my account. Age 13 and over. (https://opengym.ch/privacy.html)
- The site itself makes no Swiss or EU data-residency marketing claim beyond the policy, the .ch domain and the Swiss controller. No imprint or FAQ page. (https://opengym.ch/, https://opengym.ch/about.html)
- App Store: "openGym: Workout Tracker", free, no in-app purchases listed, App Privacy label "Data Not Collected", up to 425.1 MB, iOS 15.5+, 47 ratings averaging 5.0. (https://apps.apple.com/app/id6822275400)
- Cost model: free, no ads, no subscription; optional donations (Buy Me a Coffee, Ko-fi). AGPL-3.0. Android APKs are 317 MB to 761 MB, so the exercise media ship inside the app rather than from a paid CDN. (https://opengym.ch/)

## 2. Comparison with gymbro

### What gymbro has today (from the repo)
- Supabase Postgres in the cloud (Auth, Storage, edge functions, cron), row-level security on every table, a Rust api planned for Fly.io San Jose (services/fly.toml, marked draft and not deployed). Accounts required: email and password, magic link, Apple, Facebook, Google, two-factor (GYM-03, GYM-97 to GYM-104).
- Exercise media come from Supabase Storage plus a CDN, not bundled; 50 MB install budget (CLAUDE.md, GYM-18, GYM-241).
- Offline: no offline downloads in the first build; logging works offline and syncs later without duplicates (GYM-124, GYM-18.6, GYM-08.3).
- The sync code is already local-first: gymbro/src/sync/engine.ts writes every change to the device first (expo-sqlite on phones in sync/store/local-store.native.ts, localStorage on web), queues it in an outbox, and merges server rows by rules. But getSync() returns null unless the "server switch" (EXPO_PUBLIC_USE_SERVER=1) is on, and with the switch off the screens use in-memory stand-in data (state/session.ts, home/history standInHistory). So today there is no "no account, data saved on this phone" mode, even though the pieces exist.
- Privacy-first guardrails: sharing off by default, consent copy in GYM-20, hashed contacts, privacy enforced in the database, AI only from edge functions with no keys in the app, Delete account (GYM-208, GYM-215).
- Things that pull the other way from openGym's stance: Sentry crash reporting planned (GYM-24.15), a Free plan with a daily video ad (GYM-42, GYM-74, GYM-82), Pro plan at 10 dollars a month (GYM-94, GYM-75), leaderboards and social that need a server.
- Import and export: research IDEA-09 "Import from Strong and Hevy, export CSV" sits in research/idea-tickets.md waiting for approval; no GYM ticket. No backup file or data export ticket found in gym-issues.txt or gym-ticket-headings.txt.

### What openGym has that gymbro lacks
- No account needed; the whole log lives on the phone; one-file JSON backup and restore through the share sheet.
- Repeatable, duplicate-safe import from Strong, Hevy, FitNotes, Gravl and a generic CSV, with a preview before saving and unclear names kept as custom exercises.
- Zero running cost for the core: no server, no database, no CDN bill for a phone-only user.
- A one-line privacy promise backed by the store label "Data Not Collected"; per-feature consent screens that show exactly what leaves the phone.
- Optional sync only for people who want it (self-hosted), with server-side merging.

### What openGym does better in flow
- First run: open the app and start logging; no sign-up, email confirmation, password rule or profile name step (gymbro has GYM-97 to GYM-104, GYM-111 before Home).
- Leaving or switching phones is one export and one import.

### What gymbro does better
- Real cloud sync across phone, tablet and web with an account, no server for the user to run.
- Social, leaderboards with cheat checks, comments, suggestion box (all need a server; openGym has none of this).
- Stronger account security for a hosted service (OAuth PKCE, two-factor, row-level security), and the 3D animation library.
- Small install (50 MB budget) versus openGym's 317 to 761 MB downloads.

## 3. Ideas (judged against Ryan's goal: near-free to run; 1 browse workouts for ideas; 2 track over time)

1. Local-only mode as the default: no account, the log saved on the phone. Use the existing SqliteStore and outbox with the server switch off, instead of in-memory stand-ins; Supabase sign-in becomes optional ("Back up and sync" in Settings). Value for core goal: high (tracking over time works with no server). Build cost: medium (the engine and SQLite store exist; screens must read the local store with the switch off; the sign-in screens become optional). Run cost: low (zero per local user). NEW (related to GYM-18.6, GYM-124, GYM-97; no ticket makes accounts optional).
2. One-file backup and restore: export the whole log (workouts, sets, body weight, favorites, settings) as one JSON file through the share sheet (expo-sharing, expo-document-picker), import it on a new phone, idempotent by row id. Value: high for a local-only user (protects the history). Build: low. Run: low (no server). NEW.
3. Import from Strong and Hevy CSV (plus a generic CSV with headers matched by name), repeatable without duplicates, with a preview screen and unmatched names kept as custom entries instead of guessed. Value: medium-high (brings Ryan's existing history in on day one, so tracking over time starts full). Build: medium (exercise-name mapping to the 2,871 library slugs is the work). Run: low (runs on the phone). COVERED by research IDEA-09 (needs-approval, no GYM ticket yet); openGym adds two details worth copying: preview before save and "ambiguous becomes custom, never guessed".
4. Export history as CSV (one row per set: date, exercise, set, weight, reps). Value: medium (portable record of what was done). Build: low. Run: low. COVERED by IDEA-09 (export half).
5. Bundle a core set of exercise animations in the app (for example the top 200 the team already chose) and stream the rest only on demand, so browsing for ideas costs no CDN egress for most sessions. openGym avoids media hosting by bundling everything, at the price of 300 to 760 MB downloads; a middle path keeps gymbro near its 50 MB budget. Value: high for goal 1 (browsing works offline and free). Build: medium (decide size budget; may need to relax 50 MB). Run: lowers CDN bills. NEW (GYM-241 downloads and saves models; nothing bundles a starter set). Check current Supabase Storage and egress limits before deciding; I did not verify them here.
6. Turn off server-only features in a lean build: leaderboards, social, comments, suggestion box and Pro billing need Supabase plus Fly; a local-only build drops them until Ryan wants them back. Value: medium (keeps cost near zero; Ryan said he may roll features back). Build: low (the server switch already gates them). Run: saves the Fly machine and Supabase paid tier. NEW as a product decision; ask Ryan through Steve.
7. No-telemetry stance for the local build: skip Sentry (GYM-24.15) and ads (GYM-42, GYM-74) in the local-only build, aiming for the store label "Data Not Collected" like openGym. Value: low for the core goal, but simplifies store privacy forms (GYM-24.17) and removes the ad network. Build: low. Run: low. Partly COVERED (GYM-24.17 privacy labels); the choice itself is NEW.
8. Bring-your-own AI key for the coach, called from the phone with a consent screen that lists exactly what is sent. Removes gymbro's AI bill. Value: low for the core goal. Build: medium. Run: low. Conflicts with the CLAUDE.md guardrail "AI calls only from server-side edge functions, no API keys in the app", so it needs Ryan's say. Related to GYM-50 (bring your own AI account, future idea).
9. Comment on GYM-272 (week calendar): it should read from the local store so it works with no account and offline, which idea 1 gives for free.

Not recommended: self-hosting with JSON files and passkeys. It suits a tinkerer audience, not gymbro's users, and Ryan already has Supabase.
