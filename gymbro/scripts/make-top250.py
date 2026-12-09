"""Makes src/data/top250-next.json, the next 200 most common gym exercises in the library after the top 50 (GYM-240).

Together with src/data/top50.json they are the top 250. Same fields and same rules as scripts/make-top50.py: the name
and muscle group come from src/data/exercise-index.json and exercise-groups.json, the muscles, equipment, camera
angle and clip length from build/meta/<slug>.json. The reasons for each pick are in docs/plans/top250.md.

Cardio and Stretching have no exercise lists in the library yet (GYM-123), so the library sorts every exercise into
one of the other seven groups. The Cardio and Stretching picks below keep the group named here; the library group
each one has today is listed in docs/plans/top250.md. Every other pick must match its library group.

Run from gymbro/:  python3 scripts/make-top250.py
It writes only the list. Models and pictures come later (GYM-241 serves the models from storage; GYM-242 checks each).
"""
import json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REPO = os.path.dirname(ROOT)

NEXT200 = {
    'Chest': ['barbell-pause-incline-bench-press', 'incline-dumbbell-fly', 'chest-dip', 'lever-pec-deck-fly',
              'barbell-decline-wide-grip-press', 'cable-low-fly', 'incline-push-up', 'decline-push-up',
              'wide-hand-push-up', 'kneeling-push-up', 'dumbbell-pullover', 'smith-bench-press',
              'lever-incline-hammer-chest-press', 'lever-decline-chest-press', 'dumbbell-floor-press',
              'dumbbell-squeeze-press', 'lever-seated-fly', 'incline-dumbbell-hammer-press',
              'barbell-reverse-grip-bench-press', 'plyo-push-up', 'smith-incline-wide-grip-bench-press',
              'dumbbell-decline-fly', 'cable-seated-chest-press', 'cable-decline-fly'],
    'Back': ['cable-straight-arm-pulldown', 'dumbbell-bent-over-row', 'assisted-pull-up', 'cable-close-grip-front-lat-pulldown',
             'chest-supported-dumbbell-row', 'high-bar-inverted-row', 'neutral-grip-chin-up', 'wide-grip-pull-up',
             'cable-neutral-grip-lat-pulldown', 'cable-reverse-grip-pulldown', 'dumbbell-shrug', 'barbell-reverse-grip-bent-over-row',
             'cable-seated-wide-grip-row', 'cable-one-arm-lat-pulldown', 'lever-stack-seated-low-row', 'lever-lying-t-bar-row',
             'cable-high-row', 'trap-bar-standing-shrug', 'dumbbell-renegade-row', 'lever-front-pulldown',
             'superman', 'bird-dog', 'barbell-rack-pull', 'barbell-stiff-legged-deadlift', 'pull-up-negative', 'scapula-pull-up'],
    'Shoulders': ['dumbbell-arnold-press', 'barbell-seated-overhead-press', 'standing-dumbbell-overhead-press', 'cable-lateral-raise',
                  'lever-stack-seated-shoulders-press', 'lever-seated-reverse-fly', 'dumbbell-upright-row', 'barbell-wide-grip-upright-row',
                  'cable-cross-over-revers-fly', 'landmine-press', 'push-press', 'pike-push-up', 'seated-dumbbell-lateral-raise',
                  'smith-standing-military-press', 'dumbbell-external-rotation', 'lever-standing-lateral-raise', 'handstand-push-up',
                  'dumbbell-z-press', 'kettlebell-strict-press', 'ez-bar-standing-front-raise', 'lying-rear-lateral-raise', 'dumbbell-lu-raise'],
    'Arms': ['barbell-close-grip-bench-press', 'diamond-push-up', 'triceps-dip', 'dumbbell-concentration-curl', 'dumbbell-incline-curl',
             'cable-biceps-curl-sz-bar', 'dumbbell-kickback', 'cable-high-pulley-overhead-tricep-extension', 'cable-hammer-curl-with-rope-male',
             'cable-one-arm-triceps-pushdown', 'cable-reverse-grip-pushdown', 'barbell-reverse-curl', 'dumbbell-spider-curl',
             'dumbbell-seated-zottman-curl', 'dumbbell-drag-curl', 'cable-preacher-curl', 'lever-bicep-curl', 'lever-triceps-dip-plate-loaded',
             'dumbbell-wrist-curl', 'dumbbell-reverse-wrist-curl', 'dumbbell-skull-crusher', 'dumbbell-cross-body-hammer-curl',
             'dumbbell-alternate-biceps-curl', 'barbell-jm-bench-press', 'dumbbell-seated-preacher-curl', 'wrist-roller'],
    'Legs': ['barbell-front-chest-squat', 'sled-hack-squat', 'lever-lying-knee-flexion', 'bodyweight-squat', 'walking-lunge',
             'bodyweight-rear-lunge', 'split-squat', 'barbell-lateral-lunge', 'dumbbell-step-up', 'dumbbell-front-squat', 'smith-squat',
             'lever-seated-calf-press', 'dumbbell-sumo-squat', 'sissy-squat', 'nordic-hamstring-curl', 'glute-ham-raise',
             'lever-seated-hip-adduction', 'lever-belt-squat', 'lever-pendulum-squat-plate-loaded', 'sled-calf-press-on-leg-press',
             'donkey-calf-raise', 'bodyweight-single-leg-squat', 'dumbbell-stiff-leg-deadlift', 'trap-bar-deadlift',
             'lever-horizontal-leg-press', 'barbell-hack-squat', 'dumbbell-goblet-walking-lunge', 'barbell-overhead-squat',
             'single-leg-calf-raise-off-step', 'dumbbell-plyo-squat'],
    'Glutes': ['dumbbell-hip-thrust', 'single-leg-hip-thrust', 'hip-thrusts', 'dumbbell-sumo-deadlift', 'barbell-paused-sumo-deadlift',
               'cable-kneeling-pull-through', 'cable-hip-abduction', 'fire-hydrant', 'donkey-kick', 'hip-clam-shell',
               'single-leg-dumbbell-romanian-deadlift', 'dumbbell-deadlift', 'barbell-low-bar-squat', 'box-squat', 'dumbbell-curtsy-lunge',
               'reverse-hyper-on-flat-bench', 'barbell-stiff-leg-good-morning', 'glute-bridge-march', 'elevated-single-leg-bridge',
               'bodyweight-frog-pump', 'dumbbell-lateral-walk', 'lever-glute-press'],
    'Core': ['sit-up', 'air-bike', 'dead-bug', 'hanging-straight-leg-raise', 'hanging-toes-to-bar', 'cable-kneeling-crunch',
             'wheel-rollout', 'v-up', 'reverse-crunch', 'oblique-crunch', 'cable-half-kneeling-pallof-press', 'cable-standing-wood-chopper',
             'dumbbell-side-bend', 'hollow-body-hover', 'decline-crunch', 'decline-sit-up', 'plank-shoulder-tap',
             'lever-seated-crunch-chest-pad', 'alternate-heel-touchers', 'lever-abdominal-leg-raise', 'plank-on-hands',
             'leg-raise-dragon-flag', 'l-sit', 'twisting-crunch', 'dumbbell-windmill', 'weighted-crunch-bent-knee'],
    'Cardio': ['squat-thrust', 'kettlebell-swing', 'jack-step', 'plank-jack', 'power-sled-push', 'dumbbell-thruster',
               'dumbbell-farmers-carry', 'burpee-jump-box', 'one-to-two-jump-box', 'jab-crosses', 'forward-hops', 'shuffle-hops'],
    'Stretching': ['kneeling-back-rotation-stretch', 'lying-arms-slide', 'three-leg-dog-pose', 'back-forward-leg-swings',
                   'side-to-side-leg-swings', 'inchworm', 'circles-arm', 'cossack-squat', 'lying-crossed-legs-twist',
                   'wide-stance-thoracic-rotation', 'dumbbell-halo', 'standing-shoulders-full-flexion'],
}

