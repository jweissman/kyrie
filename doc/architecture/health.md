# Project health

Written 2 Dec 08:31 by nightly run 46838421554 (scripts/health/page-write.ts); `scripts/support health` prints it again from health.json, a stale line said as not measured. Each line is one reading, when and whence it was read; the meter scores only what is fresh.

```
Health  55  █████████████████░░░░░░░░░░░░░  10 of 10 meters read
Why: speed 0, 0 of 5 speed targets met; fun 20, the owner's play 2/10, no fifth expedition (29 Nov).

  Fun         ██░░░░░░░░  20  the owner's play 2/10, no fifth expedition (29 Nov)
  Cold play   █████████░  85  aim-follower 85/100 (29 Nov)
  Defects     ███████░░░  70  0 P0, 6 P1 in the slice
  Experience  █████████░  91  30 of 33 measures in band
  Speed       ░░░░░░░░░░   0  0 of 5 speed targets met
  World       █████████░  87  40 of 46 world measures hold
  Atlas       ████████░░  80  4 of 5 colours offered and taken; every claim grounded
  Parity      ███░░░░░░░  30  7 divergences between clients
  Features    █████░░░░░  48  154 of 321 capabilities proved
  Exit        ████░░░░░░  43  3 of 7 exit conditions proved, 0 accepted

  Not scored: 2.36 fights a game day · 504 new words in the second hour · debt 62 wrong-way edges, 546 in cycles, 417 lint findings.
```

- Fun: the owner's last verdict of play is 2 of 10, and no fifth expedition made willingly (doc/architecture/owner-verdicts.jsonl, 29 Nov).
- Cold play: the latest round, aim-follower's, scored 85 of 100 on the first-hour rubric v1 (doc/cold-play/rounds, 29 Nov).
- Defects: 0 P0 and 6 P1 open in the supported slice (the tree at 64e2337a8, 2 Dec 08:31).
- Experience gate: 30 of 33 measures within their bands; out: heap kept a turn, warrior walk (KB) 1976 against ≤ 1381.5; most clauses on one screen, four first hours 28 against ≤ 26; aims narrated that the menu offers, four first hours 4 against ≤ 0 (experience gate, nightly run 46838421554, 2 Dec 08:31).
- Performance: 0 of 5 of BRIEF.md §4's targets met; new life to first frame 6.87 s against 1 s; new life to first act answered 7.03 s against 1.5 s; median decision, act and legal actions 22 ms against 15 ms; and 2 more (experience gate, nightly run 46838421554, 2 Dec 08:31).
- World: 40 of 46 world-gate measures hold; out: kinds of answer to what is met below, over five expeditions at 5; first-hour aims met in every seed (%) at 6; aims seen through by arriving alone (%) at 23; and 3 more (world gate, nightly run 46838421554, 2 Dec 08:15).
- Combats per game day: 2.36 a game day off the core loop, the census walks pooled (out of its band) (world gate, nightly run 46838421554, 2 Dec 08:15).
- Atlas colours: 4 of the five Atlas colours both offered and taken, the median walk (reported, not held) (world gate, nightly run 46838421554, 2 Dec 08:15).
- New words: 504 words not seen before in the second hour of play, the median walk (reported, not held) (world gate, nightly run 46838421554, 2 Dec 08:15).
- Atlas census: the strict pass holds: 0 coloured claims of the first act without a ground, 0 unjustified (Atlas census, nightly run 46838421554, 2 Dec 08:31).
- Parity: the clients diverge 0 times on what they offer and 7 on focus and questions, of zero allowed (the tree at 64e2337a8, 2 Dec 08:31).
- Features: 154 of 321 capabilities have a met scenario whose proof holds, which says they can be tested, not that they are good (the tree at 64e2337a8, 2 Dec 08:31).
- Debt: wrong-way layer edges 62, edges in folder cycles 546, closure-lint findings 417, stranded authored content 17, moves without a worthwhile lead 1 (the tree at 64e2337a8, 2 Dec 08:31).
- Exit: 3 of M22-beta's 7 exit conditions structurally proved, 0 accepted by a human (the tree at 64e2337a8, 2 Dec 08:31).
