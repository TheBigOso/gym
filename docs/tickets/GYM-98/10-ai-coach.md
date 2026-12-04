# GYM-98, screen 10 AI coach

Part of ticket GYM-98 in frontend-tickets.md. Each line says what one control does, and where that came from: a ticket, or the mockup. Written on 2026-12-04 from the ticket check. Lines that say a point is under QUESTIONS are waiting on Ryan; see docs/reviews/open-questions-2026-12-04.md, and do not build that point until it is answered.

## Build
- What the coach can see (panel, tablet and desktop only): a side panel on the AI coach page with three lines taken from the user's own data. Your logs (last session: sets and weight moved), Your routine (focus and style), Your favorites (how many starred exercises and groups). Under them it says "The coach only reads your own data. It never sees your progress photos." The panel only shows information; nothing in it can be changed there. On the phone there is no panel, only the line "Uses your logs, routine and favorites." under the page title. (from the mockup)
- Privacy settings (link at the bottom of the "What the coach can see" panel): opens the same place as the Privacy line in the menu. GYM-95 sets where that is; in the mockup both open Profile. (from the mockup)
- Change it (next-workout card): puts "Change my next workout: " in the message box, scrolls to the box and places the cursor there, so the user finishes the sentence and sends it. Nothing is changed or saved by the tap itself. The AI coach answers in the chat with the changed workout. (from GYM-78 and the mockup)
- Use this next time (next-workout card): saves the proposed workout. The two buttons (Use this next time, Change it) are replaced by a "Saved for next time" notice with an Undo button on the same card. (from GYM-78 and the mockup)
- Undo (next-workout card): shows only after Use this next time, inside the "Saved for next time" notice. Tapping it takes back the save: the workout is no longer saved or offered, the notice goes away, and Use this next time and Change it come back. Undo stays as long as the notice is on the card. (from the mockup)
- Finish and go Home (next-workout card): unchanged. It stays on the card before and after Use this next time, and goes Home. (from GYM-78)
- AI coach for a Free user: the whole page is replaced by one locked card that says what Pro adds (the AI coach: critique of your workout, your next workout, questions, talk and video form check) with a Go Pro button that opens the Go Pro screen (2a). No critique, next-workout card, chat, quick questions, message box, Talk or Add a video is shown. The AI coach button stays in the bottom bar and side navigation and leads to this locked card. (from GYM-94)
- AI coach for a Pro user who goes back to Free and returns to Pro: the page locks on Free and opens again on Pro. (from GYM-94)

## Function review (each is checked before release, and tested 10 times)
- Tablet and desktop show the "What the coach can see" panel with the user's real last session, routine and favorites counts; the phone shows the one line under the title.
- The panel never lists progress photos, and the sentence about photos is shown.
- Privacy settings opens the same place as the Privacy line in the menu, on tablet and desktop.
- Change it puts "Change my next workout: " in the message box with the cursor after it, and saves nothing.
- Sending a change request gets an answer with a changed workout.
- Use this next time swaps the two buttons for the "Saved for next time" notice with Undo.
- Undo removes the saved workout, hides the notice and brings both buttons back; Use this next time works again after Undo.
- After Undo the workout is not offered anywhere the next time.
- An accepted workout is offered the next time in the place Ryan picks (see QUESTIONS), and the notice names that place.
- Finish and go Home goes Home before and after Use this next time.
- Free user: the AI coach button opens the locked card, nothing of the coach is shown behind or under it, and Go Pro opens the Go Pro screen.
- Pro user: no locked card; the full page shows.
- Pro to Free locks the page; Free back to Pro opens it again.
- All of the above on phone, tablet and web.
