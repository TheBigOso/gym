# GYM-98, screen 5 Workout

Part of ticket GYM-98 in frontend-tickets.md. Each line says what one control does, and where that came from: a ticket, or the mockup. Written on 2026-12-04 from the ticket check. Lines that say a point is under QUESTIONS are waiting on Ryan; see docs/reviews/open-questions-2026-12-04.md, and do not build that point until it is answered.

## Build
- Ask the coach about this exercise (under Sets and reps, on every exercise): opens the AI coach (screen 10). The workout stays in progress and nothing on it changes: checked sets, numbers and the exercise on screen are kept. The user gets back with the "Workout in progress, Resume" bar on the AI coach page or the Workout button in the bottom bar, and lands on the same exercise. What the coach is told about the exercise is in QUESTIONS. (from GYM-19, GYM-81, GYM-92 and the mockup)
- Ask the coach about this exercise, Free user: the button still shows. It opens the AI coach page, which shows the locked card with Go Pro. (from GYM-94)
- All exercises (link beside the Similar exercises heading): opens Pick exercises (screen 4), the same place as "+ Add more exercises". Today's picks, sets, reps, weights and checked sets are kept. Which list shows first is in QUESTIONS. (from the mockup and GYM-83)
- Add a YouTube link (box and Add, in Watch it done): Add with an empty box shows "Paste a YouTube link first." and puts the cursor in the box. A link that is not a YouTube link shows "That does not look like a YouTube link." and the text stays in the box. A YouTube link is accepted, the box clears and a short message confirms it. Who sees the box and when the video shows are in QUESTIONS. (from GYM-87 and the mockup)
- Reply (on a comment): puts the commenter's name and number, like "@Jordan#0412 ", in the "Add a public comment" box, scrolls to the box and places the cursor after the name. Nothing is posted by the tap. The user types the rest and presses Post comment. (from GYM-87 and the mockup)
- A reply once posted: it is a normal public comment. It shows at the top of this exercise's list, starts with the @name, and the count goes up by one, the same as any comment. Only App team replies sit indented under the comment they answer. (from GYM-63, GYM-15 and the mockup)
- Set N done on a set that is already checked: the set stays checked. A checked set cannot be unchecked. The user can still open it, change the weight or reps and press Set N done again; the new numbers replace the old ones and the stats update. (from GYM-55 and the mockup)
- A set checked by mistake: the user removes it with One fewer set if it is the last set, or corrects its numbers. There is no uncheck button. (from GYM-91 and the mockup)
- Weight box and reps box (typing): tapping the number opens the number pad. Weight is never below 0 and reps are never below 1. A weight box left empty counts as 0 lb and a reps box left empty counts as 1. The closed set row shows the typed numbers. Upper limits and half pounds are in QUESTIONS. (from GYM-08 and the mockup)
- Ad banner (Free plan only): one banner on this screen, below Watch it done (the videos) and above "Something wrong with this exercise?". On tablet and desktop it is at the bottom of the left column, under the videos. It is labelled "Ad", scrolls with the page, and is never inside Sets and reps and never over the bottom bar or the Finish workout button. (from the mockup and GYM-42)
- Remove ads (on the banner): opens the Go Pro screen (2a). A Pro user sees no banner and no empty space where it was. (from GYM-42 and GYM-75)
- Your stats section, Free user: the heading stays and everything under it is replaced by one locked card that says what Pro adds (your progress on this exercise: best set, estimated one-rep max, sessions and the chart) with a Go Pro button that opens the Go Pro screen (2a). The numbers, the chart, the time range slider, the range buttons and the "All your stats" link are not shown. (from GYM-94)
- Your stats jump chip, Free user: stays in the chip row and scrolls to the locked card. (from GYM-42 and GYM-60)
- Sets and reps, Free user: unchanged. Checking, typing and changing sets all work with no lock, and checked sets are saved, so the stats are there when the user goes Pro. (from GYM-94 and GYM-42)
- Your stats section, Pro user: unchanged, as GYM-61, GYM-65 and GYM-84 say. A user who goes from Pro to Free sees the locked card, and the full section returns with Pro. (from GYM-94)
- Finish, Finish workout and "Finish: see your stats", Free user: open the short summary (sets done, Save as a workout, Done) with the stats charts and Leaderboard as locked cards. (from the 2026-12-04 decision and GYM-94)

## Function review (each is checked before release, and tested 10 times)
- Ask the coach about this exercise opens the AI coach from each of the four exercises, on phone, tablet and web.
- After Ask the coach, Resume and the Workout button both return to the same exercise with every checked set and number kept.
- Free user: Ask the coach opens the locked card, and Go Pro on it opens the Go Pro screen.
- All exercises opens Pick exercises with today's picks, numbers and checked sets kept, and coming back to the workout loses nothing.
- Add with an empty box, with a link that is not YouTube and with a real YouTube link gives the three messages, and the box clears only for the real link.
- The Add a YouTube link box shows only to the people Ryan picks, and an added video shows when Ryan's answer says it should.
- Reply puts the right person's name and number in the comment box with the cursor after it, and posts nothing.
- A posted reply shows at the top of the list for this exercise only, starts with the @name, and raises the count by one.
- Pressing Set N done on a checked set never unchecks it; changed numbers on a checked set are saved and the stats follow.
- One fewer set removes a last set checked by mistake, and One more set brings it back as it was (GYM-91).
- Typed weight and reps: letters and symbols cannot be entered, weight cannot go below 0, reps cannot go below 1, an empty box counts as 0 lb or 1 rep, and the limits Ryan picks are enforced with a clear message.
- Typed numbers survive closing the set, switching exercise, closing the app and no reception.
- Free user: one banner, below the videos, labelled "Ad", never over Sets and reps, the bottom bar or Finish workout; Remove ads opens the Go Pro screen.
- Pro user: no banner and no gap where it was.
- Free user: Your stats shows the locked card only, with no numbers, chart, slider, range buttons or All your stats link behind or under it; Go Pro opens the Go Pro screen.
- Free user: the Your stats chip scrolls to the locked card.
- Free user: sets can be checked and changed with no lock, and those sets show in Your stats after the user goes Pro.
- Pro to Free shows the locked card; Free back to Pro shows the full section with the old history.
- Free user: all three Finish buttons open the short summary with locked cards for the charts and the Leaderboard.
- All of the above on phone, tablet and web.
