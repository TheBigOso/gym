# GYM-247 Store listing and compliance (mvp10, branch mvp10-store-listing)

DRAFT work for Ryan and a lawyer to review. Nothing here is legal advice or in force. Placeholders in square brackets stand in for the app name, company, contact email, website and dates.

## What is done
- **Privacy policy (screen 1a, /privacy) and Terms of use (screen 1b, /terms)** as app screens, in plain words, with a DRAFT banner while `legalDraft` is true (`gymbro/src/legal/text.ts`, `legal-screen.tsx`). The policy covers account, workouts, body weight, progress photos, AI coach messages, friends, comments and leaderboards, purchases, non-personalized AdMob ads (with what Google's SDK still collects), notifications and email, the companies that handle data, how long data is kept, deletion, choices, age 13+, security and contact. The terms cover age, not medical advice, Free and Pro with the decided prices and renewal rules, user content, fair play, the AI coach, our animations, ending an account; the warranty and liability part is left for the lawyer.
- **Reachable from Sign in and Profile.** Sign in, Create account and Forgot password show "Privacy policy" and "Terms of use" links; Create account adds "By creating an account you agree to the Terms of use" (whether a tick box is needed is an open question). Profile has a new Privacy and terms card above Delete account.
- **Shell change:** `ScreenInfo.signedOut` lets the two legal routes open while signed out (every other screen still sends a signed-out person to Sign in, checked). The trail is not reset by a legal page, so Profile's own Back still works afterwards. Legal pages draw no frame and have their own Back (history, else Profile when signed in, else Sign in).
- **Account deletion web page** for Google Play: `gymbro/public/delete-account.html`, served by the web export at `/delete-account.html`, no script. Explains in-app Delete account (GYM-208), the email placeholder, cancelling Pro first, what is deleted, what may be kept.
- **Store docs** in `docs/store/`: `data-inventory.md` (every kept item with its table and source), `privacy-labels.md` (Apple label and Play data safety answers, AdMob rows from Google's disclosure page read 2026-12-09), `age-rating.md` (13+, Apple questionnaire and Play IARC and target audience), `listing.md` (App Store and Play text, short and long), `screenshots.md` (eight pictures at six store sizes), `open-questions.md` (26 items).
- **Scripts:** `scripts/check-legal.py` (119 checks per size: links, Back paths signed in and out, the sign-in guard, DRAFT banner, placeholders, no dashes or section symbol, 44 px targets, names, no sideways scroll 320 to 1440, deletion page with JavaScript off) and `scripts/store-shots.py` (store pixel sizes, no alpha, test-only buttons hidden).
- Ticket GYM-247 added to `frontend-tickets.md`.

## What waits on Ryan
- App name, company name, contact email, domain and effective date (one sitting, part B). Then fill the placeholders in `text.ts`, `delete-account.html` and `docs/store/`.
- A lawyer's review of the policy, the terms (and the missing liability part), the store answers, the 13+ tick box and health data laws (`open-questions.md` items 4 to 10).
- Decisions: agreement tick box at Create account; Apple standard or custom EULA; first launch countries; who answers deletion emails and how fast.
- Facts other tickets must confirm before the forms are filled: contacts hashing (GYM-20), AdMob iOS and Android settings (MVP items 5 and 8), final SDK list, Talk audio, Anthropic terms, the photo comparison service (GYM-175), log and backup retention (GYM-214), purchase records after deletion.
- No package was installed. No release gate was added for `legalDraft` (suggested for GYM-80.1 once the text is final), so today's release check stays green.

## Checks
See the report table at the end of this file.

## Proof
`docs/changes/media/GYM-247-store-listing/`: privacy, terms, create account and Profile card at phone, tablet and desktop, the deletion page, and sample store screenshots.

## Check results so far (WIP, paused 2026-12-09 for the flow and design batch)
- tsc clean, eslint clean (0 warnings).
- check-sync.py 3 --bundle on a fresh switch-off test export: 717 checks, 117 unit tests, 0 failed.
- check-legal.py: phone 119/0 failed, tablet 119/0, desktop 119/0 (before the banner wording fix); phone 119/0 after it.
- Not run yet: check-sign-in, check-profile, check-home, check-shell at phone; store-shots.py; release-check.sh.
