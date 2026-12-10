"""Makes src/data/muscle-activation.json (GYM-07.2): for each exercise with a 3D model in the app (the top 250), the rig
muscles the 3D player tints, whether each is a main or a helping muscle, and how hard it works over the clip.

The roles come from the Working muscles card (src/data/top50.json and top250-next.json, which already hold the reviewed
changes), so the tint and the card always name the same muscles: a rig muscle is tinted as main when its plain name is
in the card's Main list, as helping when it is in Helping, and not at all otherwise. The rig ids (with their side, so a
one-arm row lights only the working arm) and the activation curves come from the library, build/meta/<slug>.json. A
card muscle the library does not list for the exercise (a reviewed change) is tinted on both sides with no curve, at a
steady level.

Each muscle is stored as [role, curve], role 1 main or 2 helping, curve a flat list t0, v0, t1, v1 ... (seconds, 0 to 1)
or an empty list for a steady level. "seconds" is the clip length.

Run from gymbro/:  python3 scripts/make-muscle-activation.py [meta folder]   (default ../build/meta)
"""
import json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REPO = os.path.dirname(ROOT)

# Same plain names as scripts/make-top50.py and make-top250.py.
MUSCLES = {
    'pec': 'Chest', 'ant_deltoid': 'Front shoulders', 'lat_deltoid': 'Side shoulders', 'post_deltoid': 'Rear shoulders',
    'triceps': 'Triceps', 'biceps': 'Biceps', 'forearm_flexors': 'Forearms', 'forearm_extensors': 'Forearms',
    'lats': 'Lats', 'rhomboids_midtrap': 'Upper back', 'upper_traps': 'Upper traps', 'infraspinatus': 'Rotator cuff',
    'serratus': 'Serratus', 'spinal_extensors': 'Lower back', 'core': 'Abs', 'obliques': 'Obliques',
    'glute_max': 'Glutes', 'glute_med': 'Side glutes', 'quads': 'Quads', 'hamstrings': 'Hamstrings',
    'adductors': 'Inner thighs', 'hip_flexors': 'Hip flexors', 'calves': 'Calves',
}
ROLES = ('target', 'synergist', 'stabilizer', 'lengthened')


def base(muscle_id):
    return muscle_id[:-2] if muscle_id.endswith(('_r', '_l')) else muscle_id


def main():
    meta_dir = sys.argv[1] if len(sys.argv) > 1 else os.path.join(REPO, 'build', 'meta')
    rows = json.load(open(os.path.join(ROOT, 'src/data/top50.json'))) + json.load(open(os.path.join(ROOT, 'src/data/top250-next.json')))
    out = {}
    for row in rows:
        meta = json.load(open(os.path.join(meta_dir, f"{row['slug']}.json")))
        ex = meta['exercise']
        activation = meta.get('activation') or {}
        listed = []
        for role in ROLES:
            listed += [m for m in ex['muscles'].get(role, []) if m not in listed]
        listed += [m for m in activation if m not in listed]
        muscles = {}
        for name, code in [(n, 1) for n in row['main']] + [(n, 2) for n in row['helpers']]:
            ids = [m for m in listed if MUSCLES.get(base(m)) == name]
            if not ids:
                bases = [b for b, plain in MUSCLES.items() if plain == name]
                if not bases:
                    sys.exit(f"{row['slug']}: no rig muscle for {name}")
                ids = [b if b == 'core' else f'{b}_{side}' for b in bases for side in ('r', 'l')]
            for m in ids:
                if m in muscles:
                    continue
                curve = [round(float(x), 2) for point in activation.get(m, []) for x in point]
                muscles[m] = [code, curve]
        out[row['slug']] = {'seconds': float(meta['timeline']['duration']), 'muscles': muscles}
    with open(os.path.join(ROOT, 'src/data/muscle-activation.json'), 'w') as f:
        json.dump(out, f, separators=(',', ':'))
        f.write('\n')
    print(f'muscle-activation.json: {len(out)} exercises, {sum(len(v["muscles"]) for v in out.values())} muscles')


if __name__ == '__main__':
    main()
