# GYM-98, screen 8 Social

Part of ticket GYM-98 in frontend-tickets.md. Each line says what one control does, and where that came from: a ticket, or the mockup. Written on 2026-12-04 from the ticket check. Lines that say a point is under QUESTIONS are waiting on Ryan; see docs/reviews/open-questions-2026-12-04.md, and do not build that point until it is answered.

## Build
- Activity (jump link, phone only): scrolls the Social page down to the Friends' activity list. It is highlighted when the page opens. Tablet and desktop do not show it, because both sections are already in view there. (from the mockup)
- Challenges (jump link, phone only): scrolls the Social page down to the challenge card. Tablet and desktop do not show it. (from the mockup)
- Create a challenge: after a challenge is made, a short message shows under the button saying it was created and to invite friends, for example "Challenge created: most weight moved this week. Invite friends to join it." The button is never silent. (from the mockup)
- Create a challenge, where the new one shows: the new challenge appears as a card in the Challenges part of Social, above the Create a challenge button, in the same shape as the card on the mockup: its name, a Live tag, the end date, how far you are behind the leader, and the ranked list with a bar and a total for each person. The person who made it is in the list from the start. (from the mockup)
- Create a challenge, inviting: the person who makes a challenge can invite friends to it. Only friends can be invited. (from GYM-21)
- Create a challenge on the Leaderboard page: does exactly the same as the one on Social, and the new challenge shows in the same place on Social. (from GYM-87)
- Challenge card when it ends: the Live tag goes away, the card names the winner, and the winner gets a badge on their profile. (from GYM-21)
- Joining a challenge: an invited friend must choose to join before they show in the standings. Nobody is added to a challenge without choosing it. Once joined, their total updates live on the card. (from GYM-21)
- From your contacts, in a web browser: the button is hidden in any web browser, on desktop and on a phone or tablet browser. Copy an invite link stays and is the way to add friends there. The button shows only in the iPhone, iPad and Android apps, where it opens screen 8a. (from GYM-22)
- From your contacts, after Allow contacts: the phone's own permission prompt shows, then the user is back on Social and contacts who already use the app are listed in the Find friends card under "People you may know", each with a button to send a friend request. Not now goes back to Social with nothing turned on and does not ask again in that session. (from GYM-20)
- People you may know, contacts not on the app: each one has an Invite button that opens the phone's share sheet with the invite link. (from GYM-20)
- From Facebook: opens a "Find friends from Facebook" consent screen laid out like screen 8a, with the three lines of text given in GYM-20 and two same-size buttons, Connect Facebook and Not now. Nothing is read from Facebook before Connect Facebook is pressed. (from GYM-20)
- Connect Facebook: Facebook's own permission prompt shows, then the user is back on Social and their Facebook friends who use the app are listed in the Find friends card under "People you may know", each with a button to send a friend request. Nobody is added by itself. If Facebook returns no friends, a short message says so and points to Copy an invite link. (from GYM-20)
- Not now (Facebook consent): goes back to Social with Facebook not connected, and does not ask again in that session. (from GYM-20)
- Friend search box: the user types a profile name, an exact name#tag, a name or an email, and matching people are listed by profile name and tag, never by real name. Each result has a button to send a friend request. People who turned off "Let people find me by phone or email" are not found by email. (from GYM-20)
- Send friend request: sends the request and the button changes to show it was sent. The two people are friends only after the other person accepts. (from GYM-20)
- Friend requests (incoming): requests from other people are listed with an Accept button. Accepting makes the two people friends and tells the sender. A notification is sent for a new request and for an accepted one, and each can be switched off. (from GYM-20)
- First friend added: the first time a user adds a friend or accepts a request, the "Share with friends" consent screen shows with the text given in GYM-20 and two same-size buttons. Choose what to share opens the What friends can see switches. Keep everything private closes the screen and leaves every switch off. (from GYM-20)
- Friends list: lists the user's friends by profile name and tag. Each friend has Remove and Block. Either one cuts off what that person can see straight away. (from GYM-20)
- Friend's profile page: opening a friend from the friends list shows only what that friend turned on. Anything turned off shows the word Private. (from GYM-20)
- Shared workout post in Friends' activity: when a friend shares a workout, routine or rep scheme it shows as a post with who shared it, the exercises, sets and reps, how many people saved it, a kudos button and a "Save to my workouts" button. The friend's weights and stats are left out unless they chose to include them. (from GYM-25)
- Save to my workouts: saves a copy the user can edit, says it was saved, and the copy shows with the user's saved workouts inside Pick exercises. Changing the copy never changes the friend's original. (from GYM-25)

## Function review (each is checked before release, and tested 10 times)
- Activity and Challenges each scroll to the right section on a small phone and a large phone, and are not shown on tablet or desktop.
- Create a challenge gives a clear message every time, on Social and on the Leaderboard page, and never makes two challenges from one tap.
- A new challenge shows on Social for the person who made it and, after they join, for each invited friend.
- Challenge totals match the logged sets for its dates, and held or flagged sets do not count.
- A friend who was invited but has not joined is not in the standings.
- When a challenge ends, the winner named is the person with the top total, and the badge shows on their profile.
- From your contacts is hidden in Chrome and Edge on desktop and in phone and tablet browsers, and shown in the iPhone, iPad and Android apps.
- Allow contacts asks for the phone permission only after the button is pressed. Not now leaves everything off.
- The Facebook consent screen fits on one phone screen without scrolling, uses the exact text, and has two same-size buttons.
- Connect Facebook lists only Facebook friends who use the app. Not now leaves Facebook not connected.
- Friend search finds a person by profile name, by exact name#tag, by name and by email, and never shows a real name the person did not choose to show.
- A person who turned off being found is not found by email or by contacts.
- A friend request can be sent, shows as sent, arrives for the other person, and can be accepted. Both people then see each other as friends.
- The Share with friends screen shows once, the first time a friend is added, and Keep everything private leaves every switch off.
- Remove and Block each stop the other person seeing anything straight away.
- A friend's profile page shows only the switched-on parts and Private for the rest.
- A shared workout post shows no weights or stats unless the friend chose to include them.
- Save to my workouts makes a copy that shows inside Pick exercises, and editing it leaves the original alone.
- Every item above works on phone, tablet and web, apart from contacts, which is apps only.
