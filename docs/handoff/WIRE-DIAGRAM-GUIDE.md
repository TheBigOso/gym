# gymbro wire diagram guide

Written 2026-12-09 for the next AI (and for Ryan). It explains what the wire diagram is, where it lives, how to read it, and gives a map of every screen.

## What it is

The wire diagram is the approved plan of the whole app: every screen, every button and control on it, what each one does, where it leads, and which ticket builds it. Ryan approved it on 2026-12-05 (ticket GYM-100), and building started from it. When a screen and the diagram disagree, check the tickets: the newest ticket wins, then fix the diagram.

## Where it lives

In the repo (on Ryan's PC: `C:\Users\ryanr\OneDrive\Documents\gym`):

- `design-source/wire-diagram/index.html`: the viewer. Open it in a browser. It reads `data.json` from the same folder, so open it through a small local web server (for example `python -m http.server` in that folder) if the browser blocks local file loading.
- `design-source/wire-diagram/data.json`: the data. This is the source of truth. Edit this file, never the picture.
- `frontend-tickets.md` (repo root): the full text of every ticket the diagram points at.
- `gymbro/scripts/check-joining.py` and the other `check-*.py` scripts: checks that the built app matches the diagram's links.

## How to read the viewer

- Each box is one screen, with its number and name. Screens sit left to right in the order a person meets them.
- Inside a box, controls are grouped into sections (Top bar, cards, bottom bar and so on).
- Orange tags are ticket numbers. Click a tag to read the ticket. Click a control to see what it does. Click a screen name to see where it leads (lines light up).
- The search box finds a feature or ticket. The filter chips narrow by status and plan.

## How data.json is built

A list of 226 entries, each with a `type`:

- `meta` (1): a stamp saying how fresh the ticket copy is (`tickets as of 2026-12-06, GYM-02 rewritten`). Tickets after that date (GYM-199 and up, through GYM-255) are in `frontend-tickets.md` but may not be in the diagram yet.
- `screen` (18): `number`, `title`, `board` (the mockup board name), `purpose`, and `sections`. Each section has a `name` and a list of `controls`.
- `ticket` (207): `id`, `title`, `body` (a copy of the ticket text for the viewer).

Each control (689 in all) has:

| Field | Meaning | Values in use |
|---|---|---|
| `label` | The words on the control | free text |
| `kind` | What sort of control | button (234), link (204), text (62), input (52), card (46), list (35), switch (25), sheet (19), tile (8), notice (2), message (2) |
| `does` | What happens when used, in plain words | free text |
| `goes_to` | The screen it opens (its title or its mockup board name, for example `Paywall` is Go Pro and `AdVideo` is the Free plan ad), or null if it stays put | a title or board name |
| `tickets` | Ticket ids that build it | GYM numbers |
| `answers` | Which of Ryan's 2026-12-05 answers (Q numbers) decided it | Q numbers |
| `status` | Ticket coverage | covered (604), partly (85) |
| `plan` | Who gets it | both (533), pro (111), free (45) |
| `state` | Whether it is on the mockup | on_mockup (565), to_add (104), to_remove (12), later (8) |

## Rules for changing it

1. Every control must carry at least one ticket. No ticket, no control: write the ticket in `frontend-tickets.md` first.
2. `goes_to` must be the exact title or board name of a screen in the file.
3. Ryan's decisions in tickets win over older text. Do not reopen a decision without asking him.
4. Plain words only. Never the section symbol, never em or en dashes.
5. After a change, open the viewer and confirm the counts at the top show 0 controls without a ticket and 0 pointing at a missing ticket.

## The frame around every screen

- Phone: a three-bar menu at the top and a bottom bar (Home, Social, Workout, Leaderboard, AI coach). Tablet: a rail. Desktop: a sidebar.
- A sheet covers everything behind it (GYM-130). Consent is a full screen on a phone and a pop-up on larger sizes (GYM-163). Sign in and the ad have no frame.
- While a workout is in progress, a Resume bar shows above the bottom bar on every screen but Home (GYM-48, GYM-92).

## Map of the 18 screens

### 1 Sign in

The first screen: a person signs in or makes an account with Apple, Google, Facebook, or an email and password.

- Mockup board: `Main`. Controls: 26.
- Sections: App name and tagline (1); Apple, Google and Facebook buttons (3); Email and password (8); Messages on the screen (8); Steps after the screen (3); Test only box (3).
- Leads to: AdVideo (5), Home (3).
- Main tickets: GYM-97, GYM-03, GYM-111, GYM-74, GYM-101, GYM-109, GYM-110, GYM-102.

### 2 Free plan ad

On the Free plan, one short video ad plays right after sign in, once a day, and then Home opens by itself.

- Mockup board: `AdVideo`. Controls: 19.
- Sections: When this screen shows (6); Ad and countdown (5); Ways off the ad (4); Why am I seeing this? (1); End of countdown view (mockup only) (3).
- Leads to: Home (9), Paywall (2).
- Main tickets: GYM-82, GYM-74, GYM-98, GYM-97, GYM-75, GYM-93, GYM-42, GYM-111.

### 2a Go Pro

Shows Free and Pro side by side, lets a Free user pick Yearly or Monthly and pay, and shows a Pro user their plan.

- Mockup board: `Paywall`. Controls: 26.
- Sections: Top bar (2); Free card (2); Pro card and subscription choice (7); What a Pro user sees on this page (5); What a locked screen looks like on Free (2); Navigation (8).
- Leads to: Home (4), Menu (2), Paywall (1), Profile (1), Main (1), Player (1).
- Main tickets: GYM-94, GYM-98, GYM-75, GYM-95, GYM-42, GYM-117, GYM-74, GYM-116.

### 3 Home

The first screen after sign in, where the user starts or resumes today's workout, selects muscle groups, and reaches favorites, recent workouts and the last session.

- Mockup board: `Home`. Controls: 55.
- Sections: Search and focus (5); Today card (11); Muscle groups (8); Banner ad (2); Favorites (2); Recent workouts (4); Last session (3); Navigation (20).
- Leads to: Player (8), Group (7), Profile (4), Paywall (3), Stats (3), Routine (2), Menu (2), Home (2), Social (2), Board (1), Coach (1), Dev (1), Main (1).
- Main tickets: GYM-95, GYM-92, GYM-98, GYM-94, GYM-02, GYM-81, GYM-86, GYM-67.

### 4 Pick exercises

Pick today's muscle groups and exercises, or load a saved workout, then set every set's weight and reps on Your workout and start.

- Mockup board: `Group`. Controls: 63.
- Sections: Top of the muscle groups step (2); Saved workouts (6); Pick muscle groups (5); Exercise list (16); Your workout (13); Standard sets and reps panel (9); Navigation (12).
- Leads to: Player (3), Paywall (2), Menu (2), Picker (1), Routine (1), Profile (1), Social (1), Home (1), Stats (1), Main (1).
- Main tickets: GYM-51, GYM-89, GYM-44, GYM-90, GYM-81, GYM-95, GYM-98, GYM-83.

### 4a Search all exercises

A sheet over Pick exercises where the user searches the whole exercise library, filters by muscle group, and adds or removes exercises for today's workout.

- Mockup board: `Picker`. Controls: 26.
- Sections: Sheet header (2); Search (2); Muscle groups filter (5); Exercise list (6); Bottom of the sheet (2); Navigation (9).
- Leads to: Group (2).
- Main tickets: GYM-98, GYM-70, GYM-130, GYM-95, GYM-131, GYM-02, GYM-67, GYM-14.

### 5 Workout

The screen where the user does today's workout: watch the exercise, log each set, see why it works and their stats, and finish.

- Mockup board: `Player`. Controls: 73.
- Sections: Top bar and workout strip (6); 3D model and working muscles (5); Picked for today and How to do it (5); Sets and reps (22); Why it works and Your stats (6); Easier, harder, similar and videos (8); Suggestion box, comments and Finish workout (12); Navigation (9).
- Leads to: Group (5), Stats (4), Paywall (4), Menu (2), Routine (1), Coach (1), Profile (1), Home (1), Main (1).
- Main tickets: GYM-98, GYM-87, GYM-55, GYM-138, GYM-52, GYM-94, GYM-89, GYM-15.

### 6 Stats

Shows the numbers for the workout just finished, or the last finished one, and lets the user finish up; Free users get a short summary with locked cards instead.

- Mockup board: `Stats`. Controls: 32.
- Sections: Top bar (3); What to show (4); Numbers and charts (5); Finish up this workout (5); Where you left off (2); Favorites (desktop only) (2); Free finish summary (4); Navigation (7).
- Leads to: Home (4), Player (4), Paywall (3), Board (2), Menu (1), Profile (1), Stats (1), Main (1).
- Main tickets: GYM-98, GYM-95, GYM-65, GYM-10, GYM-94, GYM-144, GYM-76, GYM-81.

### 7 Leaderboard

Shows how the user ranks against friends or the world on weight moved, by exercise, time range and weight class, and is a Pro feature.

- Mockup board: `Board`. Controls: 57.
- Sections: Top of page and Free plan lock (4); Who and what to compare (10); Time range (2); Ranked list (6); Who sees you here (4); Weight class (5); Under the list (4); Navigation (22).
- Leads to: Profile (5), Home (4), Group (3), Stats (2), Paywall (2), Coach (2), Social (2), Menu (2), WeightClass (1), Board (1), Routine (1), Dev (1), Main (1), Player (1).
- Main tickets: GYM-68, GYM-21, GYM-95, GYM-98, GYM-67, GYM-78, GYM-94, GYM-132.

### 7a Weight class

Lets a Pro user tick which body weight classes the Leaderboard ranks, star the classes they care about, and confirm the choice.

- Mockup board: `WeightClass`. Controls: 28.
- Sections: Top of the sheet (3); Select all and Clear (2); All classes, 100 lb to 500 lb (2); Confirm bar (pinned to the bottom) (2); Navigation (19).
- Leads to: Board (2).
- Main tickets: GYM-130, GYM-95, GYM-71, GYM-98, GYM-152, GYM-67, GYM-68, GYM-21.

### 8 Social

Shows what friends have been doing, lets the user give kudos, and is the one place to find, add and manage friends.

- Mockup board: `Social`. Controls: 42.
- Sections: Top bar (3); Jump links and Leaderboard card (3); Friends' activity (7); Challenges (2); Find friends (16); Navigation (11).
- Leads to: Profile (3), Menu (2), Board (1), Consent (1), Player (1), Home (1), Social (1), Dev (1), Main (1), Paywall (1), Stats (1).
- Main tickets: GYM-98, GYM-20, GYM-95, GYM-153, GYM-87, GYM-158, GYM-162, GYM-160.

### 8a Consent

Asks the user in plain words before the app checks their phone contacts for friends who already use gymbro.

- Mockup board: `Consent`. Controls: 47.
- Sections: Consent text (1); Consent buttons (4); After Allow contacts (result shown on Social) (4); In a web browser (4); Other consent screens (same layout, no mockup board yet) (7); Profile: Contacts card (2); Social page behind the pop-up (tablet and desktop) (14); Navigation (11).
- Leads to: Social (9), Profile (1), Consent (1).
- Main tickets: GYM-98, GYM-130, GYM-20, GYM-95, GYM-67, GYM-162, GYM-163, GYM-87.

### 9 Profile

Where the user edits their name, private details, body numbers and progress photos, chooses what friends and the world can see, and manages sign-in.

- Mockup board: `Profile`. Controls: 55.
- Sections: Name and photo (9); Private details (5); Body (7); Progress photos (5); What friends can see (4); What the world can see (2); Contacts, settings and sign-in (11); Navigation (12).
- Leads to: Paywall (3), Main (2), Home (2), Routine (1), Photos (1), Consent (1), Profile (1), Dev (1), Menu (1), Player (1).
- Main tickets: GYM-66, GYM-98, GYM-95, GYM-94, GYM-11, GYM-20, GYM-160, GYM-170.

### 9a Progress photos

The user takes a private photo in a set pose, and on Pro the app compares it with the last photo and says what changed.

- Mockup board: `Photos`. Controls: 32.
- Sections: Top bar (2); Progress check (7); What changed (3); Who sees this (4); All my photos list (4); Navigation (12).
- Leads to: Profile (2), Paywall (2), Menu (2), Player (1), Home (1), Social (1), Dev (1), Stats (1), Main (1).
- Main tickets: GYM-98, GYM-176, GYM-12, GYM-95, GYM-175, GYM-94, GYM-87, GYM-174.

### 10 AI coach

A Pro user chats with the AI coach, which reads their own logs, routine and favorites to critique a workout, set up the next one, answer questions and check lifting form from a video.

- Mockup board: `Coach`. Controls: 32.
- Sections: Page header (3); Critique of today's workout (1); Your next workout (5); Keep talking (11); What the coach can see (tablet and desktop) (2); Navigation (10).
- Leads to: Paywall (2), Home (2), Player (2), Profile (2), Menu (2), Stats (1), Main (1).
- Main tickets: GYM-79, GYM-98, GYM-95, GYM-19, GYM-78, GYM-179, GYM-81, GYM-47.

### 11 Workout settings

The user picks one training goal and one workout style, then saves them; both are free for everyone.

- Mockup board: `Routine`. Controls: 22.
- Sections: Top bar (3); What are you looking for? (1); Style (3); Save (3); Navigation (12).
- Leads to: Profile (2), Menu (2), Player (1), Home (1), Social (1), Dev (1), Paywall (1), Stats (1), Main (1).
- Main tickets: GYM-95, GYM-181, GYM-98, GYM-81, GYM-38, GYM-87, GYM-02, GYM-195.

### 12 Developer panel

A hidden screen where people with developer status tell Claude about changes, create tickets, and where the owner decides who else has developer status.

- Mockup board: `Dev`. Controls: 26.
- Sections: Top of the screen (3); Talk to Claude (5); Add a ticket (5); Recent tickets (1); Who has developer status (4); Navigation (8).
- Leads to: Menu (2), Home (1), Player (1), Paywall (1), Stats (1), Main (1).
- Main tickets: GYM-77, GYM-43, GYM-98, GYM-95, GYM-185, GYM-67, GYM-48, GYM-184.

### 13 Menu

The slide-in menu that lists every part of the app and the way to sign out, shown here over Home.

- Mockup board: `Menu`. Controls: 28.
- Sections: Open and close the menu (2); Identity header (1); Plan line (2); Menu lines (9); Bottom of the menu (2); Computer side menu only (4); Home screen behind the menu (6); Navigation (2).
- Leads to: Profile (5), Group (3), Player (3), Menu (2), Home (2), Paywall (2), Routine (2), Stats (2), Coach (1), Social (1), Dev (1), Main (1).
- Main tickets: GYM-95, GYM-98, GYM-81, GYM-94, GYM-195, GYM-188, GYM-02, GYM-67.

## The main path through the app

Sign in, then (Free plan, once a day) the ad, then Home. From Home: pick muscle groups, Pick exercises (or Search all exercises), Your workout, then Workout, where each set is logged. Finish leads to Stats. Around that path: Leaderboard and Weight class, Social and Consent, Profile and Progress photos, AI coach, Workout settings, Go Pro, the Menu, and the hidden Developer panel.
