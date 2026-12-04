# GYM-98, screen 4 Pick exercises

Part of ticket GYM-98 in frontend-tickets.md. Each line says what one control does, and where that came from: a ticket, or the mockup. Written on 2026-12-04 from the ticket check. Lines that say a point is under QUESTIONS are waiting on Ryan; see docs/reviews/open-questions-2026-12-04.md, and do not build that point until it is answered.

## Build
- Search box on the muscle groups step (phone): sits at the top of the step, above "What are you training today?". The user types into it. In the mockup typing does nothing, so what it finds and what a tap on a result does wait on the first question below. The box in the top bar on tablet and desktop is GYM-96, not this line. (from the mockup)
- Cardio tile and Stretching tile: each is tapped to select it, like the other seven tiles (orange border and check mark), and tapped again to unselect it. Nothing opens until Next is pressed. Any mix of the nine tiles can be selected. (from the mockup, nine groups from Ryan 2026-12-04)
- Cardio and Stretching after Next: a selected Cardio or Stretching shows by name on the Today bar and as a choice in the Muscle group drop-down on the exercise step, like any other picked group. In the mockup the drop-down only offers Chest, Back, Shoulders and Arms. (from GYM-83)
- Cardio and Stretching with nothing to list: the exercise step shows a clear message for that group, not an empty list. What the list shows before the Cardio and Stretching tickets are built is under QUESTIONS. (from GYM-83)
- Star on the Cardio tile and on the Stretching tile: makes that group a favorite and moves it to the top. It does not select the tile. (from GYM-51)
- Change (on the "Today:" bar, exercise step): opens the muscle groups step with today's groups still selected. The exercises already picked, and their sets, reps and weight, are kept. The line next to it reads "Changing groups keeps your picks. Starts fresh tomorrow." (from the mockup, picks kept from GYM-83)
- Download for offline (exercise step): sits below the ad, on phone, tablet and desktop. Pressing it shows the download size first, then a progress bar while it runs. Each downloaded exercise then shows a check mark. Which exercises it downloads is under QUESTIONS. In the mockup it only shows "Done." (from GYM-18, place from GYM-70)
- Download for offline, Free and Pro: the button works on the Free plan. It never shows a lock or Go Pro. (from GYM-94)
- Close set N (the top line of an open set, showing "Set N" and "Last time"): tapping it closes that set's editor and shows the set as one row again, with the weight and reps just chosen. Nothing else changes. (from the mockup)
- Done with set N (button at the bottom of an open set): closes that set's editor and keeps its weight and reps, the same as Close set. It does not check the set off. Sets are only checked off on the Workout screen. (from the mockup, unchecked sets from GYM-88)
- Card summary after closing a set: the one-line summary on the exercise card shows the new weight and reps as soon as the set is closed. (from GYM-90)
- Saved workouts list (missing from the mockup, add it): a "Saved workouts" list sits at the top of Pick exercises, on the muscle groups step, above the tiles, on phone, tablet and desktop. (from GYM-81)
- Saved workout row: shows the workout's name. A workout saved with no name shows its muscle groups and the date. (from GYM-51)
- Picking a saved workout: loads its exercises with the sets, reps and weight saved for each. The user can then change anything, add or remove exercises, and press Start workout. (from GYM-81)
- Ways in to the Saved workouts list: "Saved workouts" in the menu and "Save as a workout" on Stats both open Pick exercises with the list at the top. A workout just saved from Stats is in the list. (from GYM-81)
- Saved workouts, Free and Pro: the list, saving and loading all work on the Free plan with no lock. (from GYM-94)

## Function review (each is checked before release, and tested 10 times)
- Phone search box on the muscle groups step does what Ryan picks, and finds all nine groups.
- Cardio and Stretching each select and unselect with a tap, alone and mixed with other groups, on phone, tablet and desktop.
- Selecting Cardio or Stretching never opens another screen before Next is pressed.
- After Next, Cardio and Stretching show on the Today bar and in the Muscle group drop-down.
- A group with nothing to list shows a clear message.
- The star on Cardio and Stretching moves the tile to the top and does not select it.
- Change opens the muscle groups step with the same groups selected.
- After Change and coming back, every picked exercise and every set, rep and weight number is the same.
- Download for offline is below the ad on all three sizes.
- Download for offline shows the size before it starts, and the size matches what is downloaded.
- The progress bar runs to the end and each downloaded exercise shows a check mark.
- With airplane mode on after the download, every downloaded exercise plays.
- A Free account can use Download for offline with no lock.
- Close set closes the editor and the row shows the numbers just chosen.
- Done with set closes the editor and keeps the numbers.
- After Done with set and Start workout, that set is unchecked on the Workout screen.
- The card summary line matches the sets after each close.
- The Saved workouts list shows at the top of the muscle groups step on all three sizes.
- A named saved workout shows its name. One with no name shows its groups and date.
- Picking a saved workout loads the same exercises, sets, reps and weights that were saved.
- A loaded saved workout can be edited and started.
- "Saved workouts" in the menu opens Pick exercises with the list showing.
- "Save as a workout" on Stats saves the workout and it then shows in the list.
- A Free account can save, see and load saved workouts with no lock.
