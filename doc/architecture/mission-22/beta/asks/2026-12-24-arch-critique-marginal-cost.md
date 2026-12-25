# A review of the architecture at 2ccd31f84: the marginal cost of expanding the game · 24 December 2026

The owner, at night, passing on a review they had asked for elsewhere. Their own words:

> Some more interesting arch critique if it's helpful for our sequencing --

The review, verbatim (its links made to open from here):

> I think Kyrie is reaching a genuinely interesting architectural inflection point. You've built enough of the foundations that I would now change how you evaluate architectural progress.
>
> **The next measure of maturity should be the marginal cost of expanding the game.**
>
> - How much native code does it take to introduce a new kind of solution?
> - How much longer does a turn take after adding another hundred situations?
> - How much longer does startup take after doubling the explorable world?
> - How many independent pieces of logic need to agree before the engine can confidently recommend an action?
>
> Those questions connect expressivity, performance, maintainability and trust unusually well in Kyrie.
>
> I reviewed the current code at `2ccd31f84`, including the latest story-brick work, and ran several small experiments against the existing engine. There are some surprisingly concrete opportunities here.
>
> ## 1. Where I think we stand
>
> | Dimension | Current position | Next architectural payoff |
> |---|---|---|
> | Language foundations | Strong. 7/7 enablement gates | Authors composing existing semantics in unforeseen ways |
> | Expressivity | Emerging. 5/20 probes ripe, ten one blocker away | Capabilities, consequences, persistent identities and composable situations |
> | World model | Strong relational foundation | Constructing and realizing the world incrementally |
> | Runtime | Substantial incremental machinery | Applying it to the remaining broad computations |
> | Product/platform separation | 4/6 maturity properties, 4/6 extraction conditions | Authoritative participation and command contracts |
> | Trust | Strong local contracts, remaining failures across systems | Proving that guidance, actions and consequences agree |
> | Performance | 0/6 published targets met | Reducing the amount of work required to play |
>
> The structural numbers are from the current checkout. The performance figures are from the [last published nightly](../../../../../doc/STATUS.md#L36).
>
> My assessment is that **the foundations are substantially more mature than the programming model built on them**.
>
> You have structural sharing, dependency tracking, keyed reads, semantic records, deterministic generation, command receipts, grounded operators and increasingly capable authoring tools. Yet several important consumers still reconstruct meaning independently, or perform work across an entire module to answer a very local question.
>
> That's where I would concentrate.
>
> ---
>
> # 2. The central opportunity is to make semantics reusable
>
> Consider a single declaration that an author might want to write.
>
> > This chest is sealed. Someone skilled in lockwork can open it. Failure releases a poisonous gas. The magistrate will notice if it has been opened.
>
> That should provide useful information to at least eight systems.
>
> | Consumer | Information it should obtain |
> |---|---|
> | Simulation | The legal transition and its effects |
> | Spellcasting | Whether Knock provides a way to open it |
> | Companions | Whether someone in the party can help |
> | Equipment | Whether an available instrument suffices |
> | Planning | Whether opening it advances an undertaking |
> | Presentation | The available approaches, costs and risks |
> | Atlas | The actual justification for an indicator |
> | History | Who opened it, how, and with what consequences |
>
> The architectural payoff comes when all eight derive their respective answers from the same authored semantics.
>
> Kyrie already does this in places. There are several places where that chain breaks.
>
> ## 3. Capabilities could be the next major language breakthrough
>
> The Knock problem, OR-11100, is a particularly good example.
>
> The spell is already expressed beautifully succinctly in the [ability catalog](../../../../../data/catalog/abilities.json#L1835).
>
> ```text
> Try opening on it.
> ```
>
> The [probing rules](../../../../../data/rules/probing.kyr#L5) recognize an applicable target through relations such as:
>
> ```text
> changeOf(?c, ?t)
> needs(?c, lockwork)
> changeFrom(?c, ?s)
> changeTo(?c, ?r)
> ```
>
> Meanwhile, generated dungeon caskets and sealed doors express essentially the same physical possibility through [ordinary actions](../../../../../data/generation/deep/rooms.kyrt#L17).
>
> ```text
> Requires ... capable(actor, lockwork) ...
> Resolve check(actor, lockwork, dc_fair).
> On success { Retract state(..., sealed). Assert state(..., open). }
> ```
>
> These are two representations of a closely related opportunity. The spell understands one of them.
>
> There is an even more interesting complication.
>
> ### I reproduced a broader limitation in skill inference
>
> [SkillReading](../../../../../src/presentation/skill-reading.ts#L105) determines which actions a missing skill would unlock by granting the company all its missing capabilities in a hypothetical world, grounding the applicable actions, and subsequently testing each capability individually.
>
> That's an intelligent optimization. It implicitly assumes that adding capabilities never removes a candidate.
>
> Kyr is already expressive enough to violate that assumption.
>
> [Gosse's Company](../../../../../data/adventures/gosses-company/voices.kyr#L64) contains this condition:
>
> ```text
> capable(actor, performance) and not capable(actor, rites)
> ```
>
> The character can sing something as a secular song specifically because they are not a priest.
>
> I constructed a minimal Kyr module with that condition and an alternative religious office, then ran the real compiler, `Operators` and `SkillReading` against it.
>
> | Capabilities granted | Legal actions |
> |---|---|
> | Neither | None |
> | Performance | Sing |
> | Rites | Say the office |
> | Both | Say the office |
>
> The presenter's missing-skill reading identified only the office. Singing disappeared before the individual capability checks.
>
> This was a reduced reproduction of the authored condition. I haven't established its frequency in live play.
>
> **This is a lovely example of language expressivity outrunning one of the architectural assumptions underneath it.**
>
> ### How I would address this
>
> I would make OR-11101, capability substitution, a substantial language and runtime initiative.
>
> Have the compiler retain a structured reading of an action's requirements, including:
>
> - Positive and negative capability conditions.
> - Alternatives and conjunctions.
> - The target and circumstances of the action.
> - Its intended transition.
> - The cost and manner of carrying it out.
> - Which requirements an alternative means can satisfy.
>
> Then let the runtime answer a few reusable questions.
>
> ```text
> What could open this chest?
> Which approaches are available now?
> Which single missing capability would make another approach available?
> What would employing that capability cost?
> ```
>
> Keep exact operator legality as the final authority. Use the structured requirements to narrow the candidate set.
>
> A spell that substitutes for lockwork also needs a precise distinction between supplying a skill, bypassing a check, and directly performing a transition. Knock should spend its spell slot and open an eligible lock according to its rules. It shouldn't inadvertently grant a permanent skill, consume the thief's one attempt, bypass unrelated knowledge restrictions or trigger the failure effects of picking it.
>
> The proof should be three substantially different cases:
>
> 1. Knock opening existing locks.
> 2. A climbing spell answering existing traversal requirements.
> 3. Magical comprehension answering an existing requirement to read old writing.
>
> Then add a fourth spell through data alone.
>
> That would be a genuine language milestone. It makes previously authored places richer retroactively.
>
> It also gives you an opportunity to replace some expensive hypothetical-world searches with indexed candidate selection.
>
> ---
>
> # 4. The new story bricks reveal the next problem in semantic composition
>
> The latest landing is encouraging.
>
> [False Tokens](../../../../../data/situations/false-tokens/situation.scene) can now declare:
>
> ```text
> snag (a complication of belonging)
> ```
>
> [Own Kin](../../../../../data/situations/own-kin/situation.scene) can supply that complication. Its actions can resolve the enclosing situation through a bound relation, while leaving their own consequences.
>
> This is very close to the sort of expressivity I would want from Kyr. An author can introduce a new human complication into a previously written story without rewriting its machinery.
>
> The interesting question is whether the rest of the engine can continue to understand arbitrarily composed stories.
>
> ### I found a weakness in ending inference
>
> [ProcessEnds](../../../../../src/process/process-ends.ts#L33) identifies alternative endings by expanding queries, splitting disjunctions, collecting atomic requirements and finding actions that affect them.
>
> That works nicely for:
>
> ```text
> named(keeper) or buried(keeper)
> ```
>
> It becomes less reliable as the conditions become more expressive.
>
> I exercised the actual `ProcessEnds.ending` implementation against small synthetic semantic records, comparing its answer with applying an action's effects and testing the resulting predicate through `World`.
>
> | Resolution condition | Current circumstances | Classified as endings | Actually resolve |
> |---|---|---|---|
> | `A or C` | None true | A, C | A, C |
> | `(A and B) or C` | None true | A, B, C | C |
> | `(A or C) and B` | B true | None | A, C |
> | `(A and B) or (C and B)` | B true | A, C | A, C |
>
> The last two are logically equivalent.
>
> That means an author can refactor the expression of a situation and inadvertently alter how the engine presents its dramatic choices.
>
> This is an important maturity issue because the new story architecture will encourage precisely these sorts of combinations.
>
> ### Use the existing semantic records more fully
>
> I would establish three distinct questions:
>
> | Question | Meaning |
> |---|---|
> | Could this action matter? | Its effects intersect the situation's dependencies |
> | Could this action resolve it? | A possible outcome satisfies its resolution condition |
> | Did it resolve it? | The committed transition actually satisfied the condition |
>
> The first is suitable for cheap, conservative indexing. The second needs the full predicate and a bounded examination of applicable outcomes. The third already has a strong implementation in [CommandLineage](../../../../../src/campaign/command-lineage.ts#L7).
>
> For checks, combat and indirect consequences, retain uncertainty where the resolution cannot be established cheaply or safely. A possible ending and a guaranteed ending should remain distinguishable.
>
> The architectural objective is for an author to be able to strengthen a condition, factor a query, or introduce a nested situation without needing to understand how the presenter recognizes logical expressions.
>
> I'd add equivalence tests for these cases immediately. They're small, cheap and likely to prevent a whole future family of defects.
>
> ---
>
> # 5. There's real performance leverage in the architecture already
>
> Here is the most encouraging experimental result.
>
> ## Incremental command history
>
> At [Campaign's command completion](../../../../../src/campaign/campaign.ts#L369), you already derive a world delta and construct a substantial record of the command's consequences.
>
> Then [CommandLineage.of](../../../../../src/campaign/command-lineage.ts#L7) examines every semantic record, testing its incident conditions and phases against the worlds before and after the command.
>
> That's understandable while semantic records are relatively scarce. It creates an undesirable relationship between the amount of authored content installed and the cost of every command.
>
> Kyrie already has the machinery to improve this.
>
> - [KeyedReads](../../../../../packages/kyr-lang/src/keyed-reads.ts#L38) identifies the facts an expression depends on.
> - [LineReads](../../../../../packages/kyr-lang/src/line-reads.ts#L17) tracks dependent computations across successive world versions.
> - [KeptGroundings](../../../../../src/campaign/kept-groundings.ts#L33) demonstrates the approach in action grounding.
>
> I built an in-memory experiment using those existing components and `CommandLineage`. Each synthetic situation had an independent resolution condition and two phases. A command resolved one situation.
>
> | Installed situations | Current predicate tests | Dependency-selected tests | Current median | Selected median |
> |---:|---:|---:|---:|---:|
> | 10 | 41 | 5 | 33 µs | 10 µs |
> | 100 | 401 | 5 | 316 µs | 23 µs |
> | 1,000 | 4,001 | 5 | 3.86 ms | 105 µs |
>
> The resulting lineage was identical in these cases.
>
> These are exploratory, warm, synthetic Bun measurements with simple predicates. Index construction is excluded from the medians. Building the index for the thousand-record case took about 6.4 ms in that run. These numbers don't establish the savings on a real Iscoed turn.
>
> They do establish that **an existing architectural investment can be reused to change the scaling behaviour of another subsystem**.
>
> There is a subtle correctness condition here, too. I added an incident explicitly served by the command whose facts didn't change. Dependency filtering alone lost it. Including explicitly served records restored the complete result.
>
> The production candidate set should therefore include:
>
> - Records affected by the final committed world's changes.
> - Records explicitly served by the action.
> - Newly installed or otherwise untracked records.
> - A conservative fallback for dependencies that cannot be determined soundly.
>
> Preserve declaration order, installation identity and the distinction between changes made directly and those resulting from subsequent rule settlement. In particular, Campaign computes an initial delta before `Perceptions.settle`, and additional consequences can occur afterward.
>
> I'd implement this behind a comparison oracle against the present full calculation, then measure it on actual walks. Retained memory matters here as much as time.
>
> ## Smaller opportunities to preserve incrementality
>
> I also checked [ProcessActs.held](../../../../../src/process/process-acts.ts#L78), which currently searches a relation's rows even when the requested call is fully bound.
>
> The world already supports exact-key presence checks.
>
> I ran an experiment with 1,000 location facts, asking whether a particular individual was in a particular room.
>
> | Read method | Cached answer survives someone else moving | Invalidated when the subject moves |
> |---|---|---|
> | Current `ProcessActs.held` | No | Yes |
> | Exact fact lookup | Yes | Yes |
>
> This is a small change with two potential benefits. It reduces the work of answering the question and reduces how often it needs answering again.
>
> Similar candidates include:
>
> - [WayBars.opening](../../../../../src/process/way-bars.ts#L44), which filters the whole `changeOf` relation by its second argument, despite `World.relatedTo` supporting that lookup.
> - [SkillReading](../../../../../src/presentation/skill-reading.ts#L92), which reads the complete `needs` relation before narrowing it to nearby opportunities.
> - [Troubles.broughtUp](../../../../../src/process/troubles.ts#L28), which iterates all `bringsUp` facts to determine which known local troubles bear on the current company.
>
> I wouldn't launch an indiscriminate optimization campaign across all of them. Measure their participation in real expensive frames and work down the list.
>
> The broader principle is useful, though.
>
> **An incremental database delivers its benefits when its consumers ask incremental questions.**
>
> ---
>
> # 6. Deferred generation needs a stronger separation between planning and writing
>
> I still think this is the highest-ceiling startup opportunity.
>
> You're closer than it may feel. The world already supports held placements, timed activation, keyed generation and incremental installation. [PendingPlacements](../../../../../src/campaign/pending-placements.ts#L13) is meaningful infrastructure.
>
> The remaining difficulty is that a lot of world construction still discovers facts about the world by examining the representation produced while writing it.
>
> Consider the deep beneath the starting town.
>
> 1. [DeepSites](../../../../../src/world/deep/deep-sites.ts#L54) constructs a layout and a content plan.
> 2. It emits Kyr declarations describing the dungeon.
> 3. [RegionUndertown](../../../../../src/world/region-undertown.ts#L218) passes the emitted material to other systems.
> 4. [TownTally](../../../../../src/world/town-tally.ts#L50) uses regular expressions over `Person` declarations to discover inhabitants and generate jobs.
> 5. [WoodsCounsel](../../../../../src/world/deep/woods-counsel.ts#L35) reads generated declarations to recover levels, rooms, species and dangers.
> 6. Other consumers ask `DeepSites.laid` for the layout again.
>
> This is an architectural dependency that makes deferred generation difficult. The town needs information about the dungeon, and obtaining that information currently entails writing substantial parts of the dungeon.
>
> ### The next world abstraction I would introduce
>
> A durable, inspectable description of a planned site, built on the existing layout and pacing work.
>
> Conceptually:
>
> ```text
> Site plan
>     Stable identity and generation key
>     Structural topology
>     Entrances and boundaries
>     Population commitments
>     Significant objects and hazards
>     Events that can become due
>     Information available outside the site
>     Materialization dependencies
> ```
>
> The population description must include everything the existing emitters eventually introduce, including keepers, reinforcements, special encounters and guarded inhabitants. `DeepPacing.plan` alone won't cover that contract.
>
> The following consumers should be able to use the same plan independently.
>
> ```text
>                        Site plan
>                            │
>           ┌────────────────┼────────────────┐
>           │                │                │
>      Town's jobs      Priest's advice    World assembly
>           │                │                │
>      Public claims    Known dangers    Realized entities
> ```
>
> The relational world remains authoritative. The plan records stable generative commitments and provides the inputs to realization.
>
> Once a room or inhabitant is realized, simulation owns its evolving state. A later realization has to respect intervening changes and the world's existing history.
>
> ### Why this is bigger than saving some parsing time
>
> It gives you the ability to:
>
> - Generate a bounty for a monster whose dungeon hasn't been installed.
> - Have someone tell the player about an artifact before its chamber exists in the active simulation.
> - Prepare a faction's intentions without instantiating every member.
> - Inspect the world's structure without starting a campaign.
> - Install the room, its encounters and its detailed actions when play demands them.
> - Eventually use the same machinery to create a building, household or settlement during play.
>
> That last point reconnects directly to your original `kyr-world` ambition.
>
> ### How I'd land it incrementally
>
> | Stage | Deliverable | Acceptance |
> |---|---|---|
> | 1 | Produce the site plan beside today's writer | Existing generated output unchanged |
> | 2 | Give TownTally the plan | Identical jobs, targets and rewards across a seed corpus |
> | 3 | Give WoodsCounsel the plan | Identical advice, including unusual hazards |
> | 4 | Reuse the plan for layout-dependent consumers | One layout construction per site plan |
> | 5 | Hold one disconnected level unrealized | Identical first scene and externally observable facts |
> | 6 | Realize it when approached or when its simulation becomes due | Equivalent eager and deferred play, including save and restore |
> | 7 | Apply the same pattern to another domain | Demonstrated reusable construction primitive |
>
> I would make this the centerpiece of OR-10800.
>
> The [existing startup investigation](../../../../../doc/features/VI-platform/startup.feature#L617) correctly records that the country is now written once and its count updated afterward. The first writing is the larger opportunity.
>
> ## A useful performance distinction
>
> There are four separate targets worth pursuing.
>
> | Operation | Appropriate ambition |
> |---|---|
> | Fork an already-resident world | Microseconds |
> | Start a life against prepared material | Milliseconds to low hundreds of milliseconds |
> | Produce the first genuinely playable scene of a fresh generated world | Within the existing one-second engine target |
> | Complete the wider world | Demand-driven and scheduled within simulation deadlines |
>
> The current [CommittedWorld.begin](../../../../../src/campaign/committed-world.ts#L19) even follows its cheap `begun()` fork immediately with a full `view` request. That is another example of how an inexpensive foundation can lose its advantage at the next layer.
>
> Microsecond opening remains a worthwhile kernel property. The product goal is making the first meaningful decision independent of the amount of distant content.
>
> ---
>
> # 7. The presenter is still compensating for incomplete participation semantics
>
> I think the latest OR-11106 examples are diagnostically useful.
>
> One player is told to ask Dharash at Fargrim's house for help, yet the four available options don't lead there.
>
> The code currently contains several related judgments:
>
> - [Outmatched.helper](../../../../../src/presentation/outmatched.ts#L117) identifies someone known and affordable.
> - [AimAside.helping](../../../../../src/presentation/aim-aside.ts#L213) decides whether that helper is reachable or close enough to lead toward.
> - [Affordances](../../../../../src/presentation/affordances.ts#L450) independently determines whether a particular exit qualifies as a way toward help.
> - [AimContinuity.helped](../../../../../src/presentation/aim-continuity.ts#L400) tries to find a promoted action or candidate carrying that justification.
>
> The last function explicitly supports constructing the recommendation even when it cannot find a corresponding step.
>
> I haven't replayed s22 to establish the precise failing branch. But there is a structural explanation for how those systems can disagree.
>
> `AimStand.help` currently carries:
>
> ```ts
> { who: string; at: string }
> ```
>
> It doesn't carry the actual route or the next grounded action that justifies leading the player toward that person.
>
> I would make OR-8751's authoritative reading capable of returning something conceptually closer to:
>
> ```ts
> type Assistance = {
>   helper: EntityId
>   knownLocation: EntityId
>   reason: Obstruction
>   next:
>     | { kind: 'act'; act: GroundedAct }
>     | { kind: 'journey'; destination: EntityId }
>     | { kind: 'blocked'; reason: Obstruction }
> }
> ```
>
> This is illustrative, not a proposed new public API.
>
> The important change is that the engine establishes the actionable route once. The presenter chooses its emphasis, grouping and words. The session carries the action forward. The testing instruments can check directly whether the recommendation survived projection.
>
> This should also simplify Atlas validity.
>
> A semantic opportunity should retain the chain connecting:
>
> ```text
> World condition
>     → available approach
>     → legal grounded action
>     → projected row
>     → indicator
>     → committed consequence
> ```
>
> The current trust work has established many of those individual links. The remaining gains come from retaining the connection across them.
>
> ---
>
> # 8. How I would use the stolen writing to bring the language track back into focus
>
> I would keep the stolen writing as a distinct milestone, as DR-398 recommends.
>
> But I would make it a particularly demanding test of the architecture.
>
> Imagine the following:
>
> > The brothers lose a writing. A goblin takes it. Another purchases it. A witness lies about seeing the transaction. The player recovers it by bargaining. A magistrate subsequently questions the player's account.
>
> That story requires a small number of exceptionally valuable semantics.
>
> | Semantic capability | What the story exercises |
> |---|---|
> | Persistent identity | The writing remains the same object throughout |
> | Custody | Its current holder changes |
> | Causal history | The engine can distinguish theft, purchase, surrender and recovery |
> | Knowledge | Someone can believe a false account of the transaction |
> | Composition | An independently written situation can consume that history |
> | Alternative approaches | Bargaining, violence, stealth and payment reach related outcomes |
> | Deferred realization | The holder or location can change outside the active scene |
> | Persistence | A save and restore preserves these distinctions |
>
> The first compelling test is very small.
>
> **Write a second situation independently of the first, and have it ask how the writing came into the player's possession.**
>
> It should work across a save and restore. It should distinguish the truth of the transaction from the testimony of a witness.
>
> That directly advances [OR-11005](../../../../../doc/features/VI-platform/layers.feature#L1899) and [OR-2331](../../../../../doc/features/VI-platform/layers.feature#L470), and gives the story-shape work in OR-2220 a concrete reason to exist.
>
> It also offers a much better test of the Esquire idea than implementing a general-purpose database abstraction in isolation.
>
> Can Kyr express a consequential relationship once, preserve it through transformations, and allow a later and independently authored situation to use it?
>
> If so, I think you're starting to arrive at a distinctive language.
>
> ---
>
> # 9. My revised critical path
>
> I'd organize the next stretch around the following ten steps. The first three are immediate beta work and measurement. The subsequent steps extract architectural value from that work.
>
> | # | Initiative | Existing rows | Definition of success |
> |---:|---|---|---|
> | 1 | Recover the reliability margin | OR-9660, OR-9665 | Diagnose the iPad hang, establish retained-memory ownership and enforce a credible budget |
> | 2 | Complete actionable guidance | OR-11106, OR-8751 | Every recommended route has a valid next action or an intelligible obstruction, including s22 and s8 |
> | 3 | Make performance measurements representative | OR-8108, OR-7850, OR-10800 | Separate actual first input, background take-up, forced heap preparation and later realization costs |
> | 4 | Make consequences incremental | Existing semantic records and incremental machinery | Identical command lineage with fewer predicate evaluations and acceptable memory overhead |
> | 5 | Complete the authoritative crossing | OR-8750, OR-10785, OR-8471 | One crossing from grounded offer through receipt and restore, through both transports |
> | 6 | Generalize capabilities and means | OR-11100, OR-11101 | A new spell makes existing authored opportunities available without bespoke native handling |
> | 7 | Make composed situations semantically reliable | OR-11104, OR-11112 regression coverage | Six reusable bricks, nested composition and equivalent resolution predicates yielding equivalent guidance |
> | 8 | Decouple site construction from realization | OR-10800, OR-11006 | The first town can describe a dungeon whose deeper contents remain unrealized |
> | 9 | Prove durable narrative relationships | OR-11005, OR-2220, OR-2331 | The stolen writing passes through independent situations, with custody, history and testimony preserved |
> | 10 | Demonstrate platform independence at scale | OR-8714, OR-2801, OR-8471 | Another authored world exercises the same mechanisms with no product-specific engine changes |
>
> I would maintain the three existing streams, with these responsibilities:
>
> - **Game** gets fights, actionable guidance and the first-hour experience right.
> - **World** develops the reusable situations and supplies demanding examples of capability use, composition and persistent consequences.
> - **Instruments** improves incremental computation, authoritative commands and deferred construction against those examples.
>
> The most important scheduling decision is to let the language work continue alongside the beta work. Its proof cases can be deliberately small.
>
> ---
>
> # 10. Add a new kind of performance and maturity gate
>
> There's something I think the current instruments are missing.
>
> The existing quality gates tell you whether a particular walk has become slower. You also need to know **how the engine scales as the authored world grows**.
>
> I would introduce a small scaling suite.
>
> | Experiment | Hold constant | Increase | Desired behaviour |
> |---|---|---|---|
> | Distant world | Opening scene | Remote settlements and dungeons | First-playable time grows slowly |
> | Story library | Installed stories | Available story bricks | Local interaction cost remains stable |
> | Situation density | One changing situation | Independent installed situations | Command consequence work follows affected records |
> | NPC population | Local population | Distant inhabitants | Local action grounding remains stable |
> | Spell repertoire | One obstacle | Available capabilities and spells | Candidate selection follows relevant requirements |
> | Presentation | One changed fact | Unchanged opportunities | Recomputed readings follow actual dependencies |
> | Authoring | One new approach | Existing applicable obstacles | Native edits approach zero |
>
> Run the small, deterministic forms locally. Leave actual world-scale and browser measurements to CI.
>
> Track work counts beside wall time:
>
> - Files generated and bytes materialized before first input.
> - Entities installed before their first meaningful use.
> - Action schemas examined and grounded.
> - Semantic predicates evaluated per command.
> - Presenter readings recomputed after unrelated changes.
> - Retained heap per installation.
> - Native files edited to introduce an authored mechanic.
>
> Those are architectural performance indicators. A machine can get noisier or faster without changing the underlying amount of work.
>
> One measurement correction is particularly urgent. [WalkTimings](../../../../../scripts/quality/walk-timings.ts#L104) deliberately takes up some deferred placements for its heap accounting before the first command. Its [additional preparation](../../../../../scripts/quality/walk-timings.ts#L161) includes placements that normal play can leave until later. Keep that stress measurement, and separately measure the actual immediate-input path.
>
> Otherwise, a successful deferral can improve the player's experience while leaving the headline metric stubbornly unchanged.
>
> ---
>
> ## What I would postpone
>
> I would resist four temptations for now.
>
> - **A wholesale database rewrite.** The existing relational substrate has substantial unrealized potential. The incremental lineage experiment is evidence of that.
> - **An ECS conversion.** Specialized storage should follow a measured workload with a demonstrated representation problem.
> - **Further package extraction as an independent milestone.** The crossing and construction proofs should determine the boundaries.
> - **A large new story grammar.** First demonstrate that the existing situations, sockets, semantic records and durable consequences compose reliably.
>
> I would retain `kyr-world` as an architectural destination. The deferred site plan and the second structural placement consumer provide much better evidence for its eventual responsibilities.
>
> ## My overall judgment
>
> I think the project has made enough progress that patience alone is no longer the right strategy. There are opportunities to start collecting the returns now.
>
> If I were choosing just **three architectural investments** for the next substantial stretch, they would be:
>
> 1. **Reusable action and consequence semantics.** This unlocks spells, companions, planning, story composition, reliable guidance and incremental history.
> 2. **World construction with deferred realization.** This unlocks startup performance, larger worlds, independent world inspection and eventually constructive simulation.
> 3. **Authoritative participation with grounded actions carried through execution.** This unlocks simpler clients, a smaller presenter, trustworthy indicators and genuine platform separation.
>
> The end state I would aim for is quite ambitious.
>
> An author writes a new complication, spell, institution or physical mechanism. Existing places immediately acquire new possibilities. Existing characters can respond to them. The engine understands enough to offer them intelligibly. Their consequences survive into other stories. And the player pays little computational cost for the enormous amount of authored possibility that hasn't yet become relevant.
>
> **That combination of compositional expressivity and computational locality is where I think Kyrie could become exceptional.**
>
> ---
>
> *Review scope: I made no repository changes. I ran the current structural reports and isolated in-memory experiments against the compiler, operator grounding, skill reading, situation endings, world dependency tracking and command lineage. The experiments identify specific opportunities and limitations. Full-world performance, browser behaviour and the live failing journeys still require verification through the project's CI instruments.*
