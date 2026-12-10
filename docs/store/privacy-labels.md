# Apple privacy label and Google Play data safety answers (GYM-247)

DRAFT, 2026-12-09, for Ryan and a lawyer. Based on `data-inventory.md` and on what is built or decided today. GYM-24.17 asked for this review; a privacy lawyer still reviews the fitness and photo answers. Items marked **Open** are listed in `open-questions.md`. Fill these forms only after the release build's final SDK list is known: every SDK added later (crash reports, push, image picker) can change an answer.

Rule used: disclose anything that leaves the phone and is kept by us or a service working for us, including data third-party SDKs (AdMob, RevenueCat) collect. Where unsure, disclose. Both stores treat data sent to a service provider as collected.

## Apple App Store: App Privacy ("nutrition label")

**Does the app collect data?** Yes.

**Tracking (App Tracking Transparency):** proposed answer **No**: ads are non-personalized (GYM-42), and no data is linked with other companies' data for targeted ads or shared with data brokers. The AdMob setup must then not request the IDFA and the app must not show the ATT prompt. **Open:** confirm the AdMob iOS configuration (non-personalized ads, no ATT prompt) in the store build ticket (MVP item 8); if any ad partner tracks, the answer becomes Yes and ATT is needed.

| Apple data type | Collected? | Linked to the person? | Used for tracking? | Purposes (Apple terms) | Notes |
|---|---|---|---|---|---|
| Contact Info: Name | Yes (optional first and last name, profile name) | Yes | No | App Functionality | |
| Contact Info: Email Address | Yes | Yes | No | App Functionality | Sign in, emails |
| Contact Info: Phone Number | Yes (optional) | Yes | No | App Functionality | |
| Health and Fitness: Health | Yes: body weight log, height | Yes | No | App Functionality | **Open:** Apple's "Health" covers user-provided health data; body weight is treated as health here to be safe. Lawyer to confirm |
| Health and Fitness: Fitness | Yes: workouts, sets, reps, weights | Yes | No | App Functionality | |
| User Content: Photos or Videos | Yes: progress photos, profile picture | Yes | No | App Functionality | Photo comparison by AI: **Open** (GYM-175) |
| User Content: Other User Content | Yes: AI coach messages, comments, suggestions, posts, YouTube links | Yes | No | App Functionality | Coach messages go to Anthropic to answer |
| User Content: Customer Support | Yes: suggestions to the app team, deletion emails | Yes | No | App Functionality | |
| Contacts | **Open** | | | App Functionality | Contacts are hashed on the phone (CLAUDE.md). If the hashes are sent to our server for matching, Apple still counts that as collecting contacts. Confirm the GYM-20 build, then answer |
| Identifiers: User ID | Yes (account id, name#tag) | Yes | No | App Functionality | |
| Identifiers: Device ID | **Open**: Yes if the AdMob SDK reads the IDFV or other device ids on iOS | No (if only the SDK) | No | Third-Party Advertising, Analytics | See Google's AdMob iOS disclosure |
| Purchases: Purchase History | Yes (RevenueCat and store events) | Yes | No | App Functionality | |
| Usage Data: Product Interaction | Yes: AdMob collects ad interactions; we keep the day the daily ad was seen | Yes for our record | No | Third-Party Advertising, App Functionality | |
| Usage Data: Advertising Data | Yes (ads shown by AdMob) | No | No | Third-Party Advertising | |
| Diagnostics: Crash Data, Performance Data | Yes, via the AdMob and RevenueCat SDKs (and Sentry if added, GYM-24.15) | No | No | Analytics, App Functionality | **Open** until the SDK list is final |
| Location: Coarse Location | **Open**: AdMob uses the IP address to estimate general location | No | No | Third-Party Advertising | Apple's rule on IP-derived location: lawyer to confirm |
| Financial Info, Sensitive Info, Browsing History, Search History, Precise Location, Audio Data, Gameplay, Emails or Text Messages | No | | | | Talk in the AI coach: **Open** if speech is sent to a server; today it is not built to |

**Privacy policy URL:** `[website]/privacy` (the web export serves the app's Privacy policy screen there). **Open:** Ryan to choose the domain.

**Account deletion (App Store Review Guideline 5.1.1(v)):** in-app Delete account in Profile (GYM-208). Meets the "initiate deletion in the app" rule once it is switched on with the server.

**Sign in with Apple:** the app offers Google and Facebook sign-in, so it also offers Sign in with Apple (built, GYM-03). If a person uses "Hide my email", the deletion page asks for name#tag instead.

## Google Play: Data safety form

**Does your app collect or share any of the required user data types?** Yes.
**Is all of the user data collected by your app encrypted in transit?** Yes (HTTPS to Supabase, Fly.io and every SDK). **Open:** confirm no plain HTTP address in the release build.
**Do you provide a way for users to request that their data is deleted?** Yes: in the app (Profile, Delete account) and on the web (`[website]/delete-account.html`).

Google counts data an SDK sends to its own company as collected by the app, and as shared when it goes to a third party not acting as a service provider. Google's AdMob page (developers.google.com/admob/android/privacy/play-data-disclosure, read 2026-12-09) says the Mobile Ads SDK collects and shares, for advertising, analytics and fraud prevention: IP address (approximate location), product interactions, diagnostic information, and device or account identifiers (advertising ID, app set ID).

| Play category: data type | Collected | Shared | Optional? | Purposes | Notes |
|---|---|---|---|---|---|
| Location: Approximate location | Yes (AdMob, from IP) | Yes (AdMob) | No | Advertising or marketing, Fraud prevention | From Google's AdMob disclosure |
| Personal info: Name | Yes | No | Yes (first and last name optional; profile name required) | App functionality, Account management | |
| Personal info: Email address | Yes | No | No | App functionality, Account management, Developer communications | |
| Personal info: User IDs | Yes | No | No | App functionality, Account management | |
| Personal info: Phone number | Yes | No | Yes | App functionality | |
| Financial info: Purchase history | Yes (RevenueCat) | No (service provider) | Yes (only Pro buyers) | App functionality | |
| Health and fitness: Health info | Yes (body weight, height) | No | Yes | App functionality | **Open:** lawyer to confirm the category |
| Health and fitness: Fitness info | Yes (workouts) | No | No | App functionality, Personalization (coach suggestions) | |
| Messages: Other in-app messages | Yes (AI coach chat) | No (Anthropic is a service provider) | Yes (Pro, only if used) | App functionality | **Open:** confirm Anthropic's API terms allow "service provider" treatment |
| Photos and videos: Photos | Yes (progress photos, profile picture) | No | Yes | App functionality | Photo comparison service: **Open** (GYM-175) |
| Contacts | **Open** (see Apple row) | | Yes | App functionality | |
| App activity: App interactions | Yes (AdMob) | Yes (AdMob) | No on Free | Advertising or marketing, Analytics, Fraud prevention | |
| App activity: Other user-generated content | Yes (comments, posts, suggestions, YouTube links) | No | Yes | App functionality | Comments are public to all users; this is not "sharing" in Play's sense |
| App info and performance: Crash logs, Diagnostics | Yes (AdMob; Sentry if added) | Yes (AdMob) | No | Analytics, Fraud prevention | |
| Device or other IDs | Yes (AdMob advertising ID, app set ID; push token when push is added) | Yes (AdMob) | No | Advertising or marketing, Analytics, Fraud prevention | **Open:** whether to block the advertising ID in the manifest, as Google allows; with non-personalized ads it may not be needed |
| Web browsing, Calendar, Audio, Files and docs, Precise location, Race, ethnicity, religion, sexual orientation, political views | No | | | | |

## Other Play Console declarations

- **Ads:** "Contains ads": Yes (Free plan, phones).
- **Target audience and content:** ages 13 to 15, 16 to 17, and 18 and over. Not under 13, so the Families policy does not apply. **Open:** Play may still treat the app as appealing to children because of the 3D character; answer "No" to "appeals to children" only after the lawyer agrees. See `age-rating.md`.
- **Health apps declaration:** the app is a fitness tracker, not a medical device. Choose the fitness category. **Open:** check the current Play health declaration wording at submission.
- **Account deletion URL:** `[website]/delete-account.html`.
- **Financial features, government, news, COVID:** No.
- **Data deletion questions:** in-app deletion Yes; web Yes; partial deletion (single photos, workouts, messages) Yes.
