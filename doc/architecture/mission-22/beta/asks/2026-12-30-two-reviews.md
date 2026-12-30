# Two reviews of main, for the order of the work (the owner, 30 December, evening)

> Some more arch crit if it helps sequencing --

Two reviews came with it, given here word for word but for the paths of their links. What was taken from them is DR-637.
The defect the second found was looked for the same evening, found, and mended (OR-13894).

## The first: the critical path runs through the first homecoming

**Kyrie has made real progress on platform maturity. The critical path now runs through the first homecoming.** Three independently authored stories can share the village smith and a promise she broke. Her lantern can lead the company into another adventure. A story under the church can wait until the company has returned, then draw against the people and events that actually exist. Those were architectural ambitions in the earlier reviews. They now work in the reference game. The open question is whether a player comes home, sees two things worth doing, chooses one for a reason, and wants to set out again to see the consequence. [Earlier critical-path review](../../../../../doc/architecture/mission-22/beta/critical-paths-2026-12-28.md) (line 17) · [Shared village stories](../../../../../doc/NEWS.md) (line 119) · [Deferred story realization](../../../../../doc/features/III-simulation/situation-anatomy.feature) (line 250)

I reviewed local `main` at `86278cff59`. The latest recorded nightly assessed the earlier `d7343ce90`. It found six of seven beta exits structurally proved, zero human-accepted, and multiple red gates. The last owner verdict was 3/10, with no voluntary fifth expedition. The newer work deserves credit, but we don’t yet have a play verdict on it. [Recorded status and revision](../../../../../doc/STATUS.md) (line 22)

| Track | Where I think it stands |
|---|---|
| **Product–platform separation** | The layer check returned **zero wrong-way edges**. The remaining coupling is concrete. The story-graph inspector needs the joined declarations, yet it constructs a `Campaign` and fires start-of-game rules to get them. That gives the world-assembly idea a real second consumer and a precise boundary to extract. [Inspector implementation](../../../../../scripts/story-graph/composed-worlds.ts) (line 18) |
| **Language and authorability** | Kyr can express a situation whose roles are filled from world facts, whose selection depends on a prior encounter, and whose alternatives carry inspectable reasons for exclusion. Authors can also locate a played line, edit it and replay the same circumstances. Scene edits take about **2 seconds**, village-template edits **6–8 seconds** against a five-second goal. The missing link is taking a moment encountered in the browser directly into that loop. [Selection implementation](../../../../../src/campaign/table-draws.ts) (line 22) · [Authoring loop and remaining gaps](../../../../../doc/features/V-language/three-interfaces.feature) (line 381) |
| **Trust and reliability** | The nightly found zero client divergences and zero unjustified first-act Atlas marks. Recent fixes also distinguish an offered errand from an accepted aim and let a company replace a spent light on the road. I reran the two focused specs covering those behaviors: **13 passed**. A separate hole matters now: the gold-continuity census can still pass when gold is removed from every turn it examines. That limits the claim we can make about guidance across an expedition. [Recorded trust measures](../../../../../doc/STATUS.md) (line 30) · [Census failure case](../../../../../doc/features/VI-platform/testing.feature) (line 1261) |
| **Performance** | Developers have gained time back: the reported incremental type check fell from **11–19 seconds to 2.5 seconds**, using **1.6 GB** instead of 3.4 GB. Players are still waiting. The last nightly met **0/6** beta performance goals: **4.43 seconds** to first frame against 1 second, **5.87 seconds** from new life to an immediately requested act answered against 1.5 seconds. [Developer measurements](../../../../../doc/NEWS.md) (line 145) · [Player measurements](../../../../../doc/STATUS.md) (line 41) |
| **Overall maturity** | The project can increasingly explain how a session unfolded: the story graph accounted for every visited place, enacted command and learned fact in five saved lives. Reach and appeal are weaker. The content inventory found **70 situations in 17 shapes**, while the reported led life acted in **one**. Adding another shape has a lower likely payoff than helping a player discover and choose among the ones already there. [Graph proof](../../../../../doc/features/VI-platform/oracle.feature) (line 60) · [Story-shape inventory](../../../../../doc/design/2026-12-30-shapes-of-story.md) (line 5) |

### The critical path I would take

1. **Make one homecoming produce a consequential choice.** Start with OR-13781’s saved warrior and the proposed choice between a second companion and armour. In twelve sampled homecomings the most spent was **6 coin**. Separate careful lives held median purses of **140, 275 and 317** across their first three returns. Replay the *same* homecoming into hiring, buying armour and keeping the money, with the same subsequent draws. Check what the party can reach, survive or attempt, and what the player can see about the difference. The design note already identifies the decisive failure: the armour branch has yet to produce a consequence the player is told about. I would resolve that before changing prices across the economy. [Economy evidence](../../../../../doc/design/2026-12-30-why-coin-poses-no-choice.md) (line 38) · [Proposed comparison and acceptance](../../../../../doc/design/2026-12-30-why-coin-poses-no-choice.md) (line 105)

