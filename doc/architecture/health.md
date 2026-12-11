# Readiness by gate

Written 11 Dec 08:29 by nightly run 48741874885 (scripts/health/page-write.ts; the gates by scripts/health/gates.ts, declared in doc/architecture/mission-22/beta/gates.json and BRIEF.md §11). `scripts/support health` prints it again from health.json; `--gate <id>` gives readiness for one gate.

**Readiness for M22-beta's exit: 4 of 7 conditions met (57%).**

## M22-beta's exit

### Exit 1: Defect gate

Readiness for this gate: 0% (not met, 0 of 1). Read from doc/architecture/mission-22/beta/BRIEF.md §11.

| Criterion | Reading | Target | Met | Blocked by |
|---|---|---|---|---|
| P0 and P1 defects live in the supported slice | 14 (0 P0) of 211 declared | 0 | not met | OR-23, OR-7614, OR-1138, OR-7110, OR-5201, OR-5203, OR-8094, OR-8097, OR-8098, OR-8125, OR-8129, OR-8131, OR-8133, OR-8300 |

### Exit 2: Trust and integrity

Readiness for this gate: 100% (met, 4 of 4). Read from doc/architecture/mission-22/beta/BRIEF.md §11.

| Criterion | Reading | Target | Met | Blocked by |
|---|---|---|---|---|
| focus parity, the clients apart | 0 | 0 | met |  |
| decisions a client makes for itself | 0 | 0 | met |  |
| the Atlas census's strict pass | passes | passes | met |  |
| kept traces replayed | 5 | at least 1 | met |  |

### Exit 3: Responsive play

Readiness for this gate: 0% (not met, 0 of 8). Read from doc/architecture/mission-22/beta/BRIEF.md §11.

| Criterion | Reading | Target | Met | Blocked by |
|---|---|---|---|---|
| New life to first frame (headless ms) | 6.33 s | < 1 s | not met |  |
| New life to first act answered (headless ms) | 6.49 s | < 1.5 s | not met |  |
| Median decision, act and legal actions (headless ms) | 24 ms | < 15 ms | not met |  |
| Median turn setting out on no journey (headless ms) | 82 ms | < 30 ms | not met |  |
| Median journey leg (headless ms) | 15.5 ms | < 5 ms | not met |  |
| A fresh world's start on s0, a new player's | 3.87 s to 4 s | < 1 s | not met |  |
| An ordinary act settled in the browser | 427 ms to 460 ms | < 300 ms | not met |  |
| Play to the first act in the browser, returning | 10.9 s to 12.3 s | < 1.5 s | not met |  |

### Exit 4: Played quality

Readiness for this gate: 50% (not met, 2 of 4). Read from doc/architecture/mission-22/beta/BRIEF.md §11.

| Criterion | Reading | Target | Met | Blocked by |
|---|---|---|---|---|
| the reference loop walked | test/features/world/the-reference-loop.pin.test.ts | its spec kept | met |  |
| the owner's reports open at P0 or P1 | 26 | 0 | not met | OR-8025, OR-8489, OR-310, OR-678, OR-8373, OR-173, OR-8368, OR-8370, OR-8424, OR-8426, OR-8427, OR-75, OR-4570, OR-8023, OR-8428, OR-8429, OR-149, OR-8558, OR-8485, OR-8486, OR-2082, OR-677, AX-04, OR-1071, OR-144, OR-508 |
| each return names a causally linked change in the next departure | OR-2053 open | OR-2053 closed | not met | OR-2053 |
| cold rounds counting, each above 60 of 100 | 84, 85, 80 | three, each above 60 | met |  |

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
| the remaining debt enumerated (wrong-way layer edges) | 50 | counted | met |  |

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
| the page and the engine read no meaning from words | 0 of 1 rows closed | OR-5201 closed | not met | OR-5201 |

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

Readiness for this gate: 0% (not met, 0 of 1). Read from doc/architecture/mission-22/beta/gates.json.

| Criterion | Reading | Target | Met | Blocked by |
|---|---|---|---|---|
| the next form: an act with a person, and for an amount of gold | 1 of 2 rows closed | OR-6503, OR-6504 closed | not met | OR-6503 |

### Gate 6: one direct silver constructor

Readiness for this gate: 0% (not met, 0 of 1). Read from doc/architecture/mission-22/beta/gates.json.

