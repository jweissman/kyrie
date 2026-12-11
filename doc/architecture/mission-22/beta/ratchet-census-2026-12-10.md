# The ratchet census (OR-8479), 10 December

The owner, 13 December (asks/2026-12-13-ratchet-zero.md): "Just try to work as many open ratchets in the codebase as
we can down to zero."

This is every ratchet: its value, its gap to zero, and what zero would take. The cheap ones were driven to zero first,
one commit each. The numbers come from `bun scripts/ratchet-census.ts`; add `--each` for every ratchet not at zero, or
`--under=<n>` for those at or under n.

## The numbers

`ratchets.json` holds 556 ratchets. 525 of them only fall (min) and 31 only rise (max: coverage that must not shrink).
The quality and quantity baselines are among them. Nine more ratchets are held as constants in specs, and two are
held as lists.

For a falling ratchet, its gap to zero is its value.

| Family | ratchets | falling | not at zero | their sum | rising |
|---|---|---|---|---|---|
| knowledge-door | 160 | 160 | 159 | 606 | 0 |
| canon-reads | 62 | 62 | 62 | 285 | 0 |
| quality | 68 | 68 | 60 | 34573.38 | 0 |
| layers | 51 | 51 | 50 | 50 | 0 |
| kyr-modern | 65 | 65 | 30 | 98 | 0 |
| cycles | 28 | 28 | 28 | 28 | 0 |
| kyr-writers | 12 | 12 | 12 | 89 | 0 |
| speech | 11 | 11 | 11 | 16725 | 0 |
| quantity | 17 | 10 | 7 | 155 | 7 |
| memo-census | 5 | 5 | 5 | 235 | 0 |
| reads-census | 7 | 4 | 4 | 10011 | 3 |
| canon-ports | 5 | 5 | 3 | 102 | 0 |
| contrast | 3 | 3 | 3 | 212 | 0 |
| empty-words | 3 | 3 | 3 | 321 | 0 |
| generated-kyr | 4 | 4 | 3 | 119 | 0 |
| menu-pages | 3 | 3 | 3 | 21.2 | 0 |
| repetition-census | 5 | 5 | 3 | 90 | 0 |
| sheet-census | 3 | 3 | 3 | 139 | 0 |
| clause-load | 2 | 2 | 2 | 972 | 0 |
| geometry | 2 | 2 | 2 | 2 | 0 |
| srd-conditions | 2 | 2 | 2 | 29 | 0 |
| answer-census | 1 | 1 | 1 | 2.62 | 0 |
| creation | 1 | 1 | 1 | 9 | 0 |
| frame-census | 1 | 1 | 1 | 13 | 0 |
| label-lint | 1 | 1 | 1 | 547 | 0 |
| marked-left | 1 | 1 | 1 | 4 | 0 |
| page-template | 1 | 1 | 1 | 198 | 0 |
| scene-values | 1 | 1 | 1 | 2 | 0 |
| spec-horizons | 2 | 1 | 1 | 86 | 1 |
| untimed-specs | 1 | 1 | 1 | 57 | 0 |
| world-starters | 1 | 1 | 1 | 701 | 0 |
| adventure-census | 18 | 0 | 0 | 0 | 18 |
| atlas-honesty | 1 | 1 | 0 | 0 | 0 |
| perk-map | 2 | 0 | 0 | 0 | 2 |
| subtitle-census | 1 | 1 | 0 | 0 | 0 |
| thread-census | 5 | 5 | 0 | 0 | 0 |

| Held in a spec | counts | value |
|---|---|---|
| test/small/onclick-ratchet.test.ts | the page's own click handlers | 91 |
| test/small/text-inference-ratchet.test.ts | the page's reads of words | 11 |
| test/small/text-inference-ratchet.test.ts | the page's reads of id spellings | 1 |
| test/small/scene-fences.test.ts | Kyr fences allowed in scene scripts | 6 |
| test/small/start-crossings.test.ts | the start's crossings still open (who comes) | 5 |
| test/small/casting-audit.test.ts | consequential acts with no named means | 8 |
| test/small/kyr-coverage.test.ts | Kyr fields the host alone executes | 74 |
| test/small/map-draws-knowledge.test.ts | the chart's world reads | 17 |
| test/small/map-draws-knowledge.test.ts | the itineraries' world reads | 24 |
| doc/architecture/feature-census.json | capabilities with no representative | 161 |
| doc/architecture/kyr-corpus-census.json | Kyr modules refused | 14 |

## What zero would take, by family

### Structure: zero is the architecture's target

- **knowledge-door** (159 open, 606 reads): presentation and client reads of the world outside the one door (OR-527).
  Zero is every read moved behind the projector's crossings (Knowing, PlayerView, CompanySenses), one file at a time.
  This is the biggest structural debt and the trust thread's.
- **canon-reads** (62 open, 285) and **canon-ports** (3 open, 102): the runtime and the player reach for the
  Westernesse canon. Zero is the three ports (resolution, character ontology, the fantasy rules) carrying every
  member, so that the generic layers never name `Canon`.
- **layers** (50 open, 50 edges: 20 of them player to setting, most of the rest the runtime to the canon or to data
  JSON). Zero is each wrong-way import moved behind the layer it belongs to. Each edge is a commit.
- **cycles** (28 edges): the folder cycles narrative ↔ presentation, paintings ↔ canon and world ↔ campaign. Zero is
  each cycle cut at its thinnest edge. In action-feedback and narrator, the narrative helpers they read want to stand
  below them.
