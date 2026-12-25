# A review of the architecture at 9d1bf6c77: a plan of the dungeon before its text · 24 December 2026

The owner, in the evening, passing on a review they had asked for elsewhere. Their own words:

> Sort of interesting architectural findings if it changes our maturity work stream sequencing --

The review, verbatim:

> I think Kyrie is considerably closer to being a mature platform than it was a few weeks ago. But I also think we're reaching the point where **the architecture needs to demonstrate an economic advantage** — the cost of creating a world, advancing it, presenting it, and authoring something new in it should all start falling substantially.
>
> There are some encouraging findings here, including one that vindicates your intuition about microsecond world creation.
>
> I reviewed `9d1bf6c77`, ran the current maturity and planning instruments, inspected the implementation across the world, runtime, language and presentation layers, and instrumented a fresh Iscoed startup and its first six actions.
>
> ## 1. Where we stand
>
> | Dimension | Assessment | Principal remaining problem |
> |---|---|---|
> | Product–platform separation | Substantially advanced | Ownership of participation, decisions and observations |
> | Language infrastructure | Strong | Translating infrastructure into authorial leverage |
> | Expressivity | Promising, uneven | Composition, persistent identity, causality and agency |
> | World construction | Emerging | Construction still depends heavily on generating and consuming entire modules |
> | Simulation | Increasingly sophisticated | Work scales with the breadth of the installed world |
> | Presentation | Capable, comparatively fragile | Too much interpretation and reconstruction per turn |
> | Performance | Significant local gains, substantial outstanding opportunity | Insufficient reduction in the amount of work requested |
> | Trust | Strong mechanical foundations | Temporal consistency, completeness and meaningful player guidance |
> | Product maturity | Improving | Sustaining interesting play across successive expeditions |
>
> The structural instruments currently report:
>
> - **7/7** language enablement gates.
> - **5/20** expressivity probes ripe, another ten one requirement away.
> - **4/6** architectural maturity properties.
> - **4/6** extraction conditions.
> - **0** wrong-way dependency edges.
> - **21 of 451** player files importing Campaign.
>
> The distinction between those first two readings is increasingly important. We have built a language capable of supporting a surprising amount of sophisticated behavior. We still have considerable work ahead in making that behavior economical to author.
>
> There has also been meaningful product progress since the last assessment. Adventure entry and the missing purpose at the first dungeon's stairs have been fixed. The rewritten mill now supports Morrow's movements, negotiation, hiding, changing water levels and six endings through authored scene material. That's a much more convincing demonstration of Kyr's direction than another isolated language primitive.
>
> The current supported first-hour gate has three outstanding defects — the iPad hang, memory consumption, and lives running out of meaningful leads. The latter affected six of sixteen hundred-move lives in the recorded census. [Mill source](/home/jweissman/work/kyrie/data/openings/oubliette/opening.scene:722) · [Opening proofs](/home/jweissman/work/kyrie/doc/features/IV-experience/openings.feature:399) · [Remaining guidance defect](/home/jweissman/work/kyrie/doc/architecture/bugs.md:194)
>
> ## 2. I think your microseconds intuition is substantially right
>
> I ran a small experiment directly against the existing `World` implementation, measuring the cost of beginning an independent lineage from an already resident world, reading all its facts, and reconstructing it from a state representation.
>
> These are local Bun measurements, medians of repeated batches, using synthetic worlds with one populated relation.
>
> | Facts | `World.begun()` | First full `.view` | Reconstruct from state |
> |---:|---:|---:|---:|
> | 100 | 2.1 µs | 14 µs | 138 µs |
> | 1,000 | 1.3 µs | 126 µs | 698 µs |
> | 10,000 | 1.4 µs | 1,054 µs | 3,760 µs |
>
> The important observation is the scaling behavior. Beginning a new world from a shared resident base is already extraordinarily cheap. Reading out its complete contents immediately introduces a cost proportional to its size.
>
> That's the benefit of the structural sharing work you've already done. [World implementation](/home/jweissman/work/kyrie/packages/kyr-lang/src/world.ts:46) · [Shared facts](/home/jweissman/work/kyrie/packages/kyr-lang/src/shared-facts.ts:1)
>
> And look at how the campaign begins:
>
> ```typescript
> const begun = instance.live.begun(), world = begun.view as WorldState;
> this.share({ world }, begun);
> return world;
> ```
>
> [CommittedWorld.begin](/home/jweissman/work/kyrie/src/campaign/committed-world.ts:19)
>
> We perform the very cheap operation and immediately request the complete representation.
>
> This particular call probably accounts for a small fraction of startup. It illustrates a much broader architectural issue.
>
> **The lower layers have acquired excellent incremental properties. The consumers still frequently request complete answers.**
>
> A microsecond operation for opening a world over resident definitions and commitments is a credible architectural objective. Generating a previously unseen country, populating hundreds of actors, compiling its rules and presenting the first playable scene represents a much larger workload. The opportunity is to dramatically reduce how much of that workload a new life requires.
>
> ## 3. Where the performance gains are disappearing
>
> The last published nightly recorded the following figures. These are from `2ebebcdde`, so they precede some recent improvements.
>
> | Measure | Recorded | Target | Improvement needed |
> |---|---:|---:|---:|
> | Cold first frame | 4,122 ms | 1,000 ms | 4.1× |
> | Cold first act, pressed immediately | 6,059 ms | 1,500 ms | 4.0× |
> | Ordinary headless turn | 83 ms | 30 ms | 2.8× |
> | Decision | 21 ms | 15 ms | 1.4× |
> | Journey leg | 19.9 ms | 5 ms | 4.0× |
> | Prepared first frame | 615 ms | 1,000 ms | Within budget |
>
> Separately, the recorded browser work has brought prepared starts inside the first-press target under normalized conditions and ordinary settlement to 214–268 ms p95. A fresh browser-generated country still takes roughly six seconds.
>
> There is a real dividend here. It's concentrated in prepared execution and particular optimized operations. [Nightly measurements](/home/jweissman/work/kyrie/doc/architecture/health.json:61) · [Browser measurements](/home/jweissman/work/kyrie/doc/architecture/mission-22/beta/sprint-2026-12-28-beta.md:34)
>
> I see five particularly important reasons for the remaining gap.
>
> ### A. The country is still being constructed at a much larger granularity than the opening requires
>
> I need to correct my previous assessment of the double country write. I attributed too much of the startup cost to that second call. `RegionUntold` already preserves substantial sections of the first writing, and on my Iscoed run the country writer was invoked only once. [RegionUntold](/home/jweissman/work/kyrie/src/world/region-untold.ts:5)
>
> The more interesting result was inside that first write.
>
> My instrumented opening produced:
>
> | Work | Observed |
> |---|---:|
> | Generated region files and sidecars | 87 |
> | Combined length of those files | 7.87 million characters |
> | Creatures generated before the first frame | 327 |
> | Actor inputs to creature fact projection | 397 |
> | Changes produced by that projection | 8,920 |
> | Placements held back at the first frame | 20 |
> | Placements taken up before the first command | 8 |
> | Modules installed in that take-up | 15 |
>
> The first country write took 3.54 seconds on this heavily loaded machine. **`RegionWriter.company` alone took 1.56 seconds, around 44% of that write.**
>
> The name of that function understates its responsibility considerably. It writes:
>
> - The opening and the company's immediate circumstances.
> - The undertown and outskirts of the home settlement.
> - Recreational activities across settlements.
> - Waterside activities.
> - Events unfolding across settlements.
> - Regional ties, threads and merchant letters.
>
> [RegionWriter.company](/home/jweissman/work/kyrie/src/world/region-writer.ts:327)
>
> That is where I would investigate the relationship between country generation and company installation next.
>
> Some of this material genuinely depends on the opening, origin and company size. Some is determined by settlement and world identity. Some could wait until a future day or until the company reaches a location.
>
> Today those different lifetimes are bundled together.
>
> ### B. The world model still takes a surprisingly expensive round trip through text
>
> This is probably my most important new architectural finding.
>
> Consider how a dungeon is constructed. We already have excellent semantic representations:
>
> - `DeepLayout` describes rooms, levels and connections.
> - `DeepContent` describes dwellers, traps, treasure and other contents.
> - `DeepPacing` constructs a plan from those representations.
>
> [DeepLayout](/home/jweissman/work/kyrie/src/world/deep/deep-layout.ts:5) · [DeepContent](/home/jweissman/work/kyrie/src/world/deep/deep-pacing.ts:16)
>
> Then several consumers recover information from the written representation:
>
> | Consumer | Information recovered |
> |---|---|
> | `TownTally.bands` | Creatures, species, numbers, level and location through regular expressions |
> | `WoodsCounsel.depths` | Levels, rooms, species and hazards through generated Kyr lines |
> | `StoryPeople.held` | People's names by reconstructing source from IR and scanning declarations |
> | `RegionQuarters` | Settlement roles and connections through written place and passage declarations |
>
> [TownTally](/home/jweissman/work/kyrie/src/world/town-tally.ts:50) · [WoodsCounsel](/home/jweissman/work/kyrie/src/world/deep/woods-counsel.ts:32) · [StoryPeople](/home/jweissman/work/kyrie/src/world/story-people.ts:73) · [RegionQuarters](/home/jweissman/work/kyrie/src/world/region-quarters.ts:53)
>
> This has a consequential effect on deferred generation.
>
> Suppose the town's noticeboard needs to offer a bounty against a creature on the fourth level of a dungeon. To produce that bounty today, it may need the dungeon's written creature declarations.
>
> So generating the noticeboard pulls in the dungeon.
>
> The architectural solution is to commit to that creature's identity, location, species, difficulty and relevant properties when constructing the dungeon plan. The noticeboard can then read the commitment. The creature's full combat instance, room observations, possessions and incidental details can wait.
>
> **This is where the world database idea becomes genuinely compelling.** It supplies a common representation that eliminates dependencies on fully realized content.
>
> It would also make generation easier to inspect, transform, test and author.
>
> ### C. Deferral still carries a substantial installation tax
>
> The existing lazy placement machinery is considerably more advanced than I appreciated earlier.
>
> It understands proximity, places accessible through offered actions, timed hooks, installation order, catch-up simulation, replay and named commitments.
>
> But once a deferred unit is activated, it still goes through substantial machinery:
>
> ```text
> Load module
>   → compile and bind
>   → prepare installation
>   → populate creatures
>   → restore its original ordering
>   → project facts
>   → settle rules
>   → catch up elapsed time
> ```
>
> [PendingPlacements.take](/home/jweissman/work/kyrie/src/campaign/pending-placements.ts:231) · [Campaign.install](/home/jweissman/work/kyrie/src/campaign/campaign.ts:124)
>
> There is already batching of projection and settlement. Installation and ordering still occur module by module.
>
> This explains why some deferral experiments have disappointed. The previous single-site pilot estimated a 200–450 ms startup saving, with more cost incurred on approach. It also explains the older result where holding material through the first frame made the immediate first act slower.
>
> My preference would be to pursue **cheaper activation and smaller commitments together**. A system that can defer hundreds of units needs an inexpensive way to bring those units into existence.
>
> ### D. The presenter still consumes a broad revision of the world
>
> `CampaignReading` combines world identity, installation count, elapsed time, minutes, running state, followed aim, history, creature store and creature version into its revision.
>
> That's a dependable foundation for sharing work within a revision. Many of those inputs change on an ordinary command, so substantial derived results need to be obtained again. [CampaignReading](/home/jweissman/work/kyrie/src/presentation/campaign-reading.ts:26)
>
> In my six-action opening probe:
>
> - Each action built one screen and one narrated leaf.
> - Choice grouping processed 123 rows in total.
> - 97 of those rows had an identifier also present in the preceding grouping.
>
> That's approximately **79% recurring row identity**. The identifier alone cannot prove the row's meaning stayed constant. It establishes a promising population for dependency-based reuse.
>
> The first six actions also produced several creature projections that returned no changes.
>
> We have the ingredients for addressing this already — keyed world reads, stamped creature reads, shared facts, deltas, cached groundings and oracle comparisons. The remaining challenge is organizing the computations around them.
>
> I'd like a movement, a conversation, a purchase and the passage of time to have visibly different recomputation profiles.
>
> For example, buying a rope should invalidate the purse, inventory, relevant capabilities, prices and newly accessible routes. The rest of the country's geography and inhabitants should have very little to do with it.
>
> [ScreenModel](/home/jweissman/work/kyrie/src/ui/screen-model.ts:81) · [Glance](/home/jweissman/work/kyrie/src/presentation/glance.ts:47) · [ReadoutReads](/home/jweissman/work/kyrie/src/campaign/readout-reads.ts:22)
>
> ### E. Some of our measurements obscure the actual benefit
>
> There are two concrete issues I would promote in priority.
>
> **The immediate-press measurement includes deliberately accelerated future work.**
>
> The quality walk takes up everything marked `soon`, then explicitly forces every placement with a `due` value into the world. This was introduced to make heap comparisons consistent.
>
> On my instrumented Iscoed start, those additional placements were:
>
> - `arcology`, due on day three.
> - `boundhowe`, due on day two.
> - `price`, due when approached.
>
> That extra step installed five modules and generated another 76 creatures. It falls inside the interval counted toward `atOnce`.
>
> The normal session has more selective activation rules. We should preserve the comparable heap measurement and give actual immediate-press latency its own execution path. [Quality walk](/home/jweissman/work/kyrie/scripts/quality/walk-timings.ts:110) · [Forced activation](/home/jweissman/work/kyrie/scripts/quality/walk-timings.ts:154) · [Runtime activation](/home/jweissman/work/kyrie/src/session/play-session.ts:402)
>
> **The page's journey-leg measurements still report zero.**
>
> The hosted journey instrument returns zero when it observes no legs. Its fixture differs materially from the working journey-receipt test, including whether the map has been earned. OR-8108 already records the problem.
>
> This leaves one of the most important performance measurements effectively blind. [Hosted journey measurement](/home/jweissman/work/kyrie/scripts/quality/walk-timings.ts:282) · [Working fixture](/home/jweissman/work/kyrie/test/journey-receipt.test.ts:30) · [OR-8108](/home/jweissman/work/kyrie/doc/architecture/bugs.md:579)
>
> These matter because the project currently reports 59/59 experience measures within their regression bands alongside 0/6 headline performance targets. Those metrics answer different questions. We need both, with valid workloads behind them.
>
> ---
>
> ## 4. Where I would take the architecture
>
> I would organize the next phase around an increasingly explicit distinction between **declaration, commitment, realization, evolution and observation**.
>
> ```mermaid
> flowchart TD
>     A[Kyr, scenes, templates and tables] --> B[Compiled definitions]
>     B --> C[World assembly]
>     C --> D[World commitments and topology]
>     D --> E[Realization on demand]
>     E --> F[Authoritative relational world]
>     F --> G[Simulation and commands]
>     G --> H[Committed changes and receipts]
>     H --> F
>     H --> I[Incremental observations]
>     F --> I
>     I --> J[Player offers and questions]
>     J --> K[Browser, terminal and headless clients]
>     K --> G
> ```
>
> Most of the constituents already exist. The missing piece is making their relationships explicit enough to eliminate unnecessary work.
>
> For a generated dungeon, I'd want the following progression.
>
> | Stage | Material available |
> |---|---|
> | World opened | Seed, versions, shared definitions, deterministic draw identities |
> | Country planned | Settlements, sites, topology, stable identities, commitments |
> | Dungeon planned | Layout, boundaries, entrances, major inhabitants, externally relevant promises |
> | Dungeon approached | Entry level, immediate dangers, sensory observations, accessible actors |
> | Room entered | Interactive contents, detailed creature records, local behavior |
> | Dungeon changed | Persistent deltas, deaths, ownership, damage, discovered routes |
> | Dungeon left | Durable changes and ongoing obligations, with disposable derived data released |
>
> A settlement's priest may know about a dangerous creature four levels down. Its identity and relevant properties must already be committed. Its combat controller and room-specific presentation can be constructed much later.
>
> This preserves the simulation-first ambition and gives us meaningful computational boundaries.
>
> I would retain the existing relational world as the authoritative state representation. There is enough headroom in the current kernel to justify concentrating first on the construction and consumption of that state. Specialized component and spatial storage can follow measured workloads.
>
> ---
>
> ## 5. The critical path I would recommend
>
> I'd organize this into ten steps, with several proceeding concurrently.
>
> ### 1. Repair the performance instruments
>
> **OR-8108, OR-9361, OR-9363, OR-7850**
>
> Establish independent measurements for:
>
> - Opening a world over resident definitions.
> - Generating a fresh country.
> - Taking up a previously generated country.
> - Starting a prepared life.
> - First frame and immediate first press.
> - First approach to held content.
> - Settled ordinary actions and journey legs.
>
> Retain the existing golden walk for historical continuity. Add an origin-based workload representative of the current product and a second fixture using the mill.
>
> **Exit:** We can attribute a gain to a particular stage and prove where the saved work went.
>
> ### 2. Secure the product's reliability floor
>
> **OR-9660, OR-9665, OR-11106, OR-9867**
>
> The iPad hang remains the highest-priority operational issue. The heap investigation already identifies a substantial standing cost in text, imported code, caches and generated sources. The device record is still needed to determine the hang's actual cause.
>
> Alongside that, resolve the remaining cases where the page effectively gives up on the player.
>
> **Exit:** A dependable, repeatable reference experience suitable for measuring architectural changes.
>
> ### 3. Establish a semantic construction plan for the home dungeon
>
> **OR-10800, OR-8490, OR-11006**
>
> This is the architectural experiment I would elevate most.
>
> Use the existing `DeepLayout` and `DeepPacing.plan` as the starting point. Extend the plan to describe everything required externally by noticeboards, priests, merchants, rival expeditions and entrances.
>
> Have `TownTally` and `WoodsCounsel` consume that information directly. Account for the additional inhabitants introduced by wardens, later arrivals and other dungeon writers.
>
> Keep the existing generated output as the oracle during the transition.
>
> **Exit:** The town can offer accurate work and preparation advice while the dungeon's detailed interior remains unwritten.
>
> ### 4. Separate country construction from company-specific construction
>
> **OR-7850, OR-10491, OR-10800**
>
> Split the current company writer according to actual dependencies.
>
> | Responsibility | Appropriate lifetime |
> |---|---|
> | Settlement events and regional relationships | Country |
> | Dungeon commitments and topology | Country or home settlement |
> | Origin-specific circumstances | Life |
> | Party-size-dependent encounter composition | Realization with the appropriate committed parameters |
> | Player inventory and initial position | Life |
> | Optional inspection source | On request |
>
> Count generated declarations, serialized bytes, compiled modules and creature records at each boundary.
>
> **Exit:** Changing the protagonist reuses substantially more of the country, and a fresh start constructs substantially less before play.
>
> ### 5. Make deferred realization economical
>
> **OR-9363, OR-8490**
>
> Use the eight placements currently taken up before the first Iscoed command as the first classification exercise.
>
> The shore is a good small example. Its authored actions and observations concern the green and depend on local participation. The sea-gate, by contrast, has an independently ticking flood deadline and a creature whose location changes with the hour. These need different activation contracts.
>
> [Shore](/home/jweissman/work/kyrie/data/goings-on/iscoed-shore/situation.kyr:13) · [Sea-gate](/home/jweissman/work/kyrie/data/goings-on/iscoed-gate/situation.kyr:79)
>
> Then prototype installing a set of commitments with one ordering operation, projection and settlement where dependencies permit.
>
> **Exit:** A deferred unit reduces total work through the first act, preserves the eager world's behavior, and satisfies the approach-latency budget.
>
> ### 6. Close the simulation budgets through dependency-directed execution
>
> **OR-10284, OR-10286, OR-10802**
>
> The recent `temper_yields` change is the model to follow. It reduced fact examinations from 133,329 to 1,182 and solves from 51 to three, with agreement over 948 oracle comparisons.
>
> The next targets are:
>
> - Candidate joins recalculated for unchanged legal actions.
> - Actor projections triggered by irrelevant changes.
> - Rules woken by clock changes whose conditions cannot yet hold.
> - Planner queries concerning people unaffected by the command.
>
> The existing legal-action investigation found that 1,344 of 1,571 recomputed groundings yielded their former result. That's substantial remaining opportunity. [Grounding measurements](/home/jweissman/work/kyrie/doc/features/VI-platform/incremental.feature:1187) · [Rule measurements](/home/jweissman/work/kyrie/doc/features/VI-platform/incremental.feature:1221)
>
> **Exit:** Decisions under 15 ms, followed by uninterrupted journey legs under 5 ms, with the fresh computation retained as an oracle.
>
> ### 7. Make the player projection genuinely incremental
>
> **OR-10281, OR-10285, OR-8751, OR-10785**
>
> I'd break the presenter into computations with independently identifiable inputs and outputs.
>
> | Computation | Principal inputs |
> |---|---|
> | Available actions | Grounded operators and capabilities |
> | Route assessment | Topology, access, hazards and knowledge |
> | Aim assessment | Undertaking, route assessment and progress |
> | Local scene | Presence, perception and environment |
> | Row presentation | Grounded act, bindings, labels and costs |
> | Attention | Current candidates, needs and attention history |
> | Narration | Command receipt, observed changes and prior knowledge |
> | Atlas marks | Witnessed offers and their consequences |
>
> The objective is for each computation to survive unrelated changes elsewhere in the campaign.
>
> This would also make defects such as OR-11106 easier to diagnose. We should be able to ask why a particular available path failed to become a lead and identify the exact decision that excluded it.
>
> **Exit:** Ordinary turns approach 30 ms, with identical offers, narration and Atlas judgments against a fresh projection.
>
> ### 8. Complete the participation contract
>
> **OR-8750, OR-10785, OR-8471, OR-2052, OR-2055**
>
> The crossing remains an excellent integration fixture.
>
> One authoritative decision should establish the available alternatives, their conditions, cost, risks, grounded actions and reasons for withholding. Every client should submit the same offer and consume the resulting receipt.
>
> Extend that proof across inspection, save/restore, alternative scheduling and background preparation.
>
> **Exit:** A player command can be understood, executed, explained and replayed entirely through the public runtime contract.
>
> ### 9. Collect the language dividend
>
> **OR-11101, OR-11104, OR-11005, OR-2220, OR-2331**
>
> I'd maintain three distinct authoring experiments.
>
> - **Capability substitution.** Knock, climbing magic and deciphering should work against existing obstacles through a common capability mechanism.
> - **Story composition.** Six reusable scenes from three adventures, including nested composition, with roles filled from the existing world.
> - **Persistent causality.** The stolen writing changes custody, survives a save, becomes relevant to another situation and corrects a witness's knowledge.
>
> The first demonstrates breadth, the second reuse, the third depth.
>
> Measure the economics of each — authored words, private control facts, native edits, time to a passing example, and how often the result actually appears in ordinary play.
>
> **Exit:** Authors can construct new consequential situations at a declining marginal cost.
>
> ### 10. Prove scale and extract the mature boundaries
>
> **OR-11006, OR-8703, OR-8704**
>
> I would introduce three scaling experiments:
>
> | Experiment | Desired behavior |
> |---|---|
> | 10× dormant adventures | Little additional startup or first-turn cost |
> | 10× distant inhabitants | Local decisions retain approximately their existing cost |
> | 10× historical consequences | Ordinary observation stays bounded by the relevant history |
>
> Use the results to decide where stronger storage specialization, spatial indexing, simulation scheduling and package boundaries are warranted.
>
> The world package becomes particularly compelling once initial assembly and in-play construction share an operation for placing, inspecting, rejecting and committing structural changes.
>
> **Exit:** The platform's running costs reflect the active simulation and requested observations, with predictable costs for genuinely global questions.
>
> ---
>
> ## 6. Some intermediate performance targets I'd introduce
>
> These are proposed engineering milestones, with the existing beta ambitions retained.
>
> | Measure | Recorded | First milestone | Second milestone | Destination |
> |---|---:|---:|---:|---:|
> | Cold frame | 4,122 ms | 3,000 | 2,000 | 1,000 |
> | Immediate first act | 6,059 ms* | 4,000 | 2,500 | 1,500 |
> | Ordinary turn | 83 ms | 60 | 45 | 30 |
> | Decision | 21 ms | 18 | 15 | <15 |
> | Journey leg | 19.9 ms | 12 | 8 | 5 |
> | Resident world opening | ~1–2 µs† | Establish representative fixture | Scale fixture | Microseconds |
>
> \* Re-establish the immediate-press workload separately from accelerated heap accounting.
>
> † Synthetic relational kernel measurement. A complete session involves additional work.
>
> For the ordinary turn I would also establish a provisional allocation of the 30 ms budget across mutually exclusive stages.
>
> | Stage | Budget |
> |---|---:|
> | Simulation and legal action determination | 15 ms |
> | Observation and scene construction | 5 ms |
> | Attention, routes and aims | 4 ms |
> | Narration and row presentation | 4 ms |
> | Remaining session work | 2 ms |
>
> This would force the project to confront some uncomfortable arithmetic. A 5 ms improvement to a particular glance computation is valuable, but closing a 53 ms whole-turn deficit requires eliminating entire families of repeated computation.
>
> ## 7. How I'd sequence the work in practice
>
> | Stream | Immediate | Following | Payoff |
> |---|---|---|---|
> | **Game** | iPad, meaningful leads, encounter frequency | Companions, preparation, return journeys | A compelling fifth expedition |
> | **World** | Semantic dungeon plan | Deferred interiors and settlement activity | A larger world at lower startup cost |
> | **Instruments** | Correct measurements, remaining simulation costs | Incremental observations and activation | Faster starts and turns |
> | **Language** | Capability substitution and scene reuse | Persistent causal relationships | Greater authorial leverage |
> | **Platform** | Authoritative crossing | Public runtime and second authored crossing | Genuine product independence |
>
> The work overlaps quite deliberately. A more densely populated dungeon makes the world planning experiment more valuable. A spell that opens a route tests both language expressivity and offer invalidation. A second crossing tests authorability and product independence. A changing destination tests the reliability of the Atlas.
>
> This is also why I would keep the current product push moving. The new requirement to substantially increase the frequency and variety of combat is an excellent architectural stressor. We should be able to increase the amount of interesting play without proportionally increasing the amount of simulation performed every turn.
>
> ---
>
> ## My overall recommendation
>
> I would make **the semantic dungeon construction plan** the next substantial architectural investment alongside the already-decided crossing work.
>
> It brings together almost everything we've been discussing:
>
> - A real foundation for `kyr-world`.
> - A path away from generating text to recover semantics.
> - Earlier and more effective deferred generation.
> - Smaller runtime installations.
> - Better procedural composition.
> - More accurate externally visible commitments.
> - Better authoring and inspection tools.
> - A measurable startup and memory dividend.
>
> There is a remarkable amount of machinery already in place to support this. I think the project has earned the opportunity to make a fairly ambitious move here.
>
> The deeper maturity criterion I'd adopt is that **adding richness to the world should become progressively cheaper for both the author and the player**. That's the architectural promise I would now hold Kyrie to.
>
> *Measurement scope:* The kernel microbenchmark and instrumented six-action opening were fresh local experiments. The machine was heavily loaded, and the opening used a cold parse store, so I used its work counts and stage distribution diagnostically. A second comparison using ordinary activation could not obtain a shared machine slot before I ended the measurement attempt. The browser and full-walk figures above are existing recorded results. I made no repository changes.
