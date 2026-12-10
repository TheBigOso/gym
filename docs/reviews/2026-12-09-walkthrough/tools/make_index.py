"""Writes /home/claude/wt/walkthrough/INDEX.md from the journey logs and the screen captures."""
import os, re, glob
OUT = '/home/claude/wt/walkthrough'
SIZES = ['phone', 'tablet', 'desktop']
DIMS = {'phone': '390x844', 'tablet': '820x1180', 'desktop': '1440x900'}
J = [('j1-first-launch', 'J1 First launch: sign in (test), ad, Home, find a chest exercise'),
     ('j2-planned-workout', 'J2 Full planned workout: 3 exercises from 2 groups, start, log with plus/minus, swap, finish, stats, Home'),
     ('j3-detours', 'J3 Detours mid workout: Social, Leaderboard, AI coach, back to the workout'),
     ('j4-search', 'J4 Search: top bar search, open the exercise, play the 3D model, change angle'),
     ('j5-saved-workouts', 'J5 Saved workouts: save, find later, start again'),
     ('j6-settings', 'J6 Settings: workout goal, profile edits, privacy, sign out'),
     ('j7-free-vs-pro', 'J7 Free vs Pro: every Pro lock, Go Pro and back')]
NAMES = {'1': 'Sign in', '2': 'Free plan ad', '2a': 'Go Pro', '3': 'Home', '4': 'Pick exercises', '4a': 'Search all exercises',
         '5': 'Workout', '6': 'Stats', '7': 'Leaderboard', '7a': 'Weight class', '8': 'Social', '8a': 'Consent', '9': 'Profile',
         '9a': 'Progress photos', '10': 'AI coach', '11': 'Workout settings', '12': 'Developer panel', '13': 'Menu'}

def read_log(folder, size):
    p = f'{OUT}/{folder}/{size}/log.md'
    if not os.path.exists(p): return None
    s = open(p).read()
    taps = re.search(r'Total taps: (\d+)', s)
    phases = re.search(r'Taps to reach each point: (.*)', s)
    notes = s.split('## Dead ends and confusing moments')[1].split('## Browser errors')[0].strip().splitlines() if '## Dead ends' in s else []
    notes = [n for n in notes if n.startswith('- ') and 'None seen' not in n]
    shots = len(glob.glob(f'{OUT}/{folder}/{size}/*.png'))
    return taps.group(1) if taps else '?', phases.group(1) if phases else '', notes, shots

lines = ['# GYM-41 walkthrough, step 1: capture of the current app', '',
         'Build: test build web export (EXPO_PUBLIC_TEST_BUILD=1, server switch off) of origin/main f03d88f, branch gym41-walkthrough, served on port 8900.',
         'Walked with Playwright (Chrome) on 2026-12-09 at phone 390x844, tablet 820x1180 and desktop 1440x900.',
         'Each journey folder has one folder per size with a screenshot for every step (NN-step.png) and log.md: every tap, where it went, the running tap count, and the dead ends or confusing moments.',
         'Tap counts include typing into a box as one tap; opening an address directly (only for the test sign in and a few J7 screens with no button to reach them) is not counted.', '',
         '## Journeys', '', '| Journey | Phone taps | Tablet taps | Desktop taps | Screenshots (p/t/d) | Dead ends or confusing moments (p/t/d) |', '|---|---|---|---|---|---|']
detail = []
for folder, title in J:
    row = [f'[{title}]({folder}/)']
    shots, notes = [], []
    for size in SIZES:
        r = read_log(folder, size)
        if not r:
            row.append('not run'); shots.append('0'); notes.append('-'); continue
        row.append(r[0]); shots.append(str(r[3])); notes.append(str(len(r[2])))
        detail.append((folder, title, size, r))
    row += ['/'.join(shots), '/'.join(notes)]
    lines.append('| ' + ' | '.join(row) + ' |')
lines += ['', '### Taps to reach each point', '']
cur = None
for folder, title, size, r in detail:
    if folder != cur:
        lines += ['', f'**{title.split(":")[0]}**', '']; cur = folder
    lines.append(f'- {size} ({DIMS[size]}): {r[1] or "no points marked"}. [log]({folder}/{size}/log.md)')
lines += ['', '### Dead ends and confusing moments, by journey', '']
cur = None
for folder, title, size, r in detail:
    if folder != cur:
        lines += ['', f'**{title.split(":")[0]}**', '']; cur = folder
    for n in r[2]:
        lines.append(f'- {size}: {n[2:]}')
lines += ['', '## The 18 screens', '', 'One capture of every screen on the wire diagram at each size, signed in with the test "current session" (a workout in progress), opened by address. Folder: [screens/](screens/).', '',
          '| # | Screen | Phone | Tablet | Desktop |', '|---|---|---|---|---|']
for num, name in NAMES.items():
    cells = []
    for size in SIZES:
        f = sorted(glob.glob(f'{OUT}/screens/{size}/*-{num}-*.png')) if num != '1' else sorted(glob.glob(f'{OUT}/screens/{size}/01-sign-in.png'))
        f = [x for x in f if re.search(rf'/\d\d-{re.escape(num)}-', x) or num == '1']
        cells.append(f'[png](screens/{size}/{os.path.basename(f[0])})' if f else 'missing')
    lines.append(f'| {num} | {name} | ' + ' | '.join(cells) + ' |')
lines += ['', 'Screenshots are not committed to the repo. Scripts that made them: tools/journeys.py and tools/lib.py in this folder.', '']
open(f'{OUT}/INDEX.md', 'w').write('\n'.join(lines))
print('\n'.join(lines[:30]))
