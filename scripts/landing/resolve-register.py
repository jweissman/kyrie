#!/usr/bin/env python3
# Resolve a rebase's conflicts in the register's files, three-way by row id against the merge base: a row takes the
# side that changed it from the base (both changed: the commit being applied); rows only one side has are kept.
#   record.md (one line a row): by table row; register-kinds.json: semantically (json.dumps indent 1, its own form);
#   features.json and registers-migration.json: their conflicted "ID": "value" pairs; bugs.md by table row, as the
#   register; a feature file (doc/features/*.feature): both sides' scenarios, ours first. Exit 2 if any is unresolved.
import json, re, subprocess, sys
def stage(n, p):
    r = subprocess.run(['git', 'show', f':{n}:{p}'], capture_output=True, text=True)
    return r.stdout if r.returncode == 0 else ''
def pick(k, base, ours, theirs):
    if k in theirs and theirs.get(k) != base.get(k): return theirs[k]
    return ours.get(k, theirs.get(k))
def merge3(base, ours, theirs):
    if not all(isinstance(x, dict) for x in (ours, theirs)): return theirs if theirs != base else ours
    base = base if isinstance(base, dict) else {}
    out = {}
    for k in list(ours) + [k for k in theirs if k not in ours]:
        if k in ours and k in theirs: out[k] = merge3(base.get(k), ours[k], theirs[k])
        elif k in theirs: out[k] = theirs[k] if k not in base or theirs[k] != base[k] else None
        else: out[k] = ours[k] if k not in base or ours[k] != base[k] else None
        if out[k] is None and k not in (ours if k in ours else theirs): del out[k]
    # a key one side deleted and the other left as the base: deleted
    for k in list(out):
        if k in base and ((k not in ours and theirs.get(k) == base[k]) or (k not in theirs and ours.get(k) == base[k])): del out[k]
    return out
HUNK = re.compile(r'<<<<<<< [^\n]*\n(.*?)=======\n(.*?)>>>>>>> [^\n]*\n', re.S)
ROW = lambda l: (re.match(r'\s*\|\s*([A-Z]+-\d+)\s*\|', l) or [None, l])[1]
PAIR = re.compile(r'"([A-Z]+-\d+)"\s*:\s*"([^"]*)"')
# A file with its conflicts resolved, from its text with their marks in it and its three versions; raises where it cannot.
def resolved(p, s, was, ours, theirs):
    if p.endswith('test/timings.json'):
        # Each spec's kept time: the union, the commit being applied winning where both changed (indent 2, its form).
        return json.dumps(merge3(json.loads(was or '{}'), json.loads(ours), json.loads(theirs)), indent=2) + '\n'
    if p.endswith('register-kinds.json'):
        return json.dumps(merge3(json.loads(was or '{}'), json.loads(ours), json.loads(theirs)), indent=1,
            ensure_ascii=False) + '\n'
    if p.endswith('.feature'):
        # Scenarios added at a file's end on both sides: both kept, ours first, a blank line between.
        both = lambda m: m.group(1) + ('\n' if m.group(1).strip() and m.group(2).strip() and not m.group(1).endswith('\n\n') else '') + m.group(2)
        return HUNK.sub(both, s)
    if p.endswith('.md'):
        base = {ROW(l): l for l in was.split('\n') if l}
        def res(m):
            o = [l for l in m.group(1).split('\n') if l]; t = [l for l in m.group(2).split('\n') if l]
            od = {ROW(l): l for l in o}; td = {ROW(l): l for l in t}
            gone = lambda k: k in base and ((k not in od and td.get(k) == base[k]) or (k not in td and od.get(k) == base[k]))
            out = [pick(ROW(l), base, od, td) for l in o if not gone(ROW(l))] + [l for l in t if ROW(l) not in od and not gone(ROW(l))]
            return '\n'.join(out) + '\n'
    else:
        base = dict(PAIR.findall(was))
        def res(m):
            od = dict(PAIR.findall(m.group(1))); td = dict(PAIR.findall(m.group(2)))
            ks = list(od) + [k for k in td if k not in od]
            # deleted on one side and left as the base on the other: deleted
            ks = [k for k in ks if not (k in base and ((k not in od and td.get(k) == base[k]) or (k not in td and od.get(k) == base[k])))]
            # Lines that hold no row's pair (the pins' placements: "conflict/parley": "fight", …) kept from both sides,
            # verbatim, ours first: they had been dropped, and every pin placed on either side with them (27 November).
            other = [l for l in m.group(1).split('\n') + m.group(2).split('\n') if l.strip() and not PAIR.search(l)]
            kept = list(dict.fromkeys(l if l.rstrip().endswith(',') else l.rstrip() + ',' for l in other))
            return ''.join(l + '\n' for l in kept) + ''.join(f'  "{k}": "{pick(k, base, od, td)}",\n' for k in ks)
    s = HUNK.sub(res, s)
    if p.endswith('.json'):
        # A hunk's pairs are written each with its comma: where the hunk closed an object, drop the last.
        s = re.sub(r',(\s*\n\s*[}\]])', r'\1', s)
        json.loads(s)
    return s
# As git's merge driver (.gitattributes: merge=register; merge-drivers.sh), so that a plain rebase, a cherry-pick and a
# stack resolve them too, in a worktree of anyone's: %O %A %B %P, the result written to %A. Nobody reads what a driver
# has merged, so it takes only what cannot be read two ways, and leaves the rest a conflict (for rebase-register.sh, or
# a person): in a table, hunks of rows alone, no row of them changed on both sides; in a feature file, scenarios both
# sides added at one place.
def driver(o, a, b, p):
    def merged(*how): return subprocess.run(['git', 'merge-file', '-p', *how, a, o, b], capture_output=True, text=True)
    r = merged()
    if r.returncode < 0 or r.returncode > 127: return 1
    s, was, ours, theirs = r.stdout, *(open(f).read() for f in (o, a, b))
    if r.returncode:
        lines = [l for m in HUNK.finditer(s) for l in (m.group(1) + m.group(2)).split('\n') if l.strip()]
        of = lambda text: {ROW(l): l for l in text.split('\n') if ROW(l) != l}
        was_, a_, b_ = of(was), of(ours), of(theirs)
        rows = p.endswith('.md') and all(ROW(l) != l for l in lines) \
            and not any(k in b_ and b_[k] != l and was_.get(k) not in (l, b_[k]) for k, l in a_.items())
        added = p.endswith('.feature') and not re.search(r'^\|{7}[^\n]*\n(?!=======\n)', merged('--diff3').stdout, re.M)
        if not (rows or added or p.endswith('.json')):
            open(a, 'w').write(s)
            return 1
        try: s = resolved(p, s, was, ours, theirs)
        except Exception:
            open(a, 'w').write(s)
            return 1
    open(a, 'w').write(s)
    return 0
if sys.argv[1:2] == ['--driver']: sys.exit(driver(*sys.argv[2:6]))
bad = 0
for p in sys.argv[1:]:
    try: s = resolved(p, open(p).read(), *(stage(n, p) for n in (1, 2, 3)))
    except Exception as e: print(f'unresolved {p}: {e}'); bad = 1; continue
    open(p, 'w').write(s)
sys.exit(2 if bad else 0)
