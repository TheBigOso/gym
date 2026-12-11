# r09-platforms: where openGym runs, languages, units, integrations

Sources: opengym.ch home page, opengym.ch/docs.html, opengym.ch/privacy.html, opengym.ch/about.html, and the App Store listing apps.apple.com/app/id6822275400. The GitHub repo was not opened. Pages were read on 2026-12-11; some came from cached copies dated 2026-11-27 to 2026-12-10, so details may have changed since.

## 1. What I found about openGym

### Platforms
- **iPhone and iPad:** a native app on the App Store, plus a public TestFlight beta. The listing says it needs iOS/iPadOS 15.5 or later, also runs on Apple silicon Macs and visionOS, is free, rated 5.0 from 47 ratings, and is up to 425 MB. Version 1.4.5 came out on 15 November. The App Store listing has been up since 23 October 2026. (App Store listing; docs.html)
  - The home page contradicts itself: one part says the iOS app is out, and the download section says it is still waiting for Apple. The listing shows it is live. (opengym.ch)
- **Apple Watch:** needs watchOS 10 or later. It shows the current set, the rest timer and your heart rate, lets you tick sets off and log RPE or RIR, and has Zones and Muscles pages. The phone and the watch share one rest timer. (App Store "What's New" 1.4.5 and the feature list)
- **Android:** signed APKs downloaded from the website, Android 7.0 or later. There are four builds: Standard, Plus and HD (built-in exercise animations at 180, 240 and 360 px) and Offline (no internet permission at all). You can install a different build over the old one and keep your data. Google Play has been in closed testing since 3 November 2026. Sharper animations can be downloaded later through the stores. (opengym.ch; docs.html; privacy.html)
- **Wear OS (beta):** a separate watch APK that works with the Standard, Plus and HD builds. It reads heart rate and calories and sends them to the phone through Google's Wearable Data Layer. (opengym.ch; privacy.html)
- **Garmin:** a watch app in the Connect IQ Store. The watch redesign in 1.4.5 covered Apple Watch, Wear OS and Garmin. (docs.html)
- **Web:** a live demo that keeps your data only in the browser. People who host it themselves can add it to the home screen on iPhone and Android, which gives a full-screen app with passkey sign-in, sync and web push. On iPhone, web push only works once it is added to the Home Screen. (opengym.ch; docs.html)
- **Self-hosting:** two Docker containers, ready-made images for amd64 and arm64, and guides for Synology, QNAP, Unraid and TrueNAS. Data is kept in JSON files under ./data. (docs.html)

### Widgets, Live Activity, Siri
- iPhone: Home Screen widgets, a Lock Screen widget (added in 1.4.5), and a Live Activity on the Lock Screen and in the Dynamic Island. The live widget shows the current exercise and lets you log sets. You can use Skip rest and Next exercise from the Lock Screen. (App Store listing)
- Siri and Shortcuts are supported, according to the 1.4.4 notes. (App Store listing)
- Android: no home-screen widget is described. The rest countdown shows in a notification with Pause and plus or minus 15 second buttons. (docs.html)

### Health
- **Apple Health and Health Connect:** both are off until you switch them on. Finished workouts and weigh-ins are saved to the health store. Heart rate, weigh-ins, workouts, body composition and vitals are read back while the app is open; vitals are kept for up to 120 days, on the phone only. (privacy.html; App Store listing)
- You can also import your body-weight history from an Apple Health XML export. (docs.html)
- Google Fit is not mentioned.

### Languages
- The website says the whole app is in 27 languages, with right-to-left layout for Arabic and Persian. Exercise names are translated into 23 languages and instructions into 17; anything missing falls back to English. Translations load only when needed. (opengym.ch; docs.html)
- The App Store listing names English plus 18 others, so the listing may be older than the website. The About page says 19 languages. (App Store listing; about.html)

### Units
- You can switch between kg and lb. When you switch, the app asks whether to convert everything you have logged and planned (weights, targets, increments, warm-ups, body weight, goal, bar weights) or just change the label. Imports convert units automatically. (docs.html)

### Integrations, import and export
- **Import:** CSV from FitNotes (Android and iOS), Strong, Hevy (also directly through the Hevy Pro API; the key is used once and never saved), Gravl, or any CSV with date, exercise, weight and reps columns. Exercises it can't match become custom exercises instead of being dropped. You see a summary before anything is written, and running the import twice never duplicates a workout. (docs.html)
- **Export:** a one-tap JSON backup of everything through the share sheet, CSV export, plans exported as small files that merge when imported, and plans printed as a PDF. (opengym.ch; docs.html; App Store listing)
- **Strava and OIDC sign-in:** the roadmap says these shipped in 1.4.5, but no details are given. (docs.html)
- **AI coach:** optional and off by default. You bring your own key (Anthropic, OpenAI, Gemini, or any OpenAI-compatible endpoint such as a local Ollama). Changes it suggests need your approval and can be undone. (opengym.ch; docs.html)
- **MCP server:** read-only, runs locally, lets Claude Desktop, Cursor and others read your history. It has eight tools, such as list_workouts, estimate_1rm and muscle_balance. (docs.html)
- **REST API** with an OpenAPI spec. (opengym.ch)
- **Gym reminder:** when you arrive at a saved gym location (Apple Maps on iPhone, OpenStreetMap on Android with no Google services). There is also a missed-workout nudge in a friendly, guilt-trip or drill-sergeant tone. Reminders are scheduled on the phone. (docs.html)
- **Sync:** none in the mobile app by itself; data stays on the phone. With your own server it syncs every 30 seconds and when the app comes back to the foreground, merging by revision. (opengym.ch; docs.html)
- **Cost model:** free, AGPL, no ads, subscription or telemetry, paid for by donations. The developer runs no servers for users: either everything stays on the phone or the user hosts the server. The App Store privacy label says "Data Not Collected". (opengym.ch; App Store listing)

