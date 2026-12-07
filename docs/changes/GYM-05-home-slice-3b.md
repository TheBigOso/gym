# GYM-05.3B (third slice, part B) and parts of GYM-111, GYM-121, GYM-199, GYM-93: banner ad, Last session, Pro ends card, Unfinished workout card

**Ticket:** GYM-05 Home endless scroll, built in slices · **Skill lane:** `skill:expo-app` · **Branch / PR:** `gym-05-home-cards`
**Date:** 2026-12-07

## What changed
This finishes the wire diagram's Home.
- **Banner ad** under the muscle group tiles: a box labelled "Ad", Free plan only. A brand new person's first day has none, and Pro never sees it. "Remove ads" opens the Go Pro page. The ad itself comes from the ad service (GYM-42), so a stand-in box shows its place.
- **Last session** after Recent workouts. Pro: the last workout day's sets, the weight moved and the change from last time ("7 sets, 2,240 kg moved", "+590 kg from last time"), with See stats. Free: a locked card with no numbers and a Go Pro button that opens the Go Pro page. A new person with no history sees nothing there.
- **Pro ends card** at the very bottom, only in the last 14 days of a cancelled Pro: "Pro ends on 16 December. 9 days left." with Keep Pro. It never covers or pushes anything. Keep Pro does not open the Go Pro page; it will open the app store or web billing, which is not connected yet, so a line says so.
- **Unfinished workout card** replaces the Today card's body when an earlier day's workout was left unfinished: Resume workout opens Workout, Finish it now brings back "Build today's workout". The goal tag and Change stay.

## Why
Wire diagram, Home: sections "Banner ad", "Last session", "Pro ends card" and "Unfinished workout from an earlier day".

## Screenshots
| | Phone (390 px) | Tablet (1024 px) | Desktop (1440 px) |
|---|---|---|---|
| Free: banner and locked Last session | ![](media/GYM-05-cards/free-bottom-phone.png) | ![](media/GYM-05-cards/free-bottom-tablet.png) | ![](media/GYM-05-cards/free-bottom-desktop.png) |
| Pro: Last session and Pro ends | ![](media/GYM-05-cards/pro-ends-phone.png) | ![](media/GYM-05-cards/pro-ends-tablet.png) | ![](media/GYM-05-cards/pro-ends-desktop.png) |
| Unfinished workout | ![](media/GYM-05-cards/unfinished-phone.png) | ![](media/GYM-05-cards/unfinished-tablet.png) | ![](media/GYM-05-cards/unfinished-desktop.png) |

## Recording
[media/GYM-05-cards/cards-phone.webm](media/GYM-05-cards/cards-phone.webm): on a phone, Finish it now on the Unfinished card, then a Pro with 9 days left and Keep Pro.

## How it was checked
- `scripts/check-home.py` at phone, narrow phone (360), tablet and computer, 3 runs each: 442 checks at each size, 0 failed. New in this part: banner for Free only, none for Pro or on the first day, Remove ads, the locked card has no numbers, its Go Pro, Pro numbers and change, See stats, nothing for a new person, the Pro ends text and date, "1 day left", Keep Pro stays on Home, the Unfinished card and both its buttons, no sideways scroll.
- `scripts/check-shell.py` (the app frame) at phone, tablet and computer: 400, 394 and 320 checks, 0 failed.
- Lint and the type check are clean.
- Separate validation: see `docs/validation/GYM-05-home-slice-3b.md`.

## Stand-ins and things to know
- A test sets the cards in the address: `?unfinished=1`, `?proEnds=9` (Pro with 9 days left, 1 to 14), `?noAds=1`, `?plan=pro`. A reload resets them. The real sources are GYM-93 (unfinished), GYM-199 and GYM-117 (Pro end date), GYM-111 (first day).
- Last session works from the stand-in history. Weight moved is sets times reps times kilograms; bodyweight exercises count as 0.
- The wire diagram has not decided what the Last session place shows for a new person, so it shows nothing for now.
- The Pro ends date is worked out from today, with the month name in English and the day first ("16 December"), as in the wire diagram.
- Finish it now just ends the old workout; saving its checked sets is GYM-92.
- Found by the separate validation (PASS). Fixed: the Keep Pro note is now announced by a screen reader, and `?proEnds` only takes whole numbers. Still open, all low: with the "workout in progress" question open, the taller Next bar covers the Pro ends card until the question is answered; after Finish it now by keyboard, focus drops to the page; the first-day banner rule works only through `?noAds=1` (it comes with the server); the whole Pro ends sentence is a level 1 heading like every heading in the app.
