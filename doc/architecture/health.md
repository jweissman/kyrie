# Readiness by gate

Written 2 Jan 08:53 by nightly run 53269846730 (scripts/health/page-write.ts; the gates by scripts/health/gates.ts, declared in doc/architecture/mission-22/beta/gates.json and BRIEF.md §11). `scripts/support health` prints it again from health.json; `--gate <id>` gives readiness for one gate.

**Readiness for M22-beta's exit: 3 of 7 conditions met (43%). Structurally proved with criteria still unmet — Exit 4: Played quality, Exit 7: Independent acceptance.**

## The three tracks

### Language

- 7 of 7 gates met (gates.json, the registers).
- Open rows: 180 (9 at P0 or P1) in the language aspect (the registers).
- Since 1 Jan 09:08: nothing moved.

### Expressivity

- 5 of 20 probes ripe: Item state change; Three social approaches by fact and skill; Gather thoughts to a same-command inference; One-way waterfall and released cargo; A state-gated updraft exception (gates.json, the registers).
- One row from ripe, 10: Component facts on a compound (OR-10600); Observations unlock inquiry (OR-2331); Named two-role collective (OR-10602); One item becomes generated pieces (OR-2330); Evidence revises knowledge (OR-2331); Aggregate participation (OR-10602); Participatory sky-ferry engagement (OR-173); Three independent trials lead through one road (OR-2220); A Situation masquerades as a campaign (OR-2220); Coordinate-free local and strategic topology (OR-7960) (gates.json, the registers).
- More than one row from it, 5: Two-input catalog recipe (AU-57, OR-2330); Timed form and grant (OR-1205, OR-1331); Polymorph-like body change (OR-1205, OR-9878); Eleven typed terrains to a floating city (OR-4014, OR-10603); Deem varies a route and hazard (AB-12, OR-9515) (gates.json, the registers).
- Open rows: 15 (2 at P0 or P1) that they wait on (the registers).
- Since 1 Jan 09:08: nothing moved.

### Maturity

- 4 of 6 properties hold; not yet: Property 3: the player has an authoritative participation contract (waits on OR-10785); Property 4: clients determine no meaning (waits on OR-8714, OR-2801) (gates.json, the registers).
- The extraction gate: 4 of 6 conditions met; not yet: player tests off the campaign's internals (waits on OR-8471); narrow public imports (waits on OR-10785) (gates.json, the registers).
- Words read for meaning: 116, in src/presentation, src/narrative, src/frame, src/ui, src/campaign, src/rules, src/session, src/process, src/record, src/time, src/counted.ts (scripts/engine-word-reads.ts).
- The player's imports of the runtime: 21 of 638 files import src/campaign (scripts/player-contract.ts).
- Open rows: 371 (61 at P0 or P1) in the platform aspect (the registers).
- Since 1 Jan 09:08: nothing moved.

## M22-beta's exit

### Exit 1: Defect gate

Readiness for this gate: 100% (met, 1 of 1). Read from doc/architecture/mission-22/beta/BRIEF.md §11.

| Criterion | Reading | Target | Met | Blocked by |
|---|---|---|---|---|
| P0 and P1 defects live in the supported slice | 0 (0 P0) of 353 declared | 0 | met |  |

### Exit 2: Trust and integrity

Readiness for this gate: 83% (not met, 5 of 6). Read from doc/architecture/mission-22/beta/BRIEF.md §11.

| Criterion | Reading | Target | Met | Blocked by |
|---|---|---|---|---|
| focus parity, the clients apart | 0 | 0 | met |  |
| decisions a client makes for itself | 0 | 0 | met |  |
| the Atlas census's strict pass | fails | passes | not met |  |
| kept traces replayed | 5; test/traces.test.ts passed on main, 2026-12-30 (run 52708380356) | at least 1, passing | met |  |
| adversarial walks within the invariants | test/escape-walks.test.ts passed on main, 2026-12-30 (run 52708380356) | passing on main | met |  |
| a command one atomic transaction | test/small/one-transaction.test.ts passed on main, 2026-12-30 (run 52698141520) | passing on main | met |  |

### Exit 3: Responsive play

Readiness for this gate: 23% (not met, 3 of 13). Read from doc/architecture/mission-22/beta/BRIEF.md §11.

