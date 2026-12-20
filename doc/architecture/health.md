# Readiness by gate

Written 20 Dec 18:58 by nightly run 50664625367 (scripts/health/page-write.ts; the gates by scripts/health/gates.ts, declared in doc/architecture/mission-22/beta/gates.json and BRIEF.md §11). `scripts/support health` prints it again from health.json; `--gate <id>` gives readiness for one gate.

**Readiness for M22-beta's exit: 3 of 7 conditions met (43%). Structurally proved with criteria still unmet — Exit 7: Independent acceptance.**

## M22-beta's exit

### Exit 1: Defect gate

Readiness for this gate: 0% (not met, 0 of 1). Read from doc/architecture/mission-22/beta/BRIEF.md §11.

| Criterion | Reading | Target | Met | Blocked by |
|---|---|---|---|---|
| P0 and P1 defects live in the supported slice | 16 (1 P0) of 320 declared | 0 | not met | OR-23, OR-7614, OR-1138, OR-7110, OR-9547, OR-9660, OR-9214, OR-8125, OR-9542, OR-8129, OR-8672, OR-9665, OR-9898, OR-10041, OR-10045, OR-10295 |

### Exit 2: Trust and integrity

Readiness for this gate: 100% (met, 6 of 6). Read from doc/architecture/mission-22/beta/BRIEF.md §11.

| Criterion | Reading | Target | Met | Blocked by |
|---|---|---|---|---|
| focus parity, the clients apart | 0 | 0 | met |  |
| decisions a client makes for itself | 0 | 0 | met |  |
| the Atlas census's strict pass | passes | passes | met |  |
| kept traces replayed | 5 | at least 1 | met |  |
| adversarial walks within the invariants | test/escape-walks.test.ts | its spec kept | met |  |
| a command one atomic transaction | test/small/one-transaction.test.ts | its spec kept | met |  |

### Exit 3: Responsive play

Readiness for this gate: 0% (not met, 0 of 11). Read from doc/architecture/mission-22/beta/BRIEF.md §11.

| Criterion | Reading | Target | Met | Blocked by |
|---|---|---|---|---|
| New life to first frame (headless ms) | 3.05 s | < 1 s | not met |  |
| New life to first act answered (headless ms) | 3.14 s | < 1.5 s | not met |  |
| New life to first act pressed at once, what was held through the first frame taken up first (headless ms) | 4.45 s | < 1.5 s | not met |  |
| Median decision, act and legal actions (headless ms) | 17 ms | < 15 ms | not met |  |
| Median turn setting out on no journey (headless ms) | 61 ms | < 30 ms | not met |  |
| Median journey leg (headless ms) | 14.2 ms | < 5 ms | not met |  |
| A fresh world's start on s0, a new player's | 4.35 s to 4.43 s | < 1 s | not met |  |
| An ordinary act settled in the browser | 427 ms to 460 ms | < 300 ms | not met |  |
| Play to the first act in the browser, returning | 10.9 s to 12.3 s (stale: 2026-11-24) | < 1.5 s | not met |  |
| p95 decision, act and legal actions (headless ms) | 45 ms | its ratchet | — |  |
| p95 turn setting out on no journey (headless ms) | 117 ms | its ratchet | — |  |
| p95 journey leg (headless ms) | 48.5 ms | its ratchet | — |  |
| every budget measured within two weeks | 1 stale: play-first-act | all | not met |  |
| the start falls by deferral, measured on an equivalent workload | OR-7850 open | OR-7850 closed | not met | OR-7850 |

### Exit 4: Played quality

Readiness for this gate: 33% (not met, 2 of 6). Read from doc/architecture/mission-22/beta/BRIEF.md §11.

| Criterion | Reading | Target | Met | Blocked by |
|---|---|---|---|---|
| engage a person, gather and use supplies, explore a significant dungeon: the reference loop walked | test/features/world/the-reference-loop.pin.test.ts | its spec kept | met |  |
| confront real danger: the first fights consequential (OR-8129) | OR-8129 open | OR-8129 closed | not met | OR-8129 |
| return to a settlement that responds: a return changes the next departure (OR-2053) | OR-2053 closed | OR-2053 closed | met |  |
| the owner's report, a defect of the played row: a row's title one line, on every client (OR-8558) | OR-8558 open | OR-8558 closed | not met | OR-8558 |
| the owner's report, a defect of the played row: every row one height (OR-8485) | OR-8485 open | OR-8485 closed | not met | OR-8485 |
| cold rounds counting, each above 60 of 100 | 27, 0 above 60 | at least three, each above 60 | not met |  |

### Exit 5: Authorial leverage

Readiness for this gate: 100% (met, 5 of 5). Read from doc/architecture/mission-22/beta/BRIEF.md §11.

