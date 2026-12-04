# GYM-98, screen 11 Settings

Part of ticket GYM-98 in frontend-tickets.md. Each line says what one control does, and where that came from: a ticket, or the mockup. Written on 2026-12-04 from the ticket check. Lines that say a point is under QUESTIONS are waiting on Ryan; see docs/reviews/open-questions-2026-12-04.md, and do not build that point until it is answered.

## Build
- Goal cards under "What are you looking for?" (Strength, Endurance, HIIT, One-rep max, Muscle size): tapping a card picks that goal and unpicks the other four. The picked card turns orange with a filled dot. Exactly one goal is always picked. (from GYM-87 and the mockup)
- Goal and "This week's focus" are one and the same value: the goal picked here is what the "This week's focus" tag on Home shows. There is no second weekly value and no other place to switch it. Change on Home opens this screen. (from GYM-81)
- Style chips (Push-pull-legs, Upper/lower, Full body, Bro split, Pyramid 10-8-6-4-2, Reverse pyramid, 5x5, Straight sets, Drop sets, Supersets): one list of ten, tapping a chip picks that style and unpicks the other nine. Exactly one style is picked at a time. (from GYM-87 and the mockup)
- Line under the Style chips: shows the picked style in white, then a short note. For Push-pull-legs it reads "Push-pull-legs: a push day (chest, shoulders, triceps), a pull day (back, biceps), then a legs day." After the user taps a chip it reads "<style name>: selected. Your workouts are set up this way from now on." (from the mockup)
- Intro text under the title: the sentence "For a quick switch each week, use This week's focus on the Workout tab." is removed, because the Workout tab is gone. The text reads "Change these anytime. Your goal shows on Home as This week's focus." (from GYM-81)
- First visit, nothing picked yet: Muscle size is already picked as the goal, and the default style is already picked, so the screen never shows an empty list. Which style is the default waits on Question 1. (from GYM-38)
- Save (orange button at the bottom, all three sizes): keeps the goal and style for this user, the same on every device, and leaves the screen. The tag on Home, the suggestions and the AI coach use the new goal right away. Whether a tap alone already saves waits on Question 2. Where Save lands waits on Question 3. (from GYM-87 and the mockup)
- Saved message: a tap may never be silent, so after saving the user sees a short message, "Workout settings saved." on the screen Save lands on. (from GYM-87)
- Back (top left, labelled "Profile"): goes back to the screen the user came from: Profile, the menu, or Home when opened from Change. It never drops the user on a screen they did not come from. (from GYM-02 and GYM-81)
- Free and Pro: goal and style are free for everyone. No locked card on this screen. (from GYM-94)

## Function review (each is checked before release, and tested 10 times)
- Tapping each of the five goal cards picks it and unpicks the rest, on phone, tablet and web.
- Tapping each of the ten style chips picks it and unpicks the rest, and the line under the chips changes to name that style.
- After a goal change is saved, the "This week's focus" tag on Home shows the new goal.
- After a goal change is saved, the suggested exercises and the AI coach use the new goal.
- Change on Home opens this screen, and Back from there returns to Home.
- Back returns to Profile when opened from Profile, and to the menu when opened from the menu.
- Save lands on the screen Ryan chose in Question 3 and shows the saved message.
- The saved goal and style are still picked after closing the app, and on a second device.
- A brand new user sees Muscle size and the default style already picked.
- The intro text no longer mentions the Workout tab anywhere on phone, tablet or web.
- Leaving without saving behaves as Ryan chose in Question 2 (kept or dropped).
- A picked set scheme (5x5, a pyramid) gives the starting sets and reps Ryan chose in Question 4, with the gear set both ways.
- A Free user can open the screen, pick and save with no locked card.
