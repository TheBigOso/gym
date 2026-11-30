# GYM-38 (design) and screen sizes: Workout settings, weekly focus switch, tablet and desktop mockups

**Ticket:** GYM-38 (design tasks GYM-38.1 and GYM-38.2) · **Skill lane:** `skill:design` · **Date:** 2026-11-29
**Mockups:** https://claude.ai/artifact/Ch5f4PkAY4xZsDX1di8zpT (pages: Phone 390, Tablet 1024, Desktop 1440) · **Storyboard:** https://claude.ai/artifact/Twsrp2JE8y8xZVzdYgzkHC

## What changed
- The sign-in flow no longer asks "What is your workout style routine?". After sign-in (and picking a name#tag) you go straight to Home.
- A new **Workout settings** screen (Profile → Workout settings, and ☰ → Workout settings) asks **"What are you looking for?"** (Strength, Endurance, HIIT, One-rep max, Muscle size), then a style (push-pull-legs, upper/lower, full body, bro split, pyramid 10-8-6-4-2, reverse pyramid, 5x5, straight sets, drop sets, supersets).
- A new **Workout tab** screen with a **This week's focus** switch at the top; changing it updates today's plan and rep targets in the mockup.
- The bottom tab bar's Workout tab now opens the Workout tab screen on every screen.
- Every screen now exists at three sizes: phone (390 px), tablet (1024 px, two columns, bottom tab bar) and desktop (1440 px, left sidebar, two or three columns).

## Before → after
| Screen | Before | After |
|---|---|---|
| Sign in → next step | Sign in → "Pick your routine" (3 choices) | Sign in → Home; no workout question |
| Routine screen | Step 2 of sign-in: Push-pull, Pyramid, Reverse pyramid | Workout settings in Profile and ☰: 5 goals + 10 styles |
| Workout tab | Opened the Exercise page | Opens the Workout tab: This week's focus, today's plan, Start workout |
| ☰ menu / Profile | "Workout routine" (Pyramid) | "Workout settings" (Muscle size · Push-pull-legs) |
| Screen sizes | Phone only (11 screens) | Phone, tablet and desktop (12 screens × 3 = 36 artboards) |

## Screenshots
Screenshot images could not be generated in this session (the mockups only render inside the design canvas). Before Ryan's review, capture the before/after/diff images at 390, 1024 and 1440 px from the canvas (Share › Export, or the GYM-28 screenshot tooling once it's built) and save them under `docs/changes/media/GYM-38/`.

## How it was checked
- Tag balance checked on all 36 mockup files; all links between screens point to the same size's screens.
- Tickets, Dispatch prompts and the issue script were dry-run: 38 tickets, 191 tasks, one prompt per ticket.

## Files touched
- `frontend-tickets.md` (new GYM-38; GYM-03, GYM-01, GYM-02, GYM-09, GYM-32 updated; old routine ticket GYM-04 merged into GYM-38), `CLAUDE.md`, `docs/project-report.md` (was README.md), `docs/decisions.md`, `dispatch-prompts.md`, this file.
- Mockups canvas: `Routine.dc.html` (now Workout settings), new `Workout.dc.html`, all phone screens' tab bars, 24 new tablet and desktop artboards, `canvas.json` (three pages).
- Storyboard: step 1 and 2 boxes, menu, tab bar note, ticket table (GYM-38 added, GYM-04 row removed, GYM-32 renumbered to step 5).

## Not done / follow-ups
- Screenshot images (see above).
- The build tasks GYM-38.3 to GYM-38.6 run after Ryan signs off GYM-32.

## How to undo
Revert this commit. On the canvas, earlier versions are available from its version history.