| Criterion | Reading | Target | Met | Blocked by |
|---|---|---|---|---|
| Mercy's forms | 4 | at least 1 | met |  |
| macro uses in World Kyr | 134 | at least 1 | met |  |
| a retained form demonstrably simplifies real authored work | OR-8097 closed | OR-8097 closed | met |  |
| Deem's output sampled, inspected and critiqued | the workbench and its study | kept | met |  |
| the corpus reviewed for pruning and enrichment | doc/history/design/corpus-review-2026-11.md | kept | met |  |
| declarations the engine still writes as Kyr | 8 | none (a direction, not this gate's) | — |  |

### Exit 6: Portable platform

Readiness for this gate: 100% (met, 3 of 3). Read from doc/architecture/mission-22/beta/BRIEF.md §11.

| Criterion | Reading | Target | Met | Blocked by |
|---|---|---|---|---|
| a non-Westernesse scenario through the public lifecycle | test/boundary-coexist.test.ts | its spec kept | met |  |
| the remaining debt enumerated (wrong-way layer edges) | 0 | counted | met |  |
| the leaks still pinned failing | 0 | counted | met |  |

### Exit 7: Independent acceptance

Readiness for this gate: 50% (not met, 1 of 2). Read from doc/architecture/mission-22/beta/BRIEF.md §11.

| Criterion | Reading | Target | Met | Blocked by |
|---|---|---|---|---|
| blind cold rounds kept | 34 | at least 3 | met |  |
| the counting rounds each above 60 of 100 | no | at least three, each above 60 | not met |  |
| what cold play found at P0 or P1, still live | 1 | 0 (a direction, not this gate's) | — | OR-1850 |

## The language track

### Gate 0: one action system and one attention lifecycle, the binding budget held

Readiness for this gate: 100% (met, 3 of 3). Read from doc/architecture/mission-22/beta/gates.json.

| Criterion | Reading | Target | Met | Blocked by |
|---|---|---|---|---|
| the instruments' one action system and one attention lifecycle | 3 of 3 rows closed | OR-7200, OR-7201, OR-127 closed | met |  |
| the compile budget kept by the experience gate | 941 (ratchets.json) | kept | met |  |
| the bind budget kept by the experience gate | 8.1 (ratchets.json) | kept | met |  |

### Gate 1: declaration identity

Readiness for this gate: 100% (met, 1 of 1). Read from doc/architecture/mission-22/beta/gates.json.

| Criterion | Reading | Target | Met | Blocked by |
|---|---|---|---|---|
| every declaration and reference has one identity and its own source span (the installation symbol table, its authored half) | 2 of 2 rows closed | OR-700, OR-1370 closed | met |  |

### Gate 2: references bound authoritatively, and one inference from words deleted

Readiness for this gate: 67% (not met, 2 of 3). Read from doc/architecture/mission-22/beta/gates.json.

| Criterion | Reading | Target | Met | Blocked by |
|---|---|---|---|---|
| every name-bearing field bound to a declaration identity (imports first) | 1 of 1 rows closed | OR-1371 closed | met |  |
| the binding carried into the conformed module and read by the runtime without a name looked up again, Action and Topic first | 1 of 1 rows closed | OR-7968 closed | met |  |
| the page and the engine read no meaning from words | 1 of 2 rows closed | OR-5201, OR-9547 closed | not met | OR-9547 |

### Gate 3: phase views

Readiness for this gate: 100% (met, 1 of 1). Read from doc/architecture/mission-22/beta/gates.json.

| Criterion | Reading | Target | Met | Blocked by |
|---|---|---|---|---|
| phase views: parsed, bound and conformed told apart by type (Resolution 6.2) | 1 of 1 rows closed | OR-8065 closed | met |  |

### Gate 4: once and done as committed-action receipts

Readiness for this gate: 100% (met, 2 of 2). Read from doc/architecture/mission-22/beta/gates.json.

| Criterion | Reading | Target | Met | Blocked by |
|---|---|---|---|---|
| an act's once and done(<act>) as a form, its receipt saved and replayed | 1 of 1 rows closed | OR-6500 closed | met |  |
| once and done read a committed-action receipt keyed by the act's identity, the done_<id> latch deleted | 1 of 1 rows closed | OR-7634 closed | met |  |

### Gate 5: the next form, by product pressure

Readiness for this gate: 100% (met, 1 of 1). Read from doc/architecture/mission-22/beta/gates.json.

| Criterion | Reading | Target | Met | Blocked by |
|---|---|---|---|---|
| the next form: an act with a person, and for an amount of gold | 2 of 2 rows closed | OR-6503, OR-6504 closed | met |  |

### Gate 6: one direct silver constructor

Readiness for this gate: 100% (met, 1 of 1). Read from doc/architecture/mission-22/beta/gates.json.

| Criterion | Reading | Target | Met | Blocked by |
|---|---|---|---|---|
| one generated family handed to the bundle as values, through the binder (OR-7970's first writer) | 1 of 1 rows closed | OR-8067 closed | met |  |

## The platform

### Separation: layers, folders and packages

Readiness for this gate: 67% (not met, 2 of 3). Read from doc/architecture/mission-22/beta/gates.json.

| Criterion | Reading | Target | Met | Blocked by |
|---|---|---|---|---|
| wrong-way layer edges | 0 | at most 0 | met |  |
| edges in folder cycles | 0 | at most 0 | met |  |
| packages made of the three (kyr-lang, kyrie-runtime, kyrie-player) | 1 (kyr-lang) | 3 | not met |  |

## Content

### The SRD, active

No target set. Read from doc/handbook/coverage.json, doc/architecture/mission-21/rules/srd-fidelity.md.

| Criterion | Reading | Target | Met | Blocked by |
|---|---|---|---|---|
| Player's Handbook: entries played faithfully or adapted | 1172 of 1233 (95%) | none set | — |  |
| Dungeon Master's Guide: entries played faithfully or adapted | 274 of 492 (56%) | none set | — |  |
| Monster Manual: entries played faithfully or adapted | 269 of 387 (70%) | none set | — |  |
| Orsino's entries executable or better | 1266 of 2651 (48%) | none set | — |  |
| catalog spells passing the SRD in resolution | 29 of 290 (123 with an SRD counterpart) | none set | — |  |

## Readings

Each line is one reading, when and whence it was read; a stale one is said as not measured.

- Fun: not measured since 29 Nov (doc/architecture/owner-verdicts.jsonl).
- Cold play: cold rounds: 34 kept, 27 counting (reference-loop v2, the terminal runner, headless: 29 to 48, the median 39); 0 above 60 of 100. Another 4 failed without a score in the same period (the tree at 3743edea1, 20 Dec 18:58).
- First quarter hour: 6 of 6 walks free of gamebreakers in their first 30 presses; 0 found (the opening walks, nightly run 50664625367, 20 Dec 18:43).
- Defects: 1 P0 and 15 P1 open in the supported slice (the tree at 3743edea1, 20 Dec 18:58).
- Experience gate: 57 of 57 measures within their bands (experience gate, nightly run 50599711621, 20 Dec 08:34).
- Performance: 0 of 6 of BRIEF.md §4's targets met; new life to first frame 3.05 s against 1 s; new life to first act answered 3.14 s against 1.5 s; new life to first act pressed at once, what was held through the first frame taken up first 4.45 s against 1.5 s; and 3 more (experience gate, nightly run 50599711621, 20 Dec 08:34).
- World: 7 world-gate targets at 87 of 100 toward their goals; atlas colours met above ground in the first hour (median, of 5) 3, its goal 5 (60); aims seen through by arriving alone (%) 24, its goal 0 (76); fights per game hour at combat places, walked 1.82, its goal 2 (91); and 4 more (world gate, nightly run 50599711621, 20 Dec 08:11).
- World guards: 44 of 45 world-gate guards hold; out: lives whose second return can buy a ware the first could not (%) at 69 (world gate, nightly run 50599711621, 20 Dec 08:11).
- Combats per game day: 1.5 a game day off the core loop, the census walks pooled (within its band) (world gate, nightly run 50599711621, 20 Dec 08:11).
- Atlas colours: 4 of the five Atlas colours both offered and taken, the median walk (reported, not held) (world gate, nightly run 50599711621, 20 Dec 08:11).
- New words: 672 words not seen before in the second hour of play, the median walk (reported, not held) (world gate, nightly run 50599711621, 20 Dec 08:11).
- Atlas census: the strict pass holds: 0 coloured claims of the first act without a ground, 0 unjustified (Atlas census, nightly run 50664625367, 20 Dec 18:58).
- Parity: the clients diverge 0 times on what they offer and 0 on focus and questions, of zero allowed (the tree at 3743edea1, 20 Dec 18:58).
- Features: 144 of 322 capabilities have a met scenario whose proof holds and no P0 or P1 open against them (161 represented, 17 with one open) (the tree at 3743edea1, 20 Dec 18:58).
- Debt: closure-lint findings 417, stranded authored content 17, moves without a worthwhile lead 1 (the tree at 3743edea1, 20 Dec 18:58).
- Exit: 4 of M22-beta's 7 exit conditions structurally proved, 0 accepted by a human (the tree at 3743edea1, 20 Dec 18:58).
- Long lives: longest life: thief 61 days (alive at the day cap), warrior 61 days (alive at the day cap), ranger 61 days (alive at the day cap), mystic 60 days (alive at the day cap), monk 60 days (alive at the day cap), mage 21 days (alive at the trip cap); 414 lives over 69 runs, 25 with a broken invariant (the soak's runs to run 69, 20 Dec 12:36).

Also read: exit 4 of 7 proved, 0 accepted · 1.5 fights a game day · 672 new words in the second hour · longest life: thief 61 days (alive at the day cap), warrior 61 days (alive at the day cap), ranger 61 days (alive at the day cap), mystic 60 days (alive at the day cap), monk 60 days (alive at the day cap), mage 21 days (alive at the trip cap).