GROUPS = ['Chest', 'Back', 'Shoulders', 'Arms', 'Legs', 'Glutes', 'Core', 'Cardio', 'Stretching']
EQUIPMENT = ['Barbell', 'Dumbbell', 'Cable', 'Machine', 'Bodyweight', 'Other']

# Rig muscle ids in plain words, the same words as scripts/make-top50.py.
MUSCLES = {
    'pec': 'Chest', 'ant_deltoid': 'Front shoulders', 'lat_deltoid': 'Side shoulders', 'post_deltoid': 'Rear shoulders',
    'triceps': 'Triceps', 'biceps': 'Biceps', 'forearm_flexors': 'Forearms', 'forearm_extensors': 'Forearms',
    'lats': 'Lats', 'rhomboids_midtrap': 'Upper back', 'upper_traps': 'Upper traps', 'infraspinatus': 'Rotator cuff',
    'serratus': 'Serratus', 'spinal_extensors': 'Lower back', 'core': 'Abs', 'obliques': 'Obliques',
    'glute_max': 'Glutes', 'glute_med': 'Side glutes', 'quads': 'Quads', 'hamstrings': 'Hamstrings',
    'adductors': 'Inner thighs', 'hip_flexors': 'Hip flexors', 'calves': 'Calves',
    # Other spellings a few library meta files use for the same rig groups.
    'pecs': 'Chest', 'forearm_flex': 'Forearms', 'forearm_ext': 'Forearms', 'brachioradialis': 'Forearms',
    'brachialis': 'Biceps', 'rear_deltoid': 'Rear shoulders', 'side_deltoid': 'Side shoulders', 'abs': 'Abs',
    'rectus_abdominis': 'Abs', 'transverse_abdominis': 'Abs', 'iliopsoas': 'Hip flexors', 'rectus_femoris': 'Quads',
    'lower_traps': 'Upper back', 'teres_major': 'Lats', 'tfl': 'Side glutes',
}