2. **Use that choice to prove three expeditions, each opening something new.** OR-13780 already has a good acceptance sample: four character builds, three seeds, three outings each. At every return, record what the previous trip made possible, what the player chose and where it mattered next. Keep *going deeper* and *going elsewhere* as distinct outcomes. The held trader change illustrates why: one company could finally sell its finds and chose to delve farther, dropping the towns-and-sites median from 3 to 2.5. Keep the breadth floor and inspect that life directly. Can the player discover and deliberately choose the mill or wood while a dungeon aim is open? That answer is more informative than recovering the median by making the dungeon obstructive again. [Three-expedition acceptance](../../../../../doc/features/II-world/expedition-economy.feature) (line 919) · [Held trader change](../../../../../doc/NEWS.md) (line 171)

3. **Close the loop from a blind play finding to an authored fix.** Take one confusing return from the rendered game, import its transcript into `kyrie revise` under OR-13745, locate the declaration, edit it, and replay through the next consequential choice. Alongside that, make OR-13829 fail when a required gold step is deliberately removed. This gives an author a way to reproduce the player’s exact complaint and a way to tell whether the fix survives the journey. Then put the revised circuit in front of a fresh player and observe what they choose to do after returning. [Browser-to-author gap](../../../../../doc/features/V-language/three-interfaces.feature) (line 425) · [Continuity acceptance](../../../../../doc/features/VI-platform/testing.feature) (line 1261)

4. **Give immediate input one parallel performance workstream.** The unlanded placement experiment is the best evidence for where to work. On `s0` it reduced the immediate first step from **1,025 to 344 ms**. On `kite` it pushed the fourth step from **225 to 930 ms**. It also changed a replay because a creature’s remedies depended on globally declared kinds that had yet to load. That identifies a specific implementation task: make the declarations those queries need available before deferring placement bodies. Compare eager and deferred runs on both seeds, checking the first four inputs, offered choices and replay record together. Land the change when responsiveness improves across that sequence and the records agree. [Paired runner measurements and replay discrepancy](../../../../../doc/features/VI-platform/startup.feature) (line 558)

5. **Let those two workloads define the world boundary.** The inspector needs composed declarations without starting play. The first press needs to know which declarations must already exist and which bodies can wait. Give the inspector and `Campaign` the same read-only result of composition, then verify it against the five saved lives and measure how much startup work can move behind input. Keep story selection keyed, and preserve the recorded reason each alternative lost. This is a concrete next step toward an independently constructible world, with two consumers and an observable payoff. A package decision can follow once that contract works. [Composition boundary today](../../../../../scripts/story-graph/composed-worlds.ts) (line 18) · [Draw and explanation contract](../../../../../src/campaign/table-draws.ts) (line 29)

I’d put the **game lead on the saved homecoming**, the **instruments stream on replaying that moment from the browser**, and **one platform slot on the first four inputs**. The next review should be able to show two things side by side: a player chose a different next expedition because of something that happened on the last one, and the engine answered promptly without changing the world underneath them. That would demonstrate a payoff from all five maturity tracks in the game itself.

## The second: an architectural inflection point

I think Kyrie is approaching an important architectural inflection point. **You've built enough of the foundations that the next substantial gains should come from using them much more consistently.** There are several places where a sophisticated incremental mechanism exists, alongside a higher-level operation that effectively discards its benefits.

The encouraging part is that I can now identify fairly specific interventions that advance multiple maturity goals simultaneously.

I reviewed `main` at `5316d6717d`, including the new package-extraction decisions, the earlier architecture synthesis, and the implementations of world assembly, incremental computation, deferred generation, command execution and story composition. I also ran 28 focused tests successfully and conducted two additional experiments. One uncovered an actual campaign-isolation defect.

#### 1. Where I think we stand

These are architectural judgments, with the performance figures drawn from the latest recorded measurements.

| Track | Current maturity | Principal remaining obstacle |
|---|---|---|
| Relational world model | Advanced | The complete composed world still depends on campaign construction |
| Language foundations | Advanced | Higher-order authorial concepts lose some of their meaning during lowering |
| Human authorability | Intermediate | Authors still manually coordinate too many consequences and lifecycle conditions |
| Generative architecture | Intermediate–advanced | Too much of a generated world must be materialized before it is needed |
| Product–platform separation | Intermediate–advanced | Creature representation and installation still couple the runtime to the rules |
| Performance | Intermediate | Incrementality breaks across several important boundaries |
| Trust and reliability | Intermediate–advanced | Some guarantees have insufficiently independent verification |
| Developer velocity | Improving substantially | Full-tree checks, expensive proofs and repeated world construction |
| Product maturity | Early beta | The world has substantially more capability than an ordinary life encounters |

One important change from my earlier assessments is that I would now consider the independent world model **substantially demonstrated in the small**.

The language package can already construct a three-storey structure from plain values, query its topology, introduce new rooms and passages, and produce reversible deltas. The same small country constructed from Kyr and from typed values gives equivalent answers. A separate proof advances an unplayed town through its watches in agreement with a campaign.

