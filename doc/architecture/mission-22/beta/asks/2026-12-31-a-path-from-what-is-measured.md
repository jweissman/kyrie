# A critical path from the measured state of things (the owner, 31 December, morning)

> Here's some arch feedback if it's helpful for sequencing --

The review that came with it is given word for word, but for the paths of its links and its headings, set one level lower.
It read `12d316eeae`, a helper's branch 33 commits behind main, so two of its ten were done already: the dark's one answer
and the hands sought (its third; OR-13925, OR-13926), and one walk over every Kyr expression (its fourth; OR-13927). What
was taken from the rest is DR-676.

Good morning. I think we've had a **rather consequential night of architectural progress**. There have been 180 commits since the previous review, and several of the things we were discussing yesterday have gone from architectural aspirations to working implementations.

I would change our critical path somewhat this morning. We're getting closer to the point where further architectural work should be justified by the specific computational, expressive or experiential limitations it removes.

The biggest remaining risk, in my view, is that we continue expanding the capabilities of the engine faster than we improve the experience of inhabiting the world it produces.

## 1. Where we stand this morning

My assessment of local `main` at `12d316eeae`.

| Dimension | Assessment | Direction |
|---|---|---|
| Language expressivity | Strong underlying language, increasingly interesting generative capabilities, significant semantic inspection gaps | ↑ |
| Product-platform separation | Several genuine boundaries emerging, world construction still entangled with campaign creation | ↑↑ |
| Performance | Meaningful improvements to prepared play and incremental installation. Fresh construction and ordinary computation remain expensive | ↑ |
| Trust and reliability | Stronger command, save and isolation contracts. Guidance consistency remains vulnerable | ↑ |
| Defect retirement | First convincing evidence that the inherited backlog can be attacked systematically | ↑↑ |
| Engineering productivity | Considerably better typechecking and targeted testing, persistent nightly instability | ↑ |
| Product experience | More possibilities, greater dungeon depth, insufficient evidence of compelling sustained play | ↗ |
| Overall maturity | A capable late-alpha platform approaching several important beta proofs | ↑ |

The distinction between architectural maturity and product maturity is becoming more pronounced.

We're increasingly capable of building the game we want. We still have to demonstrate that we've built it.

---

## 2. Yesterday's defect strategy has already paid off

This is the most immediately encouraging development.

I compared the actual register at yesterday's reviewed revision, `6c763362a1`, with this morning's.

| Movement | Count |
|---|---:|
| Open defects yesterday | 389 |
| Inherited buglist defects closed | **22** |
| Newly filed buglist defects | 30 |
| Newly filed and resolved | 17 |
| Newly filed and remaining | 13 |
| **Open defects this morning** | **380** |

There is one additional deferred defect.

Yesterday's comparison found just two inherited closures out of 367 previously live buglist rows. This morning we've retired 22 inherited rows in a considerably shorter interval.

That is precisely the change in engineering behaviour we were hoping to see.

#### The bed example was particularly successful

All five of the rest-related defects we identified yesterday have closed.

- OR-11755
- OR-12095
- OR-11713
- OR-11545
- OR-11329

And the implementation is quite interesting. [NightAhead](../../../../../src/presentation/night-ahead.ts) determines the wake time from the actual action, incorporating travel, preliminary work and the clock. It then checks whether the sleep would interfere with the current undertaking.

The regression test now exercises the 10 p.m. appointment we reproduced yesterday, including a badly wounded company that should still be directed to rest and warned of the consequence.

Some of the other closures came from verifying earlier repairs. That's good evidence for continuing the retrospective investigation.

#### The next defect families are already registered

| Cause | Existing defects associated | Recommendation |
|---|---:|---|
| OR-13925 — useful resolution of darkness | 4 | Next |
| OR-13927 — consistent semantics of named conditions | 4 | Next, in parallel |
| Fight information clipping | 5 | Visual investigation |
| OR-13926 — obtaining assistance | 3 | Integrate with companion work |
| OR-13929 — country-wide personal identity | 3 | Integrate with assembly work |
| OR-13928 — executable journeys | 2 | Integrate with journey performance |
| **Total candidates** | **21** | |