## 2. Comparison with gymbro

gymbro's decisions (CLAUDE.md): one Expo codebase for iPhone (iOS 16+), Android (8.0+), tablets, and the web (Chrome and Edge on Windows and Mac). Content is streamed from Supabase Storage and a CDN, with a 50 MB install budget. There are no offline downloads in the first build, but logging works offline and syncs later. Accounts and data are in Supabase. The repo has a lb/kg setting (src/profile/body-card.tsx) and GYM-202 converts past data when you switch. I found no ticket for widgets, Apple Health or Health Connect, watch apps, other languages, import or export (IDEA-09 still needs approval), or Siri. A watch and Health sync are listed only as a layer 4+ "L" idea in research/ideas.md line 44.

**What openGym has that gymbro lacks**
- Apple Health and Health Connect: it writes workouts and weigh-ins and reads weigh-ins and heart rate.
- iPhone widgets, a Lock Screen widget and a Live Activity with set logging and Skip rest.
- Apple Watch, Wear OS and Garmin apps.
- 27 languages with right-to-left support; gymbro is English only.
- Import from Strong, Hevy, FitNotes and Gravl, plus CSV and JSON export and backup.
- Phone-only use with no account, and a build with no internet permission at all.
- A missed-workout nudge and a reminder when you arrive at the gym.

**What it does better in flow**
- The unit switch asks "convert my numbers or just change the label?" GYM-202 always converts. Offering both choices costs nothing and protects someone who logged in the wrong unit.
- Its imports are safe to repeat (a summary first, never duplicates), and it keeps unknown exercises as custom ones.
- It runs at zero cost to the developer: the user's phone or the user's own server holds the data.

**What gymbro does better**
- One codebase that really covers the web, tablets and phones from the same Expo app. openGym's iOS, Android, web and watch apps are separate builds, and its web app needs self-hosting.
- Sync across devices with a normal account, without running your own server.
- The installed app is lighter. openGym's iOS app is up to 425 MB because the animations are built in; gymbro's 50 MB budget with animations from the CDN keeps the install small, although every play costs bandwidth.
- 3D Studio clay animations with muscle highlights, against openGym's licensed 2D Gym visual GIF-style animations (5,600 of them).

**Note on GYM-272 (week calendar)**
openGym's Lock Screen widget is the same idea as GYM-272's "This week" card, seen from outside the app. If GYM-272 is built as a small component that reads the local log, the same data could later feed a widget.

## 3. Ideas (judged against Ryan's goals: workout ideas when bored, tracking over time, near-free to run)

| # | Idea | Value | Build cost | Run cost | Status |
|---|---|---|---|---|---|
| 1 | **Write finished workouts and weigh-ins to Apple Health and Health Connect**, off by default. This puts Ryan's history in a place he already owns, at no server cost. Reading body weight back would fill the strength ÷ body weight stat without typing. It needs a native module and a development build; which library to use was not checked here. | Medium-high (tracking over time) | Medium | None | NEW (only mentioned in research/ideas.md line 44, no ticket) |
| 2 | **CSV and JSON export of all history** through the share sheet. Ryan owns his log even if Supabase goes away, and nothing has to be hosted. | Medium (tracking, safety of data) | Low | None | NEW (IDEA-09 export half, needs approval) |
| 3 | **Import from Strong, Hevy and FitNotes CSV**, safe to repeat, with unknown exercises kept as custom ones. Ryan can bring in years of past lifts, so "tracking over time" starts with real history. | Medium | Medium | None | COVERED by IDEA-09 (needs approval); add openGym's "summary first, never duplicates, keep unmatched as custom" rules |
| 4 | **A home-screen widget showing this week's trained days and the last session** (iPhone first; Android later). It reuses GYM-272's data and is read-only, with no logging from the widget. Widgets need native code (Swift for iPhone) added through a config plugin and a development build; which plugin to use was not checked here. | Medium (keeps tracking in view) | Medium | None | NEW (pairs with GYM-272) |
| 5 | **Unit switch asks "convert my numbers or just change the label"** | Low-medium | Low | None | COVERED by GYM-202; suggest adding the second choice |
| 6 | **Static web export instead of server output.** gymbro/app.json sets web output to "server", but I found no +api routes in src. A static export can be hosted free (EAS Hosting free tier, Cloudflare Pages, GitHub Pages). Worth checking before paying for hosting. | Medium for "basically free" | Low | Lowers it | NEW (check with Mike / devops) |
| 7 | Live Activity or Lock Screen rest timer and set logging | Low (the rest timer was removed in GYM-85) | Medium-high | None | Not recommended now |
| 8 | Apple Watch, Wear OS or Garmin app | Low for the current goals | High (a separate native app each) | None | Not recommended now (research/ideas.md line 44) |
| 9 | More languages | Low (Ryan is the main user) | Medium (all copy, plus 2,871 exercise names) | Low | Not recommended now; keep text in one place so it can be added later |
| 10 | Local reminders for planned days with nothing logged (missed-workout nudge, on the phone, no server) | Low-medium | Low | None | NEW (optional) |

**Cheapest wins in order:** 6 (check the web output setting), 2 (export), 5 (unit choice in GYM-202), then 1 (Health write) and 4 (widget) if Ryan wants history visible outside the app.
