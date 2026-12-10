# Open questions before any store release (GYM-247)

DRAFT, 2026-12-09. Everything in `docs/store/`, `gymbro/src/legal/text.ts` and `gymbro/public/delete-account.html` waits on these. R = Ryan decides; L = the lawyer decides or checks; T = a technical check in another ticket.

## Names and placeholders (R)
1. App name (`[App name]`), company name (`[Company name]`, the S-Corp or a new entity), contact email (`[contact email]`), website and domain (`[website]`), effective date. Ryan's one sitting, part B (MVP-NEXT10).
2. The governing law (`[state or country of the governing law]`) and where disputes go (L).
3. The app name on the deletion page must match the Google Play listing name exactly.

## The documents (L)
4. Whole review of the privacy policy and terms of use. The warranty and liability part of the terms is left for the lawyer to write.
5. Is "By creating an account you agree to the Terms of use" on Create account enough, or is a separate tick box needed (clickwrap)?
6. Apple subscription EULA: Apple's standard EULA or our terms as a custom EULA.
7. Body weight, height and progress photos: do US state health data laws (for example Washington's My Health My Data Act) apply? Do they need a separate consumer health data policy or separate consent?
8. Regional rights: the policy says "Depending on where you live, the law may give you more rights". Does launch need specific GDPR or UK GDPR, or California (CCPA) sections? Which countries does the first release go to (R)?
9. "We do not sell your personal data": true for us, but confirm that AdMob's data collection, even with non-personalized ads, is not a "sale" or "sharing" under California law for this setup.
10. Age 13+: is the self-declared box enough with photos and body data, for 13 to 17 year olds and outside the US (see `age-rating.md`)?

## Facts to confirm in the build (T)
11. Contacts: what exactly leaves the phone when matching contacts (hashes only?), and is anything kept (`contact_matches`)? Decides the Contacts answers on both store forms (GYM-20).
12. AdMob on iOS: non-personalized, no IDFA, no ATT prompt. If not, the Apple tracking answer changes (MVP item 5 and 8).
13. AdMob on Android: keep or block the advertising ID in the manifest (Google allows blocking it).
14. Final SDK list of the release build (RevenueCat, AdMob, expo-notifications, expo-image-picker, Sentry?): each can add data types to the forms.
15. AI coach Talk: does speech go to any server? Today the composer has a Talk button; the policy says nothing about audio. If audio leaves the phone, add it.
16. Anthropic: confirm the API terms in use (no training on API data by default, retention period) and that the coach sends only what the policy says (message plus the training it needs).
17. Photo comparison AI service (GYM-175): not chosen. The policy promises it will not keep photos or train on them; that must stay true of the chosen service, and the policy then names it.
18. Server logs: what Fly.io and Supabase log (IP addresses?), and for how long. The policy says this will be written before launch.
19. Backups: how long Supabase production backups keep deleted data (depends on the paid plan, GYM-214). The policy and deletion page say "when those backups expire" with no number yet.
20. Purchase records: does anything have to be kept after deletion for tax or store disputes (`billing_events`)? Today GYM-208 deletes them with the account.
21. Comments after deletion: the policy says comments go with the account. GYM-208.1 must confirm `exercise_comments` and the Storage files are in `private.account_data` and removed.
22. The "I am 13 or older" tick: is it stored anywhere (as proof of the answer)? The policy does not say it is.
23. Encryption in transit: confirm no plain HTTP address in the release build (Play form question).

## Process (R)
24. How fast deletion emails are answered, and who answers them (the deletion page says "to be decided before launch").
25. Release gate: `legalDraft` in `gymbro/src/legal/text.ts` must be false and no `[` placeholder left before a store or web release. Suggest adding this to the release check (GYM-80.1) once the text is final; not added in this run, so today's release check stays green.
26. Where the privacy policy lives on the web: the app's `/privacy` screen in the web export (needs JavaScript) or a plain static page like the deletion page. Apple and Google accept either if it loads.
