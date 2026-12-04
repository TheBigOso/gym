# GYM-98, screen 7 Leaderboard

Part of ticket GYM-98 in frontend-tickets.md. Each line says what one control does, and where that came from: a ticket, or the mockup. Written on 2026-12-04 from the ticket check. Lines that say a point is under QUESTIONS are waiting on Ryan; see docs/reviews/open-questions-2026-12-04.md, and do not build that point until it is answered.

## Build
- All privacy settings (link beside "Who sees you here", phone, tablet and desktop): opens 9 Profile, landing in the same place as the Privacy line in the menu (GYM-95). The user sees every privacy switch there, including the same three under "What the world can see". (from the mockup)
- All privacy settings, coming back: the back button on Profile reads "Leaderboard" and returns to the Leaderboard with the same Friends or World choice, exercise, time range and weight classes as before. The mockup shows "Back to Home" there; the real app goes back to where the user came from. (from GYM-48)
- All privacy settings, switches changed in Profile: on return, the three switches under the ranking show the new state and the list follows it. (from GYM-46)
- Close (exercise picker): shuts the picker and changes nothing. The same Compare on button stays selected, no new button is added and the ranks stay as they were. (from the mockup)
- Close (exercise picker), all three sizes: Close sits at the top right of the picker, on the phone sheet and on the tablet and desktop pop-up. (from the mockup, picker shape from GYM-21)
- Class buttons in the weight class chooser: each tap adds or removes that class and re-ranks the list straight away, while the chooser is still open. The weight class box and the sentence under the list update at the same moment. (from the mockup)
- Done (weight class chooser): shuts the chooser and keeps the classes chosen. The box shows them in plain words, for example "190, 200 and 210 lb classes", or "Everyone, all weights" when none is chosen. (from the mockup)
- Weight class box, tapped while the chooser is open: shuts the chooser the same way Done does. Nothing is lost, because every tap on a class already counted. (from the mockup)
- Ranks, sort order: the list is always sorted by weight moved, biggest first. The "Weight moved" and "÷ body weight" headings are plain labels and tapping them does nothing. (from GYM-68)
- Pending review label: when one of the user's own lifts is held for review, their own row shows "Pending review". Only the owner sees the label. The held lift is left out of the ranks and the ratio until it is approved, and it still shows in their own log and stats. (from GYM-21)
- Free plan, opening the Leaderboard: a Free user who taps Leaderboard in the bottom bar, the tablet rail or the desktop side menu sees a locked card in place of the whole page. No ranks, no Compare on buttons, no time range, no weight class and no switches show. The Leaderboard button itself stays for everyone. (from GYM-94, GYM-67)
- Locked card text: the heading is "Leaderboards are part of Pro" and the line under it says Go Pro to see how you rank against friends and the world. (from the mockup, Go Pro board)
- Go Pro (button on the locked card): opens 2a Go Pro, where the user picks Monthly or Yearly. After a successful purchase the Leaderboard opens as normal. (from GYM-94, GYM-75)
- Free plan, 7a Weight class: the full weight class list is locked the same way and cannot be reached on Free. (from GYM-94)
- Pro plan: a Pro user never sees the locked card on the Leaderboard. (from GYM-94)
- Free plan, the three privacy switches: they stay in Profile under "What the world can see" and still work there. (from GYM-66)

## Function review (each is checked before release, and tested 10 times)
- All privacy settings opens Profile on phone, tablet and desktop.
- Back from Profile returns to the Leaderboard, reads "Leaderboard", and every choice on the page is as it was left.
- A switch changed in Profile shows the same state under the ranking on return.
- Close on the exercise picker shuts it with the same exercise selected, no new button and the same ranks, on all three sizes.
- Close after typing in the search box still changes nothing.
- Each tap on a class in the chooser re-ranks the list at once and updates the box and the sentence.
- Done shuts the chooser and the chosen classes are still applied.
- Tapping the weight class box while the chooser is open shuts it and keeps the classes.
- With no class chosen, Done leaves the box reading "Everyone, all weights" and everyone is shown.
- The list is sorted by weight moved for every choice, and tapping a column heading does nothing.
- A held lift shows "Pending review" on the owner's row, a second account does not see the label, and the held lift is not counted in the ranks.
- After the held lift is approved the label goes and the lift counts.
- A Free account sees only the locked card on the Leaderboard, from the bottom bar, the rail and the side menu.
- The locked card's Go Pro button opens the Go Pro page on all three sizes.
- After paying for Pro the Leaderboard opens with no lock; after going back to Free it is locked again and no leaderboard data is lost.
- A Free account cannot open 7a Weight class.
- A Pro account never sees the locked card.
- The time slider has exactly eleven stops, 1 day to 5 years, with no "All time".