There's also [OR-13948](../../../../../doc/features/VI-platform/testing.feature) (line 1413), which continues the systematic rechecking of older defects.

I would retain the allocation of roughly a third of engineering capacity to this effort.

One qualification: the new turnover instrument currently exits unsuccessfully because it finds seven closures this week without recognized proving-spec citations. None of the 22 inherited closures in my comparison triggered that check. The instrument also currently operates on the buglist, while 19 open defects live in feature files. I would reconcile those views before making turnover a firm recurring gate.

---

## 3. Performance is starting to show architectural dividends

There is more good news here than I expected.

### The measured position

Comparing the two latest recorded nightly readings:

| Measure | Previous | Latest | Goal |
|---|---:|---:|---:|
| Fresh first frame | 4,431 ms | 4,429 ms | 1,000 ms |
| Fresh first act | 4,569 ms | 4,571 ms | 1,500 ms |
| First act pressed immediately | 5,868 ms | 5,795 ms | 1,500 ms |
| Headless decision median | 18 ms | 20 ms | 15 ms |
| Ordinary turn median | 86 ms | 87 ms | 30 ms |
| Ordinary turn p95 | 298 ms | **187 ms** | Ratchet |
| Journey leg median | 20.5 ms | **17.3 ms** | 5 ms |
| Browser ordinary action p95 | 265–274 ms | **222–223 ms** | 300 ms |
| Browser prepared first frame | 169–184 ms | **63–71 ms** | 1,500 ms |
| Browser freshly drawn world | 7,830 ms | 8,110 ms | 1,500 ms |

Sources: [current health readings](../../../../../doc/architecture/health.json) (line 59), [previous nightly](../../../../../doc/architecture/mission-22/beta/last-night.json), [performance synthesis](../../../../../doc/architecture/health.md) (line 55).

These are individual recorded runs, subject to runner variation. Importantly, the current nightly snapshot predates 35 commits on local main, including some of the most consequential performance changes.

#### Three important improvements have landed since

**1. Incremental installation across module boundaries.**

[LineKept](../../../../../src/process/line-kept.ts) and [NeedsKept](../../../../../src/process/needs-kept.ts) allow certain derived readings to survive installation of another module when its declarations cannot affect them.

This is exactly the kind of improvement that should eventually compound.

The recorded experiment on `kite` brought the frame after installation from 187 ms to 155 ms, without increasing retained heap. An ordinary comparison frame was 76 ms.

There is still a 79 ms incremental-installation penalty to investigate under OR-13907.

**2. A deferred placement can commit some of its meaning before realization.**

[PendingPlacements](../../../../../src/campaign/pending-placements.ts) (line 14) now carries information including `settles` and `kinds`.

The world can establish that a particular kind of remedy exists without installing the entire story that introduces it.

This is a very important step toward the world-database architecture we have discussed. We're beginning to distinguish the world that exists from the portion of the world that must currently be realized.

**3. A command can execute before unrelated installations finish.**

[TakingUp.before](../../../../../src/session/taking-up.ts) (line 43) and [PendingPlacements.needs](../../../../../src/campaign/pending-placements.ts) (line 223) determine which placements an early command actually requires.

The latest [recorded first-press experiment](../../../../../doc/features/VI-platform/startup.feature) (line 1646) shows some impressive changes.

| Sequence with reading time between presses | Before | After |
|---|---:|---:|
| `s0`, first two presses combined | 603 ms | 361 ms |
| `kite`, first four combined | 1,699 ms | 1,147 ms |
| `a1`, fourth press alone | 4,086 ms | 384 ms |

These are the best recorded timings from four rounds per press. They establish promising results under specific conditions. In rapid succession, `kite` still costs approximately 3.6 seconds across its first four presses.

That remaining distinction is critical.

### A measurement issue I would address immediately

The nightly performance instrument may now be systematically overlooking some of the gain we've earned.

In [walk-timings.ts](../../../../../scripts/quality/walk-timings.ts) (line 117), the golden walk still does this before its first action:

```ts
await journey.session.soon();
EngineTakeUp.read(journey.session);
```

