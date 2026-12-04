# GYM-98, screen 7a Weight class

Part of ticket GYM-98 in frontend-tickets.md. Each line says what one control does, and where that came from: a ticket, or the mockup. Written on 2026-12-04 from the ticket check. Lines that say a point is under QUESTIONS are waiting on Ryan; see docs/reviews/open-questions-2026-12-04.md, and do not build that point until it is answered.

## Build
- Star the N lb class (41 rows, one star per class): tapping the star turns it on (filled orange) or off (grey outline) for that class only, and the choice is saved to the user's account so it is still there next visit. (from GYM-71)
- Star the N lb class, tick box: the star does not tick or untick the class. The tick box, the "classes ticked" line and the Confirm label stay exactly as they were. Ticking or unticking a class does not change its star either. (from the mockup)
- Star the N lb class, position in the list: a starred class stays in its place. The list always runs in weight order from 100 lb to 500 lb and still opens at the user's own class. Starred classes do not move to the top. (from GYM-71)
- Star the N lb class, Select all and Clear weight class: neither button changes any star. They only change the ticks. (from the mockup)
- Star the N lb class, Close and Confirm: a star is saved the moment it is tapped. Close does not undo it, and Confirm is not needed to keep it. (from GYM-71)
- Star the N lb class, effect on the ranking: a star never changes who is shown on the Leaderboard. Only ticked classes that are confirmed do that. (from the mockup)
- Star the N lb class, on the Leaderboard page: the mockup Leaderboard shows no star and no starred-class buttons. Its weight class area has only Clear weight class, the weight class box with its grid of classes, and "Open the full weight class list". Do not build starred-class buttons there until the question below is answered. (from the mockup)
- Weight class screen, how it opens on phone: it slides up as a sheet over the dimmed Leaderboard and covers almost the whole screen. It holds only Close, Select all, Clear weight class, the list, and the pinned bar with Confirm. The mockup shows no bottom bar while it is open. See the question below before building. (from the mockup)
- Weight class screen, how it opens on tablet and desktop: it is a pop-up in the middle of the dimmed Leaderboard. The side menu is still drawn behind it but is dimmed like the rest of the page. (from the mockup)
- Free plan: the Leaderboard is Pro, so a Free user sees the locked card with Go Pro on the Leaderboard and never reaches this screen. (from GYM-94)

## Function review (each is checked before release, and tested 10 times)
- Tap a star: it turns orange. Tap it again: it goes back to grey. Check on the first, last and the user's own class.
- Star a class that is not ticked: it stays unticked, and the "classes ticked" line and the Confirm label do not change.
- Tick and untick a starred class: the star stays on.
- Star three classes: the list order does not change and still runs 100 lb to 500 lb.
- Star classes, press Select all, then Clear weight class: the same stars are still on.
- Star a class and press Close: reopen the screen and the star is still on.
- Star a class, sign out, sign in again on another device: the star is still on.
- Star a class without ticking it and press Confirm: the Leaderboard ranking is the same as before.
- On phone, open the screen: Confirm and the "classes ticked" line are fully visible, and nothing is hidden behind or under them.
- On phone, Close and Confirm both go back to the Leaderboard, where the bottom bar shows again.
- On tablet and desktop, the pop-up sits over the dimmed Leaderboard and Close and Confirm go back to it.
- As a Free user, the Leaderboard shows the locked card and there is no way to open this screen.
