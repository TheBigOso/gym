# GYM-98, screen 3 Home

Part of ticket GYM-98 in frontend-tickets.md. Each line says what one control does, and where that came from: a ticket, or the mockup. Written on 2026-12-04 from the ticket check. Lines that say a point is under QUESTIONS are waiting on Ryan; see docs/reviews/open-questions-2026-12-04.md, and do not build that point until it is answered.

## Build
- All history (link beside the Recent workouts heading): opens Stats (screen 6) the way Stats normally opens, on Total workout with the time slider on 1 day. The user can move the slider there to see older workouts. Same on phone, tablet and desktop. (from the mockup; the Stats opening view is from GYM-65)
- All history, Free plan: a Free user who taps it lands on Stats and sees the locked card with Go Pro, not the charts. (from GYM-94)
- "Today is push day" card: shown at the top of Home when no workout is in progress. It shows a heading naming today's workout ("Today is push day"), one line with the muscle groups, the number of exercises and the rough time ("Chest, shoulders and triceps. 4 exercises, about 45 minutes."), and the Start workout button. The card itself is not tappable, only the button is. (from the mockup)
- "Today is push day" card, where the plan comes from: today's workout is suggested from the user's goal and style in Settings. Until the user picks, the balanced default is used (Muscle size, full body, straight sets). (from GYM-38 and GYM-09)
- "Today is push day" card, the two states: with a workout in progress the same card says "Workout in progress" with Resume workout and Stop workout, and Start workout is hidden. After Stop workout it turns back into today's plan with Start workout. (from GYM-92)
- Start workout: starts a workout in progress and opens the Workout screen (screen 5) on the first exercise, with every set unchecked. From then on Home shows the "Workout in progress" card, and the other screens show the Resume bar. It does not open Pick exercises. (from GYM-92 and the mockup; unchecked sets from GYM-88)
- Change (beside the tag "This week's focus: muscle size"): opens Settings (screen 11), where the goal and style are picked. When the user comes back, the tag on Home shows the goal picked there. Same on phone, tablet and desktop. The mockup link goes to Pick exercises; that link is wrong and is not built. (from GYM-81, answered by Ryan on 2026-12-04)
- This week's focus tag: plain text showing the current goal. It is not a switch and does not open anything; only Change does. (from GYM-81 and the mockup)
- Search muscle groups and exercises (search box on Home): the user types and results appear as they type, Muscle groups first, then Exercises. Tapping an exercise result opens that exercise on the Workout screen. Search covers all nine muscle groups: Chest, Back, Shoulders, Arms, Legs, Glutes, Core, Cardio, Stretching. "No matches" suggests the nine groups. (from GYM-13, with the nine groups from Ryan on 2026-12-04; the box on tablet and desktop is GYM-96)

## Function review (each is checked before release, and tested 10 times)
- All history opens Stats on Total workout, 1 day, on phone, tablet and web.
- All history as a Free user shows the locked card, and its Go Pro button opens the Go Pro screen.
- With no workout in progress, the top card shows today's workout name, its muscle groups, the exercise count, the rough time and Start workout.
- Changing the goal or style in Settings changes what the top card suggests.
- A new user who has never picked a goal still gets a card, built from the balanced default.
- Start workout opens the Workout screen on the first exercise with every set unchecked.
- After Start workout, going back to Home shows "Workout in progress" with Resume workout and Stop workout, and no Start workout.
- After Start workout, the Resume bar shows on the other screens and not on Home.
- Start workout never opens Pick exercises.
- Change opens Settings, not Pick exercises, on phone, tablet and web.
- After picking a new goal in Settings, the focus tag on Home shows the new goal.
- Tapping the focus tag itself does nothing.
- Typing in the Home search shows muscle groups above exercises, and all nine muscle groups can be found.
- Tapping an exercise result opens that exercise on the Workout screen.
- "No matches" shows for a search with no results and suggests the nine groups.