And [StartTogether](../../../../../scripts/quality/start-together.ts) (line 10) calculates the immediate-press figure as:

```ts
atOnce = begun + held + act
```

But the actual command path now has the opportunity to take up only those placements required by that particular act. Calling `soon()` without a stop callback still takes up the whole batch.

Consequently, the existing measure remains useful as a conservative workload comparison, but it no longer directly represents the optimized immediate-command path in every case.

**I would add a measured execution of the actual first four commands**, using the current host or session, under three conditions:

- No reading interval between presses.
- A realistic reading interval.
- A fully constructed world as the comparison.

Keep the existing measurement intact. Record actual work done, remaining pending placements, frame time, and equivalence of command results.

This is a relatively inexpensive way to discover how much performance the architecture has actually delivered.

---

## 4. The central architectural opportunity is becoming clearer

I think three initiatives which we've previously regarded as distinct are beginning to converge.

1. The evolution of Kyr.
2. The extraction of world construction.
3. Incremental computation and deferred generation.

Their common dependency is **an explicit account of the meaning and dependencies of declarations**.

Consider the following questions.

| Consumer | Information it needs |
|---|---|
| Compiler | Which declarations does this expression depend on? |
| World assembler | Which facts must exist before this placement is realized? |
| Runtime | Which rules might this change wake? |
| Incremental presenter | Which previous conclusions remain valid? |
| Guidance | Which condition prevents this action? |
| Authoring tools | Which consequences does this story actually establish? |
| Story graph | Which conditions make this situation reachable? |
| Atlas | Which currently possible act justifies this mark? |

There is already substantial machinery for answering each question. The difficulty is that the answers are obtained through several different structural interpretations of Kyr.

This is where I would concentrate the next major piece of platform work.

### A concrete example from this morning

I reran the two compiler probes from yesterday.

| Kyr expression | Result this morning |
|---|---|
| `Query loop() means loop().` | Rejected correctly |
| `Query loop() means count(loop()) >= 1.` | Still accepted |
| `Query many() means n(?x) >= 1.` | Still accepted despite the unbound variable |

The interesting discovery is that the language already has a traversal capable of finding the missing dependency.

[ModuleWriter.conditionCalls](../../../../../packages/kyr-lang/src/module-writer.ts) (line 209) descends into comparisons, arithmetic and counts. I verified that it finds `loop` inside the problematic aggregate.

[QueryCycles](../../../../../packages/kyr-lang/src/query-cycles.ts) (line 18) doesn't.

There is also a separate traversal in [QueryModes](../../../../../packages/kyr-lang/src/query-modes.ts) (line 118), concerned with binding and variable scope.

This makes OR-13927 a particularly attractive intervention. We have most of the necessary ingredients already.

#### What I would build

A common, exhaustive expression traversal in `kyr-lang`, with a scope-aware inspection interface that preserves:

- Declaration identity.
- Query argument substitution.
- Variable binding and scopes.
- Positive and negative dependencies.
- Alternatives and conjunctions.
- Aggregate dependencies.
- Source locations where available.

Then derive specialized analyses from that interface.

The first four consumers would be:

1. Query cycle detection and binding validation.
2. Named-condition presentation and authoring lints.
3. Deferred-placement safety checks.
4. Incremental invalidation across installation boundaries.

Each consumer can have its own specialized output and cost model.

This is also a meaningful step toward human authorability. An author ought to be able to give a condition a good name without losing its diagnostic, mechanical or narrative meaning anywhere else in Kyrie.

---

## 5. World construction has finally acquired a convincing proving example

The most exciting longer-term development since yesterday is probably the work on buildings.

We now have:

- A substantial independent [kyr-cartographer](../../../../../packages/kyr-cartographer/src/index.ts) package.
- Compositional generation of structural graphs.
- [LaidRecords](../../../../../src/topology/laid-records.ts), which realizes structures from keyed patterns.
- [BuildingRecords](../../../../../packages/kyr-lang/src/building-records.ts), which lowers their rooms, ways, obstructions and discoveries into Kyr declarations.
- [FloorSheet](../../../../../src/presentation/floor-sheet.ts), which draws the resulting structures.
- A generated abbey integrated into the playable world, with [an architectural and gameplay proof](../../../../../test/abbey-laid.test.ts).

