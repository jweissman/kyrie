# A world determined and not yet made: a review the owner passed on, 25 December

The owner's words, word for word: "Some interesting arch crit, with some suggestions for test-small perf it looks like --"

The review, word for word (its links made to open from here):

A world could be completely *determined* without being fully *materialized*. And that distinction could apply recursively, all the way down to individual properties of an NPC.

I've gone back through the implementation, including the assembly ledger, generation, campaign installation, relational substrate and test harness. There are several interesting opportunities here, including one I measured directly.

## 1. We're computing a remarkable amount of information nobody asks for

I instrumented a single assembly of `s0`, counting the work performed by the geographic component of world composition.

| Operation | Measured |
|---|---:|
| Module files read for composition | 37 |
| Entities in those files | 5,739 |
| Initial declarations | 15,046 |
| Places | 710 |
| Geographic shortest-path searches | 382 |
| Travel-time measures materialized | 74,256 |
| Travel-time queries issued | 395 |
| Distinct pairs queried | 359 |
| Distinct destinations queried | **8** |

**Fewer than 0.5% of the possible travel-time entries were queried during assembly.**

The distance computation alone took approximately 503 ms in this instrumented run. The machine was heavily loaded, so I would trust the counts considerably more than the absolute timing.

Look at [Geography.distances](../../../../../src/world/compose/geography.ts#L102). It performs a search from every eligible room, reduces those results into area-to-area distances, fills in unreachable pairs and commits the resulting matrix into the relational ledger.

Then look at the consumers in [raider-hold](../../../../../data/kits/raider-hold/kit.json), [toll-road](../../../../../data/kits/toll-road/kit.json) and [KitWord](../../../../../src/world/compose/kit-word.ts#L35).

They're asking questions like:

- Is this road within six hours of the proposed hold?
- Which inn is nearest?
- Can this settlement supply these tollkeepers?

For the observed workload, a reverse shortest-path search from each demanded destination could potentially replace hundreds of searches with eight, preserving directed travel, area membership and rounding semantics.

There are details to resolve. One queried pair had no corresponding materialized entry, for example, and we'd need to establish its intended semantics before changing the implementation.

But this is a particularly interesting finding because **we don't need to defer a single settlement, room or creature to eliminate this class of work.**

We can defer the *relationship*.

I suspect there's much more of this throughout Kyrie.

---

## 2. What actually constitutes a world?

I'd propose a slightly different conceptual model for the engine.

| Constituent | Example | When it needs to exist |
|---|---|---|
| Laws | The rules of combat, travel, commerce | Shared across worlds |
| Identity | This particular settlement exists | When committed or referenced |
| Commitments | A band controls the northern road | Before anything depends on it |
| Structure | The road connects two settlements | Before a relevant spatial query |
| Derived knowledge | The road is three hours from the inn | When queried |
| Local detail | The arrangement of the inn's bedrooms | When relevant |
| Embodiment | The innkeeper's complete SRD character sheet | When an interaction requires it |
| Evolution | The road was cleared yesterday | When the event happens |
| Experience | The player's knowledge of the road | When learned |

At present, we have a tendency to realize these together.

I'd like a world whose durable identity can be described approximately as:

```text
World
    immutable setting and laws
    seed and generation versions
    established commitments
    history of changes
    simulation clock
```

Everything else is either a deterministic elaboration of those things, or a derived answer that can be discarded and reconstructed.

That doesn't mean every detail should be recomputed on every access. We should retain expensive results where useful. But the distinction changes the ownership of the work.

**The world owns truth. Materialization is a strategy for answering questions about that truth.**

This feels like the most important idea to carry forward from the Esquire discussions.

## 3. The current architecture has an expensive dependency inversion

This is the most interesting structural issue I found.

We already have [RegionLedger](../../../../../src/world/region-ledger.ts), a representation of a country before any of its Kyr is written. It contains settlements, posts, occupations, geographical relationships, historical identities and other commitments.

We also have [Ledger](../../../../../src/world/compose/ledger.ts), which already uses the relational `World` substrate.

But the main assembly path is approximately this:

```text
Draw a region
    ↓
Write its detailed Kyr and declaration files
    ↓
Read those files back
    ↓
Recover geography and assembly commitments
    ↓
Compose the kits
    ↓
Revise the country's writing for the resulting rumours
    ↓
Install the country into a campaign
    ↓
Determine which additional placements may wait
```

You can follow this through:

- [WorldAssembler.built](../../../../../src/world/world-assembler.ts#L134)
- [RegionHeld](../../../../../src/world/region-held.ts#L23)
- [Composition.region](../../../../../src/world/compose/composition.ts#L145)
- [CampaignAssembly](../../../../../src/campaign/campaign-assembly.ts#L38)

There has already been good work on reusing the unchanged portions of the second writing. The remaining architectural problem is that **construction is downstream of a detailed representation of the country**.

I'd like to reverse that dependency.

```text
Draw the country's commitments
    ↓
Establish topology and identities
    ↓
Compose the kits against those commitments
    ↓
Establish the resulting history, powers and claims
    ↓
Elaborate whichever parts the current session requires
    ↓
Install those elaborations into the existing world
```

An authored Kyr module could still contribute to the ledger through the current `Geography.read` mechanism. Generated countries should be able to contribute directly.

That would let us answer questions about a country's shape, population, roads, economy and conflicts before generating most of its detailed interactive material.

The existing `RegionLedger` isn't sufficient yet. Its coverage and identity conventions differ from the ledger recovered from installed modules. But it is an excellent starting point, and we have an unusually good oracle for improving it.

For a fixed seed, compare the direct and recovered ledgers, every resulting placement, every refusal and every binding.

## 4. There are at least six additional levels of deferral

I'd investigate these independently of the existing deferred-placement work.

### A. Defer derived relationships

The distance example is the first candidate.

Other potential candidates include:

- Transitive spatial relationships.
- Reachability.
- Visibility.
- Economic catchments.
- Relationship chains.
- Derived character capabilities.
- Conditions under which a particular interaction is available.

Kyr already has a precedent in [ComputedRelations](../../../../../packages/kyr-lang/src/computed-relations.ts), where `within`, `distinct` and `sees` have computed semantics.

I'd extend that idea to a disciplined mechanism for derived measures and relations, beginning with assembly's `hours`.

An author should be able to ask:

```kyr
hours(?market, ?post) <= 4
```

The engine should be free to answer through a graph search, an index, a cached result or a precomputed table.

The author's semantics should be independent of that choice.

### B. Defer embodiment

This may be one of the largest opportunities.

Consider a merchant three settlements away. We might need to know immediately that:

- She exists.
- She owns a particular shop.
- She sells salt.
- She is the sister of someone in the starting town.
- She is owed money by the tollkeepers.

Do we also need her complete combat statistics, saving throws, equipment instances, prepared spells, progression options, tactical capabilities and every fact projected from those things?

Look at [Campaign's constructor](../../../../../src/campaign/campaign.ts#L77), [CreatureStore.insert](../../../../../src/creature-store.ts#L42) and [CreatureFacts](../../../../../src/campaign/creature-facts.ts).

Once we've decided an actor exists in the installed campaign, we have a fairly substantial obligation to construct and project its body. The incremental projection machinery is quite sophisticated, but much of its benefit arrives after this first cost.

I'd separate the commitments about a person from their fully realized mechanical body.

```text
Merchant
    identity
    social and occupational facts
    location
    persistent conditions
    keyed body recipe
    materialized mechanical state, when required
```

This needs to preserve one authoritative representation. A body recipe and the body it produces must agree with every previously observable fact.

If a remote disease injures the merchant, we might need to realize her relevant constitution and health. If someone asks her name, we don't.

An NPC can be socially alive long before we need to know their armour class.

### C. Defer the interactive contents of a place

This is distinct from deferring the place itself.

An inn may need to exist for geographical and economic purposes. Its detailed topics, descriptions, local activities, merchant inventory, bedrooms, individual patrons and opportunities needn't all be grounded at that time.

Currently [CountryLines](../../../../../src/world/country-lines.ts) collects the settlements, roads, sites, growth, animals, travellers, meetings, markets, books and much else into the country module.

There are many independent dimensions of elaboration inside a single geographical area.

I would like the engine to support something conceptually like:

```text
Settlement
    public identity and location
    economic relationships
    inhabitants and offices
    accessible geography
    local encounters
    individual interiors
    conversations
    mechanical bodies
```

Each dimension can have a different reason to become available.

A particularly important consequence is that **we could defer substantial amounts of the starting town itself**. We don't need to find a sufficiently distant settlement to get a benefit.

### D. Defer grounding of language

Imagine a country with 300 houses and 500 doors.

Ideally, the language contains one or a handful of reusable definitions of the behaviour of doors, and the world contains the bindings that distinguish those doors.

We should investigate every place where the generator expands a reusable behavioural pattern into numerous individual declarations, predicates and action schemas.

For example, [CountryLines.economy](../../../../../src/world/country-lines.ts#L78) builds settlement-specific conditions by enumerating the roads into each settlement. The actual behaviour is in [settlement.kyrt](../../../../../data/generation/town/settlement.kyrt#L51).

There is a more expressive underlying rule here. In illustrative syntax:

```kyr
A settlement is cut off when
    a road into it is tolled.

While a settlement is cut off,
    its inn charges one more for provisions,
    and its stores do not replenish.
```

That rule should be compilable once. Its applicable bindings could be found through indexed relationships and maintained incrementally.

This is where I see a very direct connection between the performance work and the language work.

**A more expressive language can result in a smaller installed program.**

We can stop generating individual programs for every object in the world.

### E. Defer simulation through analytically equivalent evolution

The current approach to catching up a deferred placement is worth looking at very carefully.

[CampaignTick.caughtUp](../../../../../src/campaign/campaign-tick.ts#L170) winds the clock back and executes the relevant rules and planners through elapsed watches.

That is an impressive correctness mechanism, but eventually it will impose a large cost on distant exploration.

Suppose an inn replenishes one sack of provisions at dawn, up to a maximum of ten. The player returns after thirty days.

We could determine its stock through something like:

```text
stock = min(capacity, previousStock + eligibleDawns)
```

We need to know about interruptions to that process, including raids, purchases and road closures. We don't need to simulate thousands of quiet watches individually.

I would distinguish four classes of evolution.

| Behaviour | Execution strategy |
|---|---|
| Static | No work |
| Predictable or periodic | Calculate at the required time |
| Event-dependent | Wake on a relevant event or deadline |
| Strategically interactive | Simulate explicitly |

The last class is essential to a living world. We should be careful about making everything pay for it.

Kyr's rules could eventually compile into these different execution strategies where the compiler can establish equivalence. The existing watch-by-watch implementation becomes the reference interpreter.

### F. Defer experience and interpretation

We should continue pushing on the boundary between an act and its presentation.

A world should be capable of advancing without determining immediately:

- Every legal next action.
- Every possible Atlas classification.
- The complete route to an aim.
- Every lens's contents.
- Encounter forecasts.
- Every sentence that might appear on a page.

Some of this work has already been separated. The remaining opportunity is to make each reading demand precisely the information it requires.

The [December inner-loop analysis](../../../../../doc/architecture/perf/inner-loop-2026-12-18.md) measured a warm act at 2.9 ms and the equivalent `Tiny.play` operation at 16.7 ms. It also found that simply making the page lazy wasn't sufficient.

We need to distinguish the semantics of executing, witnessing, interpreting and rendering an act. Durable narration and consequences still have to be recorded when they occur.

---

## 5. The hard part is absence

This is the formal problem I'd concentrate on before designing a general lazy world database.

Consider the existing toll-road kit.

[Its manifest](../../../../../data/kits/toll-road/kit.json) permits deferred realization. Its [deserters module](../../../../../data/kits/toll-road/deserters/keepers.kyr#L19) establishes a toll, and the [settlement's trade rules](../../../../../data/generation/town/settlement.kyrt#L51) use the existence or absence of that toll to determine prices and restocking.

Suppose the player hasn't visited that road yet.

Does the innkeeper charge the higher price?

The answer must be yes if the toll has been established in the world.

We cannot treat an unrealized collector as evidence that the road is open. This is a potential architectural failure mode, rather than a claim that the current implementation has a demonstrated defect here.

The implications extend far beyond geography.

```text
There is no guard at the gate.
Nobody owns this sword.
No heir survives the king.
No merchant sells this medicine.
The room is empty.
The road is safe.
```

These are remarkably expensive statements about a partially elaborated world.

The underlying database needs a way to establish **completeness within the scope of a question**.

For example:

| Question | Required knowledge |
|---|---|
| Does this known guard hold the gate? | One fact |
| Is any guard holding the gate? | One witness, or complete coverage of that gate |
| Is the gate unguarded? | Complete coverage of relevant guarding relationships |
| How many guards serve the kingdom? | Complete coverage of the kingdom's guards, or an exact aggregate |
| Which guard is strongest? | Complete relevant comparison, or a sufficient index |

This is more important than the choice between ECS and EAV storage.

I'd preserve ordinary two-valued Kyr semantics. Internally, an evaluation would be able to report that further information is required before it can return an answer.

The engine could then obtain an exact answer from a commitment, compute it, or request the necessary realization. Where none of those strategies is available, it falls back to the eager path.

That also gives us a rigorous way to maintain the Atlas's trust contracts. An opportunity's witness must survive elaboration of the world.

## 6. How I would formalize this

I would make five concepts explicit in the architecture.

| Concept | Responsibility |
|---|---|
| **Definition** | Immutable kinds, rules, templates, queries and generation procedures |
| **Commitment** | Something the world has established and subsequent construction must respect |
| **Recipe** | A deterministic procedure for elaborating a particular identity or relationship |
| **Delta** | A change to the authoritative state, with lineage and consequences |
| **Coverage** | The scope within which a query's answer is known to be complete |

We already have significant portions of the first four.

- [WorldDefinition](../../../../../packages/kyr-lang/src/world-definition.ts) separates the relational definition from the full Kyr module.
- [World](../../../../../packages/kyr-lang/src/world.ts) has immutable state, structural sharing and relational queries.
- [Ledger](../../../../../src/world/compose/ledger.ts) establishes commitments.
- [WorldMade](../../../../../packages/kyr-lang/src/world-made.ts) supports the introduction of things during simulation.
- [WorldReads](../../../../../packages/kyr-lang/src/world-reads.ts) captures dependencies down to individual argument positions and fact keys.
- [PendingPlacements](../../../../../src/campaign/pending-placements.ts) preserves identities, installation order and deferred activation.

Coverage is the missing idea I'd investigate most seriously.

There's a beautiful potential connection to the incremental computation work, too.

Today we ask:

> Has anything changed that invalidates this answer?

A demand-driven world also asks:

> Has enough been established to give this answer in the first place?

Those questions can share much of their dependency representation.

One is about invalidation. The other is about materialization.

## 7. This has implications for the eight-minute small suite, too

I found a concrete issue here that I missed in the previous review.

There are **991 textual calls to `Tiny.start`** under `test/small`.

Following those through the implementation:

1. [Tiny.start](../../../../../test/support/tiny.ts) constructs a single-module campaign.
2. [SingleModule.source](../../../../../src/campaign/single-module.ts#L15) creates a new `OverlayBundleSource` each time.
3. [Campaign.load](../../../../../src/campaign/campaign.ts#L90) uses a deterministic load cache.
4. [LoadCache](../../../../../src/campaign/load-cache.ts#L17) partitions the cache by the source object's identity.

Consequently, two identical fragments started through two independent `Tiny.start` calls cannot reuse that campaign-level cache entry, even though their generated paths are content-hashed. Lower-level caches may still help.

Moreover, [Campaign.fork](../../../../../src/campaign/campaign.ts#L105) shares the relational world but reconstructs a `CreatureStore` from a snapshot. [CreatureStore](../../../../../src/creature-store.ts) already has a mechanism for sharing immutable records when extending a store.

There's a very tangible investigation here.

- Intern immutable single-module sources by the complete inputs that determine their semantics, with bounded retention.
- Compile and settle a reusable initial world once.
- Fork the relational state and creature records through structural sharing.
- Give each test independent history, random state, mutable records and presentation.
- Measure warm starts and retained heap, and compare every result against fresh construction.

For the mill tests, we can additionally fork at established points in the opening, provided we preserve the semantics of the steps that led there.

This would exercise exactly the same capability we'd ultimately want for previews, speculative character creation, alternative histories, planning and fast replay.

I would pursue it immediately. It is a better bounded experiment than decomposing a whole country, and it directly addresses the development bottleneck.

## 8. My proposed critical path

I'd adjust the performance programme in roughly this order.

| Order | Work | Acceptance |
|---:|---|---|
| 1 | **Measure demand versus construction** | Count generated facts, entities, bodies, declarations and derived values against actual reads through the first act and expedition. |
| 2 | **Make the assembly distances demand-driven** | Identical kit placements, refusals, traces and answers. Eliminate the unconditional all-pairs matrix. |
| 3 | **Make tiny worlds cheap to fork** | Repeated fragment starts reuse immutable initial state, retain isolation and measurably reduce suite wall time. |
| 4 | **Establish the country ledger before writing** | Direct and reconstructed geography agree across seeds. Placement can finish without detailed country writing. |
| 5 | **Introduce explicit coverage for one relationship** | Positive, negative and aggregate queries give the eager answer before and after realization. |
| 6 | **Split identity from embodiment** | One substantial family of NPCs can participate in the world without complete creature construction. |
| 7 | **Compile a repeated behaviour once** | Replace one generated family of rules with shared relational behaviour, preserving its effects and reducing installed declarations. |
| 8 | **Elaborate one starting-town subsystem on demand** | Zero work for its unused details through an immediate first act, with equal results on interaction. |
| 9 | **Introduce event-driven evolution for one rule family** | Long absences cost according to intervening events, with exact agreement against watch-by-watch execution. |
| 10 | **Scale the world independently of the experience** | Ten times the latent content adds negligible startup and ordinary-turn cost. |

I'd associate these investigations with the existing OR-8490, OR-10800, OR-10491, OR-8706, OR-10286 and OR-11006 work, splitting out specific proving scenarios where necessary.

One important adjustment to the existing plan is that **I would no longer make successful geographic deferral a prerequisite for the rest of this work**.

The recorded [outlying-site experiment](../../../../../doc/features/VI-platform/startup.feature#L916) already suggests why. Holding back one deep site preserved most semantics, but the estimated saving was modest and the approach cost exceeded the startup benefit. That is useful evidence that geography alone is too coarse a unit.

## 9. What I'd ultimately like Kyrie to become

Imagine being able to ask the engine to create a kingdom with several thousand settlements, a hundred years of history, hundreds of thousands of inhabitants and elaborate individual buildings.

Opening that world establishes the generative laws, historical commitments, geographical structure and the protagonist's circumstances.

A player can immediately walk down a street.

They ask a shopkeeper about her brother. The relationship is consistent with the household she belongs to. They discover that he left to join a company of soldiers. The company has a destination, a purpose and a history. The player can find it, intervene in its fortunes, or encounter the consequences of its disappearance.

The engine never needed to construct every soldier's inventory, every bedroom in every settlement, or the shortest journey between every pair of doors.

Yet every fact the player has encountered remains true, and every meaningful intervention is carried forward.

That's the payoff I think we should be pursuing. It would give us performance, but it would also give authors a far more powerful creative instrument.

**The fundamental unit of an authored world could be a commitment together with the means of elaborating it.** That would let us write much richer worlds than we could afford to simulate exhaustively.

And I think we're considerably closer to having the necessary foundations than our current timings would suggest. The immediate opportunity is to use those foundations to make less work necessary.