Those are significant achievements against the original `kyr-world` ambition.

- [World constructed from plain values](../../../../../packages/kyr-lang/test/world-alone.test.ts) (line 75)
- [Equivalent construction through Kyr and typed values](../../../../../packages/kyr-lang/test/world-two-ways.test.ts) (line 51)
- [World evolution independently of play](../../../../../doc/features/VI-platform/startup.feature) (line 1493)

The next architectural problem is extending those properties to the scale and complexity of Westernesse.

---

#### 2. Why the performance payoff is still incomplete

The last nightly's performance measurements are considerably more revealing when read together.

| Operation | Recorded | Goal | Speedup required |
|---|---:|---:|---:|
| Fresh world to first frame | 4,431 ms | 1,000 ms | 4.4× |
| Fresh world through immediate first act | 5,868 ms | 1,500 ms | 3.9× |
| Prepared world to first frame | 593 ms | 1,000 ms | Met |
| Prepared world through first act, with background preparation time excluded | 851 ms | 1,500 ms | Met on this measure |
| Decision including legal actions | 18 ms | 15 ms | 1.2× |
| Ordinary headless turn | 86 ms | 30 ms | 2.9× |
| Journey leg | 20.5 ms | 5 ms | 4.1× |
| Ordinary browser action p95 | 265–274 ms | 300 ms | Met |
| Served prepared world to actionable browser frame | 169–184 ms | 1,500 ms | Met |
| Served freshly drawn world to actionable browser frame | 7,830 ms | 1,500 ms | 5.2× |

[Recorded measurements](../../../../../doc/architecture/health.json) (line 53) · [Browser measurements](../../../../../doc/architecture/health.json) (line 331) · [Timing definitions](../../../../../scripts/quality/walk-timings.ts) (line 55)

There are four fairly distinct performance problems here.

##### A. Cold construction still does too much work

Of the 4.43-second fresh start, the recorded country generation accounts for 1.40 seconds and composition for 2.45 seconds. Together those represent approximately **87% of the wait**.

The latest paired measurements also show that a freshly generated `kite` world spends another 2.54 seconds taking up deferred placements after its first frame. Its first press itself costs 353 ms.

The architecture has successfully moved work across the first-frame boundary. A considerable amount still lies directly in the path of the first interaction.

The implementation makes this understandable. `TakingUp.before()` ordinarily calls `soon()`, which takes up the pending batch. `PendingPlacements.first()` recognizes a restricted set of commands that can safely precede it.

[Session activation](../../../../../src/session/taking-up.ts) (line 35) · [Early-command eligibility](../../../../../src/campaign/pending-placements.ts) (line 214)

The recent experiment with finer-grained activation is particularly informative.

| Immediate interaction | Existing | Experimental |
|---|---:|---:|
| `s0` first step | 1,025 ms | 344 ms |
| `kite` first step | 2,212 ms | 1,903 ms |
| `kite` barracks | 664 ms | 149 ms |
| `kite` fourth step into the inn | 225 ms | 930 ms |

It also introduced a replay discrepancy involving remedies whose availability depended on globally declared item kinds.

**I would pursue this experiment further.** It identified both a large available gain and the missing semantic guarantee required to capture it. [Experimental results](../../../../../doc/features/VI-platform/startup.feature) (line 558)

##### B. Installing a module destroys useful incremental knowledge

This is probably the most interesting architectural performance opportunity I found.

Consider these mechanisms together.

| Mechanism | Reuse behavior |
|---|---|
| `RuleWakes` | Can recognize a descendant module and carry knowledge of idle rules forward |
| `DeclaredJoined` | Extends previously computed creature declarations with additions |
| `WorldMemo` | Requires the same module mark for cross-world reuse |
| `KeptParts` | Stores page computations by module identity and checks declaration shape |
| `PresenterNode` | Keeps its dependency graph under the module |
| `ReadoutReads` | Clears its retained readings when the module changes |

All of these choices have defensible correctness reasons. Collectively, they create a performance problem precisely where you want to use deferred generation most aggressively.

A deferred story comes into existence. The world gains a module. Many previously computed answers become unavailable for reuse. The page pays substantial recomputation costs.

The startup investigation already found that installing the inn's module accounted for only 69 ms of a 488 ms entry. More than half of the entry went into the frame after installation.

The implementation already contains a model for improving this through `ModuleLine`, `RuleWakes` and `Redeclared`.

[Module ancestry](../../../../../packages/kyr-lang/src/module-line.ts) (line 10) · [Incremental rule activation](../../../../../src/campaign/rule-wakes.ts) (line 8) · [Creature declaration changes](../../../../../src/campaign/redeclared.ts) (line 10) · [Page reuse](../../../../../src/presentation/kept-parts.ts) (line 57) · [Presenter graph](../../../../../src/presentation/presenter-graph.ts) (line 59)

I would make **incremental computation across module extension** a named initiative.

##### C. The actual world transaction is already comparatively cheap

