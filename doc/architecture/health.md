# Readiness by gate

Written 4 Dec 22:28 by a local run (scripts/health/page-write.ts; the gates by scripts/health/gates.ts, declared in doc/architecture/mission-22/beta/gates.json and BRIEF.md §11). `scripts/support health` prints it again from health.json; `--gate <id>` gives readiness for one gate.

**Readiness for M22-beta's exit: 3 of 7 conditions met (43%).**

## M22-beta's exit

### Exit 1: Defect gate

Readiness for this gate: 0% (not met, 0 of 1). Read from doc/architecture/mission-22/beta/BRIEF.md §11.

| Criterion | Reading | Target | Met | Blocked by |
|---|---|---|---|---|
| P0 and P1 defects live in the supported slice | 6 (0 P0) of 170 declared | 0 | not met | OR-23, OR-7614, OR-1138, OR-7110, OR-5201, OR-5203 |

### Exit 2: Trust and integrity

Readiness for this gate: 75% (not met, 3 of 4). Read from doc/architecture/mission-22/beta/BRIEF.md §11.

| Criterion | Reading | Target | Met | Blocked by |
|---|---|---|---|---|
| focus parity, the clients apart | 0 | 0 | met |  |
| decisions a client makes for itself | 0 | 0 | met |  |
| the Atlas census's strict pass | not read here | passes | not met |  |
| kept traces replayed | 5 | at least 1 | met |  |

### Exit 3: Responsive play

Readiness for this gate: 0% (not met, 0 of 8). Read from doc/architecture/mission-22/beta/BRIEF.md §11.

| Criterion | Reading | Target | Met | Blocked by |
|---|---|---|---|---|
| New life to first frame (headless ms) | 5.36 s | < 1 s | not met |  |
| New life to first act answered (headless ms) | 5.48 s | < 1.5 s | not met |  |
| Median decision, act and legal actions (headless ms) | 28 ms | < 15 ms | not met |  |
| Median turn setting out on no journey (headless ms) | 88 ms | < 30 ms | not met |  |
| Median journey leg (headless ms) | 53 ms | < 5 ms | not met |  |
| A fresh world's start on s0, a new player's | 3.87 s to 4 s | < 1 s | not met |  |
| An ordinary act settled in the browser | 414 ms to 592 ms | < 300 ms | not met |  |
| Play to the first act in the browser, returning | 10.9 s to 12.3 s | < 1.5 s | not met |  |

### Exit 4: Played quality

Readiness for this gate: 50% (not met, 2 of 4). Read from doc/architecture/mission-22/beta/BRIEF.md §11.

| Criterion | Reading | Target | Met | Blocked by |
|---|---|---|---|---|
| the reference loop walked | test/features/world/the-reference-loop.pin.test.ts | its spec kept | met |  |
| the owner's reports open at P0 or P1 | 12 | 0 | not met | OR-310, OR-678, OR-173, OR-75, OR-4570, OR-149, OR-2082, OR-677, AX-04, OR-1071, OR-144, OR-508 |
| each return names a causally linked change in the next departure | OR-2053 open | OR-2053 closed | not met | OR-2053 |
| cold rounds counting, each above 60 of 100 | 85, 80, 75 | three, each above 60 | met |  |

### Exit 5: Authorial leverage

Readiness for this gate: 100% (met, 2 of 2). Read from doc/architecture/mission-22/beta/BRIEF.md §11.

