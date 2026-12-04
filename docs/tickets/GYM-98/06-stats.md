# GYM-98, screen 6 Stats

Part of ticket GYM-98 in frontend-tickets.md. Each line says what one control does, and where that came from: a ticket, or the mockup. Written on 2026-12-04 from the ticket check. Lines that say a point is under QUESTIONS are waiting on Ryan; see docs/reviews/open-questions-2026-12-04.md, and do not build that point until it is answered.

## Build
- Share to friends' activity switch: starts off every time Stats opens from Finish. Tapping turns it on or off and the switch changes color. Nothing is posted until Done is pressed. (from GYM-76)
- Share switch, what is posted: when it is on and Done is pressed, one post is added to Friends' activity on Social. It shows the user's name and number, when it was done, and a line like "Finished a push-pull workout: 6 exercises, 22 sets". Friends can give it kudos. (from the mockup)
- Share switch, what is left out: the post shows no weights, no reps and no personal records. (from the mockup)
- Share switch, who sees it: only people the user has accepted as friends. Nobody else, and never the world. (from GYM-20)
- Share switch left off: nothing is posted and friends see nothing new. (from GYM-76)
- Save as a workout, what is saved: the workout just done, as a plan: its muscle groups, its exercises in order, and the sets, reps and weight of each. (from GYM-51)
- Save as a workout, the name: it uses the name typed in the "Workout name (optional)" box on Your workout. If that box was left blank, the name is the muscle groups and the date, for example "Chest and Back, Tue Dec 1". Stats does not ask for a name. (from GYM-51)
- Save as a workout, where it goes: the saved workout is added to the Saved workouts list at the top of 4 Pick exercises. Picking it there later loads its exercises and numbers. (from GYM-81)
- Save as a workout, what the user sees: the tap opens 4 Pick exercises. What confirms the save is under QUESTIONS. (from the mockup)
- Save as a workout on Free: works the same for Free and Pro. It never shows a lock. (from GYM-94)
- Where you left off card: shows the last set reached and its weight, like "Set 3 of 5 at 50 lb", and the next exercise in the routine, like "Next in your routine: Standing dumbbell overhead press". On phone and tablet it sits under the finish-up card. On desktop it sits at the top of the right column. (from the mockup)
- Pick up where you left off: opens 5 Workout on the same workout, at the set the card names. Sets already checked stay checked and no number is lost. (from the mockup, GYM-92)
- Back to the workout and Pick up where you left off: both open the same workout on 5 Workout. Back to the workout is in the finish-up card. Pick up where you left off is in its own card with the set and next exercise written out. (from the mockup)
- Favorites panel (desktop only): a Favorites list shows in the right column beside the stats, under Where you left off. It lists the exercises the user has starred. Phone and tablet do not show it on Stats. (from the mockup)
- Favorites panel, tapping a row: opens that exercise on 5 Workout. (from the mockup)
- Favorites panel, the line under the name: shows either "Last: 5 sets, top set 50 lb x 8" (sets and best set from the last time the exercise was done) or "Not done in 9 days" (days since it was last done). (from the mockup)
- Favorites panel, the star: tapping it turns the favorite off and the star changes color. It never opens the exercise. (from GYM-87)
- Stats line in the menu (phone and tablet): sits after Friends and challenges and before Settings. It opens 6 Stats on Total workout for today, with no finish-up card and no floating Done. (from the mockup, GYM-76)
- Stats line in the desktop side menu: the mockup has none. Add one in the same place. It opens the same Stats page with no finish-up card and no floating Done. (from GYM-10)
- Stats line on Free: the line shows for everyone. A Free user who taps it sees a locked card that says what Pro adds, with a Go Pro button that opens the Go Pro page (2a). No charts or numbers show. (from GYM-94)
- Time range slider, number of stops: eleven, not twelve. 1 day, 7 days, 30 days, 90 days, 180 days, 275 days, 1 year, 2 years, 3 years, 4 years, 5 years. (from GYM-65)
- Time range, the word "Today": it is not a stop. It is the text beside "Time range" that says the chosen range in words. It reads "Today" on the first stop (1d) and changes to "Last 7 days", "Last year", "Last 2 years" and so on as the stop changes. (from the mockup)
- Time range, names read aloud: each stop a user taps has a spoken name for screen readers: "Today" for 1d, "Last 7 days", "Last 30 days", "Last 90 days", "Last 180 days", "Last 275 days", "Last year", "Last 2 years", "Last 3 years", "Last 4 years", "Last 5 years". (from the mockup)
- Free user after Finish: every Finish on 5 Workout opens a short summary in place of the full Stats page. It shows the number of sets done in the workout, a Save as a workout button and a Done button. (from Ryan's decision on 2026-12-04)
- Free summary, locked cards: under the summary are two locked cards, one for the stats charts and one for the Leaderboard. Each says what Pro adds and has a Go Pro button that opens the Go Pro page (2a). (from Ryan's decision on 2026-12-04, GYM-94)
- Free summary, what is not shown: no drop-down, no time range slider, no charts, no exercise table and no Overall weight score. Nothing is half shown. (from GYM-94)
- Free summary, saving: the sets the user checked off are saved the same as on Pro. They show in Stats as soon as the user goes Pro. (from GYM-94)
- Pro user after Finish: sees the full Stats page with the finish-up card and the floating "Done: see how you compare", with no locks. (from GYM-76, GYM-94)

## Function review (each is checked before release, and tested 10 times)
- Share switch is off each time Stats opens from Finish, and changes when tapped.
- Share on, then Done: one post shows in Friends' activity for an accepted friend, with the right exercise and set counts.
- Share off, then Done: no post shows for any friend.
- A shared post shows no weights, reps or personal records.
- A person who is not an accepted friend never sees the post.
- Save as a workout saves the muscle groups, the exercises in order, and each exercise's sets, reps and weight.
- A workout with a name is saved under that name; one with no name is saved as its muscle groups and the date.
- The saved workout shows in the Saved workouts list on Pick exercises, and picking it loads the same exercises and numbers.
- Save as a workout works on Free with no lock.
- The Where you left off card names the right set, weight and next exercise.
- Pick up where you left off opens the Workout screen at that set with checked sets still checked.
- Back to the workout opens the same workout with nothing lost.
- On desktop the Favorites panel lists every starred exercise and no others.
- Tapping a favorite row opens that exercise on the Workout screen.
- The line under each favorite shows the right last sets and top set, or the right number of days.
- Tapping the star in the panel turns the favorite off and opens nothing.
- The Stats line shows in the menu on phone, tablet and desktop, and opens Stats with no finish-up card and no floating Done.
- On Free, the Stats line opens the locked card, and Go Pro opens the Go Pro page.
- The slider has exactly eleven stops, by sliding and by tapping.
- The text beside "Time range" matches the chosen stop, and reads "Today" on the first stop.
- A screen reader says the right name for each of the eleven stops.
- Free user, each Finish button: the short summary opens, with the right number of sets done.
- Free summary shows Save as a workout and Done, and both work.
- Free summary shows the two locked cards, and each Go Pro button opens the Go Pro page.
- Free summary shows no chart, slider, drop-down, table or score.
- Free then Pro: the sets from workouts done on Free show in Stats.
- Pro user, each Finish button: the full Stats page opens with no locked card.
- All of the above on phone, tablet and web.