The journey instrumentation contains an extraordinary illustration of the gap between the primitive operation and the complete engine operation.

| Journey component | Recorded cost |
|---|---:|
| Elementary movement | 22.34 µs |
| Batched independent movement commitment | 4.23 µs |
| Move and transaction | 0.56 ms |
| Scheduling and interruption | 0.52 ms |
| Rules woken | 8.52 ms |
| Other world processes | 4.11 ms |
| Derived reads and player-facing computation | 11.05 ms |
| Campaign-only headless leg | 16.59 ms |

These measurements use distinct workloads and aggregation methods. The component figures are means over the middle half of the instrumented legs, while the headline leg figure is a median.

[Journey measurements](../../../../../doc/architecture/health.json) (line 100) · [Measurement implementation](../../../../../scripts/quality/journey-timings.ts) (line 8)

Your original intuition about the computational floor has considerable merit. Kyrie already demonstrates microsecond-scale elementary operations.

The principal opportunity lies in reducing the amount of simulation and derived computation each operation obliges the engine to perform.

##### D. The performance architecture needs to survive multiple simultaneous worlds

I ran a small experiment using two independent `Tiny` campaigns, each with a yard, a company and a reeve. I performed eight waits in each ordering and inspected the existing `ReadoutReads` counters with its correctness oracle enabled.

| Session ordering | Readings reused | Readings recomputed |
|---|---:|---:|
| AAAABBBB | 12 | 4 |
| ABABABAB | 0 | 16 |
| AAAABBBB | 12 | 4 |

The cause is explicit. `ReadoutReads.memo()` maintains a process-level cache and clears it on a change of module. This was introduced to prevent old modules from retaining significant amounts of memory. [Implementation](../../../../../src/campaign/readout-reads.ts) (line 64)

This experiment establishes a cache-reuse problem. Its impact on server throughput still needs measurement.

It also suggests that **the lifetime of a computation should generally follow the lifetime of the world or session it describes**. Process-wide budgets can govern the aggregate memory.

---

#### 3. A trust defect I would address immediately

While tracing that last problem, I found something considerably more serious.

`PendingPlacements` has a static `assembled` source. Assembly assigns it when certain placements are deferred. `TakingUp` falls back to that source when a session has no explicit activation provider.

- [Static source assignment](../../../../../src/campaign/pending-placements.ts) (line 79)
- [Static declaration](../../../../../src/campaign/pending-placements.ts) (line 241)
- [Fallback during activation](../../../../../src/session/taking-up.ts) (line 121)

I reproduced the following with the repository's existing lazy-placement fixture, using two in-memory versions of its bell story.

| Experiment | Expected bell-ringer | Actual bell-ringer |
|---|---|---|
| Start A alone | Alice | Alice |
| Start A, start B, activate A | Alice | **Betty** |
| Resume A's checkpoint after starting B | Alice | **Betty** |
| Reverse the creation order | Betty | **Alice** |
| Supply each session its own activation provider | Alice / Betty | Alice / Betty |

This is a concrete violation of campaign isolation on the fallback path. The normal generated-world host installs its own `Frontier`, which supplies an explicit source. I haven't demonstrated this failure through that hosted path.

I would register this as an urgent integrity defect.

**Mitigation**

1. Give each session an explicit source for resolving deferred content.
2. Carry its identity through copy, checkpoint and restore.
3. Require a compatible resolver when restoring pending material.
4. Preserve the existing explicit provider path.
5. Exercise interleaved creation, independent activation, rollback and restart.

This becomes more important with every additional category of content that can be deferred.

---

#### 4. The architecture I would now aim for

I would preserve the original world-database idea and sharpen its responsibilities.

```mermaid
flowchart TD
    A[Kyr and scene sources] --> C[Typed declarations]
    B[Deem and world generators] --> C
    C --> D[World assembly and commitments]
    D --> E[Relational world and indices]
    E --> F[Runtime and evolution]
    G[Installed rules and domain capabilities] --> F
    F --> H[Command result and causal history]
    H --> I[Player projection]
    I --> J[Browser, terminal and play service]
    D --> K[World inspector and authoring tools]
    E --> K
    H --> K
    D --> L[Cartographer]
```

The most important distinction in this diagram is between three kinds of information.

| Information | Example | When it must exist |
|---|---|---|
| **Determined** | A town has a smith. A road is tolled. A dungeon has a third floor. | When another computation can depend on it |
| **Realized** | The smith's equipment, the toll encounter, every room of the third floor | Before an operation requires those details |
| **Experienced** | The player has met the smith or learned who keeps the road | When play establishes that knowledge |

There is also an important fourth case that the code already distinguishes correctly. A story selected in response to an event genuinely comes into existence at that event. Its future selection may depend on intervening simulation.

`AwaitedStagings` explicitly distinguishes that from a deferred placement which is logically there already. Preserve that distinction. [Staging implementation](../../../../../src/campaign/awaited-stagings.ts) (line 10)

I think this is the useful surviving insight from the Esquire proposal. A world needs a formal account of its facts, commitments, dependencies and changes. The existing relational engine is a credible implementation foundation.

