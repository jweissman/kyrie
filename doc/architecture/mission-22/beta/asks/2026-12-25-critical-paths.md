# The critical paths of the backlog and of the capabilities, and the iPad, 25 December

The owner's message, word for word, with the review it passed on (its links made to open from here):

> Kind of interesting discussion of critical paths in different areas of the game -- I do think we can probably mark the ipad issue resolved for now, although I'll try to check later as well. 
>
> ```
> I think we should treat these as **two connected programmes with different critical paths**. One is about consolidating an increasingly substantial product into something reliable and enjoyable. The other is about turning the breadth of the original vision into actual playable simulation.
>
> Having read the current registers, feature files, implementation and a selection of the underlying specs, I think the second programme is considerably more tractable than the numbers suggest.
>
> I've also put together an [interactive backlog explorer]( /tmp/kyrie-review.pZ5PjM8t/kyrie-backlog.html) covering all 505 defects and 134 unrepresented capabilities, with filters for the specific workstreams I'm proposing below.
>
> ## 1. Where we actually stand
>
> The current checkout has progressed beyond the last generated health report.
>
> | Measure | Current |
> |---|---:|
> | Live defects, by planning instrument | 505 |
> | Open defects | 477 |
> | Deferred defects | 28 |
> | P0 | 1 |
> | P1 | 4 |
> | P2 | 327 |
> | P3 | 173 |
> | Capabilities | 322 |
> | Capabilities with a representative | 188 |
> | Capabilities without a representative | 134 |
> | Live wanted scenarios, by planning view | 1,407 |
>
> There are some discrepancies in the instruments themselves. The buglist reports 496 live defects, while the planning instrument finds another nine explicitly tagged `@defect` in feature files. I also found 59 buglist capability labels that require the feature map's fallback classification.
>
> Those are worth reconciling. The figures below use the planning instrument's classification and the feature map's resolved capabilities.
>
> ### The distribution is particularly revealing
>
> | Aspect | Represented | Missing | Open defects |
> |---|---:|---:|---:|
> | Play | 32/39 | 7 | 167 |
> | World | 33/54 | 21 | 48 |
> | Simulation | 63/163 | **100** | 19 |
> | Experience | 24/25 | 1 | 146 |
> | Language | 9/14 | 5 | 28 |
> | Platform | 27/27 | 0 | 69 |
> | **Total** | **188/322** | **134** | **477** |
>
> **Play and Experience account for 66% of open defects. Simulation accounts for 75% of missing representatives.**
>
> That seems to describe our architectural position rather well. We've built a considerable apparatus for presenting and participating in a world, and its accumulated complexity needs consolidation. Meanwhile, many of the things we originally imagined the world being capable of remain unexplored.
>
> I'd resist spending another entire mission exclusively on either side.
>
> ## 2. We don't actually have 134 unstarted capabilities
>
> The distinction here matters enormously.
>
> I classified all 134 by the contents of their feature files and their mapped defects.
>
> | State | Count |
> |---|---:|
> | Wanted scenarios, no defects | 54 |
> | Wanted scenarios and defects | 3 |
> | Defects alone | 2 |
> | Neither a wanted scenario nor a defect | **75** |
>
> The last 75 are essentially headings in the design of the game. They have no executable definition of success yet.
>
> And some of these capabilities already have substantial implementation elsewhere.
>
> | Unrepresented capability | Existing evidence |
> |---|---|
> | `knowledge-provenance` | [heard-not-seen.test.ts](../../../../../test/small/heard-not-seen.test.ts) distinguishes hearing, witnessing and named speech. |
> | `word-given` | [word-given.test.ts](../../../../../test/small/word-given.test.ts) exercises delegated authority, expiry and breaking an agreement. |
> | `repair` | [town-standing.test.ts](../../../../../test/small/town-standing.test.ts#L66) exercises paying for repairs and the thatch subsequently being mended. |
> | `standing` | [town-standing.test.ts](../../../../../test/small/town-standing.test.ts#L161) exercises standing changing merchant prices. |
> | `containers` | [opened-box.test.ts](../../../../../test/small/opened-box.test.ts) exercises concealed contents, opening and retrieval. |
> | `holdings` | [house-grows.test.ts](../../../../../test/small/house-grows.test.ts) exercises a maintained holding, expansion, use, persistence and replay. |
>
> These are candidates for first representatives. Several have more ambitious outstanding requirements that would remain open.
>
> For example, `word-given` already has four meaningful behavioural tests, but one of them is filed under Platform's `layers` capability. The Simulation feature file is empty.
>
> This points to a broader problem with how we harvest the benefits of our architectural work. **We've been building platform demonstrations without consistently recognizing the simulation capabilities they deliver.**
>
> My first capability initiative would be a thorough reconciliation of this kind, followed by running each proposed proof independently.
>
> ## 3. The defect backlog has some very clear concentrations
>
> Resolving the capability assignments and putting deferred work aside gives us the following.
>
> | Capability | Open defects | P2 |
> |---|---:|---:|
> | Rows, lenses and frame | 53 | 40 |
> | Gold thread | 41 | 31 |
> | Fights | 39 | 26 |
> | Narration | 24 | 14 |
> | Kyr forms | 24 | 15 |
> | Testing | 17 | 14 |
> | Journeys | 15 | 11 |
> | Layers | 15 | 11 |
> | Wayfinding | 14 | 9 |
> | Engagements | 14 | 13 |
> | Adventures | 14 | 12 |
> | Atlas | 14 | 12 |
> | Incremental computation | 13 | 9 |
> | Paintings | 12 | 10 |
> | Startup | 12 | 7 |
>
> The first five alone account for **181 open defects**, over a third of the entire open backlog.
>
> But these are areas of concentration, not necessarily common causes. For instance, the fight bucket includes layout failures, stale intent, balance problems, creature selection, rules fidelity and encounter pacing.
>
> I'd reorganize the working programme around the contracts those defects violate.
>
> ---
>
> # Part I · Clearing the defect backlog
>
> ## 4. Critical path A — Make the register executable and trustworthy
>
> There is a surprisingly large piece of work here.
>
> Of the 505 defects, only **29** have explicit dependencies recorded in `register-kinds.json`. The strongest existing clusters are:
>
> | Blocker | Explicitly dependent defects |
> |---|---:|
> | OR-743 — Told from facts | 8 |
> | OR-741 — Knowledge boundary | 6 |
> | AX-05 — Screen computation | 4 |
> | OR-521 — Turn attribution | 4 |
> | AP-03 — Inferred facets | 2 |
> | OR-310 — Starting situation variety | 2 |
> | OR-442 — Asset metadata | 2 |
> | WM-06 — Shared metropolis | 1 |
>
> We therefore have quite poor information about which engineering investments would actually retire multiple defects.
>
> I would make the following the first Instruments batch.
>
> | Ticket | Work |
> |---|---|
> | **OR-9951** | Make feature proofs runnable independently. |
> | **OR-11281** | Correct the cold-play findings parser, then reread the existing reports. |
> | **OR-11009** | Ensure contact sheets actually detect a blank page. |
> | **OR-9564** | Make the census cover every walk it claims to cover. |
> | **OR-9571** | Remove unnecessary presentation from journey tests. |
> | **OR-8706** | Recover the fast, targeted development loop. |
>
> There are concrete implementation reasons to prioritize these.
>
> For example, [one-menu-census.test.ts](../../../../../test/one-menu-census.test.ts#L34) accumulates results in shared collections across several tests. A later assertion at [line 112](../../../../../test/one-menu-census.test.ts#L112) expects all of those earlier walks to have executed. But [FeatureRunner](../../../../../scripts/features/run.ts#L32) deliberately runs selected tests by name. That makes the individual capability proof unreliable.
>
> Similarly, [Played.run](../../../../../scripts/health/played.ts#L15) counts numbered lines before certain headings. A judge's recommendations can therefore inflate the number of perceived failures.
>
> These are relatively small changes with consequences across the programme.
>
> ### Then conduct a systematic revalidation
>
> For each existing defect, record:
>
> - The cheapest reproducible failure.
> - The current implementation responsible for it.
> - The shared contract it violates, where one exists.
> - The exact behaviour that will demonstrate closure.
>
> Some older rows describe implementations that have since changed considerably. OR-8714, for example, describes the browser interpreting pronouns to decide whether a grouped action can stand alone. [GlanceStage.flat](../../../../../web/reader/stage/glance.tsx#L444) now uses an engine-provided `Choice.alone`, although the browser still makes the flattening decision.
>
> That tells us how to narrow the remaining work and preserve the original acceptance criterion.
>
> I would avoid assuming any particular percentage of stale defects until we've done this exercise.
>
> ## 5. Critical path B — Restore the integrity of the next action
>
> **This is the highest-leverage product work in the repository right now.**
>
> The current release gate has five blockers.
>
> | Ticket | Problem | Immediate action |
> |---|---|---|
> | OR-9660 | iPad hang | Establish the failing boundary from the flight recorder and reproduce it at the cheapest reliable level. |
> | OR-9665 | iPad memory pressure | Reduce measured dominant retainers and establish a device-relevant budget. |
> | OR-11106 | Led lives run out of things to do | Reproduce each stranded state and provide a reachable recovery or continuation. |
> | OR-11125 | Gold repeatedly puts things into a casket and retrieves them | Require evidence that a proposed action advances the specific aim. |
> | OR-11198 | First-hour narration cannot consistently be followed by listening | Audit referents, introductions, motives and requests in chronological order. |
>
> The last two aren't currently in the active queue. I'd add them immediately.
>
> The gold defects warrant a deeper intervention than another round of individual ranking adjustments.
>
> ### The underlying semantic problem
>
> There are several slightly different definitions of progress in the engine.
>
> - [SituationOrder.serve](../../../../../packages/kyr-lang/src/situation-order.ts#L64) matches effects against facts read by incident resolutions.
> - [ProcessActs.advance](../../../../../src/process/process-acts.ts#L49) examines the changes an action brings and whether a matching fact currently holds.
> - [ProcessWaiting](../../../../../src/process/process-waiting.ts#L22) derives intermediate requirements from hidden objects, observations and other dependencies.
> - [AimContinuity](../../../../../src/presentation/aim-continuity.ts) determines the appropriate continuation among available choices.
> - [AimMet](../../../../../src/presentation/aim-met.ts#L10) infers completion from the disappearance of the objective and a milestone gain.
>
> These stages have different responsibilities, but we are missing a sufficiently strong common account of **how an action bears on a particular objective**.
>
> OR-11256 and OR-11280 are particularly revealing.
>
> - An action that undoes an incident can currently be classified as serving it.
> - An aim can be declared complete because an unrelated milestone awarded experience while the aim disappeared.
>
> I'd establish a common representation that distinguishes:
>
> | Relationship | Meaning |
> |---|---|
> | Satisfies | Establishes a condition needed by the objective |
> | Enables | Establishes a necessary intermediate condition |
> | Approaches | Moves toward a known means of satisfying it |
> | Recovers | Restores an ability required to continue |
> | Reverses | Removes previously established progress |
> | Completes | Actually concludes this objective |
> | Lapses | Removes the objective for another reason |
>
> The first five concern prospective behaviour, with conditional effects treated conservatively. The last two come from the committed result of the command.
>
> This should be compiled or derived from Kyr's existing semantics, with grounded witnesses at runtime.
>
> The initial cluster I'd work through is **OR-11125, OR-11256, OR-11280, OR-11106, OR-10869, OR-11036 and OR-11037**.
>
> The proof should include the casket, an incident with opposing actions, a lapsed objective beside an unrelated milestone, an injured company and a company needing another member.
>
> This is a small language improvement, a substantial architecture improvement and a direct improvement to the cold-play experience.
>
> ## 6. Critical path C — Make the menu an exact account of the available actions
>
> There are 53 open defects under rows alone, with further related defects in fights, travel and Atlas.
>
> I'd divide this into three successive contracts.
>
> ### 6.1 Every offered action can be executed
>
> Start with:
>
> - **OR-8843** — Cleave offered against a second rat and refused when pressed.
> - **OR-11053** — A road offered on the map and subsequently refused.
> - **OR-6195** — Pressing a travel row does nothing or executes its neighbour.
> - **OR-8173** — A disabled fight row gives no response.
>
> On a sampled engine frame, exercise each selectable action on an isolated copy of that state. Verify that the action executes, opens the expected engine question, or has an accurately represented restriction.
>
> We already have campaign and session copying, semantic command IDs and client parity infrastructure. This is a natural use of all three.
>
> ### 6.2 The engine owns exactly which four actions appear
>
> Finish OR-8714. The engine should settle grouping, promotion, ordering, paging and independent labels.
>
> Then address:
>
> - OR-11073 and OR-11074 — Injury and remedy affordances.
> - OR-10906 — Opportunity competing with danger or a way out.
> - OR-10847 — Town pages running to thirteen or more pages.
> - OR-2843 — Grave actions whose requirements aren't legible.
>
> The acceptance is that a client can render the provided choices without reconstructing their importance or meaning.
>
> ### 6.3 Every composed page fits its available space
>
> Collect the remaining geometric defects into reproducible layout cases.
>
> OR-10343–10345, OR-10907, OR-8019, OR-3301 and the older phone clipping defects are good starting material.
>
> Use a common matrix of:
>
> - Phone and desktop.
> - Normal and larger text.
> - Longest actual labels.
> - Conversation, fight, creation, store and ordinary scenes.
> - Keyboard, touch and pointer operation.
>
> A surprisingly large proportion of this work should be possible with captured engine frames. Generating a new country to verify the clipping of a fight label is an extraordinary expense.
>
> ## 7. Critical path D — Establish a coherent model of knowledge, evidence and telling
>
> This is where I would deliberately combine defect retirement with starting new capabilities.
>
> Several existing tickets are describing different failures of the same broader contract.
>
> | Ticket | Failure |
> |---|---|
> | OR-741 | Player knowledge insufficiently isolated from world truth |
> | OR-743 | Narration or paintings contradict established facts |
> | OR-8009 | A notice read is described as something witnessed |
> | OR-7994 | A person gives generic replies concerning their own crisis |
> | OR-10581 | A relationship change appears before the company learns about it |
> | OR-11198 | Narration refers to people or events that have never been introduced |
> | OR-2331 | A richer epistemic model is wanted |
>
> There is already a good deal of infrastructure here.
>
> [CompanyKnowledge](../../../../../src/presentation/company-knowledge.ts) distinguishes several sources of knowledge. [TopicGrounds](../../../../../src/ui/topic-grounds.ts) examines the positive conditions that support a conversation. But [BondsShown](../../../../../src/presentation/bonds-shown.ts#L23), for example, reads the current standing and constructs its display from it.
>
> I would establish three distinct questions:
>
> 1. What is true in the world?
> 2. What does a particular person have grounds to believe?
> 3. What has already been established for the player in this conversation or narration?
>
> The third is crucial for OR-11198. Something can be true, known by the character and still bewildering to the person reading the game.
>
> ### The proving story
>
> I'd use a single small episode about the shrine's missing bell.
>
> - A notice establishes that the bell is gone.
> - A witness claims to have seen somebody carrying it.
> - The merchant has a different account.
> - An examination of the bell revises the company's understanding.
> - The player returns it, sells it or conceals it.
> - The keeper's attitude changes.
> - The player discovers that change through a later interaction.
>
> This creates natural first representatives for:
>
> - `knowledge-provenance`
> - `topics-from-awareness`
> - `revised-understanding`
> - `witnesses`
> - `lasting-bonds`
> - `standing`
> - `social-consequence`
>
> Each would have its own behavioural assertion. Several already have relevant implementation.
>
> This is probably my favourite next substantial Simulation initiative. It makes the game more intelligible and more interesting at the same time.
>
> ## 8. Critical path E — Settle combat before multiplying combat
>
> The fights and engagements capabilities contain 53 open defects between them.
>
> I'd work through five layers in order.
>
> | Layer | Representative tickets | Acceptance |
> |---|---|---|
> | Mechanical fidelity | OR-9341, OR-11023, OR-4661 | Resources, abilities and protections obey their rules. |
> | Encounter identity | OR-6208, OR-11035 | Participants and distinct bands remain identifiable through engagement and withdrawal. |
> | Choice integrity | OR-8843, OR-8173 | Every offered combat decision behaves as represented. |
> | Forecast fidelity | OR-10317, OR-410 | Predictions are calibrated against outcomes, including rare catastrophic outcomes. |
> | Difficulty and economy | OR-4510, OR-4660, OR-11034, OR-2170 | Encounters have meaningful costs and five expeditions produce sustainable progression. |
>
> The order matters. Tuning a monster against an incorrect resource cycle or a misleading forecast creates additional balancing debt.
>
> For the new capabilities, I'd start with `threat-perception`, `manoeuvres`, `party-tactics`, `weapon-kinds` and `size-in-combat`.
>
> A particularly useful proving encounter would be an intelligent group defending a constrained passage. Let different party compositions solve it through formation, distraction, terrain, retreat, negotiation or direct violence.
>
> That would give us a much richer understanding of combat maturity than another hundred permutations of damage output.
>
> ## 9. Critical path F — Recover the adventure corpus through actual play
>
> All **28 deferred defects** are classified under adventures. Twenty-six belong to the large group of stories that a curious company entered but could not finish.
>
> I think DR-344 and DR-396 have the right direction here.
>
> We now have [Bricks](../../../../../src/campaign/bricks.ts), a [working socket example](../../../../../test/small/bricks.test.ts), and evidence of the false-tokens situation being reached in generated play. The underlying mechanism is beginning to exist.
>
> The next question is whether it improves the product.
>
> I'd take three stories that represent different failure modes.
>
> | Adventure | Existing problem |
> |---|---|
> | The Lull | OR-10842, OR-11059, OR-7249 — the player enters and loses direction. |
> | Wrayford | OR-10841, OR-7244 — the objective leads to a barrier without establishing the means through it. |
> | Tallow Deep | OR-10840, OR-7232 — the guidance cycles between places. |
>
> For each:
>
> 1. Identify the dramatic decision worth preserving.
> 2. Establish a route through the existing material.
> 3. Isolate a small playable situation with a consequence somebody later reads.
> 4. Express the situation through the new scene and socket machinery.
> 5. Place it in multiple countries.
> 6. Demonstrate distinct endings through ordinary led play.
> 7. Revisit the original defects and close them only where their acceptance holds.
>
> That last step matters. Extracting an excellent reusable episode doesn't establish that the original adventure can be finished.
>
> This is a route toward completing OR-11104, advancing OR-9211 and opening up `story-structure`, `many-causes`, `divergent-histories` and `stories-feed-stories`.
>
> ---
>
> # Part II · Getting the unrepresented capabilities moving
>
> ## 10. Organize the remaining capabilities around playable situations
>
> I'd stop treating the 100 missing Simulation capabilities as an enormous list of individual systems to implement.
>
> Many are different aspects of the same lived situation.
>
> Here is how I would approach the next several substantial pieces of creative work.
>
> ### Wave 1 — The missing bell
>
> **Knowledge, trust and social consequence**
>
> The example above. Use an existing reference-game situation and give it more human depth.
>
> The player can be mistaken, discover something, make a promise, conceal something and encounter a changed relationship later.
>
> Primary leverage comes from OR-2331, OR-741 and OR-743.
>
> ### Wave 2 — The locked workshop
>
> **Things, tools, skill and physical causality**
>
> There is already a very useful cluster waiting here.
>
> - **OR-8132** — Nested containment.
> - **OR-11193** — Correctly determine the difference made by an individual missing skill.
> - **OR-1117** — A crowbar requirement should recognize the appropriate kind of tool.
> - **OR-11121–11124** — Spells and the obstacles they can answer.
> - **OR-10600** — Components of compound things.
> - **OR-2330** — Transforming things through making and unmaking.
>
> [SkillReading](../../../../../src/presentation/skill-reading.ts#L69) currently discovers candidates by granting all missing skills and then testing the candidates against individual skills. That loses actions that require one capability and explicitly exclude another. The language is already capable of expressing something the presentation's analysis cannot faithfully represent.
>
> Meanwhile [belongings.kyr](../../../../../data/rules/belongings.kyr#L133) requires a container to be directly at the location for retrieval.
>
> Build a workshop containing a locked cabinet, a damaged mechanism, a concealed document and several tools. Let the player pick, force, magically open, dismantle or repair it, with genuinely different consequences.
>
> That creates meaningful opportunities to prove:
>
> `containers` · `tools-matter` · `mechanism-parts` · `physical-mechanisms` · `mechanism-acts` · `repair` · `making-unmaking` · `capability-sources` · `workshops`
>
> This is also excellent pressure on the world database. Containment, ownership, reachability, state, capability and transformation all become ordinary questions about the same objects.
>
> ### Wave 3 — A house of one's own
>
> **Holdings, persistent commitments and institutions**
>
> This has an unusually good starting point in [house-grows.test.ts](../../../../../test/small/house-grows.test.ts).
>
> The planner can already decide where a new room goes. The room is created through an ordinary action, enters the world, changes subsequent construction possibilities and survives persistence.
>
> I'd take that proof seriously and turn it into a small piece of the reference game.
>
> The company acquires a building. Someone keeps it. The building can be repaired or expanded. It supports a livelihood, consumes resources and changes the homecoming after an expedition.
>
> The relevant register includes:
>
> - **OR-8622** — The company and its holding.
> - **OR-8647** — Structural containment.
> - **OR-8648** — Recurring commitments.
> - **OR-10602** — Collective participation.
>
> I'd keep the larger safe-house and company design as the direction. A single humble property with one keeper and one productive activity would be an appropriate first proof.
>
> It could open:
>
> `holdings` · `belonging` · `livelihoods` · `production` · `worker-needs` · `shared-practice` · `delegation` · `company-work` · `group-standing`
>
> This is also the first capability initiative here that could materially improve the motivation to undertake a **fifth expedition**.
>
> ### Wave 4 — The interrupted supply road
>
> **Economy, time, geography and autonomous evolution**
>
> A bridge fails or a road is occupied. An inn loses deliveries. A trader changes route. Prices rise. Workers go unpaid. The company can repair the bridge, find another route, supply the settlement itself or negotiate with the occupiers.
>
> A good part of the foundation already exists in [CountryLines.economy](../../../../../src/world/country-lines.ts#L78), the [toll-road kit](../../../../../data/kits/toll-road/kit.json) and [settlement trade rules](../../../../../data/generation/town/settlement.kyrt#L51).
>
> Candidate capabilities include:
>
> `transport` · `supply-breaks` · `quantities` · `price-knowledge` · `contracts` · `independent-interests` · `distance-fidelity` · `events-transform`
>
> This is where I'd press the deferred-world architecture discussed previously. The occupying band's effects on trade must exist even if nobody has yet realized the individual soldiers' bodies.
>
> ### Wave 5 — The living expedition site
>
> **Ecology, history and exploration**
>
> Take one existing dungeon beyond its current visit-and-clear structure.
>
> - Wounded creatures retreat.
> - Another population moves into a vacated chamber.
> - A passage becomes accessible through physical means.
> - An artifact connects to its makers' history.
> - Knowledge gained on one expedition changes what can be attempted on the next.
>
> That gives us a path into:
>
> `populations` · `food-chains` · `wounded-beasts` · `specimens` · `site-history` · `passage-means` · `deeper-entrances` · `history-evidence` · `artifact-lives`
>
> I'd put this after the first four because it can benefit from nearly all of them.
>
> ---
>
> # Part III · How to actually burn down the numbers
>
> ## 11. Establish a measurable throughput objective
>
> The raw backlog is large enough that occasional opportunistic fixes won't clear it.
>
> Assuming a stable classification, the arithmetic looks like this:
>
> | Net defects retired per week | Time to retire 477 open defects |
> |---:|---:|
> | 10 | 48 weeks |
> | 20 | 24 weeks |
> | 30 | 16 weeks |
> | 40 | 12 weeks |
>
> Net means proved closures minus newly discovered and reopened defects. Moving something to a different category doesn't count as a fix.
>
> I'd initially aim for **20 net defects retired per week and four genuinely new capability representatives**. That's a proposed planning target. We need a clean fortnight of measurements to determine whether it's realistic.
>
> I'd also keep separate counts for:
>
> - Previously implemented capabilities recognized by an existing proof.
> - Newly implemented and proved capabilities.
> - Capabilities available in ordinary generated play.
> - Capabilities actually encountered by led or cold players.
>
> That last distinction is important. We already have evidence of features existing in the engine that players almost never encounter.
>
> ### A weekly review should answer six questions
>
> | Measure | Why |
> |---|---|
> | P0/P1 outstanding | Release safety |
> | Net P2 and P3 retirement | Whether the backlog is actually shrinking |
> | Defect recurrence by contract | Whether architectural fixes are holding |
> | New Simulation representatives | Whether creative headroom is expanding |
> | New capabilities encountered in play | Whether expansion reaches the product |
> | Targeted test and complete gate time | Whether further development is getting cheaper |
>
> I'd make the cost of adding a representative part of the design. A new capability should generally be provable with a small fragment, with a shared integration journey establishing that it works in the reference game.
>
> Otherwise the capability programme itself will overwhelm our test infrastructure.
>
> ## 12. The active queue I'd recommend today
>
> Keeping the existing limit of ten blockers and three platform items, I'd suggest the following as a working order.
>
> | Order | Ticket | Purpose |
> |---:|---|---|
> | 1 | OR-9660 | Resolve the iPad hang |
> | 2 | OR-9665 | Establish and reduce device memory exposure |
> | 3 | OR-11125 | Eliminate false progress through container manipulation |
> | 4 | OR-11106 | Restore meaningful continuation on stranded lives |
> | 5 | OR-11198 | Make the first hour intelligible through its telling |
> | 6 | OR-11256 | Distinguish progress from reversal in incident analysis |
> | 7 | OR-11280 | Record the actual objective concluded by an act |
> | 8 | OR-8714 | Complete engine ownership of promoted choices |
> | 9 | OR-8009 | Establish the first knowledge-provenance proof against a known failure |
> | 10 | OR-11193 | Correct the analysis of missing capabilities |
>
> And for the three platform slots:
>
> | Ticket | Purpose |
> |---|---|
> | OR-8706 | Restore the development loop and inexpensive proofs |
> | OR-7850 | Continue measured startup improvement |
> | OR-9867 | Retain independent cold-play acceptance as the product criterion |
>
> The register and measurement corrections should be the first bounded Instruments batch within this programme. As those blockers close, I'd bring in OR-9951, OR-11009, OR-11281 and the first situation-based Simulation work according to the available slots.
>
> I'm proposing this ordering without changing the actual register or queue.
>
> ## 13. The larger direction
>
> I think we've been thinking of maturity as something we need to complete before creative expansion can begin. The evidence here suggests we can be more selective.
>
> There are three kinds of work I would prioritize particularly highly:
>
> 1. **A defect whose correction strengthens a general semantic contract.** The gold thread, objective completion and knowledge provenance are excellent examples.
> 2. **A capability whose first representative makes an existing situation more interesting.** The shrine, workshop and holding all offer this.
> 3. **A performance investment that makes the other two cheaper to develop and run.** Cheap worlds, reusable definitions, incremental readings and demand-driven realization belong here.
>
> The most encouraging finding is that the missing capabilities aren't separated from the defect backlog by a massive architectural gulf. We can already see working examples of promises, repair, knowledge, social standing, construction and containment.
>
> What we're missing is a disciplined process for taking those isolated achievements, making them general enough to reuse, and bringing them into the same lives.
>
> **I'd make the next substantial milestone a reference game in which a person can give you their word, you can discover that a story you've been told is wrong, you can solve a physical problem in several materially different ways, and you can come home to something that has changed because of your previous expedition.**
>
> That's a compelling product milestone, and it would exercise a surprisingly large fraction of the maturity programme.
> ```

What it became: DR-416. The iPad's two rows (OR-9660, OR-9665) closed on the owner's word, their remainder OR-11314; the active queue taken from the review's (OR-11125, OR-11198, OR-11256 and OR-11280 beside OR-11106).
