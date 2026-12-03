# Project health

Written 3 Dec 08:31 by nightly run 47063753929 (scripts/health/page-write.ts); `scripts/support health` prints it again from health.json, a stale line said as not measured. Each line is one reading, when and whence it was read; the meter scores only what is fresh.

```
Health  54  ████████████████░░░░░░░░░░░░░░  10 of 10 meters read
Why: speed 0, 0 of 5 speed targets met; fun 20, the owner's play 2/10, no fifth expedition (29 Nov).

  Fun         ██░░░░░░░░  20  the owner's play 2/10, no fifth expedition (29 Nov)
  Cold play   █████████░  85  aim-follower 85/100 (29 Nov)
  Defects     ██████░░░░  60  0 P0, 8 P1 in the slice
  Experience  █████████░  91  30 of 33 measures in band
  Speed       ░░░░░░░░░░   0  0 of 5 speed targets met
  World       ████████░░  80  37 of 46 world measures hold
  Atlas       ████████░░  80  4 of 5 colours offered and taken; every claim grounded
  Parity      ███░░░░░░░  30  7 divergences between clients
  Features    █████░░░░░  48  154 of 321 capabilities proved
  Exit        ████░░░░░░  43  3 of 7 exit conditions proved, 0 accepted

  Not scored: 2.2 fights a game day · 504 new words in the second hour · debt 53 wrong-way edges, 228 in cycles, 417 lint findings.
```

- Fun: the owner's last verdict of play is 2 of 10, and no fifth expedition made willingly (doc/architecture/owner-verdicts.jsonl, 29 Nov).
- Cold play: the latest round, aim-follower's, scored 85 of 100 on the first-hour rubric v1 (doc/cold-play/rounds, 29 Nov).
- Defects: 0 P0 and 8 P1 open in the supported slice (the tree at acb6d8b33, 3 Dec 08:31).
- Experience gate: 30 of 33 measures within their bands; out: most clauses on one screen, four first hours 28 against ≤ 26; aims narrated that the menu offers, four first hours 3 against ≤ 0; continuity census breaches 1 against ≤ 0 (experience gate, nightly run 47063753929, 3 Dec 08:31).
- Performance: 0 of 5 of BRIEF.md §4's targets met; new life to first frame 6.33 s against 1 s; new life to first act answered 6.47 s against 1.5 s; median decision, act and legal actions 21 ms against 15 ms; and 2 more (experience gate, nightly run 47063753929, 3 Dec 08:31).
- World: 37 of 46 world-gate measures hold; out: fights per game hour at combat places, walked at 0.82; rounds of a fight with a swarm of beasts (three or more of a kind), delved (median) at 3; first-hour aims met in every seed (%) at 6; and 6 more (world gate, nightly run 47063753929, 3 Dec 08:14).
- Combats per game day: 2.2 a game day off the core loop, the census walks pooled (out of its band) (world gate, nightly run 47063753929, 3 Dec 08:14).
- Atlas colours: 4 of the five Atlas colours both offered and taken, the median walk (reported, not held) (world gate, nightly run 47063753929, 3 Dec 08:14).
- New words: 504 words not seen before in the second hour of play, the median walk (reported, not held) (world gate, nightly run 47063753929, 3 Dec 08:14).
- Atlas census: the strict pass holds: 0 coloured claims of the first act without a ground, 0 unjustified (Atlas census, nightly run 47063753929, 3 Dec 08:31).
- Parity: the clients diverge 0 times on what they offer and 7 on focus and questions, of zero allowed (the tree at acb6d8b33, 3 Dec 08:31).
- Features: 154 of 321 capabilities have a met scenario whose proof holds, which says they can be tested, not that they are good (the tree at acb6d8b33, 3 Dec 08:31).
- Debt: wrong-way layer edges 53, edges in folder cycles 228, closure-lint findings 417, stranded authored content 17, moves without a worthwhile lead 1 (the tree at acb6d8b33, 3 Dec 08:31).
- Exit: 3 of M22-beta's 7 exit conditions structurally proved, 0 accepted by a human (the tree at acb6d8b33, 3 Dec 08:31).