---

### 5. A longer critical path

I would organize the work into four phases comprising sixteen steps. Several can proceed concurrently.

#### Phase I — Make the performance work safe and measurable

##### 1. Establish comparable performance workloads

**Existing work:** OR-13589, OR-7850, OR-11899.

The fixed-action measurements are already implemented. Extend their approach across world activation and multiplayer hosting.

Keep six representative workloads.

- Fresh start with an arbitrary seed.
- Prepared start with the default party.
- Prepared country with a customized party.
- Four consecutive immediate inputs after starting.
- An ordinary turn, followed by a module installation and another ordinary turn.
- Two alternating rooms, followed by checkpoint and restart.

Record wall time, CPU time, retained heap, modules installed, pages recomputed and rules examined.

Keep the normal golden walk alongside these fixed workloads. Its evolving content makes it valuable for product acceptance and less reliable for attributing individual performance changes.

**Exit:** A change can demonstrate where it removed work and whether any subsequent interaction inherited that work.

##### 2. Repair isolation and define ownership of mutable resources

Start with the reproduced deferred-source defect. Inventory other mutable process-level state by whether it describes a build, a module, a campaign or an individual command.

Use the existing cache registry to retain aggregate budgets while scoping relevant caches to their owners.

**Exit:** Two games with distinct sources can be started, interleaved, saved, resumed and replayed in either order with the same individual outcomes. Measure cache reuse on the interleaved workload.

##### 3. Strengthen the independent trust oracles

**Existing work:** OR-13829, OR-13830, OR-13850.

Three current measurement problems deserve attention.

- `GoldPath.after()` exempts turns inside an aim's site. The present census can consequently miss deliberately removed gold guidance.
- The comprehensive action scan largely examines the entrances of deferred provinces.
- The situation census records the leading row and can miss other actions the player actually took.

[Gold continuity implementation](../../../../../test/support/gold-path.ts) (line 37) · [Action coverage gap](../../../../../doc/features/VI-platform/testing.feature) (line 1271) · [Situation census gap](../../../../../doc/features/III-simulation/situation-anatomy.feature) (line 283)

Adopt a simple rule for important censuses. Deliberately introduce one violation of each promised property and demonstrate that the instrument detects it.

**Exit:** The most consequential trust measures have demonstrated sensitivity to the failures they claim to detect.

##### 4. Define the equivalence contract for lazy worlds

Use eager construction as the reference implementation.

Compare eager and deferred runs at observable boundaries, including:

- Offered commands and refusals.
- Facts and their consequences.
- Knowledge and narration.
- Creature projections and inventories.
- Identity and paintings.
- Time, encounters and interruptions.
- Checkpoint, undo and replay.

Separate genuinely internal preparation activity from semantic consequences using the existing command and placement records.

A failure should identify the earliest differing declaration, query or command.

**Exit:** Every subsequent deferral experiment has an inexpensive way to establish whether it changed the game.

---

#### Phase II — Collect the architectural performance dividend

##### 5. Generalize the existing settled-facts mechanism

**Existing work:** OR-11295, OR-7850, OR-11297.

The toll-road example is an excellent demonstration of the right design. A deferred kit establishes the toll fact before realizing its keeper. The inn can charge correctly, and negative or aggregate queries receive the right answers.

The implementation already supports this through `LazyUnit.settles`. [Pending placement commitments](../../../../../src/campaign/pending-placements.ts) (line 13)

Extend the concept carefully.

A deferred unit should be able to make known:

- Stable entity identities.
- Relevant kinds and capabilities.
- Structural relationships.
- Facts required by already-installed rules.
- The conditions under which its detailed realization becomes necessary.

Use the remedy discrepancy from the recent cold-start experiment as the first new case. Investigate whether remedy eligibility can be determined from a compact declaration of relevant kinds, while detailed item instances remain deferred.

Pay particular attention to absence, negation, cardinality and enumeration. These are the operations most likely to interpret an incomplete world incorrectly.

**Exit:** Re-enable the finer-grained activation experiment with identical eager and deferred semantic outcomes.

##### 6. Preserve verified readings across module installation

This is the highest-leverage incremental computation project I see.

Introduce a description of the declarations changed by an installation, alongside its ordinary world delta. Reuse the existing module ancestry.

A retained computation can then survive a join when:

1. Its ordinary world reads still hold.
2. The declarations it consulted remain valid.
3. Any collections it enumerated have equivalent relevant membership.
4. Its additional campaign or presentation dependencies still hold.

Start with a narrow family such as the company's carried equipment or an existing location's known ways. These already have identifiable keys and dependency machinery.

The presence of a new merchant must invalidate an affected shop listing. A newly installed distant story should be able to leave an unrelated inventory reading intact.

Give the optimized path a cold oracle using the existing presenter infrastructure. Track memory alongside time, since retaining predecessor modules has already caused problems here.

