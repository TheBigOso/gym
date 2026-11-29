# Merge helper branches into one integration branch and register their new authors.
# Usage: python3 tools/batch/integrate.py <int-branch> <base-branch> <batch> <first> <last>
#   e.g. python3 tools/batch/integrate.py batch9-int batch9-base b9 1 28   (merges b9-01 .. b9-28)
# Each helper branch only ADDS files. New build/author-*.js files are appended to build/authors.txt in merge order.
# --no-renames matters: without it git reports some added files as renames of files the base already has, and their
# authors silently go missing from the list (this bit batch 8b).
import subprocess, re, os, sys
INT, BASE, B, A, Z = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]), int(sys.argv[5])
REPO = os.environ.get('RR_REPO', '/home/claude/gym')
G = lambda *a: subprocess.run(['git', '-C', REPO, *a], capture_output=True, text=True)
def run(*a):
    r = G(*a)
    if r.returncode: sys.exit(f"git {' '.join(a)} failed:\n{r.stdout}{r.stderr}")
    return r.stdout
run('checkout', '-q', '-B', INT, BASE)
new = []
for i in range(A, Z + 1):
    b = f'{B}-{i:02d}'
    files = run('diff', '--name-only', '--no-renames', '--diff-filter=A', BASE, b).split()
    if not files: print('empty', b); continue
    changed = run('diff', '--name-only', '--no-renames', '--diff-filter=MD', BASE, b).split()
    if changed: print('WARNING', b, 'edits or deletes existing files:', changed[:10])
    run('merge', '-q', '--no-edit', '-m', f'merge {b}', b)
    new += sorted(f for f in files if re.match(r'build/author-[\w-]+\.js$', f))
lst = os.path.join(REPO, 'build/authors.txt')
have = set(l.strip() for l in open(lst))
add = [f for f in new if f not in have]
with open(lst, 'a') as fh: fh.write(''.join(f + '\n' for f in add))
print('authors added', len(add), '-> build/authors.txt')