| Criterion | Reading | Target | Met | Blocked by |
|---|---|---|---|---|
| New life to first frame (headless ms) | 3.79 s | < 1 s | not met |  |
| New life to first act answered (headless ms) | 3.92 s | < 1.5 s | not met |  |
| New life to first act pressed at once, what was held through the first frame taken up first (headless ms) | 5.03 s | < 1.5 s | not met |  |
| Median decision, act and legal actions (headless ms) | 20 ms | < 15 ms | not met |  |
| Median turn setting out on no journey (headless ms) | 77 ms | < 30 ms | not met |  |
| Median journey leg (headless ms) | 20.4 ms | < 5 ms | not met |  |
| A fresh world's start on s0, a new player's | 4.35 s to 4.43 s | < 1 s | not met |  |
| An ordinary act settled in Chromium, p95 | 222 ms to 223 ms | < 300 ms | met |  |
| Play to first actionable frame in Chromium, returning to the local file | 9.25 s to 9.95 s | < 1.5 s | not met |  |
| Play to first actionable frame in Chromium, served prepared world | 63 ms to 71 ms | < 1.5 s | met |  |
| Play to first actionable frame in Chromium, served drawn world | 8.11 s | < 1.5 s | not met |  |
| p95 decision, act and legal actions (headless ms) | 64 ms | its ratchet | — |  |
| p95 turn setting out on no journey (headless ms) | 184 ms | its ratchet | — |  |
| p95 journey leg (headless ms) | 72.4 ms | its ratchet | — |  |
| every budget measured within two weeks | all | all | met |  |
| the start falls by deferral, measured on an equivalent workload | OR-7850 open | OR-7850 closed | not met | OR-7850 |

### Exit 4: Played quality

Readiness for this gate: 83% (not met, 5 of 6). Read from doc/architecture/mission-22/beta/BRIEF.md §11.

| Criterion | Reading | Target | Met | Blocked by |
|---|---|---|---|---|
| engage a person, gather and use supplies, explore a significant dungeon: the reference loop walked | test/features/world/the-reference-loop.pin.test.ts passed on main, 2026-12-30 (run 52708380356) | passing on main | met |  |
| confront real danger: the first fights consequential (OR-8129) | OR-8129 closed | OR-8129 closed | met |  |
| return to a settlement that responds: a return changes the next departure (OR-2053) | OR-2053 closed | OR-2053 closed | met |  |
| the owner's report, a defect of the played row: a row's title one line, on every client (OR-8558) | OR-8558 closed | OR-8558 closed | met |  |
| the owner's report, a defect of the played row: every row one height (OR-8485) | OR-8485 closed | OR-8485 closed | met |  |
| blind runs without a basic fault, on version 3 | 1 of 40 without a basic fault, scored 66; 0 in a row | three in a row, each above 60 | not met |  |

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
| a non-Westernesse scenario through the public lifecycle | test/boundary-coexist.test.ts passed on main, 2026-12-30 (run 52708380356) | passing on main | met |  |
| the remaining debt enumerated (wrong-way layer edges) | 0 | counted | met |  |
| the leaks still pinned failing | 0 | counted | met |  |

### Exit 7: Independent acceptance

Readiness for this gate: 50% (not met, 1 of 2). Read from doc/architecture/mission-22/beta/BRIEF.md §11.

| Criterion | Reading | Target | Met | Blocked by |
|---|---|---|---|---|
| blind cold rounds kept | 74 | at least 3 | met |  |
| the last three blind runs each passed, above 60 of 100 | no | yes | not met |  |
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
| Player's Handbook: entries played faithfully or adapted | 1206 of 1237 (97%) | none set | — |  |
| Dungeon Master's Guide: entries played faithfully or adapted | 277 of 492 (56%) | none set | — |  |
| Monster Manual: entries played faithfully or adapted | 269 of 387 (70%) | none set | — |  |
| Orsino's entries executable or better | 1290 of 2651 (49%) | none set | — |  |
| catalog spells passing the SRD in resolution | 369 of 803 (522 with an SRD counterpart) | none set | — |  |

## Readings

Each line is one reading, when and whence it was read; a stale one is said as not measured.

