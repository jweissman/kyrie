#!/usr/bin/env python3
"""The builders' idle worktrees given back, losing nothing (the owner, 28 December: under 50 GB on this machine).

A tree is idle when its HEAD has not moved for some days, no edit in it is younger, and no process stands in it. An
idle tree is removed where it is clean, every ignored file in it is one the repository writes
(scripts/generated-outputs.json, a built site), and a ref holds its commit; a commit no ref holds is given a branch
first, kept/<name>. Any other idle tree stays as it is, less its node_modules, which bun install writes again. Its
branch always stays: the tree is made again by scripts/machine/worktree.sh.
  scripts/machine/sweep.py [--days 1] [--apply]     says what it would do; with --apply, does it
  scripts/machine/sweep.py --apply --keep-edits     and removes those others too, each one's files as they stand
                                                    (edits, untracked, its own ignored) first on a branch, kept/<name>
Only trees under KYRIE_WORKTREES (default /var/tmp/kyrie) are read, never the owner's checkout, nor the gate's two.
"""
import json, os, re, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor

AREA = os.environ.get('KYRIE_WORKTREES', '/var/tmp/kyrie') + '/'
HERE = os.path.dirname(os.path.abspath(__file__))
GATES = {'wt-gate', 'wt-land'}
KNOWN = {o['path'] for o in json.load(open(os.path.join(HERE, '../generated-outputs.json')))['outputs']}
WRITTEN = re.compile(r'(^|/)node_modules(/|$)|\.generated\.json$|\.tsbuildinfo$|\.last\.json$|^out/site/'
                     r'|^doc/(handbook|lookbook)/|^data/catalog/orsino/')


def git(tree, *args):
    # Without optional locks: a status that writes the index back would make every tree look just used.
    return subprocess.run(['git', '--no-optional-locks', '-c', 'core.quotePath=false', '-C', tree, *args],
                          capture_output=True, text=True)


def lines(tree, *args):
    return [line for line in git(tree, *args).stdout.split('\n') if line]


def moved(tree, admin):
    """When HEAD last moved, as its log says: the file's own time is git gc's."""
    try: return int(open(os.path.join(admin, 'logs/HEAD')).read().strip().split('\n')[-1].split('\t')[0].split(' ')[-2])
    except (OSError, IndexError, ValueError): return int(git(tree, 'log', '-1', '--format=%ct').stdout or time.time())


def standing():
    """Where every process stands."""
    found = set()
    for pid in filter(str.isdigit, os.listdir('/proc')):
        try: found.add(os.readlink(f'/proc/{pid}/cwd') + '/')
        except OSError: pass
    return found


def judge(tree, busy, days):
    name = tree[len(AREA):]
    admin = git(tree, 'rev-parse', '--absolute-git-dir').stdout.strip()
    if not admin: return name, 'gone', 'no checkout'
    if any(at.startswith(tree + '/') for at in busy): return name, 'busy', 'a process stands in it'
    dirty = lines(tree, 'status', '--porcelain')
    edited = [os.path.getmtime(f) for f in (os.path.join(tree, d[3:]) for d in dirty) if os.path.exists(f)]
    if time.time() - max([moved(tree, admin), *edited]) < days * 86400:
        return name, 'busy', f'touched within {days:g} days'
    if dirty: return name, 'strip', f'{len(dirty)} uncommitted: {dirty[0][3:]}'
    own = own_files(tree)
    if own: return name, 'strip', f'{len(own)} ignored of its own: {own[0]}'
    head = git(tree, 'rev-parse', 'HEAD').stdout.strip()
    held = lines(tree, 'for-each-ref', '--contains', head, '--count=1', '--format=%(refname:short)',
                 'refs/heads', 'refs/tags', 'refs/remotes')
    return name, 'remove', held[0] if held else f'kept/{name.replace("/", "-")} {head}'


def own_files(tree):
    return [f for f in lines(tree, 'ls-files', '-o', '-i', '--exclude-standard', '-x', 'node_modules')
            if f not in KNOWN and not WRITTEN.search(f)]


def keep_edits(repo, name):
    """The tree's files as they stand, committed to a branch beside its own through an index of its own; read back."""
    tree, branch = AREA + name, 'kept/' + name.replace('/', '-')
    admin = git(tree, 'rev-parse', '--absolute-git-dir').stdout.strip()
    env = {**os.environ, 'GIT_INDEX_FILE': os.path.join(admin, 'index.kept')}

    def run(*args):
        done = subprocess.run(['git', '-C', tree, *args], capture_output=True, text=True, env=env)
        if done.returncode: raise RuntimeError(f'{args[0]}: {done.stderr.strip()[-200:]}')
        return done.stdout.strip()

    run('read-tree', 'HEAD')
    paths = [line[3:] for line in lines(tree, 'status', '--porcelain', '-uall', '--no-renames')] + own_files(tree)
    run('add', '-A', '-f', '--sparse', '--', *paths)
    made = run('commit-tree', run('write-tree'), '-p', 'HEAD', '-m', f'The edits {name} stood with, as they were')
    for path in paths:
        file = os.path.join(tree, path)
        if os.path.isfile(file) and run('rev-parse', f'{made}:{path}') != run('hash-object', '--', path):
            raise RuntimeError(f'{path} was not kept')
    run('branch', branch, made)
    os.remove(env['GIT_INDEX_FILE'])
    return branch


def give_back(repo, name, what, why):
    tree = AREA + name
    if what == 'strip' and '--keep-edits' in sys.argv:
        try: branch = keep_edits(repo, name)
        except RuntimeError as error: return f'LEFT {name}: {error}'
        gone = git(repo, 'worktree', 'remove', '--force', tree)
        return f'LEFT {name}: {gone.stderr.strip()}' if gone.returncode else f'removed {name}, its edits on {branch}'
    if what == 'strip':
        modules = os.path.join(tree, 'node_modules')
        if os.path.isdir(modules) and not os.path.islink(modules):
            subprocess.run(['rm', '-rf', '--', modules], check=True)
        return f'stripped {name}'
    if why.startswith('kept/'):
        branch, head = why.split(' ')
        made = git(repo, 'branch', branch, head)
        if made.returncode: return f'LEFT {name}: {made.stderr.strip()}'
    # Never forced: git refuses a tree changed since it was judged.
    gone = git(repo, 'worktree', 'remove', tree)
    return f'LEFT {name}: {gone.stderr.strip()}' if gone.returncode else f'removed {name} ({why})'


def main():
    args = sys.argv[1:]
    days = float(args[args.index('--days') + 1]) if '--days' in args else 1
    trees = [line[9:] for line in lines(HERE, 'worktree', 'list', '--porcelain') if line.startswith('worktree ')]
    repo, busy = trees[0], standing()
    ours = [t for t in trees[1:] if t.startswith(AREA) and t[len(AREA):] not in GATES]
    with ThreadPoolExecutor(6) as pool: judged = list(pool.map(lambda t: judge(t, busy, days), ours))
    if '--apply' not in args:
        for name, what, why in sorted(judged, key=lambda j: (j[1], j[0])): print(f'{what:7} {name}: {why}')
        print(', '.join(f'{sum(1 for j in judged if j[1] == w)} {w}' for w in ('remove', 'strip', 'busy', 'gone')))
        return
    todo = [j for j in judged if j[1] in ('remove', 'strip')]
    with ThreadPoolExecutor(4) as pool:
        for said in pool.map(lambda j: give_back(repo, *j), todo): print(said, flush=True)


main()
