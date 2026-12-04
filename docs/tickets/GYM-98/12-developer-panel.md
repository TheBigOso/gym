# GYM-98, screen 12 Developer panel

Part of ticket GYM-98 in frontend-tickets.md. Each line says what one control does, and where that came from: a ticket, or the mockup. Written on 2026-12-04 from the ticket check. Lines that say a point is under QUESTIONS are waiting on Ryan; see docs/reviews/open-questions-2026-12-04.md, and do not build that point until it is answered.

## Build
- Give developer status to a friend: opens a list of friend names right under the button, with the line "Tap a friend to give them developer status." Pressing it again closes the list. It gives nothing by itself. (from the mockup)
- Friend name buttons (for example Sam#0088, Priya#2210, Marco#0519): the list shows the owner's friends who do not have developer status yet. One tap on a name gives that friend developer status at once, with no extra step. The name leaves the friend list and joins the bottom of "Who has developer status" with the line "Developer, added just now" and a Remove button. That friend can now open the panel. (from the mockup, GYM-77 function 9)
- Friend list with nobody left: when every friend already has developer status, the list shows "All your friends already have developer status." in place of names. (from the mockup)
- Send message with an empty box: nothing is sent and no chat line is added. The cursor stays in the Message Claude box. A message of only spaces counts as empty. (from the mockup)
- Send message with text: the text shows as the developer's chat line, the box clears, and Claude's draft appears under it with Approve and Edit first. Enter in the box does the same as the button. (from GYM-77 function 2, from the mockup)
- Remove: removes developer status at once, with no "are you sure" step. The row leaves the list, the person loses the panel at once, and their name goes back into the friend list under Give developer status to a friend, so a mistake is fixed with one tap. The owner row never has a Remove button. (from the mockup, GYM-77 function 8)
- Create ticket with an empty title: no ticket is made. The line "Give the ticket a title first." shows under the button in red and the cursor goes to the Title box. A title of only spaces counts as empty. (from the mockup, GYM-77 function 5)
- Create ticket with a title: makes the ticket and shows under the button, in orange, "Created GYM-n (kind, with the screen attached). It is at the top of Recent tickets." It says "no screen attached" when the switch is off. Title and What should happen? clear. The kind and the switch stay as they were. The new ticket shows at the top of Recent tickets with its number, title and status, without reloading. (from the mockup, GYM-77 functions 5 and 7)
- Approve: the Approve and Edit first buttons on that draft are replaced by the orange line "Created GYM-n. It is at the top of Recent tickets." The ticket shows at the top of Recent tickets. The draft cannot be approved a second time. (from the mockup, GYM-77 function 3)
- Edit first: the draft's title goes into the Title box, the page scrolls to the Add a ticket form and the cursor lands in Title. The two buttons on that draft are replaced by the line "Moved to Add a ticket. Change it there and press Create ticket." Nothing is created until Create ticket is pressed. (from the mockup, GYM-77 function 4)
- A developer who is not the owner: never gets a Remove button and never gets Give developer status to a friend. The server also refuses give and remove from anyone but the owner. Talk to Claude, Add a ticket and Recent tickets work the same as for the owner. (from GYM-77 function 9)

## Function review (each is checked before release, and tested 10 times)
- Give developer status to a friend opens and closes the friend list and gives nothing by itself.
- The friend list shows only friends who do not have developer status.
- One tap on a friend name gives status at once, the name moves into the developer list, and that friend can open the panel.
- With no friends left to add, the "All your friends already have developer status." line shows.
- Send message with an empty box, or only spaces, sends nothing.
- Enter in the Message Claude box sends the same as the button.
- Remove works in one tap, the person loses the panel at once, and their name is back in the friend list.
- The owner row has no Remove button.
- Create ticket with an empty title shows "Give the ticket a title first." and makes no ticket and no GitHub issue.
- Create ticket with a title shows the "Created GYM-n" line with the right number, the right kind and the right screen wording, and clears Title and What should happen?.
- The new ticket is at the top of Recent tickets without reloading, with the same number as the GitHub issue.
- Approve shows "Created GYM-n" in the chat with the right number, and the same draft cannot be approved twice.
- Edit first puts the draft title in the Title box, moves the cursor there, and creates nothing until Create ticket is pressed.
- The text edited after Edit first is what gets created.
- A developer who is not the owner sees no Remove and no Give button, and cannot give or remove status by any other route.