**Proposed exit:** At least a 30% reduction in the expensive frame following a representative installation, with matching cold answers and bounded retained memory. Expand to more readers only after that result.

##### 7. Make deferred activation responsive to the actual command

With steps 4–6 in place, revisit `TakingUp.before()`.

Compute a conservative set of placements necessary for the immediate command, including:

- Its destination and relevant surroundings.
- Facts needed for legality and effects.
- Processes that can intervene during its elapsed time.
- Dependencies imported by the placement.
- The resulting player's question.

Activate that set in the established deterministic order. Yield between discretionary preparation steps using the existing `EngineTakeUp` machinery.

The existing experiment shows that activating one unit at a time can approximately double the total work. Batch necessary units together, and charge their joint projection once.

**Proposed exit:** Reduce the immediate first-step wait substantially on both `s0` and `kite`, with no regression across the next four interactions or the replay walk.

##### 8. Make a prepared country cheaper to specialize

The world already has a meaningful reusable boundary in `CountryCache`. It holds a campaign before the incoming company is installed, checks the deferred placement set and takes a copy for each life.

[Country cache](../../../../../src/campaign/country-cache.ts) (line 8)

The measurements of second rooms show that installing the incoming company can still cost 0.8–1.3 seconds, with another 0.4–0.6 seconds for the first frame.

I would decompose specialization into:

- The immutable country and its compiled declarations.
- Party-dependent declarations and bindings.
- Party-specific creature state.
- Initial knowledge and focus.
- The first player projection.

Measure exactly which country-level computations are invalidated by changing one party member, calling or origin.

Use the prepared country as the shared base for a warrior, mage and custom party. Require independent state after all three begin.

**Proposed exit:** Subsecond custom-party opening on a prepared country, first on the isolated engine workload, then through the served page.

##### 9. Reduce journey work at the level of rules and projections

**Existing work:** OR-10286, OR-10802.

`Travel.step()` already asks for a restricted set of actions. Further gains need to come from deeper simulation work. [Journey implementation](../../../../../src/session/travel.ts) (line 124)

I would pursue two investigations.

**Rules.** Determine why the remaining roughly 299 rule examinations per profiled leg are necessary. Classify them by clock dependency, location dependency, entity dependency and global dependency. Use the existing keyed read machinery to narrow the awakenings that can be proved irrelevant.

**NPCs and projection.** `CampaignTick.npcs()` still iterates eligible actors and calls `Agency.choose()`. That ultimately assesses their goals, even though failed plan searches are already cached. Investigate retaining goal assessments by their actual reads and next relevant clock boundary.

[NPC advancement](../../../../../src/campaign/campaign-tick.ts) (line 109) · [Goal assessment](../../../../../src/campaign/agency.ts) (line 10)

Check that a sleeping NPC, scheduled action, ambush, expiring spell and encounter each wake at the correct point. Keep `Travel`'s existing per-leg interruption semantics.

**Proposed intermediate milestones:** 20.5 → 12 → 8 → 5 ms per leg. Decide whether the final step warrants greater sophistication after the first two reductions.

##### 10. Attack ordinary turn cost through the presenter

Treat the ordinary turn and the decision as separate optimization problems. The most recent medians are 86 and 18 ms respectively.

The gap points toward substantial work outside the decision itself, although subtracting those medians cannot give an exact attribution.

Use `PresenterNode.told`, `KeptParts.told`, `ReadoutReads.counted` and the existing command timings to identify:

- Nodes repeatedly evaluated because their parent changed.
- Nodes invalidated by unrestricted `campaign.readout` access.
- The same navigational question asked under multiple aim contexts.
- Expensive descriptions recomputed for invisible or unopened surfaces.

Prioritize the largest measured family. Move its missing inputs into narrowly typed, stamped queries.

The recent experiment saving approximately 5 ms at the cost of a thousand lines is a good stopping precedent. [Recorded experiment](../../../../../doc/features/VI-platform/incremental.feature) (line 2154)

**Proposed exit:** Ordinary turns below 60 ms as the first milestone, then 45 ms, with the original 30 ms goal retained.

---

#### Phase III — Finish the world and runtime boundaries

##### 11. Extract the operation that composes a world

This is where I would resume the `kyr-world` line of thinking.

There is a particularly revealing comment in the story-graph implementation. It constructs a campaign, runs its initial rules, takes the module and discards the rest because nothing else can provide the joined module.

[ComposedWorlds](../../../../../scripts/story-graph/composed-worlds.ts) (line 18)

Today this runs through `CampaignAssembly`, which also handles party installation, projections, initial rule firing and pending placements.

I would extract a usable composition result containing:

- The joined declarations and stable identities.
- The initial relational changes.
- Installation order and exported bindings.
- Deferred commitments.
- Source provenance.
- The domain requirements needed to begin evolution.

The existing module and world representations should carry these values wherever they already can.

The inspector should consume this result directly. Campaign construction should consume the same result and continue with the remaining initialization.

**Exit:** Build and inspect a complete generated country without creating a player session or firing its beginning rules. Starting a campaign from that composition produces the same playable world.