| Criterion | Reading | Target | Met | Blocked by |
|---|---|---|---|---|
| one generated family handed to the bundle as values, through the binder (OR-7970's first writer) | 0 of 1 rows closed | OR-8067 closed | not met | OR-8067 |

## The platform

### Separation: layers, folders and packages

Readiness for this gate: 0% (not met, 0 of 3). Read from doc/architecture/mission-22/beta/gates.json.

| Criterion | Reading | Target | Met | Blocked by |
|---|---|---|---|---|
| wrong-way layer edges | 50 | at most 0 | not met |  |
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
| catalog spells passing the SRD in resolution | 29 of 290 (123 with an SRD counterpart) | none set | — |  |

## Readings

Each line is one reading, when and whence it was read; a stale one is said as not measured.

- Fun: the owner's last verdict of play is 2 of 10, and no fifth expedition made willingly (doc/architecture/owner-verdicts.jsonl, 29 Nov).
- Cold play: the latest round, careful-reader's, scored 84 of 100 on the reference-loop rubric v1 (doc/cold-play/rounds, 5 Dec).
- First quarter hour: 6 of 6 walks free of gamebreakers in their first 30 presses; 0 found (the opening walks, nightly run 48741874885, 11 Dec 08:20).
- Defects: 0 P0 and 14 P1 open in the supported slice (the tree at 8468a3ab6, 11 Dec 08:29).
- Experience gate: 41 of 47 measures within their bands; out: words a first hour reads, warrior on the reference seed 1013 against ≤ 978; screens past four lines or ten clauses, four first hours 26 against ≤ 15; most lines on one screen, four first hours 15 against ≤ 11; and 3 more (experience gate, nightly run 48741874885, 11 Dec 08:29).
- Performance: 0 of 5 of BRIEF.md §4's targets met; new life to first frame 6.33 s against 1 s; new life to first act answered 6.49 s against 1.5 s; median decision, act and legal actions 24 ms against 15 ms; and 2 more (experience gate, nightly run 48741874885, 11 Dec 08:29).
- World: 7 world-gate targets at 80 of 100 toward their goals; atlas colours met above ground in the first hour (median, of 5) 3, its goal 5 (60); first-town aims handed out, not uncovered (%) 31, its goal 0 (69); moves with nothing worth going to in reach, first hour (median a life) 3, its goal 0 (79); and 4 more (world gate, nightly run 48741874885, 11 Dec 08:16).
- World guards: 39 of 43 world-gate guards hold; out: kinds of answer to what is met below, over five expeditions at 5; rounds of a fight with a swarm of beasts (three or more of a kind), delved (median) at 3; what the fifth expedition brings home (coin) at 18; and 1 more (world gate, nightly run 48741874885, 11 Dec 08:16).
- Combats per game day: 2.47 a game day off the core loop, the census walks pooled (out of its band) (world gate, nightly run 48741874885, 11 Dec 08:16).
- Atlas colours: 4 of the five Atlas colours both offered and taken, the median walk (reported, not held) (world gate, nightly run 48741874885, 11 Dec 08:16).
- New words: 291 words not seen before in the second hour of play, the median walk (reported, not held) (world gate, nightly run 48741874885, 11 Dec 08:16).
- Atlas census: the strict pass holds: 0 coloured claims of the first act without a ground, 0 unjustified (Atlas census, nightly run 48741874885, 11 Dec 08:29).
- Parity: the clients diverge 0 times on what they offer and 0 on focus and questions, of zero allowed (the tree at 8468a3ab6, 11 Dec 08:29).
- Features: 143 of 322 capabilities have a met scenario whose proof holds and no P0 or P1 open against them (161 represented, 18 with one open) (the tree at 8468a3ab6, 11 Dec 08:29).
- Debt: wrong-way layer edges 50, edges in folder cycles 28, closure-lint findings 417, stranded authored content 17, moves without a worthwhile lead 1 (the tree at 8468a3ab6, 11 Dec 08:29).
- Exit: 4 of M22-beta's 7 exit conditions structurally proved, 0 accepted by a human (the tree at 8468a3ab6, 11 Dec 08:29).
- Long lives: longest life: thief 61 days (alive at the day cap), warrior 61 days (alive at the day cap), ranger 61 days (alive at the day cap), monk 60 days (alive at the day cap), mystic 38 days (alive at the trip cap), mage 20 days (alive at the trip cap); 192 lives over 32 runs, 4 with a broken invariant (the soak's runs to run 32, 11 Dec 06:53).

Also read: the owner's fun 2/10 · exit 4 of 7 proved, 0 accepted · 2.47 fights a game day · 291 new words in the second hour · debt 50 wrong-way edges, 28 in cycles, 417 lint findings · longest life: thief 61 days (alive at the day cap), warrior 61 days (alive at the day cap), ranger 61 days (alive at the day cap), monk 60 days (alive at the day cap), mystic 38 days (alive at the trip cap), mage 20 days (alive at the trip cap).
