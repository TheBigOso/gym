# GYM-98, screen 2 Free plan ad

Part of ticket GYM-98 in frontend-tickets.md. Each line says what one control does, and where that came from: a ticket, or the mockup. Written on 2026-12-04 from the ticket check. Lines that say a point is under QUESTIONS are waiting on Ryan; see docs/reviews/open-questions-2026-12-04.md, and do not build that point until it is answered.

## Build
- Play the countdown again: not built into the app. It is a mockup helper that reruns the 12 second countdown so the board can be watched twice. It is not a tester tool either: only "Skip (test only)" is kept for test builds. (from GYM-82)
- Continue to Home: not built into the app. In the real app Home opens by itself when the countdown reaches 0, with no tap. (from GYM-82)
- End-of-countdown view ("The ad is over", Continue to Home, Play the countdown again, second Go Pro button, the line "In the real app, Home opens by itself when the ad ends"): not built. The real app never stops on this view because Home opens at 0. (from GYM-82)
- Go Pro, no ads: one button in the real app, next to the countdown. It opens the Go Pro page (2a). The second copy on the mockup sits in the end-of-countdown view, which is not built. (from GYM-82)
- Countdown and progress bar: the big number counts down from 12 to 0, one per second. The line at the top reads "Home opens in 0:12" and counts down with it. The thin bar under the ad box fills from empty to full over the 12 seconds. (from GYM-82)
- Ad cannot load (no connection, no ad available): the user never sees this screen that time and goes straight to Home with no wait and no error message. (from GYM-74)
- Pro account: never sees this screen. Sign-in leads straight to Home. (from GYM-74)
- Second sign-in or open on the same day: skips this screen and opens Home, on the same device and on any other device. The ad shows again the next day, after midnight in the user's own time zone. (from GYM-74)
- Real skip button (later, when a real ad network replaces the placeholder): shown only when the ad allows skipping, follows the ad network's own rules, and goes to Home. It is not part of the placeholder build. Until then the only skip is "Skip (test only)". (from GYM-82)
- Test-only sign-in buttons on Sign in: both skip this screen and open Home. They exist only in test builds, like "Skip (test only)". (from GYM-93)

## Function review (each is checked before release, and tested 10 times)
- "Play the countdown again" and "Continue to Home" do not exist in the app, in test builds or release builds.
- At 0 Home opens by itself; the app never stops on a "The ad is over" view.
- Only one "Go Pro, no ads" button shows, and it opens the Go Pro page on phone, tablet and desktop.
- The number, the "Home opens in" line and the progress bar all move together and finish at the same second.
- With no connection, a Free user signing in lands on Home with no ad screen and no delay.
- A Pro account goes from sign-in straight to Home.
- A second sign-in the same day, on the same device and on another device, goes straight to Home; the next day the ad shows once.
- "Skip (test only)" goes to Home in a test build and is absent from a release build.
- The two test-only sign-in buttons open Home without showing the ad.
