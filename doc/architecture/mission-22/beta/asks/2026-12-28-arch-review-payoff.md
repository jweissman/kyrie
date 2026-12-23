# An architecture review: the spine is late-beta, the play is not (the owner, 28 December)

The owner: "Here's some arch review if it helps sequencing --", and with it an external review. Verbatim, its links made
relative:

> We are substantially further along architecturally. The important change is that the “world substrate” is no longer hypothetical: its smallest useful form has landed. But product maturity and expressive payoff still lag well behind the structural work.
>
> My short verdict:
>
> - **Language architecture:** strong.
> - **Independent world substrate:** credible and newly real.
> - **Authorability:** improved for existing forms; still narrow for new semantic forms.
> - **Platform separation:** logically strong, physically incomplete.
> - **Integrity:** strong on the supported path, less convincing over broad/long play.
> - **Performance:** still weak.
> - **Product maturity:** still the binding constraint.
>
> ## The biggest architectural advance
>
> The earlier critical path has actually been followed.
>
> [`WorldDefinition`](../../../../../packages/kyr-lang/src/world-definition.ts) is now an import-free contract containing only what `World` needs: entities, relation and measure signatures, queries, visibility and kinds. A Kyr `Module` extends it, but `World` no longer needs the whole language artifact.
>
> That means the relationship is now roughly:
>
> ```text
> plain values ──────┐
>                    ├→ WorldDefinition → World
> Kyr Module ────────┘
> ```
>
> The package test constructs and changes a world without loading the parser. That closes the most important conceptual problem we found: Kyr syntax is no longer the indispensable owner of the world.
>
> World evolution has also advanced significantly:
>
> - [`World.introduce`](../../../../../packages/kyr-lang/src/world.ts) introduces entities and their facts atomically.
> - [`WorldDelta`](../../../../../packages/kyr-lang/src/world-delta.ts) carries those entities as values.
> - Introductions survive save/resume and replay.
> - Undo removes them with the command.
> - Queries and navigation immediately see them.
> - Kyr’s new `Make { … }` form can construct places, passages and things during play.
>
> The shelter proof in [`made-in-play.test.ts`](../../../../../test/small/made-in-play.test.ts) is especially important. It constructs a place, passage and thing; lets the player enter and use them; preserves them across save; and removes them on undo. This is already much of the reduced Esquire contract:
>
> ```text
> typed declaration
>     → world introduction
>     → ordinary delta
>     → atomic command
>     → save/replay/undo
> ```
>
> We achieved that without building a second query engine, ECS or general chase.
>
> ## World construction is one integration away from its real proof
>
> Generation has also crossed a meaningful boundary:
>
> - Multiple element chains are now authored in data alone.
> - New kinds of generated places and people were added without modifying `src`.
> - Template errors point to authored lines.
> - `Planner` can operate without installing.
> - `RegionLedger` can describe a drawn country before it is written.
> - The traveller/kin/home chain is placed through shared slots and constraints rather than a bespoke chooser.
>
> The remaining world-substrate proof is now explicitly small: [`OR-10641`](../../../../../doc/features/VI-platform/layers.feature) asks for a building drawn by the planner and a room added to it during play by the same planner.
>
> The repository correctly describes this as:
>
> > what is missing is a use of the three together, not a mechanism
>
> Those three are:
>
> ```text
> Planner
> World.introduce
> Make / command delta
> ```
>
> That is excellent progress. It means the next step is integration, not foundational invention.
>
> There are still honest limitations:
>
> - `Make` cannot yet introduce people.
> - A made thing cannot declare its own state machine.
> - Nothing truly “unmakes” an entity; disappearance is expressed through facts.
> - The general building proof remains on the spike rather than main.
> - `WorldDefinition` is independent of Kyr syntax, but its entity model still carries engine/product concepts such as names, roles, event lines, visibility and spatial kinds. It is not a minimal database kernel—and does not need to become one yet.
>
> ## Language: the architecture is ahead of the capability
>
> The language gates are now **7 of 7 met**. That is a real milestone:
>
> - One action system.
> - Declaration identity.
> - Authoritative binding.
> - Typed phase views.
> - Receipt-backed `once`/`done`.
> - Product-driven forms.
> - Generated declarations passed as values.
> - No remaining word inference that is allowed to decide behavior.
>
> But only **1 of 20 expressivity probes is ripe**.
>
> That distinction is now crucial:
>
> ```text
> language machinery: mature
> language reach: early
> ```
>
> The newly filed OR-10600–OR-10605 rows make the next frontier concrete:
>
> - Compounds whose parts retain meaning.
> - Item state that changes what the item can do.
> - Participant sets and collective action.
> - Typed terrain/material effects.
> - Social approaches grounded in facts and skills.
> - Laws and state-dependent exceptions of spatial kinds.
>
> The good news is that many probes are now only one row away. The architecture is no longer broadly preventing progress; we need to choose actual expressive capabilities and build them.
>
> I would resist another general language-foundation phase. The next language work should make two or three probes succeed in real situations.
>
> ## Platform separation: semantically good, API-incomplete
>
> The positive evidence is strong:
>
> - Zero wrong-way import edges.
> - Zero folder cycles.
> - A non-Westernesse world runs through the public lifecycle.
> - `WorldDefinition` separates world semantics from the full Kyr module.
> - Process meaning resides in `src/process`, not presentation.
> - The portable-platform beta exit is fully met.
>
> But the extraction/maturity instruments remain incomplete:
>
> - Only `kyr-lang` is physically packaged.
> - 82 of 415 player files still import `src/campaign`.
> - OR-10487 still blocks the complete participation contract.
> - Player tests still rely on campaign internals.
> - Setting concepts becoming universal remains an open property.
> - The semantic-word census still finds 125 locations, even though the narrower “words decide behavior” language gate is closed.
>
> So I would say:
>
> > The layers are real enough to work independently, but not narrow enough to extract cheaply.
>
> That is acceptable for now. Package extraction is still not the critical path. Finishing the player contract becomes worthwhile when it directly lowers the cost of gamma work—not merely to improve a package count.
>
> ## Integrity: strongest part of the product, with breadth caveats
>
> The trust-and-integrity exit is fully met:
>
> - Client parity is zero.
> - Atlas claims have zero unjustified grounds.
> - Commands are atomic.
> - Save/replay traces hold.
> - Introduced entities participate in the same transactional guarantees.
> - All 59 experience measures remain within their ratcheted bands.
> - All 45 world guards hold.
>
> This is a considerable achievement. The engine’s supported path has a coherent notion of truth.
>
> The caveats are:
>
> - The supported slice still has **1 P0 and 6 P1 defects**.
> - Long-life soaking reports 25 runs with a broken invariant among 480 lives.
> - Cold play still finds the overall experience weak even when the contracts hold.
> - There are still five unqueued P1s around startup, heap, adventure density and the opening.
>
> So integrity is mature as a design discipline and increasingly mature in the reference path; it is not yet demonstrated uniformly across the whole world.
>
> ## Performance remains the clearest technical failure
>
> Only **1 of 6** headline performance targets is met, and only **2 of 13** responsive-play criteria are met.
>
> Current representative readings:
>
> | Measure | Current | Target |
> |---|---:|---:|
> | New life → first frame | 3.51 s | <1 s |
> | New life → first act | 3.6 s | <1.5 s |
> | Immediate press → first act | 4.94 s | <1.5 s |
> | Median decision | 14 ms | <15 ms |
> | Median still turn | 58 ms | <30 ms |
> | Median journey leg | 13.9 ms | <5 ms |
> | Returning local-file browser start | 19–20 s | <1.5 s |
> | Served prepared-world start | 2–2.17 s | <1.5 s |
>
> The decision path is healthy. Startup, ordinary turns, journey work and browser startup are not.
>
> This also validates the choice not to build Esquire’s physical database layer. Current evidence does not say relation storage or component scanning is the dominant problem. The pressure is still in world start/composition, browser startup, projection and broader incremental work.
>
> ## Product maturity is now the binding constraint
>
> The project has structurally proved five of seven beta exit conditions, but only three are fully met. The distinction is mainly played acceptance.
>
> The product evidence remains stark:
>
> - Zero counting cold rounds score above 60.
> - Median cold score remains 39.
> - No recent owner fun verdict exists.
> - “Almost no adventures in the hex” remains P1.
> - The world gate sits at 79/100.
> - Adventure return and variety remain weak.
> - The fifth-expedition question is still unanswered.
>
> This means the architecture is no longer the main excuse for the demo. We now need to harvest it.
>
> ## My adjusted critical path
>
> I would make the next sequence:
>
> 1. **Close r5 with its confirming cold run.**
>    Treat the seven architectural gaps as done unless the run finds a genuine breach.
>
> 2. **Move immediately to product payoff.**
>    Prioritize adventure density in the hex, a consequential second expedition, startup friction and the loading/opening experience.
>
> 3. **Take one small performance lane at a time.**
>    Start deferral/OR-7850, browser startup attribution, ordinary-turn incremental work, then journey legs. Avoid another broad optimization campaign.
>
> 4. **Choose two expressive gamma capabilities.**
>    I would favor:
>    - item/compound state with consequential behavior; and
>    - participant sets or grounded social approaches.
>
>    These exercise the language, world substrate and presentation contract without inventing another universal framework.
>
> 5. **Land OR-10641 as the world-architecture capstone.**
>    A planner-drawn building gaining a room through a command would prove the construction model end to end. It should be a bounded gamma slice, not a new database initiative.
>
> 6. **Finish the player contract opportunistically.**
>    Move helpers and tests behind OR-10487 where doing so materially simplifies the selected gamma capabilities.
>
> 7. **Defer physical packages and Esquire machinery.**
>    `kyr-world`, generic Datalog, ECS storage and spatial indexes should wait until two real consumers or a measured bottleneck demand them.
>
> ## Bottom line
>
> We have moved from “good architectural intentions with a missing world substrate” to “a functioning world substrate whose remaining gap is integration.”
>
> That is a major maturity gain.
>
> The risk has changed too. Previously, the risk was that language, generation and runtime would never meet on one model. Now the risk is that we continue improving the model without turning it into more interesting play.
>
> I would therefore call the architecture **late-beta mature in its spine**, the language **structurally mature but expressively young**, integrity **strong on the supported path**, performance **still immature**, and the product **not yet mature**.
>
> The right next move is not another reset. It is to cash the architecture out: denser adventures, a reason for a second expedition, two genuinely new expressive capabilities, and the planner/building integration proof.

**The lead's calls** (DR-368):
- **Payoff leads.** Adventure density in the hex (OR-8125) and a consequential second expedition (OR-10662, OR-10672,
  OR-10692) come first, then the start (OR-7850, OR-23), one performance lane at a time.
- **The two capabilities:** a thing's state changing what it does (OR-10601), then speech with terms and authority
  (OR-10604), each made to work in a real situation of the first hour. Speech over participant sets (OR-10602), because
  what a band settles by words is being paid for now, and the words are the thinner half.
- **The planner's building** (OR-10641) after them, as one bounded slice.
- **The confirming cold run stays on 4 January** (DR-353, DR-354), not brought forward: the density and the second
  expedition are what it should meet.
- **Where the review reads older figures:** the world made ahead draws its first screen in 106 to 125 ms and answers a
  press at once in 1.05 to 1.37 s (sprint-2026-12-28.md), not 2 to 2.17 s.
