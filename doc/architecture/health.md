# Readiness by gate

Written 23 Dec 10:09 by nightly run 51297301203 (scripts/health/page-write.ts; the gates by scripts/health/gates.ts, declared in doc/architecture/mission-22/beta/gates.json and BRIEF.md §11). `scripts/support health` prints it again from health.json; `--gate <id>` gives readiness for one gate.

**Readiness for M22-beta's exit: 3 of 7 conditions met (43%). Structurally proved with criteria still unmet — Exit 4: Played quality, Exit 7: Independent acceptance.**

## The three tracks

### Language

- 7 of 7 gates met (gates.json, the registers).
- Open rows: 164 (8 at P0 or P1) in the language aspect (the registers).
- Moved: no earlier reading to tell it from.

### Expressivity

- 1 of 20 probes ripe: Gather thoughts to a same-command inference (gates.json, the registers).
- One row from ripe, 14: Component facts on a compound (OR-10600); Item state change (OR-10601); Observations unlock inquiry (OR-2331); Named two-role collective (OR-10602); One item becomes generated pieces (OR-2330); Evidence revises knowledge (OR-2331); Aggregate participation (OR-10602); Three social approaches by fact and skill (OR-10604); One-way waterfall and released cargo (OR-10605); A state-gated updraft exception (OR-10605); Participatory sky-ferry engagement (OR-173); Three independent trials lead through one road (OR-2220); A Situation masquerades as a campaign (OR-2220); Coordinate-free local and strategic topology (OR-7960) (gates.json, the registers).
- More than one row from it, 5: Two-input catalog recipe (AU-57, OR-2330); Timed form and grant (OR-1205, OR-1331); Polymorph-like body change (OR-1205, OR-9878); Eleven typed terrains to a floating city (OR-4014, OR-10603); Deem varies a route and hazard (AB-12, OR-9515) (gates.json, the registers).
- Open rows: 18 (2 at P0 or P1) that they wait on (the registers).
- Moved: no earlier reading to tell it from.

### Maturity

- 3 of 6 properties hold; not yet: Property 3: the player has an authoritative participation contract (waits on OR-10487); Property 4: clients determine no meaning (waits on OR-8714, OR-2801); Property 5: setting concepts do not become universal (waits on OR-1580) (gates.json, the registers).
- The extraction gate: 4 of 6 conditions met; not yet: player tests off the campaign's internals (waits on OR-8471); narrow public imports (waits on OR-10487) (gates.json, the registers).
- Words read for meaning: 129, in src/presentation, src/narrative, src/frame, src/ui, src/campaign, src/rules, src/session, src/process (scripts/engine-word-reads.ts).
- The player's imports of the runtime: 82 of 414 files import src/campaign (scripts/player-contract.ts).
- Open rows: 316 (64 at P0 or P1) in the platform aspect (the registers).
- Moved: no earlier reading to tell it from.

## M22-beta's exit

### Exit 1: Defect gate

Readiness for this gate: 0% (not met, 0 of 1). Read from doc/architecture/mission-22/beta/BRIEF.md §11.

| Criterion | Reading | Target | Met | Blocked by |
|---|---|---|---|---|
| P0 and P1 defects live in the supported slice | 7 (1 P0) of 326 declared | 0 | not met | OR-23, OR-7614, OR-1138, OR-9660, OR-9214, OR-8125, OR-9665 |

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

Readiness for this gate: 15% (not met, 2 of 13). Read from doc/architecture/mission-22/beta/BRIEF.md §11.

