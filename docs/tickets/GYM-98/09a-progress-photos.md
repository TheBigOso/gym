# GYM-98, screen 9a Progress photos

Part of ticket GYM-98 in frontend-tickets.md. Each line says what one control does, and where that came from: a ticket, or the mockup. Written on 2026-12-04 from the ticket check. Lines that say a point is under QUESTIONS are waiting on Ryan; see docs/reviews/open-questions-2026-12-04.md, and do not build that point until it is answered.

## Build
- Front, Side, Back, Flexed: four pose buttons, not three. Exactly one is selected at a time, and Front is selected when the screen opens. Tapping one marks it selected and switches the whole screen to that pose: the outline used to line up, the Last time photo and its date, the Today photo and its date, and the What changed card. (from GYM-12 for the four poses, from the mockup for the buttons)
- Flexed: works exactly like Front, Side and Back. It has its own last photo, its own outline and its own comparison. (from GYM-12)
- Take today's photo: opens the camera or the photo library on a phone, and the file picker on a computer. The photo is saved for the pose that is selected, with today's date and the latest body weight. The Today frame shows it and a short line says "Today's photo saved. Only you can see it." This works on Free and on Pro. (from GYM-87, GYM-12 and GYM-94; the message is from the mockup)
- What changed card (Pro): after today's photo is saved, the app compares it with the last photo in the same pose and lists the change by body area, with the number of days between the two, the body weight then and now, and the line "This is an estimate from two photos, not a measurement." (from GYM-12 and the mockup)
- Free user on this screen: can still pick a pose, take today's photo, see all photos and delete today's photo. The What changed card is replaced by a locked card that says what Pro adds, with a Go Pro button that opens the Go Pro screen (2a). No part of the comparison text is shown. (from GYM-94)
- Free user, Post this comparison to friends: the switch is not shown, because a Free user has no comparison to post. (from GYM-94: nothing is half shown)
- Free user arriving from Profile with "Compare with my last photo": lands on this same screen and sees the same locked card. (from GYM-94)
- Going from Pro back to Free: every photo is kept. The comparison is locked again and comes back by itself when the user pays for Pro again. (from GYM-94)
- Private tag at the top of the Progress check card: a label only, not a button. It shows while the Post this comparison to friends switch is off. (from the mockup)
- Post this comparison to friends: a switch, off for every user until they turn it on. While off, the line under it reads "Off: your photos stay just for you" and no friend can see any photo or comparison. The choice is saved and is still there after closing and reopening the app. What turning it on shows to friends, and how it ties to the Progress photos switch on Profile, waits on the first two questions below. (from GYM-12 and the mockup)
- See all my photos: opens a list of every progress photo, newest first, each with its date and the body weight saved with it. Only the owner can open it. A back button returns to Progress photos. There is no mockup board for this list yet, so it needs a design before it is built. (from GYM-87 and GYM-12; "newest first, only you can see them" is also the mockup message)
- All photos list, delete: every photo in the list can be deleted, not only today's. A deleted photo is gone from the list and from storage. (from GYM-12)
- All photos list and Profile: the photos shown under Progress photos on Profile are the same photos as in this list. A photo added on Profile shows here, and a photo removed on Profile is gone here too. (from GYM-66 and GYM-12)
- Delete today's photo: removes today's photo for the selected pose from the screen and from storage, with no "are you sure" step. The Today frame goes back to empty, the What changed card for that pose goes away, and a short line says "Today's photo deleted." (from GYM-87 and GYM-12; the message and the missing confirm step are from the mockup)

## Function review (each is checked before release, and tested 10 times)
- Each of the four pose buttons, Flexed included, switches the outline, both photos, both dates and the What changed card to that pose, and only one button is selected at a time.
- Take today's photo saves under the selected pose with today's date and the latest body weight, from the camera, the photo library and the computer file picker, and the photo is still there after a restart.
- On Pro, the What changed card shows the right number of days and the right two body weights, and always shows the estimate line.
- On Free, the locked card shows in place of the What changed card, its Go Pro button opens the Go Pro screen, and the Post this comparison to friends switch is not shown.
- On Free, taking a photo, seeing all photos and deleting a photo all still work.
- Pro to Free and back to Pro: no photo is lost and the comparison returns without taking the photos again.
- Post this comparison to friends is off for a new user, stays as set after a restart, and while it is off a friend's account can see no photo and no comparison.
- See all my photos lists every photo newest first with the right date and body weight, and another signed-in user cannot open it.
- A photo deleted from the all photos list, from Profile, or with Delete today's photo is gone from this screen, from the list, from Profile and from storage.
- Delete today's photo removes only today's photo in the selected pose and leaves every other photo in place.
