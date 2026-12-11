# a08-design: openGym visual and interaction design compared with gymbro

Agent: a08-design (analyst). Date: 2026-12-11. Sources: opengym.ch pages fetched with WebFetch, the App Store listing, and Ryan's screenshot at gym/docs/research/media/opengym-week-calendar.png. The live demo (https://opengym.ch/demo/) is a script app; WebFetch only returned its page settings, so screen details below come from the screenshot, the brand page and the docs.

## 1. What I found about openGym

### Brand and look (https://opengym.ch/brand)
- Colours: openGym green #A3E635 (buttons, highlights, records, the word "Gym"), Ink #0C0E12 (backgrounds and text on green), Light #EEF1F6 (text on dark), Surface #1B1F26 (panels on ink), Muted #8B919C (captions), Green on light #4D7C0F.
- Proportion rule: about 70 percent ink, 20 percent light and grey, 10 percent green. Green is "a signal": only buttons, active states, records.
- Text on green is dark Ink, never white ("White on openGym green is 1.5:1"). All text pairs meet WCAG 2.2 AA.
- Dark is the default, "dark mode first". Users can pick 8 accent colours or their own; light theme exists (https://opengym.ch/ and docs).
- Type: the phone's own system font (SF Pro, Roboto). Tabular figures for weights, reps and timers. Sentence case, left aligned, at most one centred element per screen. Display 34 to 48 pt bold, heading 22 to 28 pt bold, body 15 to 17 pt.
- Principles: "Honest" (no dark patterns), "Strong" (heavy shapes, one loud colour, big numbers), "Calm" (dark surfaces, plenty of space, nothing moves without a reason).
- Voice: short, plain, encouraging, no shaming for missed workouts, no em dashes.
- Icons are hand-drawn, not emoji, so they look the same on every phone (https://opengym.ch/docs.html).

### Home screen (screenshot, plus https://opengym.ch/docs.html)
- Header: big bold "openGym" wordmark, today's date under it ("Wednesday 28 October"), a round gear button top right.
- One large rounded card holds both the week and today:
  - "This week" centred, small left and right arrows.
  - Seven columns Mo to Su: day letters in muted grey, date numbers in white, today as a filled green circle with dark number, a small green dot under each trained day. Future days plain.
  - A muted line "2 of 3 left this week".
  - Nested inside the same card, a slightly lighter row: green square icon, small label "Today", bold workout name "Pull Day", a tiny front and back body figure with the worked muscles tinted green, and a small green "Start" pill on the right.
  - Under it a quiet link with a swap icon: "Choose a different workout".
- Below: a separate "Recovery" card with a green icon, the line "Your back hasn't had any work in 7 days" and a dismiss X.
- Docs add: each weekday has its own routine; on rest days the Home row names the next training day and its routine; week totals follow a Monday or Sunday start; body weight with trend and goal distance also sits on Home.

### Other screens (https://opengym.ch/docs.html, App Store listing https://apps.apple.com/app/id6822275400)
- Every routine on the Plan page and today's session show the same small front and back body figure. App Store reviewer: "particularly obsessed with the map of the body parts", helpful as a visual learner.
- Muscle map in Stats reads one body diagram three ways: Balance (volume, names untrained muscles), Fatigue (what is still recovering), Strength (time since trained plus estimated 1RM).
- Yearly GitHub-style activity heatmap shaded by training time; body-weight chart with goal line coloured by direction.
- Workout list view: pinned header (name, clock, set counter, discard, finish); prefilled weights; RIR or RPE cells tinted by closeness to failure; plate split text.
- Settings pages slide in from the right; left-edge swipe goes back on iPhone.
- Release notes: "tidier Home screen, Stats split into four sections, calmer menus".
- App is free, no ads, no account; 5.0 from 47 ratings, praise is for ease of use.

## 2. Comparison with gymbro (design area)

gymbro facts used: gymbro/src/constants/theme.ts, gymbro/src/home/*.tsx, gymbro/src/app/(main)/(home)/index.tsx, CLAUDE.md "Look", docs/decisions.md.

### What openGym has that gymbro lacks
- A week-at-a-glance card on Home (GYM-272 now covers the strip).
- A compact one-line "Today" row with a named workout, muscle figure and small Start button. gymbro's Today card (home/today-card.tsx) is a tall block: orange goal tag plus Change link, a heading, a full sentence, then full-width buttons. Before anything is picked it only says "Build today's workout. Pick your muscle groups below".
- "Choose a different workout": a one-tap way to see other workouts. That is exactly Ryan's number one goal (ideas when bored). gymbro's saved workouts sit inside Pick exercises (GYM-81.4) and are reached from the menu, not from the Today card.
- A small body figure on every workout and routine showing muscles worked. gymbro has per-group pictures on tiles (GYM-236) but nothing on a workout or saved workout.
- A plain-words recovery nudge ("Your back hasn't had any work in 7 days"). gymbro has the same idea per exercise only (GYM-143 "Not done in N days" on Favorites); the full heat map is IDEA-03, waiting for approval.
- Tabular numbers. gymbro sets no fontVariant anywhere, so digits change width in stats and timers.
- A strict colour budget. gymbro's Today card uses orange in four places at once (goal tag, card border #6B3A12, primary button, message text #FFA35C).
- Theme discipline in code: gymbro has about 55 hard-coded hex colours in .tsx files outside constants/theme.ts.
- A date line under the title, so Home always says what day it is.

### What openGym does better in flow
- The first screen answers three questions with no scrolling: what did I do this week, what do I do today, what have I neglected. gymbro's phone Home leads with search, the Today card, then the "Muscle groups" title, two helper lines and nine tiles; history (Recent workouts, Last session) is far down, and Last session is locked on Free (GYM-121).
- Start is one tap from Home because today's workout already exists. In gymbro you select tiles, press Next, pick exercises, then start.
- Alternatives are one quiet link away, not a separate menu path.

### What gymbro does better
- The animations: 3D Studio clay with muscle highlights beats openGym's licensed 2D demos (openGym caps them at 180 px on the web).
- Everyday muscle group tiles with pictures (GYM-236) are a faster way to browse by body part than openGym's library filters.
- Responsive layout planned and built for phone, tablet (two columns, Today card on the right) and computer (theme breakpoints 600 and 1024).
- 44 px touch targets set as a token (GYM-22); clear token file for spacing, radius and type.
- Condensed display font (Barlow Condensed) gives a stronger gym feel than a system font.

### Drift to flag to Steve (not openGym, found while comparing)
- CLAUDE.md "Look" says background #0A0A0A, Space Grotesk headings, Inter body, white lettering on orange. The built theme is #000000, Barlow and Barlow Condensed (added in PR 822, docs/changes/GYM-02-lint-and-fonts.md), and black text on orange (onAccent #000000). Black on #FF7A1A is the readable choice (white on that orange is roughly 2.6 to 1 and fails AA; openGym made the same call with dark text on green). CLAUDE.md should be updated to match what Ryan saw and approved, or Ryan asked.
- docs/decisions.md 2026-12-04 says "no weekly row of days" on Home (GYM-81), and GYM-81.5 tests for its absence. GYM-272 (2026-12-11) reverses that. Newest wins, but Steve should log the change and amend GYM-81.5 so its check does not fail the new strip.

## 3. Ideas

Each is judged against Ryan's goal: near-free to run, number one ideas when bored, number two tracking over time. All of these are app-side design changes using data gymbro already stores; none adds a server cost.

| # | Idea | Value | Build cost | Run cost | Status |
|---|---|---|---|---|---|
| D1 | "This week" hero card: put the GYM-272 strip and a compact Today row in one card at the top of Home, as openGym does. Today row: label "Today", workout name (or the picked groups), small muscle figure, small orange Start pill. Goal tag moves into the row as small text. | High | Low | None | Partly COVERED by GYM-272 and GYM-98/118 (card exists); the merged layout is NEW, add to GYM-272 design |
| D2 | "Choose a different workout" quiet link under the Today row, opening a scrollable list of saved workouts plus suggested ones, each with its muscle figure. Directly serves goal one. | High | Low | None | NEW (reuses GYM-81.4 saved workouts list and GYM-125 load flow) |
| D3 | Small front and back muscle figure on every workout card (Today row, saved workouts, Recent workouts, coach suggestions). Build it by layering the existing GYM-236 group SVGs: static image, no 3D, no download. | High | Low | None | NEW (extends GYM-236) |
| D4 | Recovery nudge card on Home, per muscle group: "Your back hasn't had any work in 7 days", with an X to dismiss and a tap that opens Pick exercises with Back selected. A cheap, plain-words version of IDEA-03 using one query like GYM-143. Gives an idea when bored and shows tracking. | High | Low | None | NEW (cheaper alternative to IDEA-03; same data as GYM-143) |
| D5 | GYM-272 details from the screenshot: today as a filled orange circle with black number; a small orange dot under trained days; future days in muted grey; day letters muted; "This week" centred with small arrows; on a rest day the line names the next planned day if any. | Medium | Low | None | COVERED by GYM-272 (comment) |
| D6 | Tabular numbers token: add fontVariant tabular-nums to every style that shows weights, reps, dates, timers and stats, so the week strip and stats do not jiggle. | Medium | Low | None | NEW |
| D7 | Colour budget: orange only for the one main action per card, selection and records (openGym's 70/20/10 rule). On the Today card, drop the orange border and orange message background; keep one orange button. Move the 55 hard-coded hex values into theme.ts. | Low to medium | Low | None | NEW |
| D8 | Date line under the Home title ("Friday 11 December") and a short header, freeing space so the week card sits above the fold on a 390 px phone. | Low | Low | None | NEW |
| D9 | Lists show the still picture (GYM-237) and only animate the exercise you open, or while it is on screen and the phone allows motion ("nothing moves without a reason"). Saves CDN bandwidth, which matters for near-free running, and battery. | Medium | Low | Lowers it | Partly COVERED by GYM-237 and GYM-06.3; the "still in lists" rule is NEW |
| D10 | Yearly activity heatmap in Stats (squares shaded by time or weight moved). Cheap long-range view of history, one query. | High for goal two | Low | None | NEW (only IDEA-03 recovery heat map exists) |
| D11 | Light theme and user-picked accent colours. | Low | Medium (doubles screenshot and validation work) | None | NEW, recommend not doing now |
| D12 | Docs fix: update CLAUDE.md "Look" to the built theme (Barlow, #000000, black text on orange) and log the reversal of "no weekly row of days" against GYM-272. | Low (keeps builders from rebuilding the wrong thing) | Low | None | NEW (docs only) |

Suggested order for Ryan's goal: D1, D2, D3, D4 (together they make Home a "what did I do, what's next, what else could I do" screen), then D10 and D9, then the small polish D5 to D8. Skip D11.
