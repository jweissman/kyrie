# A world built, asked and changed without the language (the owner, 22 December, with a brief and a review)

Verbatim (its links to files made relative):

> So even if we've gotten the *literal word-parsing* and Kyr-code generation out of the core, there are still other issues that it feels like inhibits authorability. For instance even under this repackaging it's not clear where the world model or world assembly itself would live. This does seem like an oversight so maybe worth a bit of research into what architecture goals come *after* this so we can look at the broader product critical path -- here's a possible experiment there
>
> ```vbnet
> Investigate kyr-world as a foundational, product-independent package, extracted in the first instance from the relational world substrate now in kyr-lang.
>
> The objective is not merely to isolate state management. It is to establish world construction as a first-class responsibility of the platform.
>
> Investigate unifying the existing fact store, assembly ledger, kit/slot composition, constrained placement, recursive realization and structural topology around a common representation of entities, relationships, constraints and generative commitments.
>
> The world must be independently constructible, queryable, inspectable and transformable without a campaign, player, renderer or necessarily a Kyr source file. Kyr should be capable of compiling declarations and operations into this substrate rather than being the substrate's indispensable owner.
>
> Preserve the existing relational semantics, structural sharing, delta machinery and performance work. Do not introduce a parallel authoritative object model. Evaluate ECS, EAV and specialized component storage as implementation choices against actual workloads.
>
> The proving example is a procedurally constructed, recursively composed architectural structure, using templates, slots, tables, boundaries, passages and topological constraints. Its assembled state should subsequently be usable by Kyr's runtime without reinterpretation into a separate world model.
>
> In the longer term, the same constructive machinery should be available during simulation: the creation of an artifact, settlement, institution or household should elaborate the existing world rather than require a bespoke mechanism.
>
> Retain the distinction between world assembly, world evolution and player experience. World.assemble is the conceptual center, not a license to place all game logic into one class or package.
> ```
>
> I got some arch feedback on this idea too -- apparently it might impact our sequencing somehow
>
> ```
>
> I think your experiment identifies a real architectural omission. The next step is not merely “extract `World` from `kyr-lang`”; it is to establish a world IR that both Kyr and procedural construction compile into.
>
> The current architecture has a relational world store and a world assembler, but neither yet constitutes an independently usable world platform.
>
> ## What the code reveals
>
> The present `World` has several excellent substrate qualities:
>
> - Persistent relation maps with structural sharing.
> - Relation-specific indexes.
> - Read stamps, lineage, diffs and deltas.
> - Predicate solving and immutable changes.
> - Late placement through `WorldSlots`.
>
> Those are worth preserving. But [`world.ts`](../../../../../packages/kyr-lang/src/world.ts) takes a complete Kyr `Module`, and several supposedly world-level operations inspect language-owned declarations. In particular:
>
> - Relation and measure definitions come from `Module`.
> - Predicates and changes use types defined with the Kyr AST.
> - `within` and `sees` inspect module entities and language declarations.
> - Entity identity and structural information are therefore not truly owned by the world.
>
> That last point is the most important. Facts may reside in `World`, but much of what makes them a world—entities, topology, declarations and derived structural meaning—still resides in [`Module`](../../../../../packages/kyr-lang/src/module.ts). A `World` cannot yet explain itself independently.
>
> At the same time, there is already a second, embryonic construction system:
>
> - [`Ledger`](../../../../../src/world/compose/ledger.ts) represents an append-only assembly world with provenance.
> - [`Composer`](../../../../../src/world/compose/composer.ts) binds slots, checks constraints and establishes commitments.
> - [`Binder`](../../../../../src/world/compose/binder.ts) does bounded constraint solving with preferences and keyed choice.
> - [`Geography`](../../../../../src/world/compose/geography.ts) reconstructs structural facts from a parsed module.
> - [`Composition`](../../../../../src/world/compose/composition.ts) ultimately produces module requests, rather than a constructed world.
>
> So the ingredients exist, but the arrows point the wrong way:
>
> ```text
> Kyr Module → reconstruct assembly ledger → place kits → produce Kyr modules → runtime World
> ```
>
> The target should be:
>
> ```text
> Kyr source ───────┐
>                   ├→ world declarations / operations → authoritative World
> procedural plans ─┘
> ```
>
> The current `Geography` reconstruction and module emission are precisely the reinterpretation cycle your proposal wants to remove.
>
> ## The boundary I would pursue
>
> I would define `kyr-world` around four internal areas, initially in one package:
>
> ```text
> kyr-world
>   core       entities, values, relations, measures, persistent state
>   query      predicates, constraints, indexes, derived relations
>   topology   containment, boundaries, passages, graph projections
>   assembly   commitments, slots, plans, realization and provenance
> ```
>
> Then the dependency direction becomes:
>
> ```text
> kyr-world
>     ↑
> kyr-lang       parser, syntax, checking, lowering
>     ↑
> kyr-runtime    rules, watches, actions, campaign execution
>     ↑
> generic player → setting → clients
> ```
>
> The important API change is that `World` accepts a `WorldSchema` or `WorldProgram`, never a Kyr `Module`. Kyr compilation would produce something like:
>
> ```ts
> interface WorldProgram {
>   schema: WorldSchema;
>   declarations: EntityDeclaration[];
>   initial: WorldOperation[];
>   queries: QueryDefinition[];
> }
> ```
>
> The runtime may retain richer language artifacts for actions, rules, prose and diagnostics. But the world must not consult those artifacts to determine whether an entity exists, where it is, or what relations mean.
>
> ### Entity creation is the difficult missing piece
>
> Current deltas chiefly cover facts and measures. That is adequate while all entities are declared in advance by Kyr. It is inadequate for creating an artifact, household, institution or settlement during play.
>
> A mature world delta needs to be able to express at least:
>
> - Entity introduction and retirement.
> - Component or structural-property changes.
> - Relation and measure changes.
> - Topological additions and removals.
> - Stable identity and provenance.
>
> These must all participate in the same persistence, stamping and delta machinery. Otherwise dynamic construction will inevitably create a parallel entity registry.
>
> I would not insist that every entity property become an EAV triple. A persistent entity/component table can coexist with relation tables, provided there is one authoritative revision and one delta protocol.
>
> ## `World.assemble` without a god object
>
> I agree with “`World.assemble` is the conceptual center,” but I would make it a world operation, not a large instance method:
>
> ```ts
> const result = assemble(schema, plan);
> // result.world
> // result.delta
> // result.trace
> // result.unresolved
> ```
>
> For construction during simulation:
>
> ```ts
> const result = elaborate(existingWorld, plan);
> ```
>
> `elaborate` should:
>
> 1. Create a speculative branch from the current immutable world.
> 2. Realize recursive commitments within explicit budgets.
> 3. Check structural and semantic constraints.
> 4. Produce an ordinary `WorldDelta`.
> 5. Let the runtime commit that delta through the normal command path.
>
> That preserves the distinction in your brief:
>
> - Assembly decides what can be constructed.
> - Evolution transactionally changes the world.
> - Experience projects the resulting state.
>
> It also keeps construction from bypassing campaign integrity.
>
> ## The proving experiment I would run
>
> I would make the proposed architectural structure deliberately product-neutral. It should not begin as another Westernesse kit.
>
> Construct a multilevel building from:
>
> - Building, level, room, boundary, opening and passage templates.
> - Required and optional slots.
> - Weighted tables for room forms and contents.
> - Recursive realization of wings, rooms and subspaces.
> - Hard topological constraints.
> - Keyed generative choices.
>
> Useful invariants would include:
>
> - Every occupied room is reachable from an entrance.
> - Containment is acyclic.
> - A passage crosses a boundary only through an opening.
> - Stairs connect compatible adjacent levels.
> - Required slots are filled exactly once.
> - Stable inputs produce stable entity identities and choices.
> - A failed realization returns an intelligible trace, not merely `false`.
>
> The acceptance conditions matter more than the richness of the example:
>
> 1. It runs without a campaign, player, presenter or Kyr source file.
> 2. The result can be queried and inspected directly.
> 3. Assembly provenance identifies which template, table and constraint introduced each commitment.
> 4. The exact resulting `World` is accepted by the Kyr runtime—no serialization to Kyr and no second parsing pass.
> 5. Adding a room to the constructed building during simulation uses the same planner and produces a normal world delta.
> 6. Structural sharing, keyed choice and current query performance remain measurable and intact.
>
> That last runtime addition is essential. Otherwise the proof demonstrates generation but not the long-term constructive model.
>
> ## ECS, EAV or specialized storage?
>
> Against the actual workloads, I would retain the existing relation-partitioned design as the semantic authority.
>
> Classic archetype ECS is poorly matched to:
>
> - Arbitrary-arity relations.
> - Constraint solving over relationships.
> - Provenance.
> - Frequent immutable forks.
> - Sparse changes and relation-level deltas.
>
> A pure triple EAV conversion would also discard useful typing, relation-local indexes and current performance work.
>
> The strongest architecture is a hybrid:
>
> - Persistent relation/component tables are authoritative.
> - Hot indexes are derived and cached.
> - Specialized graph structures serve topology and pathfinding.
> - Dense simulation domains may use specialized component storage where measurements justify it.
> - Every projection remains derived from the authoritative world revision.
>
> [`RoomGraph`](../../../../../src/world/compose/room-graph.ts) is already a good example: graph algorithms deserve graph-shaped storage. It does not follow that the entire semantic world should become a graph or ECS.
>
> ## Revised critical path
>
> I would put this immediately after the current logical campaign contract work, and before a large-scale runtime/player extraction.
>
> 1. **Finish the campaign command/process boundary.**  
>    Dynamic elaboration will need a trustworthy way to commit world deltas.
>
> 2. **Extract the world IR, not merely the store.**  
>    Move values, relation signatures, predicates, operations, deltas and stamps behind `kyr-world`. Have `kyr-lang` temporarily re-export them to make migration incremental.
>
> 3. **Remove `Module` from `World`.**  
>    Introduce a narrow schema and derived-relation provider interface. Move `sees` and other game semantics upward; retain only genuinely structural operations below.
>
> 4. **Make entity and topology changes delta-capable.**  
>    This is the prerequisite for construction during simulation.
>
> 5. **Port the ledger and binder to typed world operations.**  
>    Parse existing kit strings at an adapter boundary initially. The assembly kernel itself should not call `ModuleParser`.
>
> 6. **Land the independent structural proof.**  
>    Hold it to the acceptance conditions above, including runtime elaboration and performance comparison.
>
> 7. **Turn existing generators into clients.**  
>    `Composition`, RegionElements and kits should emit assembly plans or typed declarations instead of Kyr source/module requests.
>
> 8. **Only then extract broader runtime and player packages.**  
>    At that point the package boundary will reflect a real platform responsibility rather than the current source layout.
>
> This reframes the language track in a useful way: typed generation should target the world IR. Otherwise Kyr-code generation may leave the core while authors and generators remain forced to manufacture language-shaped artifacts somewhere else.
>
> The product payoff is unusually well aligned across tracks:
>
> - **Authorability:** templates and constraints become inspectable constructs rather than encoded source-generation conventions.
> - **Expressivity:** creation becomes a language operation over a capable substrate.
> - **Performance:** construction avoids text generation and reparsing while preserving persistent data structures.
> - **Integrity:** initial generation and in-play creation share identities, deltas and invariants.
> - **Platform separation:** a setting supplies construction vocabulary and policies; it does not supply the meaning of “world.”
>
> My principal caution is not to unify world assembly with story/process assembly too early. They may eventually share identities, constraints, commitments and provenance, but lifecycle, dramatic selection and player-facing progression remain higher-level semantics. Extract the common substrate only where the code can prove it is common.
>
> So, yes: I would adopt this as the next architectural investigation. I would title it less as “extract `kyr-world`” and more as **“establish the independently constructible world IR.”** That is the capability whose absence is currently inhibiting both authorability and clean package extraction.
>
> ```

**The builder's calls:**
- **An investigation and a spike beside the path** (world-spike-1228, which does not land as it is). Its proof held: a
  building made by plan, taken by the runtime with nothing parsed, and a room added to it in play.
- **Its verdict is adopted: adapt, do not extract.** The world's tie to the language is a type's and small. What is
  missing is a change that brings an entity in and says so (OR-10483): that goes after the process view (OR-10374), since
  it is committed through a command, and before the undertaking, whose history is read from the deltas.
- **Where the review and the evidence part:** the review puts this ground before every generator; the lake's chain, the
  first real generator, is to shape it, and a second chain added as data alone is the test of it (OR-10482).
- **World assembly and story stay apart,** sharing the binder and its trace alone.
- **Two faults it found:** OR-10485, OR-10486.
