# GYM-78 AI coach (screen 10), wave 1 stream 9

**Tickets:** GYM-78, GYM-79, GYM-19, GYM-94, GYM-133, GYM-177, GYM-178, GYM-179, GYM-196, GYM-47 · **Skill lane:** `skill:expo-app` · **Branch:** wave1-coach
**Date:** 2026-12-07

## What changed
Screen 10 is built in place of its placeholder, following the wire diagram control by control.
- **Free:** only the locked card ("AI coach is part of Pro") with Go Pro, which opens the Go Pro screen (GYM-94). Nothing else is shown.
- **Page header:** the top bar says "AI coach". On a phone the line "Uses your logs, routine and favorites." sits under it.
- **Critique of today's workout:** shown when the coach is opened with Ask AI for a critique (GYM-78): what went well, what to change, and the not medical advice line.
- **Your next workout:** exercises with sets, reps, weight and a reason. Rows are not tappable.
  - Use this next time saves it (one coach workout at most; a new accept replaces the old one) and that button becomes "Saved for next time in Saved workouts in Pick exercises." with Undo (GYM-177). Change it stays visible under the notice (Ryan).
  - Undo takes the save back and Use this next time returns.
  - Change it puts "Change my next workout: " in the box with the cursor after it and saves nothing. After the change is sent, the card at the top is rewritten in place, and an accepted copy updates too (GYM-178). There is never a second workout card.
  - Finish and go Home goes Home, before or after accepting.
- **Keep talking:** the saved conversation, with the three mockup cards (Dumbbell Front Squat, Dumbbell Stiff-Leg Deadlift, Sit-up). Each card opens that exercise on the Workout screen.
  - Add to today's workout adds the answer's exercises at the end of today's picks with the coach's sets, reps and starting weight, skips any already picked, and has Undo that removes only what it added (GYM-196). There is no Apply to workout button.
  - An answer that only suggests new numbers for exercises already in today's workout shows "Update today's sets" instead (Ryan). It replaces that exercise's unchecked sets in today's workout with the coach's sets, reps and weight (checked sets stay), says "Updated today's sets for (exercise).", and has Undo that puts the old sets back.
  - Answers are text only (GYM-179) and carry the not medical advice line. A message about pain gets the stop and see a professional answer.