| Criterion | Reading | Target | Met | Blocked by |
|---|---|---|---|---|
| Mercy's forms | 4 | at least 1 | met |  |
| macro uses in World Kyr | 134 | at least 1 | met |  |
| declarations the engine still writes as Kyr | 11 | none (a direction, not this gate's) | — |  |

### Exit 6: Portable platform

Readiness for this gate: 100% (met, 2 of 2). Read from doc/architecture/mission-22/beta/BRIEF.md §11.

| Criterion | Reading | Target | Met | Blocked by |
|---|---|---|---|---|
| a non-Westernesse scenario through the public lifecycle | test/small/boundary-tethys.test.ts | its spec kept | met |  |
| the remaining debt enumerated (wrong-way layer edges) | 51 | counted | met |  |

### Exit 7: Independent acceptance

Readiness for this gate: 100% (met, 2 of 2). Read from doc/architecture/mission-22/beta/BRIEF.md §11.

| Criterion | Reading | Target | Met | Blocked by |
|---|---|---|---|---|
| blind cold rounds kept | 7 | at least 3 | met |  |
| the counting rounds each above 60 of 100 | yes | three above 60 | met |  |

## The language track

### Gate 0: one action system and one attention lifecycle, the binding budget held

Readiness for this gate: 100% (met, 3 of 3). Read from doc/architecture/mission-22/beta/gates.json.

| Criterion | Reading | Target | Met | Blocked by |
|---|---|---|---|---|
| the instruments' one action system and one attention lifecycle | 3 of 3 rows closed | OR-7200, OR-7201, OR-127 closed | met |  |
| the compile budget kept by the experience gate | 941 (scripts/quality/baseline.json) | kept | met |  |
| the bind budget kept by the experience gate | 8.1 (scripts/quality/baseline.json) | kept | met |  |

### Gate 1: declaration identity

Readiness for this gate: 0% (not met, 0 of 1). Read from doc/architecture/mission-22/beta/gates.json.

| Criterion | Reading | Target | Met | Blocked by |
|---|---|---|---|---|
| every declaration and reference has one identity and its own source span | 0 of 2 rows closed | OR-700, OR-1370 closed | not met | OR-700, OR-1370 |

### Gate 2: references bound, and one inference from words deleted

Readiness for this gate: 0% (not met, 0 of 2). Read from doc/architecture/mission-22/beta/gates.json.

| Criterion | Reading | Target | Met | Blocked by |
|---|---|---|---|---|
| every name-bearing field bound to a declaration identity | 0 of 1 rows closed | OR-1371 closed | not met | OR-1371 |
| the page and the engine read no meaning from words | 0 of 1 rows closed | OR-5201 closed | not met | OR-5201 |

### Gate 3: phase views

Readiness for this gate: 0% (not met, 0 of 1). Read from doc/architecture/mission-22/beta/gates.json.

| Criterion | Reading | Target | Met | Blocked by |
|---|---|---|---|---|
| phase views (with the owner's own system) | no row filed | a row filed and closed | not met |  |

### Gate 4: once and done as committed-action receipts

Readiness for this gate: 0% (not met, 0 of 1). Read from doc/architecture/mission-22/beta/gates.json.

| Criterion | Reading | Target | Met | Blocked by |
|---|---|---|---|---|
| an act's once and done read a receipt keyed by its identity, the latch deleted | 0 of 1 rows closed | OR-6500 closed | not met | OR-6500 |

### Gate 5: the next form, by product pressure

Readiness for this gate: 0% (not met, 0 of 1). Read from doc/architecture/mission-22/beta/gates.json.

| Criterion | Reading | Target | Met | Blocked by |
|---|---|---|---|---|
| the next form (with a person, for an amount of gold) | no row filed | a row filed and closed | not met |  |

### Gate 6: one direct silver constructor

Readiness for this gate: 0% (not met, 0 of 1). Read from doc/architecture/mission-22/beta/gates.json.

| Criterion | Reading | Target | Met | Blocked by |
|---|---|---|---|---|
| one silver form, written by the compiler and the generators alone | 0 of 1 rows closed | OR-2153 closed | not met | OR-2153 |

## The platform

### Separation: layers, folders and packages

Readiness for this gate: 0% (not met, 0 of 3). Read from doc/architecture/mission-22/beta/gates.json.

| Criterion | Reading | Target | Met | Blocked by |
|---|---|---|---|---|
| wrong-way layer edges | 51 | at most 0 | not met |  |
| edges in folder cycles | 28 | at most 0 | not met |  |
| packages made of the three (kyr-lang, kyrie-runtime, kyrie-player) | 1 (kyr-lang) | 3 | not met |  |

## Content

### The SRD, active

No target set. Read from doc/handbook/coverage.json, doc/architecture/mission-21/rules/srd-fidelity.md.

| Criterion | Reading | Target | Met | Blocked by |
|---|---|---|---|---|
| Player's Handbook: entries played faithfully or adapted | 1171 of 1233 (95%) | none set | — |  |
| Dungeon Master's Guide: entries played faithfully or adapted | 274 of 492 (56%) | none set | — |  |
| Monster Manual: entries played faithfully or adapted | 269 of 387 (70%) | none set | — |  |
| Orsino's entries executable or better | 1265 of 2651 (48%) | none set | — |  |
| catalog spells passing the SRD in resolution | 30 of 289 (122 with an SRD counterpart) | none set | — |  |

## Readings

Each line is one reading, when and whence it was read; a stale one is said as not measured.

- Fun: the owner's last verdict of play is 2 of 10, and no fifth expedition made willingly (doc/architecture/owner-verdicts.jsonl, 29 Nov).
- Cold play: the latest round, careful-reader's, scored 84 of 100 on the reference-loop rubric v1 (doc/cold-play/rounds, 5 Dec).
- First quarter hour: 6 of 6 walks free of gamebreakers in their first 30 presses; 0 found (the opening walks, nightly run 47294479790, 4 Dec 08:17).
- Defects: 0 P0 and 6 P1 open in the supported slice (the tree at a01e0354a, 4 Dec 22:28).
- Experience gate: 30 of 33 measures within their bands; out: most clauses on one screen, four first hours 38 against ≤ 26; aims narrated that the menu offers, four first hours 4 against ≤ 0; continuity census breaches 1 against ≤ 0 (experience gate, nightly run 47294479790, 4 Dec 08:33).
- Performance: 0 of 5 of BRIEF.md §4's targets met; new life to first frame 7.14 s against 1 s; new life to first act answered 7.32 s against 1.5 s; median decision, act and legal actions 27 ms against 15 ms; and 2 more (experience gate, nightly run 47294479790, 4 Dec 08:33).
- World: 7 world-gate targets at 78 of 100 toward their goals; atlas colours met above ground in the first hour (median, of 5) 3, its goal 5 (60); first-town aims handed out, not uncovered (%) 29, its goal 0 (71); fights per game hour at combat places, walked 1.45, its goal 2 (73); and 4 more (world gate, nightly run 47294479790, 4 Dec 08:13).
- World guards: 37 of 43 world-gate guards hold; out: rounds of a fight with a swarm of beasts (three or more of a kind), delved (median) at 3; coin and what a dealer pays for the level below the makers' works at 1485; what the fifth expedition brings home (coin) at -1; and 3 more (world gate, nightly run 47294479790, 4 Dec 08:13).
- Combats per game day: 2.48 a game day off the core loop, the census walks pooled (out of its band) (world gate, nightly run 47294479790, 4 Dec 08:13).
- Atlas colours: 4 of the five Atlas colours both offered and taken, the median walk (reported, not held) (world gate, nightly run 47294479790, 4 Dec 08:13).
- New words: 498 words not seen before in the second hour of play, the median walk (reported, not held) (world gate, nightly run 47294479790, 4 Dec 08:13).
- Atlas census: the strict pass holds: 0 coloured claims of the first act without a ground, 0 unjustified (Atlas census, nightly run 47294479790, 4 Dec 08:33).
- Parity: the clients diverge 0 times on what they offer and 0 on focus and questions, of zero allowed (the tree at a01e0354a, 4 Dec 22:28).
- Features: 144 of 322 capabilities have a met scenario whose proof holds and no P0 or P1 open against them (157 represented, 13 with one open) (the tree at a01e0354a, 4 Dec 22:28).
- Debt: wrong-way layer edges 51, edges in folder cycles 28, closure-lint findings 417, stranded authored content 17, moves without a worthwhile lead 1 (the tree at a01e0354a, 4 Dec 22:28).
- Exit: 3 of M22-beta's 7 exit conditions structurally proved, 0 accepted by a human (the tree at a01e0354a, 4 Dec 22:28).
- Long lives: longest life: ranger 61 days, warrior 61 days, monk 60 days, thief 27 days, mystic 18 days, mage 17 days; 24 lives over 4 runs, 3 with a broken invariant (the soak's runs to run 4, 4 Dec 06:43).

Also read: the owner's fun 2/10 · exit 3 of 7 proved, 0 accepted · 2.48 fights a game day · 498 new words in the second hour · debt 51 wrong-way edges, 28 in cycles, 417 lint findings · longest life: ranger 61 days, warrior 61 days, monk 60 days, thief 27 days, mystic 18 days, mage 17 days.