This is remarkably close in subject matter to the original `kyr-world` experiment we discussed.

The generated building exists as a structured value before it becomes a collection of installed game entities. It can be inspected, checked and drawn. Its structure is useful to more than one consumer.

That is real progress.

#### Where world ownership is still unresolved

The present flow is approximately:

```text
Deem patterns
    ↓
PlaceGraph
    ↓
Structure
    ↓
BuildingRecords / Kyr declarations
    ↓
Module installation
    ↓
Campaign
    ↓
Playable world
```

The remaining issue is that a whole playable country's authoritative composition still happens inside the campaign.

[CampaignAssembly](../../../../../src/campaign/campaign-assembly.ts) (line 37) draws names, installs modules, determines deferred placements, settles projections and begins the simulation.

Even [ComposedWorlds](../../../../../scripts/story-graph/composed-worlds.ts) (line 19), used by the supposedly independent story graph, explicitly constructs a campaign and discards the parts it doesn't need.

Meanwhile, [CountryCache](../../../../../src/campaign/country-cache.ts) persists and restores campaigns to recover previously composed countries.

**OR-13898 is now a genuine architectural opportunity with two existing consumers and a third emerging one.**

I would extract a composed-world value containing:

- Joined declarations and their source provenance.
- Stable entity identities.
- Initial facts and changes.
- Installation order.
- Already committed generative outcomes.
- Deferred placement descriptions.
- Structural topology and relevant indices.

The story graph should read that value directly. Campaign creation should initialize from it. The generation and authoring tools should be able to inspect it independently.

Initially, this can retain the existing `kyr-lang` relational representation and all of its structural-sharing machinery.

I would postpone deciding whether this becomes a separate `kyr-world` package until those consumers are working. The representation boundary is the important accomplishment.

### The missing safety mechanism

[OR-13906](../../../../../doc/features/VI-platform/startup.feature) (line 1672) deserves promotion in our thinking.

Suppose an authored rule asks whether there are no remaining guards, or counts every occupied bed in a settlement. A placement which hasn't yet been materialized can silently change the answer.

Currently we have specific ways to settle certain facts and kinds ahead of realization. The [held-kinds test](../../../../../test/small/held-kinds.test.ts) checks one such family by scanning authored item declarations.

We should be able to determine systematically whether a placement can wait.

For each potentially deferred unit:

1. Determine the relations, entities, kinds and measures it can introduce.
2. Identify existing consumers of those declarations.
3. Identify reads whose answers depend on completeness, especially absence and aggregates.
4. Establish sufficient facts or summaries ahead of time.
5. Require eager realization where equivalence cannot yet be established.

This is why I would put the language dependency work ahead of further aggressive deferral.

It gives us a principled way to avoid constructing things without diminishing the meaning of the world.

---

## 6. Trust architecture still has an important fault line

There is a newly identified defect that I think deserves more attention than its P2 classification might suggest.

**[OR-13908](../../../../../doc/architecture/bugs.md) (line 1591).**

A journey performed with a two-person company can arrive with different gold guidance depending on whether intermediate legs were processed through their lightweight receipts or through complete frames.

The world, narration and available rows agree. The recommended next action differs.

The relevant implementation is quite revealing.

[Glance](../../../../../src/presentation/glance.ts) (line 62) attaches deferred updates to its result:

```ts
LedAgain.led(...)
LedUnchosen.led(...)
HeldWay.led(...)
```

[LedPages](../../../../../src/presentation/led-pages.ts) applies these when a page is shown.

[EngineHost](../../../../../web/engine/engine-host.ts) (line 327) can instead advance a journey through lightweight leg receipts, which avoid building the entire intermediate frame.

This means the history of guidance can depend on the route through the projection machinery.

There is a legitimate distinction between a recommendation the player actually saw and an intermediate page the engine calculated. We need that distinction to be explicit across both paths.

#### My recommendation

Define a compact record of which guidance was actually communicated, containing the relevant aim, offered resolution, witnessed command and continuity information.

Commit it when the engine determines that the player has received that information. Have the full-frame and receipt paths implement the same contract.