def plain(ids):
    out = []
    for raw in ids:
        base = raw[:-2] if raw.endswith(('_r', '_l')) else raw
        name = MUSCLES.get(base)
        if name is None:
            sys.exit(f'unknown muscle id {raw}')
        if name not in out:
            out.append(name)
    return out


STILL_VIEW = {}
STILL_AT = {}
MUSCLES_OVERRIDE = {}


def main():
    first = {r['slug'] for r in json.load(open(os.path.join(ROOT, 'src/data/top50.json')))}
    index = {row[0]: row[1] for row in json.load(open(os.path.join(ROOT, 'src/data/exercise-index.json')))}
    sorted_ = json.load(open(os.path.join(ROOT, 'src/data/exercise-groups.json')))
    rows, problems = [], []
    for group, slugs in NEXT200.items():
        for rank, slug in enumerate(slugs, 1):
            path = os.path.join(REPO, 'build/meta', f'{slug}.json')
            if not os.path.exists(path) or slug not in sorted_ or slug not in index:
                problems.append(f'{slug} is not in the library'); continue
            if slug in first:
                problems.append(f'{slug} is already in the top 50'); continue
            meta = json.load(open(path))
            ex = meta['exercise']
            g, e = sorted_[slug]
            if group not in ('Cardio', 'Stretching') and GROUPS[g] != group:
                problems.append(f'{slug} is listed under {GROUPS[g]} in the library, not {group}'); continue
            main_ = plain(ex['muscles'].get('target', []))
            helpers = [m for m in plain(ex['muscles'].get('synergist', [])) if m not in main_]
            peaks = []
            for muscle in ex['muscles'].get('target', []):
                curve = meta.get('activation', {}).get(muscle)
                if curve:
                    peaks.append(max(curve, key=lambda point: point[1])[0])
            peaks.sort()
            still = round(float(peaks[len(peaks) // 2]), 2) if peaks else round(float(meta['timeline']['duration']) / 2, 2)
            still = STILL_AT.get(slug, still)
            if slug in MUSCLES_OVERRIDE:
                main_, helpers = MUSCLES_OVERRIDE[slug]
            rows.append({
                'slug': slug, 'name': index[slug], 'group': group, 'rankInGroup': rank,
                'main': main_, 'helpers': helpers, 'equipmentType': EQUIPMENT[e], 'equipment': ex['equipment'],
                'seconds': float(meta['timeline']['duration']), 'stillAt': still,
                'stillView': STILL_VIEW.get(slug, 'threeQuarter'),
            })
    if len({r['slug'] for r in rows}) != len(rows):
        problems.append('a slug is listed twice')
    if problems or len(rows) != 200:
        sys.exit('\n'.join(problems + [f'expected 200 different exercises, got {len(rows)}']))
    with open(os.path.join(ROOT, 'src/data/top250-next.json'), 'w') as f:
        json.dump(rows, f, indent=1)
        f.write('\n')
    print('wrote 200 exercises', {g: len(s) for g, s in NEXT200.items()})


main()