##### 12. Separate the runtime's actors from the d20 rules' creatures

**Existing work:** OR-13891, OR-13892, OR-13893.

The new DR-636 is a meaningful improvement to the extraction strategy. It identifies 68 campaign files referring to the rules and 43 using them by value.

The problem is visible immediately in `Campaign`. Construction creates a `CreatureStore`, restoration reconstructs it, ongoing status consults hit points, and battle execution is directly available.

[Campaign implementation](../../../../../src/campaign/campaign.ts) (line 55) · [Package decision](../../../../../doc/DECISIONS.md) (line 4791)

I would work through the boundary in this order.

1. Generic actor identity, membership and scheduling.
2. Domain-owned creature records and projection.
3. Domain-owned conditions for readiness, incapacity and defeat.
4. Domain-owned combat resolution.
5. Domain-owned serialization and restoration.

The important proof is a world with no creature domain installed that can offer actions, advance time, issue receipts, save and replay.

Tethys is already a strong setting-portability proof. This second proof goes deeper by removing the fantasy-rules dependency itself.

##### 13. Complete useful package extraction and realize its build benefits

**Existing work:** OR-13822, OR-13890–13893.

My preferred order is:

| Package or boundary | Independent demonstration |
|---|---|
| Declaration-based project checks | Tests and scripts consume built declarations with equivalent diagnostics |
| `kyr-cartographer` | Draw a plan from rooms, passages and layout hints |
| `kyr-rules` | Resolve a standalone fight |
| `kyr-runtime` | Run a world with no d20 domain |
| `kyr-player` | Present and navigate an independently hosted runtime |

OR-13822 deserves particular priority. Experiments with TypeScript references have already shown reductions in memory, alongside unresolved declaration errors. Resolve those and introduce deliberately invalid changes to demonstrate equivalent checking.

The new goals of a clean whole check within 30 seconds and 2.5 GB, and standalone package checks within ten seconds, provide good acceptance criteria.

[Declaration experiments](../../../../../doc/features/VI-platform/testing.feature) (line 1196) · [Package acceptance](../../../../../doc/features/VI-platform/layers.feature) (line 2037)

A useful distinction here is that package extraction improves the economics of changing the software. Runtime performance depends on the computation boundaries established in the preceding phase.

---

#### Phase IV — Unlock deeper expressivity

##### 14. Make a standing commitment genuinely reusable

This is the earlier architecture idea I most want to preserve.

The December architecture synthesis proposed a runtime undertaking that could connect situations, promises, threads and longer-lived world processes. Since then, several important parts have arrived.

- `Situation.Left` can leave a meaningful objective after a situation ends.
- Conditional staging brings stories into existence during play.
- `TableDraws` chooses among eligible stories and prefers a known thread.
- The village's overlapping stories share relationships through `bonds.kyr`.

[Earlier synthesis](../../../../../doc/architecture/mission-22/beta/architecture-synthesis-2026-12-28.md) (line 65) · [Implemented undertaking work](../../../../../doc/features/VI-platform/layers.feature) (line 1779)

The smith's story shows the next opportunity. Its author currently coordinates `owedFor`, `willGo`, `wentAlone`, `backBy`, `lightAt`, knowledge, objectives, death and subsequent reactions.

[The unkept word](../../../../../data/situations/unkept-word/situation.kyr) (line 21)

There is also a concrete semantic question worth settling early. `owedFor` identifies an individual obligation, while `letsOff` relates two groups. As written, releasing somebody can affect every obligation between those parties, including ones established later while the relation holds. That may be appropriate for reconciliation between people. It is insufficient for independently dischargeable debts.

[Bond semantics](../../../../../data/rules/bonds.kyr) (line 203)

I would use two simultaneous promises between the same people as the next language test.

The author should be able to express:

- The particular thing owed.
- The people involved.
- Who knows of it.
- The means of fulfilling or releasing it.
- Any deadline.
- Consequences of refusal, failure or absence.

Each should retain its identity through lowering and derive its standing from world facts. A player may follow one while the other remains a concern of the world.

**Exit:** The smith's promise, a monetary loan and a timed Tethys favour share a recognizable lifecycle, with their individual fictional consequences authored independently.

##### 15. Make generative composition and ordinary play use the same capabilities

The story-table implementation is a substantial step. `TableDraws.weighed()` already evaluates role requirements, prior knowledge, drawing history and stable random identities. [Implementation](../../../../../src/campaign/table-draws.ts) (line 47)

I would extend this capability in two directions.

**First, composition from existing world inhabitants.** A situation should be able to ask for somebody who owes another person something, a witness, a place they both know, and an outstanding grievance. A new story can emerge from those conditions with very little setup.

**Second, construction during simulation.** Use the same constrained composition machinery for an artifact, household, guild, dungeon floor or settlement that comes into existence during play.

A particularly good proving example is a village establishment expanding after an expedition.

- The smith receives something recovered from below.
- She can employ somebody already living in the village.
- A new workshop is realized against an existing building.
- Its passages and services participate in ordinary world queries.
- Its inhabitants have schedules and obligations.
- Another independently authored situation can discover it.