| Criterion | Reading | Target | Met | Blocked by |
|---|---|---|---|---|
| New life to first frame (headless ms) | 3.51 s | < 1 s | not met |  |
| New life to first act answered (headless ms) | 3.6 s | < 1.5 s | not met |  |
| New life to first act pressed at once, what was held through the first frame taken up first (headless ms) | 4.94 s | < 1.5 s | not met |  |
| Median decision, act and legal actions (headless ms) | 14 ms | < 15 ms | met |  |
| Median turn setting out on no journey (headless ms) | 58 ms | < 30 ms | not met |  |
| Median journey leg (headless ms) | 13.9 ms | < 5 ms | not met |  |
| A fresh world's start on s0, a new player's | 4.35 s to 4.43 s | < 1 s | not met |  |
| An ordinary act settled in Chromium, p95 | 288 ms to 379 ms | < 300 ms | not met |  |
| Play to first actionable frame in Chromium, returning to the local file | 19.09 s to 19.79 s | < 1.5 s | not met |  |
| Play to first actionable frame in Chromium, served prepared world | 2 s to 2.17 s | < 1.5 s | not met |  |
| Play to first actionable frame in Chromium, served drawn world | 12.86 s | < 1.5 s | not met |  |
| p95 decision, act and legal actions (headless ms) | 38 ms | its ratchet | — |  |
| p95 turn setting out on no journey (headless ms) | 103 ms | its ratchet | — |  |
| p95 journey leg (headless ms) | 56.9 ms | its ratchet | — |  |
| every budget measured within two weeks | all | all | met |  |
| the start falls by deferral, measured on an equivalent workload | OR-7850 open | OR-7850 closed | not met | OR-7850 |

### Exit 4: Played quality

Readiness for this gate: 83% (not met, 5 of 6). Read from doc/architecture/mission-22/beta/BRIEF.md §11.

| Criterion | Reading | Target | Met | Blocked by |
|---|---|---|---|---|
| engage a person, gather and use supplies, explore a significant dungeon: the reference loop walked | test/features/world/the-reference-loop.pin.test.ts | its spec kept | met |  |
| confront real danger: the first fights consequential (OR-8129) | OR-8129 closed | OR-8129 closed | met |  |
| return to a settlement that responds: a return changes the next departure (OR-2053) | OR-2053 closed | OR-2053 closed | met |  |
| the owner's report, a defect of the played row: a row's title one line, on every client (OR-8558) | OR-8558 closed | OR-8558 closed | met |  |
| the owner's report, a defect of the played row: every row one height (OR-8485) | OR-8485 closed | OR-8485 closed | met |  |
| cold rounds counting, each above 60 of 100 | 27, 0 above 60 | at least three, each above 60 | not met |  |

### Exit 5: Authorial leverage

Readiness for this gate: 100% (met, 5 of 5). Read from doc/architecture/mission-22/beta/BRIEF.md §11.

