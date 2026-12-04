# Beta readiness

Written 4 Dec 08:33 by nightly run 47294479790 (scripts/health/page-write.ts); `scripts/support health` prints it again from health.json, a stale line said as not measured. Each line is one reading, when and whence it was read; the meter scores only what is fresh.

```
Beta readiness  55  █████████████████░░░░░░░░░░░░░  6 of 6 columns read
Weakest: defects 0, 0 P0, 6 P1 in the slice.

Play            █████████░  92
  Cold play     ████████░░  84  careful-reader 84/100 (5 Dec)
  Opening       ██████████ 100  6 of 6 opening walks free of gamebreakers

Trust           █████████░  89
  Parity        ██████████ 100  0 divergences between clients
  Experience    █████████░  91  30 of 33 measures in band
  Guards        █████████░  86  37 of 43 guards hold
  Atlas         ████████░░  80  4 of 5 colours offered and taken; every claim grounded

World           ████████░░  78  7 targets 78/100 toward their goals

Speed           ███░░░░░░░  27  0 of 5 speed targets met

Defects         ░░░░░░░░░░   0  0 P0, 6 P1 in the slice

Breadth         ████░░░░░░  44  143 of 322 capabilities proved, no P0/P1 against them

  Not scored: the owner's fun 2/10 · exit 4 of 7 proved, 0 accepted · 2.48 fights a game day · 498 new words in the second hour · debt 51 wrong-way edges, 228 in cycles, 417 lint findings · longest life: ranger 61 days, warrior 61 days, monk 60 days, thief 27 days, mystic 18 days, mage 17 days.
```

- Fun: the owner's last verdict of play is 2 of 10, and no fifth expedition made willingly (doc/architecture/owner-verdicts.jsonl, 29 Nov).
- Cold play: the latest round, careful-reader's, scored 84 of 100 on the reference-loop rubric v1 (doc/cold-play/rounds, 5 Dec).
- First quarter hour: 6 of 6 walks free of gamebreakers in their first 30 presses; 0 found (the opening walks, nightly run 47294479790, 4 Dec 08:17).
- Defects: 0 P0 and 6 P1 open in the supported slice (the tree at 2d2993307, 4 Dec 08:33).
- Experience gate: 30 of 33 measures within their bands; out: most clauses on one screen, four first hours 38 against ≤ 26; aims narrated that the menu offers, four first hours 4 against ≤ 0; continuity census breaches 1 against ≤ 0 (experience gate, nightly run 47294479790, 4 Dec 08:33).
- Performance: 0 of 5 of BRIEF.md §4's targets met; new life to first frame 7.14 s against 1 s; new life to first act answered 7.32 s against 1.5 s; median decision, act and legal actions 27 ms against 15 ms; and 2 more (experience gate, nightly run 47294479790, 4 Dec 08:33).
- World: 7 world-gate targets at 78 of 100 toward their goals; atlas colours met above ground in the first hour (median, of 5) 3, its goal 5 (60); first-town aims handed out, not uncovered (%) 29, its goal 0 (71); fights per game hour at combat places, walked 1.45, its goal 2 (73); and 4 more (world gate, nightly run 47294479790, 4 Dec 08:13).
- World guards: 37 of 43 world-gate guards hold; out: rounds of a fight with a swarm of beasts (three or more of a kind), delved (median) at 3; coin and what a dealer pays for the level below the makers' works at 1485; what the fifth expedition brings home (coin) at -1; and 3 more (world gate, nightly run 47294479790, 4 Dec 08:13).
- Combats per game day: 2.48 a game day off the core loop, the census walks pooled (out of its band) (world gate, nightly run 47294479790, 4 Dec 08:13).
- Atlas colours: 4 of the five Atlas colours both offered and taken, the median walk (reported, not held) (world gate, nightly run 47294479790, 4 Dec 08:13).
- New words: 498 words not seen before in the second hour of play, the median walk (reported, not held) (world gate, nightly run 47294479790, 4 Dec 08:13).
- Atlas census: the strict pass holds: 0 coloured claims of the first act without a ground, 0 unjustified (Atlas census, nightly run 47294479790, 4 Dec 08:33).
- Parity: the clients diverge 0 times on what they offer and 0 on focus and questions, of zero allowed (the tree at 2d2993307, 4 Dec 08:33).
- Features: 143 of 322 capabilities have a met scenario whose proof holds and no P0 or P1 open against them (156 represented, 13 with one open) (the tree at 2d2993307, 4 Dec 08:33).
- Debt: wrong-way layer edges 51, edges in folder cycles 228, closure-lint findings 417, stranded authored content 17, moves without a worthwhile lead 1 (the tree at 2d2993307, 4 Dec 08:33).
- Exit: 4 of M22-beta's 7 exit conditions structurally proved, 0 accepted by a human (the tree at 2d2993307, 4 Dec 08:33).
- Long lives: longest life: ranger 61 days, warrior 61 days, monk 60 days, thief 27 days, mystic 18 days, mage 17 days; 24 lives over 4 runs, 3 with a broken invariant (the soak's runs to run 4, 4 Dec 06:43).