The operation should use stable identities, ordinary world changes, existing topology and a transactional command result.

This would demonstrate much of the original constructive-world vision in a single playable feature.

##### 16. Make human authoring the final acceptance criterion

The new `kyrie revise` workflow is an important breakthrough. I would continue through OR-13743–13746.

The complete loop should be:

1. Encounter something awkward in rendered play.
2. Capture the moment, including its history and choices.
3. Locate the relevant scene or template declaration.
4. Rehearse dialogue or alternatives independently.
5. Edit the source.
6. Replay the exact circumstances.
7. Inspect changes in words, choices, consequences and knowledge.

For generated worlds, reuse the composition result from step 11 wherever the edited declaration's dependencies allow.

The existing profile assigns approximately 1.5 seconds to installations and 1.2 seconds to the company in a 6.4-second revision. Those are promising targets for reuse.

[Authoring measurements](../../../../../doc/features/V-language/three-interfaces.feature) (line 437)

My longer-term target would be **under one second for an ordinary prose edit**, under five seconds for a structural template edit, and an intelligible explanation whenever the prior journey becomes impossible.

The language should also earn its new forms through independent authoring exercises. The Tethys favour demonstrated that a proposed reusable-effects construct could be deferred because existing Kyr forms addressed the repetition. Apply that same discipline to phases, obligations, named changes and higher-order generation.

---

#### 6. How I would sequence the work

The sixteen steps describe a dependency structure. Here is how I would actually run them through the three streams.

| Wave | Game | World | Instruments |
|---|---|---|---|
| **1. Establish confidence** | Repair gold and situation measurement | Establish eager/deferred reference cases | Fix source isolation, establish comparative workloads |
| **2. First performance payoff** | Prove a consequential first homecoming | Extend settled declarations | Preserve readings over module joins |
| **3. Responsive play** | Three expeditions with visible progression | Demand-driven activation | First four inputs, prepared-country specialization |
| **4. Simulation cost** | Journey and encounter fidelity | Reduce repeated world rules | Rule awakenings, projection and presenter costs |
| **5. Independent construction** | Second-setting runtime proof | Compose and inspect a country independently | Runtime/rules separation and declaration builds |
| **6. Creative leverage** | A commitment with several outcomes | A constructed establishment with existing inhabitants | Semantic lifecycle and rendered authoring loop |

I would keep the active platform queue to three items initially, consistent with the project's planning discipline.

1. **Campaign isolation and the deferred-world equivalence tests.**
2. **Incremental computation across module extension and first-press performance.**
3. **Declaration-based TypeScript checking and the runtime–creature boundary.**

The world and game streams can pursue the commitment and expedition work alongside them.

#### 7. Which larger bets I would defer

Several attractive projects have weaker immediate evidence than the work above.

| Potential investment | What would justify it |
|---|---|
| New world database implementation | Profiles showing the relational storage representation dominates the required workloads |
| A wholesale ECS migration | A measured component workload materially outperforming existing specialized storage |
| Lazy realization of every individual dungeon room | A deeper dungeon whose deferred construction demonstrably moves startup or memory |
| Speculative execution of menu actions | A persistent responsiveness problem after reducing actual necessary work |
| Full seasonal simulation before the game begins | One background event demonstrably changing a subsequent authored choice |
| Independent hosted services for every package | A measured resource, deployment or concurrency requirement |

The dungeon result is especially instructive. An earlier experiment omitted 296 KB of dungeon source, 338 entities and 168 rules without showing a startup improvement beyond measurement noise. That makes deferred dungeon detail a reasonable scaling investment as dungeons deepen. Its immediate startup value remains uncertain. [OR-11174 experiment](../../../../../doc/features/II-world/dungeons.feature) (line 789)

#### My overall recommendation

If I had to nominate one architectural initiative with the highest expected return, it would be **making the world incrementally extensible while preserving everything already known about it**.

That property would pay off throughout Kyrie.

- A generated country could begin before all its particulars exist.
- An arriving story could reuse the existing page's computations.
- An author's edit could preserve unaffected world construction.
- A new session could cheaply specialize a prepared country.
- An NPC could acquire a new obligation with consequences recognized throughout the world.
- An inspector could explain why something exists, why it became available and which declaration produced it.

The architecture already demonstrates most of these capabilities individually. The principal challenge is making them compose reliably.

I would judge the next major maturity milestone by whether an author can add a consequential story to an existing world, revise it quickly, have it emerge naturally during play, and observe its persistent consequences **without materially increasing the cost of every other life and every other turn**.

That would be a genuine return on the architectural investment.

---

*Verification scope.* I reviewed the current implementation and earlier architectural records, ran 28 focused tests with no failures, and reproduced the two-session cache and source-isolation behaviors described above. The headline performance figures are recorded measurements from the repository. The proposed intermediate targets are my recommendations. I did not run the full nightly or browser benchmarks, and made no repository changes.