Then restore the two-companion journey as a differential regression case alongside the current [journey receipt oracle](../../../../../test/journey-receipt.test.ts) (line 134).

This is particularly important because it protects future performance work. We need the freedom to omit expensive intermediate projections without accidentally changing subsequent play.

---

## 7. Product maturity is now the binding constraint on the whole enterprise

The architecture is doing better than the product-level indicators suggest.

The latest recorded evidence still says:

- The owner's last verdict is 3/10.
- None of the 27 counting historical cold rounds scored above 60.
- The newer rendered cold-play evidence remains incomplete.
- The strict first-act Atlas census passes.
- The seven opening walks find no gamebreaker in their first thirty presses.
- Six of seven beta exit conditions have structural proof.

That combination deserves a little reflection.

**It is possible to play a technically coherent game in which very little makes you want to keep playing.**

I would consider two recent investigations especially important.

### A. The stories aren't reaching the player

[OR-13850](../../../../../doc/features/III-simulation/situation-anatomy.feature) (line 295) records an investigation of four lives, accounting for 57 stories in their worlds.

| Furthest point reached | Stories |
|---|---:|
| Never nearby | 16 |
| Nearby but never mentioned | 25 |
| Mentioned without an actionable row | 5 |
| Actionable but never led toward | 6 |
| Led toward but not acted upon | 2 |
| Actually acted upon | **3** |

The obvious opportunity is the 25 nearby stories that were never mentioned.

There has already been progress through [HeardFirst](../../../../../src/presentation/heard-first.ts), [Homecoming](../../../../../src/presentation/homecoming.ts) and the new [SituationsMet census](../../../../../scripts/census/situations-met.ts).

But I would go one step further. For each of those 25 stories, determine whether it was:

- Unknown to anybody nearby.
- Known but lacking a carrier.
- Available through someone the player never encountered.
- Suppressed by a stronger undertaking.
- Waiting on an unnecessarily restrictive prerequisite.
- Technically reachable but dramatically uninteresting.

Each answer leads to a different architectural or authoring intervention.

Opening another twenty adventures before doing this risks increasing both world construction cost and unused content.

### B. Coming home still doesn't reliably produce an interesting choice

The [homecoming investigation](../../../../../doc/design/2026-12-30-why-coin-poses-no-choice.md) (line 191) is excellent.

A warrior comes home with 147 coin.

- A second companion costs 4.
- Plate armour costs 100.
- The player can buy both and retain 43.

The latest controlled comparison also corrected an earlier interpretation of the value of companions. One apparent benefit came from another companion leaving because of an unresolved favour. That underlying defect has since been repaired.

There is now evidence of genuinely different mechanical benefits from the alternatives. The economy and presentation must make those differences matter.

The new ruling on [weekly hire and shares](../../../../../doc/DECISIONS.md) (line 5352) is promising because it creates an ongoing relationship and a continuing choice.

I would prioritize the complete companion experience under OR-13999 before broad economic changes.

Find somebody, negotiate, equip them, survive something together, encounter a conflict of interest, and decide whether to continue together.

That's more interesting than making the shop shelves longer. It also gives the language a demanding proof involving time, obligations, ownership, relationships, communication and consequence.

---

## 8. The critical path I would pursue now

I would organize the next phase around ten interventions. Several can proceed concurrently.

| # | Intervention | Primary rows | Evidence required |
|---|---|---|---|
| **1** | Restore a trustworthy nightly and reconcile the measurement gaps | OR-13930, OR-13948, OR-7850 | Green scheduled nightly, reconciled defect turnover, actual immediate-command measurements |
| **2** | Eliminate the remaining divergence between receipt and full-frame journeys | OR-13908 | Identical communicated guidance, history and world across both execution paths |
| **3** | Consolidate guidance for darkness and obtaining assistance | OR-13925, OR-13926 | Seven candidate defects assessed individually, no unchanged-state loops, original aim resumed |
| **4** | Establish common semantic inspection of Kyr expressions | OR-13927 | Four defects proved, named and inline conditions equivalent across relevant consumers |
| **5** | Make deferral safe by construction | OR-13906 | Absence, counts and other completeness-sensitive reads agree with eager construction |
| **6** | Extract independent world composition | OR-13898 | Story graph and campaign consume the same composed value, five kept lives equivalent |
| **7** | Realize the computational benefit of that separation | OR-7850, OR-13905, OR-13907 | Fresh startup falls beyond measurement noise, fast consecutive inputs improve, unrelated installations preserve readings |
| **8** | Make existing situations reach players | OR-13850, OR-13918 | Median life acts in at least one substantive situation beyond favours, with observable consequences |
| **9** | Make the first three expeditions materially different | OR-13780, OR-13781, OR-13999 | Four builds across three seeds, each trip uses something the preceding trip made possible |
| **10** | Establish sustained product acceptance | OR-9867, OR-13921 | Three consecutive passing rendered cold runs, then evidence of sustained progression across five expeditions |