- **Quick questions:** Plan my week, Swap an exercise and How many sets? each send the question and get an answer.
- **Message box:** Send or Enter sends; the message shows, the answer follows, the box clears. An empty message, or one holding only the filled "About (exercise name): " or "Change my next workout: " text, is not sent (GYM-133).
- **Talk:** tap to listen (the button turns orange and says Stop), tap again to stop; the words go in the box to check before sending. A refused microphone shows a clear message.
- **Add a video:** states the limits first, asks consent before the first upload (three lines, two equal buttons), then the video shows in the chat with a form check reply with the time of each point. The video can be deleted.
- **No connection and daily limit:** each shows a message; nothing is sent and the draft is kept, also after leaving the page and coming back.
- **What the coach can see (tablet and computer):** last session, routine and favorites count, "The AI coach never sees your progress photos." and Privacy settings (opens the same place as the Menu's Privacy line).

## Fixes from validation
- Add a video now respects the daily message limit: at the limit nothing is sent and the same message as for text shows.
- A quick question no longer replaces what is typed in the box: offline, at the limit or sent, the draft stays as it was. A quick question sent after Change it is a normal question, not a change.
- Long messages: every bubble stays inside the chat on every size (phone full width, wider screens at most 520 px and never wider than the chat), and a long word with no spaces breaks onto the next line. The box holds 2000 characters; from 1800 a short counter shows, and at 2000 it says that is the most one message can hold.
- After Change it, once the "Change my next workout: " text is typed over or removed, the message is a normal one again.
- Offline and at the limit at the same time: only the no connection line shows. The empty check for "About (exercise name): " ignores letter case.
- Ryan's answers built: Change it stays after Use this next time; Update today's sets for new numbers on an exercise already picked (see above). The stand-in has one new answer for it (a message with "heavier": front squat at 55 lb).

## Ryan's answers (December 2026)
- Finish and go Home just goes Home (built that way).
- The "About (exercise name): " text goes in front of a typed draft (built that way).
- The coach row in Saved workouts is labelled "From your AI coach" (stream 3 builds the row; the integrator should use this label).
- One short chat line after Change it (built: "Done. Your next workout at the top is updated.").
- Video limits 60 seconds and 100 MB stay as placeholders.
- Your next workout shows for every Pro person; the critique only when opened with Ask AI for a critique (built that way).
- Change it stays visible after Use this next time; only Use this next time is replaced by the saved notice (built in this fix).
- An answer that only suggests new numbers for an exercise already in today's workout shows "Update today's sets" (built in this fix).

## Stand-ins (clearly marked in the code)
- `src/coach/stand-in.ts`: **there is no AI service.** All replies are canned answers picked by simple word matching, one proposed next workout with two changed versions, one critique and one form check. Exercise ids are real library ids.
- Talk has no speech service: stopping puts a fixed sentence in the box. The first-time microphone ask is not shown (the real one is the system's); a test sets a refused microphone with `?mic=denied`.
- Add a video picks a sample 14 second "My front squat" clip; no picker, no upload. The limits shown (60 seconds, 100 MB) are a stand-in and say so.
- The accepted coach workout is kept in `src/coach/store.ts` (`saved`, read with `useCoachWorkout()`). The integrator hands it to the coach row at the top of Saved workouts in Pick exercises (stream 3 store).
- Test addresses: `?plan=pro`, `?critique=1`, `?about=Gorilla%20Row`, `?offline=1`, `?limit=1`, `?mic=denied`.
- `openCoach({ about, critique })` in `src/coach/actions.ts` is how the Workout screen (Ask the coach) and the Leaderboard (Ask AI for a critique) should open this screen. Neither calls it yet.

## Not in this stream
- Search box in the tablet and computer top bar on this screen (shell change).
- The Workout in progress bar with Resume (shell `ResumeBarSlot`, built with the Workout screen).
- Ask the coach on the Workout screen and Ask AI for a critique on the Leaderboard (streams 4 and 6), which should call `openCoach`.
- The coach row in Saved workouts (stream 3).
- The server: coach edge function, `coach_messages`, daily limits, video storage.

## Checks
- `npx tsc --noEmit` and `npx eslint . --max-warnings 0`: clean.
- `scripts/check-coach.py` (new, covers every control above, touch targets, accessible names, no sideways scroll from 320 to 1440): see the results below.
- `check-home.py phone 1` and `check-shell.py phone 1`: see the results below.

| Check | Size | Checks | Failed |
|---|---|---|---|
| check-coach.py | phone | 158 | 0 |
| check-coach.py | tablet | 160 | 0 |
| check-coach.py | desktop | 160 | 0 |
| check-shell.py | phone | 400 | 0 |

After the fixes from validation (section 12 of check-coach.py covers each fix; Ryan's two changes are checked in sections 3 and 5). check-home.py was not rerun for this fix commit (its last run, 177 checks, 0 failed, was on the first build); nothing outside src/coach/ changed.

## Proof
`docs/changes/media/GYM-78-coach/`

| | Phone (390 px) | Tablet (1024 px) | Desktop (1440 px) |
|---|---|---|---|
| Pro, opened for a critique | ![](media/GYM-78-coach/after-phone.png) | ![](media/GYM-78-coach/after-tablet.png) | ![](media/GYM-78-coach/after-desktop.png) |
| Free, locked card | ![](media/GYM-78-coach/free-locked-phone.png) | ![](media/GYM-78-coach/free-locked-tablet.png) | ![](media/GYM-78-coach/free-locked-desktop.png) |
| Video consent | ![](media/GYM-78-coach/video-consent-phone.png) | ![](media/GYM-78-coach/video-consent-tablet.png) | ![](media/GYM-78-coach/video-consent-desktop.png) |
| Saved, added, form check | ![](media/GYM-78-coach/saved-added-video-phone.png) | ![](media/GYM-78-coach/saved-added-video-tablet.png) | ![](media/GYM-78-coach/saved-added-video-desktop.png) |

Recording: [flow-phone.mp4](media/GYM-78-coach/flow-phone.mp4): accept and undo, Change it, Add to today's workout, a quick question, Talk, a video with consent and its form check, then a card opening the Workout screen.

## Open questions for Ryan
- GYM-47: where videos are kept and for how long (the consent copy says it is not decided).

## How to undo
Revert the commit on branch wave1-coach. No data or shared files change.
