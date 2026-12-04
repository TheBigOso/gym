# GYM-98, screen 13 Menu

Part of ticket GYM-98 in frontend-tickets.md. Each line says what one control does, and where that came from: a ticket, or the mockup. Written on 2026-12-04 from the ticket check. Lines that say a point is under QUESTIONS are waiting on Ryan; see docs/reviews/open-questions-2026-12-04.md, and do not build that point until it is answered.

## Build
- Identity header (phone and tablet, top of the menu): shows the profile picture, the name and number (like TheBigOso#7777) and "Focus:" with the goal now picked in Workout settings. Tapping anywhere on it closes the menu and opens 9 Profile. (from the mockup)
- Identity header picture: a Pro user sees their uploaded picture. A Free user sees the default picture, which is their initial. (from GYM-94)
- Workout settings line, "Muscle size" value (phone and tablet): the right side of the line shows the goal now picked in Workout settings. It changes as soon as the goal is changed. Tapping the line still opens 11 Settings. (from the mockup)
- Saved workouts line, "3" count (phone and tablet): the right side of the line shows how many workouts the user has saved. It goes up or down as workouts are saved or removed. Tapping the line still opens 4 Pick exercises with the Saved workouts list at the top. (from the mockup, link from GYM-81)
- AI coach line, "New" tag (phone and tablet): a small highlighted "New" tag sits on the right of the line. Tapping the line opens 10 AI coach. When the tag goes away is under QUESTIONS. (from the mockup)
- AI coach line on Free: a Free user who taps it sees the locked card with Go Pro in place of the coach. (from GYM-94)
- Exercises line (phone and tablet): add an Exercises line to the phone and tablet menu, as the desktop side menu already has. It opens 4 Pick exercises. (from GYM-81)
- Go Pro line (Free accounts, all three sizes): add a Go Pro line to the menu. It opens the Go Pro page (2a), where the user picks Monthly or Yearly. (from GYM-75)
- Stats line (desktop side menu): add a Stats line to the desktop side menu, in the same place as on phone and tablet (after Friends and challenges). It opens 6 Stats without the finish-up card and the floating Done. (from GYM-10, GYM-76)
- Stats line on Free (all three sizes): the line shows for everyone. A Free user who taps it sees the locked card with Go Pro in place of the charts. (from GYM-94)
- Desktop side menu lines: Workout settings and Saved workouts show no value or count there, and there is no "New" tag, as the mockup shows. (from the mockup)

## Function review (each is checked before release, and tested 10 times)
- Tapping the identity header on phone and on tablet opens Profile.
- The header shows the right name and number, and the focus matches the goal in Workout settings after it is changed.
- The header shows the uploaded picture on Pro and the initial on Free.
- The value on the Workout settings line matches the goal picked, straight after a change.
- The count on Saved workouts matches the number of workouts in the Saved workouts list, after saving one and after removing one.
- The "New" tag on AI coach shows and goes away by the rule Ryan picks.
- The Exercises line shows on phone, tablet and desktop and opens Pick exercises on each.
- The Go Pro line shows for a Free account on all three sizes and opens the Go Pro page.
- The Stats line shows on phone, tablet and desktop and opens Stats with no finish-up card and no floating Done.
- On Free, the Stats line and the AI coach line each open a locked card, and its Go Pro button opens the Go Pro page.
- On Pro, the Stats line and the AI coach line open the real pages with no lock.