The dependency structure is roughly:

```text
               Trustworthy measurements
                         │
          ┌──────────────┼────────────────┐
          ▼              ▼                ▼
     Journey truth   Kyr semantics   Guidance repairs
          │              │                │
          │         Safe deferral         │
          │              │                ▼
          │       World composition   Stories encountered
          │              │                │
          └──────► Faster execution       ▼
                         │           Meaningful returns
                         │                │
                         └───────┬────────┘
                                 ▼
                        Sustained cold play
                                 ▼
                      A compelling fifth trip
```

The defect work is embedded throughout this path. It should continue in parallel with the larger initiatives, including the visual and retrospective investigations.

---

## 9. What I would specifically put people on today

Assuming the existing six-place working allocation, following resolution of urgent nightly failures:

| Allocation | Work |
|---|---|
| Game lead | OR-13999, the complete companion experience and homecoming choice |
| Game engineering | OR-13925, darkness resolution, followed by recruitment |
| Language engineering | OR-13927, shared expression analysis and named-condition defects |
| Performance engineering | Actual first-four-command measurements, then OR-13905 and OR-13907 |
| Architecture and trust | OR-13908, followed by the OR-13906/13898 composition dependency investigation |
| World and experience | OR-13850, diagnose the unseen stories and repair the three most promising existing situations |

The darkness and language efforts are the two inherited-defect places. OR-13948 should continue alongside work on affected files.

I would keep the architecture-related package extraction, wider architectural-pattern ambitions, additional minigames and large new language surfaces behind these efforts. The cartographer is already a good demonstration of the value of a package with a clear responsibility and independent consumers.

### My preferred next milestone

If we were reviewing again after a substantial batch of work, I would want to be shown five things:

1. **A country built and inspected without starting a game**, then used to start one without rebuilding its meaning.
2. **A real Kyr abstraction** which an author can name, reuse and refactor while retaining identical simulation, guidance and diagnostics.
3. **A materially faster fresh start**, with rapid first commands and equivalent eager and deferred worlds.
4. **A player who returns to a place and discovers that something they previously did has changed their possibilities there.**
5. **An inherited defect backlog below 350**, achieved through proved repairs and retrospective verification.

The fifth is a proposed planning target. The first four are the architectural and experiential outcomes I would most like the project to achieve.

---

### Overall

I am considerably more optimistic about the architectural direction this morning.

The work on module lineage, incremental reads, deferred placement commitments, structural generation, save isolation and prospective action assessment is beginning to fit together. The early outline of the engine we've been imagining is visible in the code.

My biggest adjustment would be to **bring semantic analysis, world composition and deferred generation into one coordinated technical initiative**, while making recurring expeditions and consequential relationships the product initiative that exercises it.

The long-term promise of Kyrie is a world sufficiently rich that its players become curious about it, sufficiently coherent that they trust it, and sufficiently cheap to construct and evolve that authors can experiment freely.

We're closer to having the machinery for that than we were yesterday. The next challenge is to make its benefits unmistakable in ordinary play.

*I reviewed the local code and register changes, historical measurements, latest architectural decisions and existing investigations. I also ran 35 focused tests across seven files, all passing, and independently reproduced the two outstanding compiler defects. I haven't changed the checkout or run the full nightly, world or browser suites. The newest performance changes still need comparable CI measurements.*
