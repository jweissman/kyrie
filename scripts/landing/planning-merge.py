#!/usr/bin/env python3
# Resolve a conflict in doc/architecture/mission-22/planning.json by three ways: ours (:2:, main's in a rebase) kept,
# then what theirs (:3:) changed from the base (:1:) applied by id: an entry they added is added (theirs' own version
# where ours has none), one they removed is removed. A union of both sides had kept an entry twice when its owner's
# words changed on one side (13 blockers over 10), and brought back rows main had dropped.
import json,subprocess
f='doc/architecture/mission-22/planning.json'
def show(s):
    try: return json.loads(subprocess.check_output(['git','show',f':{s}:{f}'],stderr=subprocess.DEVNULL))
    except Exception: return {}
o,t,b=show(2),show(3),show(1)
def key(x): return x.get('id') if isinstance(x,dict) else json.dumps(x,sort_keys=True)
def merge(ours,theirs,base):
    for k,v in theirs.items():
        bv=base.get(k) if isinstance(base,dict) else None
        if k not in ours:
            if bv is None: ours[k]=v
            continue
        a=ours[k]
        if isinstance(a,list) and isinstance(v,list):
            bk={key(x) for x in (bv or [])}; tk={key(x) for x in v}; ak={key(x) for x in a}
            added=[x for x in v if key(x) not in bk and key(x) not in ak]
            removed=bk-tk
            ours[k]=[x for x in a if key(x) not in removed]+added
        elif isinstance(a,dict) and isinstance(v,dict): merge(a,v,bv if isinstance(bv,dict) else {})
    if isinstance(base,dict):
        for k in list(ours.keys()):
            if k in base and k not in theirs and isinstance(base[k],(str,int,float)) : ours.pop(k)
merge(o,t,b)
sl=o.get('slice',{}); out=set(sl.get('outside',{}))
if 'members' in sl: sl['members']=[m for m in sl['members'] if m not in out]
open(f,'w').write(json.dumps(o,indent=1,ensure_ascii=False)+"\n"); subprocess.run(['git','add',f])