- Fun: the owner's last verdict of play is 3 of 10, and no fifth expedition made willingly (doc/architecture/owner-verdicts.jsonl, 29 Dec).
- Cold play: blind runs on the reference loop's version 3: 1 of 40 without a basic fault, scored 66; 0 in a row, where 3 in a row must pass, each above 60 of 100 (74 blind rounds kept, on every version) (the tree at a08742790, 2 Jan 08:53).
- Rendered play: careful-reader (3 runs) 4.6 findings per 100 inputs (previous three 4.3) [telling 0.8, acts 0.3, world 0.5, unclassified 3.1], reached unknown, level 1, level 1, no scores through c9e60837. incomplete evidence for 2026-12-27-careful-reader-v3-13. incomplete evidence for 2026-12-27-careful-reader-v3-14. incomplete evidence for 2026-12-29-careful-reader-v3-17. incomplete evidence for 2026-12-31-careful-reader-v3-18. impatient-presser (3 runs) 3.4 findings per 100 inputs (previous three 7.0) [telling 1.9, reckoning 0.2, acts 0.9, world 0.4], reached level 2, level 3, level 1, no scores through 596aa49e. incomplete evidence for 2026-12-27-impatient-presser-v3-8. incomplete evidence for 2026-12-29-impatient-presser-v3-13. incomplete evidence for 2026-12-31-impatient-presser-v3-15 (rendered v3 logs, the tree at a08742790, 2 Jan 08:53).
- First quarter hour: 7 of 7 walks free of gamebreakers in their first 30 presses; 0 found (the opening walks, nightly run 53269846730, 2 Jan 08:53).
- Defects: 0 P0 and 0 P1 open in the supported slice (the tree at a08742790, 2 Jan 08:53).
- Cost of change: 1 existing specs (including 0 pins) edited across 3 content commits, peak 1. Target under ten per content commit, excluding new specs. With engine or client edits, 18 existing specs (including 0 pins) edited across 10 content commits, peak 5 (first-parent git history, the tree at a08742790, 2 Jan 08:53).
- Nightly gates: failed stages include suite, language, quality, quantity, browser, webkit (nightly run 53269846730, 2 Jan 08:53).
- Experience gate: 70 of 75 measures within their bands; out: sentences a talk's answer tells, first hour (mean) 3.2 against ≤ 2.6; screens past four lines or ten clauses, four first hours 9 against ≤ 7; most clauses on one screen, four first hours 16 against ≤ 14; and 2 more (experience gate, nightly run 53269846730, 2 Jan 08:53).
- Performance: 0 of 6 of BRIEF.md §4's targets met; new life to first frame 3.79 s against 1 s; new life to first act answered 3.92 s against 1.5 s; new life to first act pressed at once, what was held through the first frame taken up first 5.03 s against 1.5 s; and 3 more (experience gate, nightly run 53269846730, 2 Jan 08:53).
- World: 7 world-gate targets at 91 of 100 toward their goals; atlas colours met above ground in the first hour (median, of 5) 3, its goal 5 (60); aims seen through by arriving alone (%) 12, its goal 0 (88); first-town aims handed out, not uncovered (%) 7, its goal 0 (93); and 4 more (world gate, nightly run 53269846730, 2 Jan 08:21).
- World guards: 45 of 46 world-gate guards hold; out: authored content no played world reaches at 18 (world gate, nightly run 53269846730, 2 Jan 08:21).
- Combats per game day: 1.8 a game day off the core loop, the census walks pooled (within its band) (world gate, nightly run 53269846730, 2 Jan 08:21).
- Atlas colours: 5 of the five Atlas colours both offered and taken, the median walk (reported, not held) (world gate, nightly run 53269846730, 2 Jan 08:21).
- New words: 528 words not seen before in the second hour of play, the median walk (reported, not held) (world gate, nightly run 53269846730, 2 Jan 08:21).
- Atlas census: the strict pass failed to run: Error: step 4: no row "Resolve to read what is written" among To the gate of Str (Atlas census, nightly run 53269846730, 2 Jan 08:53).
- Parity: the clients diverge 0 times on what they offer and 0 on focus and questions, of zero allowed (the tree at a08742790, 2 Jan 08:53).
- Features: 201 of 322 capabilities have a met scenario whose proof holds and no P0 or P1 open against them (201 represented, 0 with one open) (the tree at a08742790, 2 Jan 08:53).
- Debt: stranded authored content 17, moves without a worthwhile lead 1 (the tree at a08742790, 2 Jan 08:53).
- Exit: 5 of M22-beta's 7 exit conditions structurally proved, 0 accepted by a human (the tree at a08742790, 2 Jan 08:53).
- Long lives: longest life: mage 61 days (alive at the day cap), monk 61 days (alive at the day cap), ranger 61 days (alive at the day cap), thief 61 days (alive at the day cap), warrior 61 days (alive at the day cap), mystic 61 days (alive at the day cap); 718 lives over 120 runs, 25 with a broken invariant (the soak's runs to run 120, 2 Jan 06:51).

Also read: the owner's fun 3/10 · exit 5 of 7 proved, 0 accepted · 1.8 fights a game day · 528 new words in the second hour · longest life: mage 61 days (alive at the day cap), monk 61 days (alive at the day cap), ranger 61 days (alive at the day cap), thief 61 days (alive at the day cap), warrior 61 days (alive at the day cap), mystic 61 days (alive at the day cap).
