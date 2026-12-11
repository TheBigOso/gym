# GYM-272 week calendar: three mockup options (design only)

**What changed and why:** Ryan asked on 2026-12-11 (voice) for openGym's date strip in gymbro, "possibly in the home button, and possibly while we're working out", and asked for a few examples. These are three options in gymbro's look (black, white lettering, bright orange). Nothing is built yet.

**Marks used in all three:** orange ring = today, white ring = the day you tapped, orange dot (strip) or orange circle (month) = a day you trained, grey number = a day still to come.

| Option | Where | Phone | Tablet | Desktop |
|---|---|---|---|---|
| A. Week strip on Home | Top of Home, above muscle groups. Arrows page back a week at a time. Tap a day to see that workout. | ![](https://github.com/TheBigOso/gym/blob/claude/project-thread-x65m5m/docs/changes/media/GYM-272/A-home-week-strip-phone.png?raw=true) | ![](https://github.com/TheBigOso/gym/blob/claude/project-thread-x65m5m/docs/changes/media/GYM-272/A-home-week-strip-tablet.png?raw=true) | ![](https://github.com/TheBigOso/gym/blob/claude/project-thread-x65m5m/docs/changes/media/GYM-272/A-home-week-strip-desktop.png?raw=true) |
| B. Small strip while working out | One thin row at the top of the workout screen: this week's days and which number workout this is. Tap opens the history. | ![](https://github.com/TheBigOso/gym/blob/claude/project-thread-x65m5m/docs/changes/media/GYM-272/B-workout-strip-phone.png?raw=true) | ![](https://github.com/TheBigOso/gym/blob/claude/project-thread-x65m5m/docs/changes/media/GYM-272/B-workout-strip-tablet.png?raw=true) | ![](https://github.com/TheBigOso/gym/blob/claude/project-thread-x65m5m/docs/changes/media/GYM-272/B-workout-strip-desktop.png?raw=true) |
| C. History calendar | Opened by tapping the strip's title. 2 weeks, Month or Year, with totals and the tapped day's workout. | ![](https://github.com/TheBigOso/gym/blob/claude/project-thread-x65m5m/docs/changes/media/GYM-272/C-history-month-phone.png?raw=true) | ![](https://github.com/TheBigOso/gym/blob/claude/project-thread-x65m5m/docs/changes/media/GYM-272/C-history-month-tablet.png?raw=true) | ![](https://github.com/TheBigOso/gym/blob/claude/project-thread-x65m5m/docs/changes/media/GYM-272/C-history-month-desktop.png?raw=true) |

**Recommendation:** A on Home, with C behind it (tap "This week" to open the history). Both read the same finished-workouts data, so C costs almost nothing extra and it covers "roll back the last week or two" and further. B is optional: the workout screen is already full, so add it later only if Ryan wants it.

**Files:** `docs/changes/media/GYM-272/*.png` (9 screens plus 3 overview sheets), `mockup-source.py` (the script that drew them).
**How tested:** checked each picture by eye at 390, 1024 and 1440 px: nothing cut off, no text over a button. These are static drawings, not app screenshots, because the sandbox can't download a browser.
**Left undone:** Jane's version in the main clickable mockups once Ryan picks; the open points in the ticket (week starts Monday or Sunday, weekly target).
**How to undo:** delete this file and `docs/changes/media/GYM-272/`.
