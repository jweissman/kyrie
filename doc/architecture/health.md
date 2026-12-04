# Beta readiness

Written 4 Dec 04:11 by nightly run 47063753929, rescored by OR-7493 (scripts/health/page-write.ts); `scripts/support health` prints it again from health.json, a stale line said as not measured. Each line is one reading, when and whence it was read; the meter scores only what is fresh.

```
Beta readiness  57  █████████████████░░░░░░░░░░░░░  6 of 6 columns read
Weakest: defects 0, 0 P0, 6 P1 in the slice.

Play            ██████████ 100
  Cold play                  —  not yet read on the reference loop's rubric
  Opening       ██████████ 100  6 of 6 opening walks free of gamebreakers

Trust           █████████░  90
  Parity        ██████████ 100  0 divergences between clients
  Experience    █████████░  91  30 of 33 measures in band (3 Dec)
  Guards        █████████░  90  35 of 39 guards hold (3 Dec)
  Atlas         ████████░░  80  4 of 5 colours offered and taken (3 Dec); every claim grounded

World           ███████░░░  72  7 targets 72/100 toward their goals (3 Dec)

Speed           ███░░░░░░░  34  0 of 5 speed targets met (3 Dec)

Defects         ░░░░░░░░░░   0  0 P0, 6 P1 in the slice

Breadth         ████░░░░░░  44  142 of 321 capabilities proved, no P0/P1 against them

  Not scored: the owner's fun 2/10 · exit 3 of 7 proved, 0 accepted · 2.2 fights a game day · 504 new words in the second hour · debt 51 wrong-way edges, 228 in cycles, 417 lint findings.
```

- Fun: the owner's last verdict of play is 2 of 10, and no fifth expedition made willingly (doc/architecture/owner-verdicts.jsonl, 29 Nov).
- Cold play: the latest round, aim-follower's, scored 85 of 100 on the first-hour rubric v1 (doc/cold-play/rounds, 29 Nov).
- First quarter hour: 6 of 6 walks free of gamebreakers in their first 30 presses; 0 found (the opening walks, nightly run 47063753929, rescored by OR-7493, 4 Dec 04:09).
- Defects: 0 P0 and 6 P1 open in the supported slice (the tree at 74eab1a3b, 4 Dec 04:11).
- Experience gate: 30 of 33 measures within their bands; out: most clauses on one screen, four first hours 28 against ≤ 26; aims narrated that the menu offers, four first hours 3 against ≤ 0; continuity census breaches 1 against ≤ 0 (experience gate, nightly run 47063753929, rescored by OR-7493, 3 Dec 08:31).
- Performance: 0 of 5 of BRIEF.md §4's targets met; new life to first frame 6.33 s against 1 s; new life to first act answered 6.47 s against 1.5 s; median decision, act and legal actions 21 ms against 15 ms; and 2 more (experience gate, nightly run 47063753929, rescored by OR-7493, 3 Dec 08:31).
- World: 7 world-gate targets at 72 of 100 toward their goals; fights per game hour at combat places, walked 0.82, its goal 2 (41); atlas colours met above ground in the first hour (median, of 5) 3, its goal 5 (60); first-town aims handed out, not uncovered (%) 31, its goal 0 (69); and 4 more (world gate, nightly run 47063753929, rescored by OR-7493, 3 Dec 08:14).
- World guards: 35 of 39 world-gate guards hold; out: rounds of a fight with a swarm of beasts (three or more of a kind), delved (median) at 3; expeditions to afford the second rung (its first ware) at 7; what the fifth expedition brings home (coin) at 21; and 1 more (world gate, nightly run 47063753929, rescored by OR-7493, 3 Dec 08:14).
- Combats per game day: 2.2 a game day off the core loop, the census walks pooled (out of its band) (world gate, nightly run 47063753929, rescored by OR-7493, 3 Dec 08:14).
- Atlas colours: 4 of the five Atlas colours both offered and taken, the median walk (reported, not held) (world gate, nightly run 47063753929, rescored by OR-7493, 3 Dec 08:14).
- New words: 504 words not seen before in the second hour of play, the median walk (reported, not held) (world gate, nightly run 47063753929, rescored by OR-7493, 3 Dec 08:14).
- Atlas census: the strict pass holds: 0 coloured claims of the first act without a ground, 0 unjustified (Atlas census, nightly run 47063753929, 3 Dec 08:31).
- Parity: the clients diverge 0 times on what they offer and 0 on focus and questions, of zero allowed (the tree at 74eab1a3b, 4 Dec 04:11).
- Features: 142 of 321 capabilities have a met scenario whose proof holds and no P0 or P1 open against them (155 represented, 13 with one open) (the tree at 74eab1a3b, 4 Dec 04:11).
- Debt: wrong-way layer edges 51, edges in folder cycles 228, closure-lint findings 417, stranded authored content 17, moves without a worthwhile lead 1 (the tree at 74eab1a3b, 4 Dec 04:11).
- Exit: 3 of M22-beta's 7 exit conditions structurally proved, 0 accepted by a human (the tree at 74eab1a3b, 4 Dec 04:11).
- Long lives: not measured.
