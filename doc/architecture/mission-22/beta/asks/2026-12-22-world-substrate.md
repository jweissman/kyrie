# The world as a substrate, one operation and one generator at a time (the owner, 22 December, with a review)

Verbatim (the review's links to files made relative):

> Here's some architectural guidance if it helps sequencing --
>
> We are meaningfully further along, but the progress is mostly in the vertical path above the world substrate. The engine can now carry a generated story from world generation, through an ordinary command, into a persistent undertaking. The independent world-construction architecture itself remains open.
>
> My overall read is: the command/process spine is now credible; generation has its first authorable slice; the foundational world boundary is still only proved by a spike.
>
> ## What has genuinely improved
>
> Three former blockers have closed in a useful sequence:
>
> - The runtime now owns process interpretation. Presentation no longer reconstructs what an undertaking is waiting on, where it leads, or what bars it. The player-facing campaign imports fell from 164 to 82 files.
> - A Situation can become an undertaking without introducing a second quest object. `Left` is lowered into the existing objective/process machinery.
> - `Stage … when …` lets a generated story enter during play. [`AwaitedStagings`](../../../../../src/campaign/awaited-stagings.ts#L8) installs it as part of the command that made its condition true, and undo restores the waiting state.
>
> That creates a real end-to-end chain:
>
> ```text
> generated place/person
>     → staged situation waits
>     → player causes its condition
>     → command brings it in atomically
>     → process view exposes it
>     → player may leave, follow, resume and resolve it
> ```
>
> This is considerably more than repackaging. It is the first credible link between procgen and persistent language semantics.
>
> Generation has also moved:
>
> - `RegionElements` is keyed by element identity.
> - The lake chain is no longer bespoke code.
> - A second mill/miller/toll-dish chain was added as data alone.
> - Template holes are checked against the grammar and errors appear at the authored line.
> - [`ElementDeclarations`](../../../../../src/world/element-declarations.ts#L1) is a parser-independent typed representation.
> - [`ElementLowering`](../../../../../src/world/element-lowering.ts#L12) is now the explicit adapter between those declarations and today’s Kyr `Module` fields.
>
> That adapter is important. It is the first concrete shape of “generation produces values, not arbitrary source text.”
>
> ## What the world spike settled—and did not settle
>
> The non-landed spike successfully demonstrated:
>
> - A recursively composed building.
> - Slots, tables, constraints, rooms, storeys, openings and stairs.
> - Sound construction over 200 seeds.
> - Direct runtime consumption without reparsing Kyr.
> - A room added during play and included in the command’s delta.
>
> That is strong feasibility evidence. It also suggested that an immediate `kyr-world` package extraction would be premature: the solver needs only five portions of `Module`—entities, relations, measures, queries and seen declarations. The dependency may be removable through a narrow type before a physical package move.
>
> The landed OR-10483 work then fixed two necessary pieces:
>
> - [`CommittedWorld`](../../../../../src/campaign/committed-world.ts#L7) makes the world’s module the single owner of declarations; the campaign no longer keeps a competing compiled module.
> - [`WorldDelta`](../../../../../packages/kyr-lang/src/world-delta.ts#L8) can say which installations entered during a command. Installation, persistence, resume and undo now agree.
>
> But this is narrower than general world elaboration. The delta records installation IDs, not individual entity declarations or topology operations. A room can currently enter by installing a module; there is still no general operation resembling:
>
> ```ts
> IntroduceEntity
> AddBoundary
> OpenPassage
> AttachComponent
> RealizeCommitment
> ```
>
> The implementation deliberately avoided entity retirement and per-entity installation deltas. That is sensible for present workloads, but it means artifact, household or settlement construction during simulation is not yet a platform capability.
>
> ## Where the architecture still stops
>
> The original boundary problem remains visible in the code:
>
> - `World` still takes an entire Kyr `Module`.
> - The assembly [`Ledger`](../../../../../src/world/compose/ledger.ts#L7) still creates a `World` from a Kyr-authored vocabulary.
> - Kit predicates are still parsed Kyr expressions.
> - `Geography` still reconstructs assembly knowledge from module entities.
> - Element generation ends in `DeclaredField` values shaped like a language module.
> - `Stage … when …` dynamically installs a module; it does not elaborate the relational world directly.
>
> Nor have the construction systems been unified. `RegionElements`, kit/slot composition, spatial lowering and the relational store remain separate mechanisms with adapters between them.
>
> The planner also has a correctness defect that matters before promoting it to foundational status: OR-10485 shows that kit requirements are tested independently, so two requirements may be satisfied by different candidate bindings when they should constrain one binding jointly.
>
> So I would describe our position as:
>
> > We have proved that a shared constructive substrate is possible, and landed the transactional and authoring seams around it, but we have not yet made it the authority.
>
> ## The tracks today
>
> The new local health reading is revealing:
>
> | Track | Current position |
> |---|---|
> | Language | 6 of 7 structural gates met |
> | Expressivity | 0 of 20 probes considered ripe |
> | Maturity | 3 of 6 properties hold |
> | Extraction gate | 3 of 6 conditions met |
> | Player/runtime coupling | 82 of 407 player files still import `src/campaign` |
> | Semantic word reads | 26 counted, with campaign and rules not yet measured |
>
> This is a healthy warning. Language engineering is ahead of language payoff. We can parse, retain identity, lower, stage and inspect increasingly well, but authors still cannot naturally express most transformations, deductions, compounds, participant sets or structural laws in the probe set.
>
> Meanwhile, the immediate product path remains under pressure: the current planner still names startup latency, trivial combat, adventure scarcity and opening friction among the unqueued P1 concerns. The latest commit is repairing two nightly reds, so integration health also needs protecting.
>
> ## The critical path I would use now
>
> The process contract is no longer the architectural blocker. OR-10482—the independently constructible world—is now ready to become a direct path, but incrementally:
>
> 1. **Fix the planner’s conjunctive constraint bug.**
>    We should not generalize Binder while its bindings can be structurally unsound.
>
> 2. **Make `World` depend on a narrow definition interface.**
>    Extract the five members it actually needs from `Module` into something like `WorldDefinition`. Existing Kyr modules can satisfy that interface structurally. No package move is necessary yet.
>
> 3. **Land the spike’s smallest permanent proof.**
>    Keep a product-independent building fixture that constructs and queries a world without source text, is consumed directly by the runtime, and is extended through one command.
>
> 4. **Define typed declaration/change operations.**
>    Installation IDs are enough for today’s generated stories, but the proof should introduce at least one entity and one passage as values carried in the ordinary delta protocol.
>
> 5. **Run one real generator through the planner.**
>    The lake or mill chain should use common slots, constraints and commitments rather than only `RegionElements`’ bespoke recursive algorithm. This is where we discover the actual common model.
>
> 6. **Remove hard-coded declaration shapes progressively.**
>    `ElementLowering` currently recognizes six shapes: place, way, sight, person, answer and staging. Replace each hard-coded conversion with a shared declaration builder only when a real chain needs it.
>
> 7. **Make one expressive language feature consume the substrate.**
>    A good proof would be a durable constructed artifact or household: created during play, retaining identity, queryable by Kyr, consequential afterward, and undone transactionally. That would advance world architecture, language expressivity and the demo together.
>
> 8. **Decide on `kyr-world` only after the second consumer.**
>    Once both Kyr and independent construction consume the narrow world API, the package boundary will be factual. Until then, keep the prospective boundary internally clean without paying extraction cost.
>
> The most important adjustment is therefore patience about the package, but not about the abstraction. “Adapt, do not extract” is a good immediate ruling only if we still create the narrow world contract. If it becomes a reason to leave `World(Module)` indefinitely, the original authorability problem remains.
>
> We are now in a better position than before: the vertical slice proves the architecture can produce product value. The next maturity step is to turn that successful slice into a reusable substrate—one typed world operation and one real generator at a time.

## The lead's reading

The review was written against main. The stack that landed after it moves two of its figures: the semantic reads of
words stand at 9, over the campaign and the rules as well; one probe of twenty is ripe (OR-424).

**Its order is taken** (DR-363), as OR-10482's:

| Step | What | State |
|---|---|---|
| 1 | A kit's requirements hold together, under one binding (OR-10485) | built (binder-1228) |
| 2 | `World` is of a narrow definition, which a module extends | built (define-1228) |
| 3 | The smallest permanent proof: a keep made of plain values, asked, and changed by one delta | built with 2; the runtime's taking of it follows with 4 |
| 4 | A delta may introduce an entity, a passage among them, as a value | built (introduce-1228) |
| 5 | One of the land's chains grown by the planner's slots and constraints | built (planner-chain-1228): the fellows, each settlement's traveller, their kin and home, and what they know |
| 6 | The fixed declaration shapes replaced as a chain needs it | with 5, never ahead of a chain |
| 7 | Something made in play that lasts: kept, asked after by Kyr, consequential, undone | built ahead of 5 as an author's form (`Make { … }`, make-1228); by the planner, with 5 |
| 8 | Whether `kyr-world` is a package | when two consumers stand on 2 |

**What it changes:** OR-10483 closed on the ruling that nothing asks for an entity made by an act alone. Step 7 asks for
one, so the ruling is reopened for step 4, with its measure kept: an installation is still named by its id, and only
what no installation brought goes by value.
