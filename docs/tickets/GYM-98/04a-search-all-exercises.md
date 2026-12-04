# GYM-98, screen 4a Search all exercises

Part of ticket GYM-98 in frontend-tickets.md. Each line says what one control does, and where that came from: a ticket, or the mockup. Written on 2026-12-04 from the ticket check. Lines that say a point is under QUESTIONS are waiting on Ryan; see docs/reviews/open-questions-2026-12-04.md, and do not build that point until it is answered.

## Build
- Muscle groups drop-down button: starts closed. A tap opens the list of checkboxes, a second tap closes it. The button text shows what is checked: the checked group names in order, "All muscle groups" when everything is checked, or "No muscle group checked" when nothing is. (from the mockup)
- Muscle group checkboxes: one for All muscle groups and one for each of the nine groups: Chest, Back, Shoulders, Arms, Legs, Glutes, Core, Cardio, Stretching. The groups picked on Pick exercises start checked and carry the tag "picked for today". (from GYM-70, with the nine groups from Ryan's decision of 2026-12-04; the mockup still shows seven)
- All muscle groups, checking it: checks every group and the list shows the whole library. (from GYM-70)
- All muscle groups, unchecking it: unchecks every group. The button reads "No muscle group checked", the list is empty, and the empty message shows. (from the mockup)
- All muscle groups, set by the other boxes: checking the last unchecked group checks All by itself. Unchecking any one group unchecks All and keeps the other groups checked. (from GYM-70 and the mockup)
- Exercise count in the search box label and in the heading "All 2,871 exercises, A to Z": shows the real number of exercises in the library, not a fixed 2,871. It is the size of the whole library, so it does not change when the user searches or checks groups. (from the mockup)
- Search box: typing narrows the Starred, Recent and A to Z lists as you type, inside the checked groups only. It matches words in the exercise name and in the muscle line under it, so "triceps" finds every triceps exercise. Clearing the box brings the list back. (from GYM-70 and the mockup)
- Starred, Recent and A to Z headings: a heading is hidden when it has no exercise to show after search and the checked groups are applied. A user with nothing starred or nothing recent sees no empty heading. (from the mockup)
- Each exercise is listed once: a starred exercise sits under Starred only, a recent one under Recent only, and the rest under A to Z. (from the mockup)
- Recent rows: tap adds the exercise to today's picks, tap again removes it, the same as every other row. Which exercises count as Recent is in QUESTIONS. (from GYM-70)
- Picked mark on a row: a picked row gets an orange outline and a round orange check mark in place of the arrow at its right end. Tapping it again takes both away. (from the mockup)
- Bar "4 picked for today. Tap an exercise to add or remove it.": the number goes up or down by one on every tap, at once. (from GYM-70 and the mockup)
- Empty-result message: when the search and the checked groups match nothing, or no group is checked, the sheet shows "No exercise matches. Try another word or muscle group." in place of the list. It goes away as soon as something matches. (from GYM-70, wording from the mockup)
- Picks are kept however the user leaves: every tap adds or removes the exercise from today's picks straight away, so there is nothing to confirm or lose. Close, "Done, back to my picks", the phone back action, or any other way out all leave the picks as they were at the last tap, and Pick exercises shows and counts them. (from GYM-70)
- Dark layer behind the sheet: on phone the sheet covers the page and no bottom bar shows. On tablet and desktop the sheet is a centered pop-up and the rail or side menu sits dimmed behind it. See QUESTIONS for whether they can be used while the sheet is open. (from the mockup)
- Free and Pro: nothing on this sheet is locked. A Free user can search, filter and pick every exercise. (from GYM-94)

## Function review (each is checked before release, and tested 10 times)
- Open the drop-down: nine groups plus All are listed, and exactly the groups picked on Pick exercises start checked and tagged "picked for today".
- Check All: every box is checked, the button reads "All muscle groups", the whole library is listed.
- Uncheck All: every box is unchecked, the button reads "No muscle group checked", the empty message shows.
- Check the groups one by one: All checks itself on the last one. Uncheck one: All unchecks and the rest stay checked.
- The number in the search label and in the A to Z heading equals the real library count, and stays the same while searching and filtering.
- Search by an exercise name and by a muscle word: the list narrows as you type inside the checked groups, and comes back when the box is cleared.
- Search for nonsense: the empty message shows with the mockup wording. Fix the search: it goes away.
- With nothing starred and nothing recent (a new account): no Starred or Recent heading shows, only A to Z.
- Recent lists the exercises the answer to the Recent question says, in the right order.
- No exercise shows twice in the sheet.
- Tap a row: outline and check mark appear and the bottom count goes up by one. Tap again: both go and the count goes down by one.
- Pick two exercises, then leave by Close, by Done, and by the phone back action: each time Pick exercises shows both picks and the right count, and they carry into the workout.
- Pick an exercise, then leave by the bottom bar, rail or side menu (if the answer allows it) and come back to Pick exercises: the pick is still there.
- A Free account can do all of the above with no locked card.
- All of the above on phone, tablet and desktop.
