# GYM-98, screen 9 Profile

Part of ticket GYM-98 in frontend-tickets.md. Each line says what one control does, and where that came from: a ticket, or the mockup. Written on 2026-12-04 from the ticket check. Lines that say a point is under QUESTIONS are waiting on Ryan; see docs/reviews/open-questions-2026-12-04.md, and do not build that point until it is answered.

## Build
- Height box: shows the saved height. With "lb, ft" picked it reads in feet and inches (for example 5 ft 11); with "kg, cm" it reads in cm. Switching units converts the saved height and keeps it. (from GYM-66)
- Height box, saving: the saved height is still there after closing and reopening the app. When it saves and which values are allowed are open, see QUESTIONS. (from GYM-66)
- Compare with my last photo, Pro user: opens 9a Progress photos, showing the last photo next to today's. (from the mockup)
- Compare with my last photo, Free user: the button still shows. Tapping it shows the locked card that says what Pro adds, with a Go Pro button that opens 2a Go Pro. No part of the comparison is shown. (from GYM-94)
- Add a progress photo and the remove buttons: work the same on Free and Pro. Only comparing is Pro. (from GYM-94)
- Preview what friends see: opens the "What a friend sees" panel just under the button and scrolls it into view. Tapping the button again closes it. (from the mockup)
- Close (on the friends preview): closes the panel. The user stays at the same place on Profile and no switch changes. (from the mockup)
- Disconnect Facebook, when the user has another way to sign in: removes the Facebook sign-in right away, without asking first, and shows "Facebook is disconnected. You can still sign in with your email." The "Signed in as" line then shows the other way of signing in. (from the mockup)
- Disconnect Facebook, afterwards: the Facebook "People you may know" list no longer shows for this user. (from GYM-20)
- Disconnect Facebook, when Facebook is the only sign-in: it must not leave the user with no way to sign in. What the user sees is open, see QUESTIONS. (from GYM-66)
- Let people find me: off for a new user, like every other switch under What friends can see. While it is off the user never shows up in contact matches. Turning it on is saved. (from GYM-66)
- Tag number box, Free user: shows the number the app gave at first sign-in. It cannot be typed in. Tapping it shows the locked card with Go Pro, which opens 2a Go Pro. (from GYM-94)
- Tag number box, Pro user: can be typed in. Digits only, 1 to 9999, no leading zeros. The "is yours" line and the name at the top change while typing. A taken name and number shows "is taken. Pick another number." (from GYM-66)
- Tag number after going back to Free: the number chosen on Pro stays and shows as before. It cannot be changed again until the user is on Pro. (from GYM-94)
- Profile name box: can be edited on Free and on Pro. (from GYM-94)
- Save (profile name and tag): on Pro it saves the name and number if the pair is free. If the pair is taken it shows "Not saved." with the reason and saves nothing. On Free it saves the name only. (from GYM-66)
- Tag number help text: on Free it says the number was given by the app and that Pro lets you pick your own. The "You pick the number" text shows on Pro only. (from GYM-94)
- Change photo, Pro user: opens the camera or photo library, crops to a circle, and the new picture shows on Profile and everywhere the profile picture is used. (from GYM-87)
- Change photo, Free user: the round picture shows the user's initial. Tapping Change photo shows the locked card with Go Pro, which opens 2a Go Pro. (from GYM-94)
- Profile picture after going back to Free: everyone sees the initial. The uploaded picture is kept. It shows again by itself when the user pays for Pro again, with no new upload. (from GYM-94)
- Sign-in section: no two-factor control on this page in the first build. (from GYM-66)

## Function review (each is checked before release, and tested 10 times)
- Height: type a height, close and reopen the app, the height is still there.
- Height: switch units both ways, the height converts and switches back to the same value.
- Height: a height outside the allowed range is refused with a plain message (once the range is chosen).
- Compare with my last photo on Pro: opens 9a Progress photos with the two photos side by side.
- Compare with my last photo on Free: shows the locked card, Go Pro opens 2a Go Pro, no comparison is shown.
- Add and remove a progress photo on Free: both work with no lock.
- Preview what friends see: opens, matches the switches, never shows private details.
- Close on the preview: closes it, the page does not jump, no switch changes.
- Disconnect Facebook with an email sign-in: Facebook is removed, the message shows, the user can still sign in with email.
- Disconnect Facebook when it is the only sign-in: the user can never end up locked out.
- After Disconnect Facebook: the Facebook "People you may know" list is gone.
- Let people find me: off for a brand new user, and a user with it off never shows in contact matches.
- Tag number on Free: shows the given number, cannot be typed in, the locked card and Go Pro show.
- Tag number on Pro: 1, 12, 777, 7777 and 9999 work; 0, 10000, letters and a taken pair do not.
- Pro to Free: the chosen number is unchanged and locked; the profile picture shows the initial everywhere.
- Free back to Pro: the old profile picture is back without a new upload and the number can be changed again.
- Change photo on Free: shows the locked card, no picker opens.
- Change photo on Pro: the new picture shows on Profile, in the menu and next to the user's name elsewhere.
- Profile name on Free: can be changed and saved with the given number.
- Two-factor: no two-factor control anywhere on Profile.
