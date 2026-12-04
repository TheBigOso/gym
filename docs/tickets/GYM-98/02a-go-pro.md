# GYM-98, screen 2a Go Pro

Part of ticket GYM-98 in frontend-tickets.md. Each line says what one control does, and where that came from: a ticket, or the mockup. Written on 2026-12-04 from the ticket check. Lines that say a point is under QUESTIONS are waiting on Ryan; see docs/reviews/open-questions-2026-12-04.md, and do not build that point until it is answered.

## Build
- Back to Home (the "Home" button at the top left, all three sizes): leaves the Go Pro page without buying and opens 3 Home. Nothing is charged and the plan does not change. It opens Home whichever way the user came in: the ad, a locked card, a Remove ads link or the menu. (from the mockup; "leaves without buying" from GYM-75)
- Stay on Free (bottom of the Free card, all three sizes): leaves without buying and opens 3 Home. The account stays on Free: ads stay, and the Pro features keep their locked cards. (from the mockup and GYM-75)
- Back to Home and Stay on Free when the user came from the daily ad: both open Home, as above. What happens to today's ad is under QUESTIONS. (from the mockup)
- Go Pro on the sample locked card ("What a locked screen looks like on Free"): opens the Go Pro page, which is this page, so the user stays here and the page shows from the top. It does not start a purchase. Only "Go Pro with this plan" starts a purchase. (from the mockup)
- Sample locked card (the picture of a locked screen): shows the same locked card a Free user gets on a Pro feature: what Pro adds and a Go Pro button, with nothing half shown. The mockup line "You can still see your own best set" is left out. (from GYM-94)
- Purchase cancelled (the user backs out of the store's payment sheet): the user stays on the Go Pro page, nothing is charged, the account stays on Free, and a clear message says the purchase was cancelled. The mockup has no such message, so it is added. (from GYM-75)
- Purchase failed (card declined, store error, no connection): the user stays on the Go Pro page, nothing is charged, the account stays on Free, and a clear message says the purchase did not go through. "Go Pro with this plan" can be pressed again. (from GYM-75)
- Restore purchases (not on the mockup, to be added): finds a Pro plan this person already paid for through the App Store or Google Play and turns Pro on for the account without paying again. Where the control sits is under QUESTIONS. (from GYM-42)
- Pro on a second device: a user who is already Pro and signs in on another phone, tablet or the web is Pro there at once, with no restore step, because the plan is kept on the account. (from GYM-42)
- "Cancel anytime. Paid through the App Store, Google Play or the web." (line under the button): plain text, not a control, kept as the mockup shows. Where the user really cancels is under QUESTIONS. (from the mockup)
- Cancelling Pro: must work on iPhone, Android and the web. After cancelling, no data is deleted: workouts, stats history, photos and leaderboard entries are kept and come back with Pro. (from GYM-42 and GYM-94)
- Ways into this page for an already-Pro user: none of the Free ones exist. A Pro account never sees the ad, the Remove ads links or a locked card. What the page shows if a Pro user does reach it is under QUESTIONS. (from GYM-74 and GYM-94)

## Function review (each is checked before release, and tested 10 times)
- Back to Home opens Home on phone, tablet and desktop, with no charge and no change of plan.
- Back to Home opens Home after arriving from each way in: the ad, a locked card, a Remove ads link, the menu.
- Stay on Free opens Home on all three sizes, and the account is still on Free with ads and locked cards.
- After Back to Home or Stay on Free from the ad, today's ad behaves by the rule Ryan picks.
- Go Pro on the sample locked card keeps the user on the Go Pro page and never starts a purchase.
- The sample locked card looks the same as the real locked card on a Pro feature.
- Cancelling at the store's payment sheet leaves the user on the page, on Free, not charged, with a clear message.
- A failed purchase leaves the user on the page, on Free, not charged, with a clear message, and the button works again.
- No message from an earlier failed or cancelled try is still showing after a purchase that works.
- Restore purchases turns Pro on for a person who already paid, on iPhone and on Android, with no second charge.
- Restore purchases for a person who never paid leaves the account on Free with a clear message.
- A Pro user who signs in on a second device is Pro there without pressing anything.
- Pro can be cancelled on iPhone, Android and the web by the route Ryan picks.
- After cancelling, Pro stops at the time Ryan picks, the account is then Free, and no data is lost.
- An already-Pro account sees what Ryan picks on this page, and is never offered a second purchase by mistake.
