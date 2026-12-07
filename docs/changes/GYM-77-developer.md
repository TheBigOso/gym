# GYM-77: Developer panel (screen 12)

**Ticket:** GYM-77 (Developer panel is step 12), with GYM-43, GYM-184 and GYM-185 · **Skill lane:** `skill:expo-app` · **Branch:** wave1-developer (wave 1, stream 11)
**Date:** 2026-12-07

## What changed
Screen 12 is no longer a placeholder. A developer can talk to Claude and get a drafted ticket, approve it or move it into the Add a ticket form, create tickets with a kind and an attached screen, see recent tickets at once, and (as owner) give and remove developer status. A small set of stand-in switches lets a developer try the app as Pro, with a workout in progress, on a first day with no ads, with an unfinished earlier workout, or as a developer who is not the owner.

## Why
GYM-77 functions 1 to 9 in a test build, GYM-184 (Edit first fills "What should happen?") and GYM-185 (other developers see names only).

## Every control (wire diagram screen 12)
| Control | What it does now |
|---|---|
| Back to Home | The frame's own back button, unchanged: goes to Home. |
| Who can see this panel | Intro line. The frame already sends anyone without developer status to Home, also by address; the screen draws nothing for them as a second guard. |
| Chat with Claude | Your message, then a stand-in draft with title, layer and what it changes. Nothing is created until Approve. |
| Approve | Creates the next GYM number at the top of Recent tickets; the two buttons become "Created GYM-208." It cannot be pressed twice. |
| Edit first | Title goes into Title, the description into "What should happen?", the page scrolls to the form and the cursor lands in Title. The buttons become "Moved to Add a ticket. Change it there and press Create ticket." |
| Message Claude, Send message | Enter or Send sends and clears the box. An empty box or only spaces sends nothing. |
| Title, What should happen? | Title cannot be empty ("Give the ticket a title first."); the description box takes line breaks. |
| Bug, Change, New idea | One kind at a time (radio buttons, Space works). Starts on Bug. |
| Attach the screen I was on | Switch, on at start. Its line names the screen the developer came from (for example "6 Stats"). Off: "No screen attached." |
| Create ticket | Creates the next GYM number, confirms it, clears the form. |
| Recent tickets | Newest first, number, title and status. New tickets appear at the top at once. Rows open nothing. |
| Developer list, Remove | Owner and developers with tickets sent. Owner sees Remove on every row but their own; removing is at once and the person goes back into the friend list. |
| Give developer status to a friend, friend names | Owner only. Opens and closes the friend list; one tap gives status. With nobody left: "Every friend already has developer status." |
| Navigation (bar, rail, side menu, resume bar) | The frame's own, unchanged. |

## Stand-ins
- `src/developer/stand-in.ts`: recent tickets GYM-207 to GYM-205, next number GYM-208, owner TheBigOso#7777, developers Jordan#3141 and Alex#5150, friends Sam#0088, Priya#2210, Marco#0519.
- `src/developer/draft.ts`: the "Claude" draft is made in the app from the message (first sentence as title, a keyword guess at the layer, the message as description). No Claude or GitHub call and no key in the app.
- Owner or not: `ownerView` in `src/developer/store.ts`, true by default; `?owner=0` or the switch shows the non-owner view.
- The screenshot is not taken; only the screen name is recorded with the ticket.
- Everything resets on reload. The server (GYM-43.1, GYM-43.3) replaces it and enforces who may give and remove status.

## Not in this stream
- Real ticket creation in GitHub and `frontend-tickets.md`, the Claude relay, server-side developer status (GYM-43.1, GYM-43.3, GYM-77.1).
- Production checks for every function (GYM-77 acceptance).

## How it was tested
- `npx tsc --noEmit` and `npx eslint . --max-warnings 0`: clean.
- `scripts/check-developer.py` (new, 94 checks per size, 1 rep): phone 94/0 failed, tablet 94/0, desktop 94/0. It covers access (non developer sent Home, also by address), the back button, the menu line, every chat, form, list and switch control, Space on switches and kinds, leaving and coming back, the owner and non-owner views, the stand-in switches reaching Home and the Workout button, 44 px targets, accessible names and no sideways scroll.
- `scripts/check-home.py phone 1`: 177 checks, 0 failed.
- `scripts/check-shell.py phone 1`: 400 checks, 0 failed.
- Known limitation: on a computer the side menu line replaces the history, so "Attach the screen I was on" cannot tell where the developer came from and names the panel itself. Phone and tablet (through the Menu) name the right screen. Fixing it needs a shared "last screen" record in the shell (see the report).

## Screenshots
| Phone (390 px) | Tablet (1024 px) | Desktop (1440 px) |
|---|---|---|
| ![](media/GYM-77-developer/after-phone.png) | ![](media/GYM-77-developer/after-tablet.png) | ![](media/GYM-77-developer/after-desktop.png) |
| ![](media/GYM-77-developer/after-phone-long.png) | ![](media/GYM-77-developer/after-tablet-long.png) | ![](media/GYM-77-developer/after-desktop-long.png) |

The second row is the whole page after sending two messages and approving one. New screen, so there is no before or diff.

## Recording
[media/GYM-77-developer/demo.mp4](media/GYM-77-developer/demo.mp4): phone, Menu to Developer panel, send and approve a draft, Edit first, create the edited ticket, give and remove developer status, Pro switch, back to Home.

## Files touched
- `gymbro/src/app/developer.tsx`: draws the new screen.
- `gymbro/src/developer/`: `developer-screen.tsx`, `talk-to-claude.tsx`, `add-ticket.tsx`, `lists.tsx`, `stand-in-switches.tsx`, `parts.tsx`, `came-from.ts`, `draft.ts`, `store.ts`, `stand-in.ts` (all new).
- `gymbro/scripts/check-developer.py`: new browser check.

## Open questions for Ryan
- Edit first when the form already has typed text: it replaces it (GYM-184 open point).
- Edit first does not set the kind, and the layer is not carried into the form (GYM-184 open point).
- The helper line "Friends you add can open this panel..." shows to the owner only (GYM-185 open point).
- Kind starts on Bug, and the attach switch starts on. Neither is written down.
- The stand-in switches are not on the mockup; they help testing before the server exists. Keep, move or drop?

## Undo
Revert the commit; `src/app/developer.tsx` goes back to `<Placeholder screen="developer" />`.
