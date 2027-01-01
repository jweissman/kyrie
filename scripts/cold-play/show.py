import sys,json
# The turns as the page showed them: its words, then its rows by number, those behind its other rows and marks folded.
#   show.py <out.jsonl>               every turn so far (a path, since a sandbox may refuse a redirect); stdin without one
#   show.py <out.jsonl> more          the last turn's folded rows, by number
#   show.py <out.jsonl> pick <n|aN>   the move that takes row n, or follows aim N, as the runner reads it (send.sh)
#   show.py <out.jsonl> after <n>     the turns after the first n, as send.sh prints what came of a move
#   show.py … full                    the folded rows with every turn, and each row's id
args=sys.argv[1:]
path=next((a for a in args if a.endswith(".jsonl")),None)
full="full" in args
# One put into a pack is a row for each thing and each pack: counted, and listed by "full" alone (OR-14178).
def packing(a): return a["id"].startswith("put_item") or "/0:Put in" in a["id"]
def words(a):
  more=[x for x in [*(a.get("aspects") or []),a.get("marks"),a.get("minutes") and "%s min"%a["minutes"]] if x]
  return a["label"]+(" · "+" · ".join(str(x) for x in more) if more else "")
def rows(d):
  o=d.get("offer") or {}
  return o.get("primary",[]),o.get("rest",[])
# An aim the page has a row to follow, wherever the row is; followed already, or with none, it has no number.
def followed(d):
  ids={a["id"] for part in rows(d) for a in part}
  return [a for a in d.get("aims",[]) if "follow:"+a["id"] in ids and not a.get("followed")]
def folded(d):
  primary,rest=rows(d); hid=0
  for n,a in enumerate(rest,len(primary)+1):
    if packing(a) and not full: hid+=1
    else: print("  %3d  %s%s"%(n,words(a),"   ["+a["id"]+"]" if full else ""))
  if hid: print("  (and %d rows that put one thing in one pack)"%hid)
# What the page said before and still says (the log alone is read from the top: news that only stayed where it was had been
# read as told again, three times of one find of coins: OR-14264). Nothing is left out.
stood=set()
def turn(d):
  print("== turn",d.get("turn"),d.get("moment"),"| at",d.get("at"),"|",d.get("you"),*(["| purse",d["purse"]] if d.get("purse") is not None else []))
  if d.get("did"): print("  (you pressed: %s)"%d["did"])
  # What asks before it is done was pressed once, and is not done (OR-14269).
  if d.get("asks"): print("  (not done yet: %s. The page says below what it would do: press it again to do it, or anything else to leave it)"%d["asks"])
  # A row is drawn among the page's words with what stands beside it ("Should be won"): said once, by its number. The
  # longest words first, and each line once: "Joyce Bywater: light a candle" is a row of its own, and no note of the row
  # "Joyce Bywater" (OR-14269).
  lines=list(d.get("scene",{}).get("lines",[])); beside={}
  for a in sorted(rows(d)[0],key=lambda a: -len(a["label"])):
    at=next((i for i in reversed(range(len(lines))) if a["label"] and lines[i].startswith(a["label"])),None)
    if at is not None: beside[a["id"]]=lines.pop(at)[len(a["label"]):].strip(" ·")
  for x in lines: print("  =" if x in stood else "  >",x)
  stood.clear(); stood.update(lines)
  for k in d:
    # The runner's instruments (what an act changed, what still holds) are the measures', never the player's (CL-61).
    if k not in ("turn","moment","scene","offer","purse","you","aim","aims","at","changed","kept","did","asks"): print("  ["+k+"]",json.dumps(d[k],ensure_ascii=False)[:1500])
  free=[a["id"] for a in followed(d)]
  for a in d.get("aims",[]): print("  aim%s %s%s"%(" a%d"%(free.index(a["id"])+1) if a["id"] in free else "",a["text"]," (followed)" if a.get("followed") else ""))
  primary,rest=rows(d)
  for n,a in enumerate(primary,1): print("  %3d  %s%s%s"%(n,words(a)," · "+beside[a["id"]] if beside.get(a["id"]) else "","   ["+a["id"]+"]" if full else ""))
  if full: folded(d)
  elif rest: print("  (%d more behind the page's other rows and marks: more)"%len(rest))
def last(all): return next((d for d in reversed(all) if d.get("offer")),{})
def read():
  for l in (open(path) if path else sys.stdin):
    try: yield json.loads(l)
    except Exception: print("RAW",l[:2000])
def pick(d,what):
  primary,rest=rows(d); both=[*primary,*rest]; free=followed(d)
  if what[:1]=="a" and what[1:].isdigit() and 0<int(what[1:])<=len(free): return json.dumps({"follow":free[int(what[1:])-1]["id"]})
  if what.isdigit() and 0<int(what)<=len(both): return json.dumps({"act":both[int(what)-1]["id"]},ensure_ascii=False)
  sys.exit("No row %s: the page has 1 to %d, and %d to %d under more%s."%(what,len(primary),len(primary)+1,len(both),", and aims a1 to a%d"%len(free) if free else ""))
if "pick" in args: print(pick(last(list(read())),args[args.index("pick")+1]))
elif "more" in args: folded(last(list(read())))
else:
  after=int(args[args.index("after")+1]) if "after" in args else 0
  for n,d in enumerate(read(),1):
    if n>after: turn(d)
    else: stood.clear(); stood.update(d.get("scene",{}).get("lines",[]))
