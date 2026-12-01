# Flow review of the mockups: five perspectives (2026-11-30)

Ryan asked for five reviewers with different perspectives to go through the app, understand how it flows, and suggest how to make moving around smoother: a coder, a gym-goer who has never seen the app, a doctor, a physical therapist and an app builder.

**How it was done.** Each reviewer worked from screenshots of every mockup screen (phone, plus tablet and desktop) and a map of where every link goes. They could not click a live app: the mockups only have links between screens. Not every reviewer opened every screenshot. This is a review of the design, before any screen is built.

## What the reviewers agreed on

| # | Problem | Who raised it |
|---|---|---|
| 1 | **There is no workout around the Exercise page.** No "exercise 2 of 4", no Previous or Skip, no Finish button and no summary screen, so a workout never ends and you never see how you did. | Coder, gym-goer, therapist, app builder |
| 2 | **No way back to your set.** After a detour to Stats, Coach, Social or Profile, the only route back is one button at the bottom of Stats. Nothing on screen shows a workout is in progress. | All five |
| 3 | **Back buttons go to fixed places, not where you came from.** The Exercise page always goes back to the Chest list, Coach and Profile always go Home, Workout settings always goes to Profile. | All five |
| 4 | **The Exercise page is five to six screens long on a phone with no way to jump around.** The how-to steps, videos, set logger and animation are screens apart; the rest timer and Next button scroll out of view. | Gym-goer, therapist, doctor |
| 5 | **Stats, Coach and Profile have no clear home.** They light up the Home tab, and how you reach them differs between phone, tablet and desktop (Stats is missing from the tablet rail and desktop sidebar). | Coder, app builder, gym-goer |

## Single-perspective findings worth keeping

- **Doctor:** nothing on the Exercise page for "something hurts": no stop, lighter weight or easier version. The safety line is small text far below the set logger. The leaderboard shows weight class and a body-weight ratio even when body weight sharing is off, with no link to privacy from there. The menu has no Help or Safety entry.
- **Physical therapist:** no easier, harder or similar exercise links, and no related stretch. The step time buttons control an animation that has scrolled off screen. The "Next" exercise on the Exercise page does not match the plan on the Workout tab.
- **App builder:** sign-in drops straight onto a full Home with no first-run step (name and tag, units, body weight) and no empty states. Saved workouts open straight into an exercise with no detail screen. Missing screens: workout summary, saved-workout detail, search results, empty and offline states.
- **Coder:** Settings and Privacy in the menu both just open Profile. Desktop Social highlights two sidebar rows at once. Consent should be a pop-up without the tab bar.
- **Gym-goer:** the Exercises tab opens the Chest list while the groups live on Home; wording such as "Weight moved", "÷ body weight" and "Style" is unclear; the goal can be changed in two places and neither returns you to where you were.

## Suggested fixes, in order

1. **Workout strip on the Exercise page:** "Push day, exercise 2 of 4" with progress dots, Previous, Skip and Finish.
2. **Resume bar on every screen** while a workout is open, just above the tab bar: "Close-grip press, set 3 of 5, rest 1:12, Resume".
3. **Workout summary screen** after Finish: time, sets, weight moved, records, a note, "Save as workout", then Done.
4. **Back goes where you came from**, and the arrow names it ("Chest", "Workout", "Home").
5. **Section chips pinned under the Exercise title** (Log, How to, Videos, Why, Comments, Stats) to jump around the long page, with the open set and rest timer staying in view.
6. **Coach and Stats open as a sheet over the exercise** during a workout, with a close button, so the set stays underneath.
7. **One secondary menu everywhere** (Stats, AI coach, Saved workouts, Profile, Settings), the same on phone, tablet and desktop.
8. **"Something hurts?" button** under the open set: stop, lower the weight, easier version, ask the coach.
9. **"Change it up" row** on the Exercise page: Easier, Harder, Similar, Stretch after.
10. **Saved-workout detail screen** with Start, Edit, Share, and a first-run step after sign-in.

## Needs Ryan's call

- The gym-goer and coder both want the **Exercises tab to open the muscle group tiles**. Ryan's decision is that it goes back to the exercises for the group you are working on. One option: keep that, and add a visible "All groups" link at the top of the list.
- Whether **Stats gets its own place** in the tab bar or stays in the menu (the four tabs are fixed by Ryan's decision).

The five full reports were sent to Ryan in chat on 2026-11-30.