- **kyr-writers** (12 files, 89 templates) and **generated-kyr** (3 open, 119 sites read back): the Kyr-to-zero
  plan's own measures. Zero is every generator handing the bundle values (the lead's foreground: OR-8067's
  families).
- **memo-census** (5 open, 235) and **reads-census** (groundings 2,925, rules 4,023, nothing 2,478): incremental
  computation. Zero is every memo keyed by what it reads, and every grounding read only when its inputs change.
  These are measures of a design still under way, not targets with a ready cut.

- **boundary-lines** (OR-8482, added after this census was taken; kept in doc/architecture/boundary-lines.json, not
  ratchets.json, whose update refuses any count that rises): the source lines of each boundary (the language
  12,996, the runtime 15,841, the player 26,840, the setting's code 17,880, the clients in src 16,032, the web
  19,192, on 10 December). Zero is not a target. A fall is written back and kept; a growth is reported, not failed
  (`bun scripts/boundary-lines.ts --files=<boundary>` lists each boundary's largest files).
  - The reason it is soft: a boundary's size is not a defect. A strict count would hold every feature branch until it
    took out as much as it put in, the encyclopedia's included.
  - The counts are read nightly, and each fall is kept.

### Prose and the page: zero is right, the gap is content

- **speech** (11 measures, 16,725 in the corpus, small in the first hour): overused words, run-ons, lists, clusters.
  Zero for the first hour is the prose desk's work; the corpus is years of authored text.
- **label-lint** 547, **empty-words** 321, **clause-load** 972 (874 heavy, 98 pages), **page-template** 198,
  **repetition-census** 90, **answer-census** 2.62 (a mean, so its zero is not meaningful: it holds a mean answer
  length), **menu-pages** 21.2 (means a page).
- **world-starters** 701, **untimed-specs** 57 (each spec measured and its time filed), **spec-horizons** 86 rules,
  **srd-conditions** 29 (17 absent, 12 divergent: the SRD's conditions ported, each a proof slice), **frame-census**
  13, **creation** 9 presses, **marked-left** 4 breaches, **sheet-census** 139 (124 hidden, 14 unread, 1 dead row).
- **contrast** and **geometry** (contact sheets, 212 and 2): measured only in a full worktree with paintings, in CI's
  images job. Zero is the lines below AA lifted.

### Times: not zero

- **quality** (60 open): the measures fall into two groups.
  - Most are times and memory: a start, a turn, a decision, a leg, the heap. Their "zero" is the beta targets (a
    decision under 15 ms, a turn under 30, a leg under 5) and OR-8443's microsecond aims, not nothing.
  - Its counts can reach zero: the slice's P0/P1 defects (32 on CI), the screens past the budget (crowded 15, lines 11,
    clauses 17), sentences of no sense (217) or of two (21), words a first hour reads (978), and the text handed the
    bundle (3,738).
- **quantity** (7 of 10 falling not at zero): aimless 1, errand 12, handed 14, mouth 15, nowhere 20, routine 76,
  stranded 17. These are world measures, fixed only by the world being right (the world gate's rule).

### Held in specs and lists

| Held in | counts | value | what zero would take |
|---|---|---|---|
| onclick-ratchet | the page's own click handlers | 91 (was 93) | every handler folded into a row's own press |
| text-inference-ratchet | the page's reads of words, of id spellings | 11, 1 | each a field the engine sets (OR-5201's page half) |
| scene-fences | Kyr fences allowed in scene scripts | 6 | the dialect's remaining forms (the lead's OR-8097) |
| start-crossings | the start's crossings still open | 5 | a country written from no one who comes (OR-4543/4544) |
| casting-audit | consequential acts with no named means | 8 | each act given its means (an item, a calling, a rite) |
| kyr-coverage | Kyr fields the host alone executes | 74 | each field moved to the reference or lowered |
| map-draws-knowledge | the chart's and the itineraries' world reads | 17, 24 | the map read through the projection |
| feature-census | capabilities with no representative | 161 | a met scenario for each capability |
| kyr-corpus-census | Kyr modules refused | 14 | each module brought to the canonical vocabulary |

## Driven down in this round, one commit each

- **canon-ports.rule constants: 1 → 0** (the fantasy rules' count 24 → 19 with it). The census had counted comments,
  so the rule constants' port counted its own comment naming `Canon.rules` as a read. A read is code. This fixes the
  measure, not its band: the comment's word was never a read.
- **layers: the player's headings → the world's vantage, 1 → 0.** One compass now serves every layer that says a
  bearing (src/rules/bearings.ts). Vantage's bearing is that compass's.
- **onclick: 93 → 91**, the count there already was.

## The next cheap ones

- **sheet-census.dead 1:** the specialty row is never moved by the census's variations. Either the census varies a
  specialty, or the row reads what a specialty grants.
- **quantity.aimless 1:** one led life with no aim. Find which, and give it its lead.
- **memo-census.client 3:** three memos in the clients that the engine should hold.
- **layers, a row at a time:** the data JSON imports by the runtime and the player (herb recipes, creature variants,
  the folk names, the tracts, the quarters, scenery). Each is one loader in the setting, passed in.
- **cycles: the narrative ↔ presentation knot** (action-feedback and narrator reading days, journeys, voice,
  rule-words and telling). Moving the narrative helpers they share below both would cut 9 edges at once.
- **text-inference's id spelling 1:** the map's own `hex:<cell>` key in board.ts, the page's selection key. It wants
  the engine's cell id on the hex.

Out of scope this round, by the lead's ask:

- the scene lowering (scene-values.fallbacks 2, scene fences 6);
- ModuleSource and the world writer (kyr-writers, generated-kyr);
- web/engine.