| Criterion | Reading | Target | Met | Blocked by |
|---|---|---|---|---|
| Mercy's forms | 4 | at least 1 | met |  |
| macro uses in World Kyr | 134 | at least 1 | met |  |
| a retained form demonstrably simplifies real authored work | OR-8097 closed | OR-8097 closed | met |  |
| Deem's output sampled, inspected and critiqued | the workbench and its study | kept | met |  |
| the corpus reviewed for pruning and enrichment | doc/reviews/corpus-review-2026-11.md | kept | met |  |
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
| what cold play found at P0 or P1, still live | 0 | 0 (a direction, not this gate's) | — |  |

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

Readiness for this gate: 100% (met, 3 of 3). Read from doc/architecture/mission-22/beta/gates.json.

| Criterion | Reading | Target | Met | Blocked by |
|---|---|---|---|---|
| every name-bearing field bound to a declaration identity (imports first) | 1 of 1 rows closed | OR-1371 closed | met |  |
| the binding carried into the conformed module and read by the runtime without a name looked up again, Action and Topic first | 1 of 1 rows closed | OR-7968 closed | met |  |
| the page and the engine read no meaning from words | 2 of 2 rows closed | OR-5201, OR-9547 closed | met |  |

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
| Player's Handbook: entries played faithfully or adapted | 1173 of 1233 (95%) | none set | — |  |
| Dungeon Master's Guide: entries played faithfully or adapted | 274 of 492 (56%) | none set | — |  |
| Monster Manual: entries played faithfully or adapted | 269 of 387 (70%) | none set | — |  |
| Orsino's entries executable or better | 1266 of 2651 (48%) | none set | — |  |
| catalog spells passing the SRD in resolution | 54 of 337 (168 with an SRD counterpart) | none set | — |  |

## Readings

Each line is one reading, when and whence it was read; a stale one is said as not measured.

- Fun: not measured since 29 Nov (doc/architecture/owner-verdicts.jsonl).
- Cold play: cold rounds: 34 kept, 27 counting (reference-loop v2, the terminal runner, headless: 29 to 48, the median 39); 0 above 60 of 100. Another 10 failed without a score in the same period (the tree at 41054af60, 23 Dec 10:09).
- Rendered play: careful-reader (3 runs) 4.7 findings per 100 inputs (previous three 9.6) [telling 0.5, reckoning 1.6, acts 1.0, world 1.0, other 0.5], reached town, town, town, no scores through cfc6c586. impatient-presser (3 runs) 10.7 findings per 100 inputs [telling 3.9, reckoning 2.6, acts 0.4, world 1.7, other 2.1], reached level 2, level 2, level 3, no scores through cfc6c586 (rendered v3 logs, the tree at 41054af60, 23 Dec 10:09).
- First quarter hour: 6 of 6 walks free of gamebreakers in their first 30 presses; 0 found (the opening walks, nightly run 51297301203, 23 Dec 09:55).
- Defects: 1 P0 and 6 P1 open in the supported slice (the tree at 41054af60, 23 Dec 10:09).
- Cost of change: 12 existing specs (including 1 pin) edited across 10 content commits, peak 3. Target under ten per content commit, excluding new specs. With engine or client edits, 42 existing specs (including 8 pins) edited across 10 content commits, peak 24 (first-parent git history, the tree at 41054af60, 23 Dec 10:09).
- Nightly gates: all stages passed (nightly run 51297301203, 23 Dec 10:09).
- Experience gate: 59 of 59 measures within their bands (experience gate, nightly run 51297301203, 23 Dec 10:09).
- Performance: 1 of 6 of BRIEF.md §4's targets met; new life to first frame 3.51 s against 1 s; new life to first act answered 3.6 s against 1.5 s; new life to first act pressed at once, what was held through the first frame taken up first 4.94 s against 1.5 s; and 2 more (experience gate, nightly run 51297301203, 23 Dec 10:09).
- World: 7 world-gate targets at 79 of 100 toward their goals; fights per game hour at combat places, walked 0.77, its goal 2 (39); atlas colours met above ground in the first hour (median, of 5) 3, its goal 5 (60); aims seen through by arriving alone (%) 19, its goal 0 (81); and 4 more (world gate, nightly run 51297301203, 23 Dec 09:32).
- World guards: 45 of 45 world-gate guards hold (world gate, nightly run 51297301203, 23 Dec 09:32).
- Combats per game day: 1.15 a game day off the core loop, the census walks pooled (within its band) (world gate, nightly run 51297301203, 23 Dec 09:32).
- Atlas colours: 4 of the five Atlas colours both offered and taken, the median walk (reported, not held) (world gate, nightly run 51297301203, 23 Dec 09:32).
- New words: 729 words not seen before in the second hour of play, the median walk (reported, not held) (world gate, nightly run 51297301203, 23 Dec 09:32).
- Atlas census: the strict pass holds: 0 coloured claims of the first act without a ground, 0 unjustified (Atlas census, nightly run 51297301203, 23 Dec 10:09).
- Parity: the clients diverge 0 times on what they offer and 0 on focus and questions, of zero allowed (the tree at 41054af60, 23 Dec 10:09).
- Features: 180 of 322 capabilities have a met scenario whose proof holds and no P0 or P1 open against them (187 represented, 7 with one open) (the tree at 41054af60, 23 Dec 10:09).
- Debt: stranded authored content 17, moves without a worthwhile lead 1 (the tree at 41054af60, 23 Dec 10:09).
- Exit: 5 of M22-beta's 7 exit conditions structurally proved, 0 accepted by a human (the tree at 41054af60, 23 Dec 10:09).
- Long lives: longest life: mage 61 days (alive at the day cap), monk 61 days (alive at the day cap), thief 61 days (alive at the day cap), warrior 61 days (alive at the day cap), ranger 61 days (alive at the day cap), mystic 60 days (alive at the day cap); 480 lives over 80 runs, 25 with a broken invariant (the soak's runs to run 80, 23 Dec 06:47).

Also read: exit 5 of 7 proved, 0 accepted · 1.15 fights a game day · 729 new words in the second hour · longest life: mage 61 days (alive at the day cap), monk 61 days (alive at the day cap), thief 61 days (alive at the day cap), warrior 61 days (alive at the day cap), ranger 61 days (alive at the day cap), mystic 60 days (alive at the day cap).
