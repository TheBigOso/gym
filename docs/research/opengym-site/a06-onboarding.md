# a06-onboarding: first run and onboarding, openGym vs gymbro

Agent: a06-onboarding (analyst). Date: 2026-12-11. Sources: opengym.ch pages, the App Store listing and AlternativeTo (no GitHub repo, no browser). gymbro facts come from the code in /home/user/gym (read only).

## 1. What I found about openGym

**No account, ever, unless you want sync**
- "No subscription, no account required, and no telemetry. Not now, not later." The phone app needs "no account, no server, no setup". (https://opengym.ch/)
- "the phone *is* the account." On Android you install the APK and confirm, with "No account, no setup." (https://opengym.ch/docs.html)
- Data stays "entirely on your phone", with no sync between devices. Sync happens only if you run your own server (Docker, `docker compose up`), and you sign in there with passkeys (Face ID or fingerprint). Passwords are off by default (`PASSWORD_LOGIN=1` turns them on). (https://opengym.ch/, https://opengym.ch/docs.html)
- On a self-hosted server there is a "Continue without account" guest button that keeps data "in that browser: no profile, no sync, nothing on the server". A guest can move into a profile later on the same device. If a device logged workouts while signed out, signing in asks whether to add them. (https://opengym.ch/docs.html)
- A live demo runs in the browser with no sign-up ("Start a workout, break something, change anything you like"). Its data lives only in your browser. (https://opengym.ch/, https://opengym.ch/demo/)

**What it asks on first run**
- The site describes no setup questionnaire. The App Store text says you plan your week and choose from four starter plans (Push/Pull/Legs, Upper/Lower, Full Body, 5x5) or build your own. Starter plans load as ordinary routines you can edit. (https://apps.apple.com/app/id6822275400, https://alternativeto.net/software/opengym/about/)
- Home "already knows what day it is". Today's session opens with last time's weights filled in. On a rest day it shows when the next session is. (https://opengym.ch/#features, AlternativeTo)
- The only question flow is optional: the AI coach's Plan "builds a week of routines from a few questions: goal, days, session length, equipment, limits". It is off by default and needs your own API key. (https://opengym.ch/#features, https://opengym.ch/privacy.html)
- Units are kg or lb, and switching converts logged and planned numbers. You can set the week to start on Monday or Sunday. (https://opengym.ch/docs.html, https://opengym.ch/#features)
- The routines page has 21 free plans you can filter by goal, days, equipment and level. One tap on a day adds it "next to your own routines". You can also load a whole week from a plan file or scan a QR code. (https://opengym.ch/routines/)

**Data import and export**
- Settings > Data & backup > Import from another app reads CSV exports from FitNotes, FitNotes 2, Strong, Hevy and Gravl. You can also connect to Hevy's API with a pasted key that is used once and not saved. Body weight imports from an Apple Health export. A custom CSV works if it has a workout name, exercise, date, weight and reps. (https://opengym.ch/docs.html)
- Exercise names are matched to the library. "anything genuinely ambiguous becomes one of your own custom exercises instead of being guessed at." A summary previews the import first. "running it twice never duplicates a workout." (https://opengym.ch/docs.html)
- Export backup (JSON) "writes your entire log — plan, workouts, weights, settings — into one file". Importing it restores everything on another phone or server. Phone backups go through the share sheet. CSV export was added in 1.4.3. (https://opengym.ch/docs.html, App Store version history)

**Privacy promises**
- "The app collects nothing": no analytics, ads, crash reporting or tracking. The App Store label is "Data Not Collected" (developer-declared, not verified by Apple). (https://opengym.ch/privacy.html, App Store)
- Photos are shrunk and stripped of location on the phone before they leave it. Gym locations never leave the phone. The AI coach shows what will be sent, and to which provider, before the first request. Health data needs its own switch. (https://opengym.ch/, https://opengym.ch/privacy.html)
- Deleting data: Settings > Reset or uninstall on the phone. On a server, "Delete my account". (https://opengym.ch/privacy.html)

**What it costs the developer to run** (inferred from the above)
- No backend for normal users, so there is no database, auth, email or SMS bill. AI runs on the user's own key. The website sits behind Cloudflare with a self-hosted, cookieless Umami counter. It is free, funded by Buy Me a Coffee and Ko-fi. (https://opengym.ch/, https://opengym.ch/privacy.html)
- Reception: 5.0 from 47 ratings. Reviews say "Totally free, easy to use". None complain about onboarding. (App Store)

## 2. Comparison with gymbro (first run and onboarding)

**gymbro's first run today (from the code)**
- `gymbro/src/shell/shell.tsx`: anyone not signed in is redirected to Sign in. Nothing in the app can be used without an account.
- `gymbro/src/app/sign-in.tsx` (GYM-03, 97, 101, 110, 111, 227, 228): Create account asks for an email, a password and an "I am 13 or older" box. The password must have at least 12 characters with a letter, a number and a symbol (`src/auth/rules.ts`, GYM-101). Other options are an emailed magic link and Apple, Google and Facebook (PKCE). Two-factor is required for owner and developer accounts (`src/auth/mfa.tsx`).
- GYM-102 (Ryan, 2026-12-05): a new account can't use the app until the email is confirmed. You leave the app, open your mail and tap the link (valid 1 hour). Accounts not confirmed within 7 days are removed.
- Next comes the "Pick a profile name" step (name#tag, server name check, GYM-03.6 / GYM-97.2), then Home. No ad on day one (GYM-111). From day two a Free user gets a 12-second video ad after every daily sign-in (GYM-74, `src/plan/ad-screen.tsx`).
- Workout settings (storyboard step 2) is NOT asked at sign-in, which is good. The defaults are Muscle size and Straight sets, 4 x 10 (`src/workout-settings/options.ts`, GYM-195, GYM-180, GYM-38.6 "no routine question at sign-in"). Changing them is one screen with 5 goals and 6 styles, saved on leaving.
- First workout: Home > Workout > Pick exercises > pick group and exercises > start. Nothing is preloaded for a new user (GYM-118 uses the card's plan once one exists).
- Persistence: with the server switch off, every store resets on reload. Twelve files say "Reset on reload". A real local SQLite store exists (`src/sync/store/local-store.native.ts`, `gymbro-sync.db`), but only as the sync engine's outbox, and `getSync()` returns null unless the server switch is on. So today nothing is kept on the phone without Supabase.
- Import and export: there is no GYM ticket for importing from other apps or exporting your log. IDEA-09 (Strong/Hevy import, CSV export) is still waiting for approval in `research/idea-tickets.md`. GYM-208 covers Delete account.
- Auth has about 44 lines in gym-issues.txt (sign-in, passwords, Facebook, OAuth, 2FA, links), a large share of the build and test load.

**Step count to the first logged set**

| Step | openGym phone app | gymbro (email path) | gymbro (Apple/Google) |
|---|---|---|---|
| Install and open | yes | yes | yes |
| Account fields | none | email, 12+ character password, 13+ box | OS sheet |
| Leave the app to confirm email | no | yes (GYM-102) | no |
| Profile name | no | yes (name#tag) | yes |
| Ad | never | 12 s daily from day 2 (Free) | same |
| Questions | none (starter plan or AI optional) | none (defaults), good | none |
| First workout ready | today's session from a starter plan, 1 tap | pick a group, then exercises | same |
| Roughly | 2 taps, under 30 s | 8 to 12 actions plus an email round trip, 2 to 5 min | 5 to 8 actions, about 1 min |

**What openGym has that gymbro lacks**
- Use with no account and local-only data, with sync as an opt-in extra.
- A one-file JSON backup and restore, plus CSV export.
- Import from Strong, Hevy, FitNotes and Gravl (CSV and API) with a preview, safe re-runs and ambiguous names becoming custom exercises.
- A starter plan so the very first open has a "Today" workout.
- A no-sign-up web demo.
- A plain privacy page and a "Data Not Collected" store label.
- AI on the user's own key, so the developer pays nothing for AI.

**Where openGym's flow is better**
- Zero friction: open and train. gymbro puts a password rule, an email round trip and a profile name between Ryan (or anyone) and the first set.
- Signing in later merges what was logged while signed out (it asks add or keep). gymbro has no "logged before signing in" state at all.

**What gymbro does better**
- It doesn't ask about goals or styles at sign-in either, and its defaults (Muscle size, 4 x 10) are applied silently. That matches openGym's simplicity.
- Its OAuth (Apple/Google) path is faster than openGym's self-hosted passkey path if you want sync across devices. openGym's sync needs Docker and a server you run yourself, which most users won't do. Ryan could, but gymbro's managed Supabase is simpler once an account exists.
- Server-enforced privacy (row-level security), plus Delete account (GYM-208) when there is a server.
- The 3D library is the real draw. Onboarding friction only delays it.

**Cost to run, judged for Ryan's goal (near free)**
- openGym: about 0 dollars a month in infrastructure for any number of users. The only fixed cost is the store developer fees.
- gymbro as designed: the server plan says to move to the paid Supabase Pro project before real users (about 25 dollars a month; the free tier pauses after 7 quiet days and has no backups). Add Fly.io at 5 to 15 dollars a month (`docs/plans/server-plan.md`) and Resend for confirm, magic-link and reset emails (needed before real users; free tier at low volume). The 2FA phone backup implies an SMS provider, there's Meta app review for Facebook, and the ad network. Every sign-up costs at least one email (confirm), and more for magic links and resets.
- For Ryan's own two goals (browse workouts for ideas, track history), none of the account machinery is needed. Local storage alone serves both.

## 3. Ideas

| # | Idea | Value for core goal | Build cost | Run cost | Status |
|---|---|---|---|---|---|
| 1 | **Use without an account (local-first).** Open straight to Home. Workouts, history and settings are saved in the on-phone SQLite store that already exists (`gymbro-sync.db`), with the sync engine running with no server transport. Sign-in is asked only when you touch Social, Leaderboard, Pro, or "back up and sync across devices". When signing in, ask "add the workouts on this phone to your account?" like openGym does. This reverses part of GYM-102/GYM-111 and the Shell redirect, so Ryan has to decide (through Steve). | High (fastest path to browsing and logging; history survives restarts with no server) | Medium (wire the local store without Supabase; turn the stand-in stores into persisted local ones; a merge step on first sign-in) | Low (zero per user until they sign in) | NEW (conflicts with GYM-102, GYM-111 and GYM-03.6 as decided) |
| 2 | **One-file backup and restore (JSON), plus CSV export** of the whole log (workouts, sets, body weight, settings) through the share sheet. This is the safety net that makes local-first trustworthy and lets Ryan keep his history if he ever rolls the server back. | High (tracking over time, kept safe for free) | Low | Low (none) | NEW (IDEA-09 mentions CSV export but is unapproved; no GYM ticket) |
| 3 | **Import from Strong, Hevy and FitNotes CSV**, with a preview, safe re-runs (no duplicates) and unmatched names becoming custom exercises rather than guesses. Worth it only if Ryan has history in one of those apps. | Medium | Medium (name matching against 2,871 exercises) | Low | NEW (pending as IDEA-09 in research/idea-tickets.md) |
| 4 | **If the account wall stays, trim it:** let people train before the email is confirmed (confirm later, within 7 days), lead with Apple/Google and the magic link, and drop the 12-character-plus-symbol rule for the rarely used password path (or keep it only for admins). This saves a mail round trip and a typing hurdle, and cuts reset and confirm emails. | Medium | Low | Low (fewer emails) | Change to COVERED GYM-102 and GYM-101 (needs Ryan) |
| 5 | **Defer the profile name** (name#tag) until the first social or leaderboard action, instead of at first login. Ryan's goals need no public name. | Medium | Low | None | Change to COVERED GYM-03.6 / GYM-97.2 / GYM-111 |
| 6 | **A ready first workout:** on a brand-new account, Home shows "Today" from a default starter plan matching the default goal and style (Muscle size, 4 x 10), one tap to start, like openGym's four starter plans. This ties into the workout-ideas list other agents cover. | Medium-high (idea number one: something to do right away) | Low-medium (curate 3 or 4 plans from library exercises; GYM-118 already reads a card's plan) | None | Partly COVERED by GYM-118; starter plans NEW |
| 7 | **Bring your own AI key** for the coach, as openGym does, so AI costs Ryan nothing (or keep the coach for Ryan only). | Low for the core goal, high for cost | Medium | Removes Claude API spend | Partly COVERED by GYM-50 (BYO account, photos and videos only, future) |
| 8 | **Plain privacy promise on the store and a privacy page:** if ads and Facebook sign-in are rolled back, gymbro could honestly declare minimal collection, the way openGym's "Data Not Collected" wins trust. This also removes Meta app review and the ad SDK. | Low (indirect) | Low | Lower (no ad SDK, no Meta review) | NEW (relates to GYM-42, GYM-74, GYM-03.3 as roll-back candidates) |
| 9 | Daily 12-second Free ad between sign-in and Home: it slows every day's first workout. Ryan himself skips it (developer/Pro), so it's low priority for him, but it's a roll-back candidate under "basically free" if no one else uses the app. | Low | None (remove) | Lower | COVERED GYM-74 / GYM-82 (roll-back candidate) |
| 10 | No-sign-up web demo (browser-only data). Mostly marketing. | Low | Low once idea 1 exists | None | NEW |

Already decided and kept: no goal or style questions at sign-in (GYM-38.6), and lb/kg switching converts history (GYM-202, same as openGym). On GYM-272 (week strip): with idea 1 it works from the local log alone, with no server query needed, which helps the near-free goal.

**Bottom line:** openGym is cheaper to run (about 0 dollars, no backend) and much faster to a first workout (open, then one tap, versus account, email confirmation, profile name, then picking exercises). For Ryan's two goals, the biggest cheap win is ideas 1 and 2 together: local-first with a one-file backup, keeping Supabase sign-in only for social, leaderboards and Pro.
