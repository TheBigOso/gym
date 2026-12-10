# Age rating notes: 13 and older (GYM-247)

DRAFT, 2026-12-09, for Ryan and a lawyer.

## What Ryan decided
- The youngest age allowed is 13. A person ticks "I am 13 or older" when the account is created. No ID is checked. Ryan noted this needs a legal check before launch, because age rules for apps with photos and body data differ by country (`docs/decisions.md`, 2026-12-05, GYM-148).
- The box sits on the Create account step (GYM-227).

## Why 13+ and not lower
- The app has open comments seen by all users, friends and posts, photo comparisons shared with friends, an AI chat, ads on Free, body weight and progress photos. Each of these pushes the rating up and makes an under-13 audience a children's privacy (COPPA in the US) problem. Keeping the store rating at 13+ matches the in-app rule.

## Apple App Store
Apple works out the rating from the age rating questionnaire in App Store Connect. Since 2025 the ratings are 4+, 9+, 13+, 16+ and 18+, and since September 2026 answers about social media capabilities are required. The questionnaire has these groups (App Store Connect Help, read 2026-12-09): In-App Controls (Parental Controls, Age Assurance), Capabilities (Unrestricted Web Access, User-Generated Content, Social Media, Social Media Disabled for Users Under 13, Messaging and Chat, Shared Location, Advertising), Mature Themes, Medical or Wellness, Sexuality or Nudity, Violence, Chance-Based Activities.

Proposed answers:

| Question | Proposed answer | Why |
|---|---|---|
| Parental Controls | No | None built |
| Age Assurance | No (self-declared tick box only) | **Open:** does a tick box count; lawyer |
| Unrestricted Web Access | No | YouTube links play inside the player; no open browser. **Open:** confirm the YouTube player cannot browse YouTube freely |
| User-Generated Content | Yes | Open comments, YouTube links, posts |
| Social Media | **Open**, likely Yes | Friends' activity list with posts and kudos may meet Apple's "redistribute, amplify, or interact with user-generated content through a social feed" definition |
| Social Media Disabled for Users Under 13 | Not applicable (no users under 13) | |
| Messaging and Chat | **Open** | The AI coach is a chat, but not with other people. There is no person-to-person messaging. Answer per Apple's definition |
| Shared Location | No | |
| Advertising | Yes | Free plan |
| Medical or Treatment Information | No | Not medical |
| Health or Wellness Topics | Yes (frequent) | Fitness, body weight, exercise guidance |
| Mature themes, violence, sexuality, gambling, contests, loot boxes | None | Challenges are not in the first build (GYM-155, GYM-156); leaderboards are not contests with prizes |

If the answers work out lower than 13+, set the rating to 13+ using the option to pick a higher rating, if App Store Connect offers it for this app (**Open:** confirm at submission). The App Store description should also say "For ages 13 and up."

Apple also needs: the Privacy Policy URL, a way to report and block abusive users for apps with user-generated content (Guideline 1.2: report a comment and block a person are built, GYM-15, GYM-20), and a way to delete the account in the app (GYM-208).

## Google Play
- **Content rating:** fill the IARC questionnaire in Play Console. Expected answers: no violence, sex, drugs, gambling or bad language from the app itself; users can interact (comments, friends); shares no location; has ads and digital purchases. IARC usually gives a Teen or "Users interact" style label for this mix. The questionnaire result is what counts; do not promise a rating here.
- **Target audience:** 13 to 15, 16 to 17, 18 and over. Not under 13 (keeps the app out of the Families policy). **Open:** if Play asks whether the app could unintentionally appeal to children, answer only after the lawyer review.

## Open questions for the lawyer (also in `open-questions.md`)
1. Is a self-declared "I am 13 or older" box enough in the US, given body weight and photos? Do US state laws on minors' data (for example age-appropriate design codes) need more for 13 to 17?
2. The EU and UK set the age of digital consent between 13 and 16 by country. Launch only in the US first, or add parental consent or a higher age where required?
3. Should the World ranking and friend finding be off by default or hidden for 13 to 17 year olds? (Today they are off by default for everyone.)
4. What happens when the app learns a user is under 13 (the policy says the account is deleted): who decides, and how?
