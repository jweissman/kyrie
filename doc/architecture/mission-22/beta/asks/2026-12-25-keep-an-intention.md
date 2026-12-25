# The owner, 25 December 2026: a review, for the sequencing: an intention kept through a changing world

> Here's some arch feedback if it helps our sequencing --

With it, a review of the morning's registers and of the night's readings, as given:

> I'd make this the next maturity milestone: a player can form an intention, pursue it through a changing world, and understand the consequences of their actions. The engine should support that throughout, and the author should be able to express it economically.
>
> ## 1. Where we stand this morning
>
> I compared the current registers against the snapshot from our previous review.
>
> | Measure | Earlier | Now | Movement |
> |---|---:|---:|---|
> | Live defects | 505 | 502 | −3 |
> | P0/P1 defects in the supported slice | 5 | 15 | +10 |
> | Capabilities with representatives | 188 | 189 | +1 |
> | Capabilities without representatives | 134 | 133 | −1 |
> | Active blocker queue | | 2/10 | Underfilled |
> | Active platform queue | | 2/3 | |
>
> There was considerably more activity than the net numbers suggest. **35 defects left the live register and 32 entered it.** Four of the previous five release blockers closed. Fourteen new P1s arrived.
>
> That's encouraging evidence of throughput, alongside a concerning rate of discovery. Many of the new defects are substantial failures of ordinary play.
>
> [Explore the updated backlog and capability gaps](/tmp/kyrie-morning.btNSuzBB/kyrie-morning.html) — I've refreshed the interactive snapshot with filters for the new defects and the three groups of release blockers.
>
> There's also a distinction worth making about CI. The [latest main push](https://github.com/jweissman/kyrie/actions/runs/51793618040) passed all 15 jobs. The [earlier nightly](https://github.com/jweissman/kyrie/actions/runs/51752214824) failed seven underlying checks. Subsequent changes may have addressed some of those failures, but we don't have equivalent green evidence yet.
>
> ## 2. The most revealing result overnight
>
> The [guided-play census](https://github.com/jweissman/kyrie/actions/runs/51752214824/job/159987504198) is fascinating.
>
> | Across sixteen guided lives | Kept baseline | Overnight |
> |---|---:|---:|
> | Lives running out of leads | 6 | **0** |
> | Median proportion of moves without an aim | 24.5% | **7.5%** |
> | Moves with an aim but no lead | 28.5% | **24%** |
> | Median distinct sites encountered | 4.5 | **14.5** |
> | Median distinct foes encountered | 1.5 | **3** |
> | Moves crossing previously visited ground | 17.5% | **29%** |
>
> We're getting much better at keeping people moving and exposing them to the world. That's a genuine achievement.
>
> But consider how the instrument works.
>
> - [HonestPlayer](../../../../../test/support/honest-player.ts) takes the page's preferred action.
> - [Met](../../../../../scripts/census/met.ts#L45) records the activity, places revisited and guidance available.
> - [PursuitWalk](../../../../../test/support/pursuit-walk.ts#L14) records the currently followed aim and checks for a continuation. When there is no followed aim, its diagnostic simply returns.
>
> A player can therefore remain busy for a hundred moves while quietly abandoning the undertaking they originally cared about.
>
> The new [Wrayford burial test](../../../../../test/pursuit-walk.test.ts#L12) is a significant improvement. It independently checks that three people actually reach their graves through seven successive aims. It also establishes the initial commitment programmatically and tolerates one known interruption.
>
> **I'd generalize that test before doing another round of gold ranking.**
>
> The rise in repeat travel could mean wandering, or it could mean the game has finally started successfully sending people back with something worth bringing home. We need to distinguish those outcomes.
>
> ## 3. The architectural critical path
>
> I see three particularly important places where the code is now close to yielding a much larger payoff.
>
> ### A. Finish the semantics of intention
>
> The introduction of [Bearing](../../../../../packages/kyr-lang/src/bearing.ts#L12) is probably the most consequential recent language change. We now have a shared representation of the direction in which an action changes a fact and the direction in which a condition needs it to change.
>
> There are still three discontinuities.
>
> | Defect | Current implementation | Next change |
> |---|---|---|
> | OR-11288 | [ProcessNeeds](../../../../../src/process/process-needs.ts#L18) calls `Bearing.asked` without the module's query definitions | Expand queries with their arguments bound. Prove an inline condition and its named equivalent yield identical guidance. |
> | OR-11280 | [AimMet](../../../../../src/presentation/aim-met.ts#L12) infers completion from an aim disappearing alongside any milestone gain | Record the particular objective concluded by an act, and distinguish completion, lapse and abandonment. |
> | OR-11240 | An action can successfully narrate a retraction while leaving the fact in the world | Preserve bindings from `Requires` through effect application, or reject ambiguous bindings at validation. |
>
> I'd give OR-11240 immediate attention despite its P2 classification. An author can write a perfectly intelligible action which succeeds, describes its achievement and silently fails to perform it.
>
> The larger destination is a shared account of an action's relationship to an undertaking, available before execution as a prediction and afterwards as a verified result.
>
> That should progressively simplify the campaign, guidance, incident selection, feedback and presentation layers. It's also an expressivity improvement. Authors should be free to introduce named queries and reusable conditions without making their stories harder for the platform to understand.
>
> ### B. Make absence and knowledge trustworthy
>
> There's a remarkably instructive connection between two apparently unrelated problems.
>
> In [discovery.kyr](../../../../../data/rules/discovery.kyr#L114), searching explicitly promises that anything it fails to find isn't there. The negative result is selected when no registered rummaging answer exists.
>
> Meanwhile, [opening.scene](../../../../../data/openings/oubliette/opening.scene#L821) contains silver under a loose flag, obtainable when the race is dry and the rats have been dealt with.
>
> A [cold player](../../../../architecture/mission-22/beta/cold/results/2026-12-24-careful-reader-v3-9/judge.md) was told there was nothing hidden there, then subsequently found the silver.
>
> This is OR-11205. It's also the same underlying conceptual mistake we're trying to prevent in deferred world generation.
>
> **The system needs to understand the limits of its evidence.**
>
> - A search can establish that a particular method revealed nothing.
> - A complete search can establish that a particular class of objects is absent.
> - A deferred region can establish absence only if its commitments are sufficient to answer the question.
> - A rumour, a written notice and personal observation justify different statements.
>
> I would use OR-11205, OR-8009 and OR-11295 as three independent proofs of this principle, at the experience, knowledge and world layers respectively.
>
> There's no need for a grand new epistemic subsystem to begin.
>
> ### C. Collect the performance gains
>
> There is now a particularly good example of the architecture working as intended.
>
> [RegionWays](../../../../../src/world/compose/region-ways.ts#L31) answers distance questions on demand, retaining the result of a traversal for a requested destination.
>
> The [recorded OR-11294 results](../../../../features/VI-platform/startup.feature#L1061) are excellent.
>
> - Roughly 45,000–90,000 committed facts reduced to around 800.
> - Story placement on s0 reduced from 829 ms to 223 ms.
> - Identical placements, refusals and reasons across ten seeds.
>
> That is exactly the kind of improvement I was hoping the world architecture would enable.
>
> The earlier [overnight quality measurements](https://github.com/jweissman/kyrie/actions/runs/51752214824/job/159987504096) still show the distance remaining.
>
> | Measurement | Overnight | Goal |
> |---|---:|---:|
> | Fresh first frame | 4,728 ms | 1,000 ms |
> | Immediately requested first act answered | 6,077 ms | 1,500 ms |
> | Median ordinary turn | 95 ms | 30 ms |
>
> The placement improvement came after that run. We need to measure its end-to-end effect.
>
> I'd now pursue the following sequence.
>
> 1. **OR-11295 — establish correct deferred queries.** Use the tolled road. Test existence, absence, counts, inn prices and merchant restocking against the eagerly constructed country.
> 2. **OR-11174 — leave one dungeon level unwritten.** Retain its identity, entrances and commitments. Materialize it on demand. Verify the stair, vent, shortcut and resumed save all agree.
> 3. **OR-11296 — place stories before writing their text.** Eliminate the construction and subsequent rewriting of material whose inputs are already available in the region ledger.
> 4. **OR-7850 — measure the whole path again.** Include an immediate first press, first approach to deferred material, and retained heap.
>
> In particular, the earlier overnight run spent **1,197 ms taking up work deferred through the first frame**. Moving more work just beyond that frame risks producing a misleading improvement.
>
> The promising optimization is eliminating work until its result is genuinely needed.
>
> ## 4. How I'd organize the fifteen release blockers
>
> The active queue in [planning.json](../../../../architecture/mission-22/planning.json) hasn't caught up with the latest discoveries. Fourteen of the fifteen P1s are outside it.
>
> I'd organize the work into three groups.
>
> | Group | Rows | Acceptance |
> |---|---|---|
> | **Keep an intention** | 11106, 11204, 11209, 11210, 11211, 11311, 11312 | The player can find the next step, recover, travel, return and finish. |
> | **People and consequences** | 11200, 11201, 11205, 11207 | The game remains truthful about companions, discoveries and changes to the character. |
> | **Find and press** | 11202, 11203, 11206, 11208 | The available action, its cost and its answer are discoverable, readable and operable. |
>
> The first group is especially interesting. The original OR-11106 remains open, yet some of its most important manifestations are now coming directly from owner play. You're standing in your own loft, exhausted, and the game cannot show you how to sleep.
>
> That's a very good acceptance case for the architecture. The engine knows the character's condition, location, available resources and actions. It should be able to connect those facts.
>
> I'd fill the ten blocker slots immediately with OR-11106, 11280, 11240, 11311, 11312, 11209, 11210, 11205, 11200 and 11201. Keep all fifteen P1s in the release gate. Take the remaining presentation and navigation defects as slots clear.
>
> Add OR-11282 as the third platform row alongside performance and cold-play acceptance.
>
> ## 5. Getting the capabilities moving
>
> We're at **189 of 322 represented capabilities**, or 59%. Of the 133 remaining, 99 are in simulation.
>
> I agree with the direction in [DR-416 and DR-417](../../../../DECISIONS.md#L2153), with a particular emphasis on keeping three different kinds of progress visible.
>
> 1. **Recognizing existing functionality.** The six identified capabilities with existing proofs — knowledge provenance, a word given, repair, standing, containers and holdings — should receive their representatives. That would bring us to 195 without requiring six new implementations.
> 2. **Fixing defects that establish a first proof.** Five live defects already map to capabilities without representatives. These deserve particular attention.
> 3. **Creating genuinely new expressive opportunities.** These should be demonstrated through playable situations that require several systems to cooperate.
>
> The missing shrine bell is an unusually good choice for the third category.
>
> [The existing situation](../../../../../data/generation/town/bond.kyrt#L90) already has a discoverable object, economic value and alternative outcomes. Unfortunately, the mother's account directs the player toward a differently named room, and the clue doesn't establish an actionable aim.
>
> I'd develop it through the following playable sequence.
>
> - Hear the mother's account and acquire a lead.
> - Learn a second account that qualifies or contradicts it.
> - Search the physically correct stair.
> - Discover the bell and establish its provenance.
> - Sell it, return it or retain it.
> - Encounter a later consequence that depends on that decision and on who knows about it.
>
> This gives us an opportunity to improve knowledge, guidance, discovery, ownership, standing, consequences and authorability in one coherent piece of play.
>
> The most important authoring acceptance would be that **a second comparable situation can be written entirely in Kyr and scene material without another campaign or presenter special case.**
>
> ## 6. My recommended order of operations
>
> | Order | Work | Exit condition |
> |---|---|---|
> | 1 | Reconcile overnight failures against current main | Every failed lane reproduced, repaired or superseded by an equivalent green run. |
> | 2 | Fix action truth and completion | OR-11240 and OR-11280 have negative as well as positive proofs. |
> | 3 | Complete shared condition analysis | OR-11288 passes for named and inline conditions. |
> | 4 | Extend the pursuit instrumentation | OR-11282 and OR-11283 distinguish completion, loss, useful return and wandering. |
> | 5 | Repair everyday survival and travel | The loft, hunger, s8, s22 and three far errands work through ordinary player-facing actions. |
> | 6 | Repair companion continuity and search | A person or discovery never disappears from the experience without an intelligible reason. |
> | 7 | Clear presentation blockers | Creation and consequential answers work at both viewport sizes. |
> | 8 | Prove deferred world semantics | The toll and unwritten dungeon agree with eager construction, including after resume. |
> | 9 | Deliver the bell and its second authored analogue | New expressivity demonstrated through play, without product-specific engine additions. |
> | 10 | Repeat blind acceptance | Three consecutive passing reference-loop runs, accompanied by the performance and continuity readings. |
>
> Steps 8 and 9 can progress alongside the earlier work wherever their dependencies permit.
>
> ## Overall judgment
>
> I'm more optimistic about the foundations this morning.
>
> The world ledger is producing measurable savings. Bearing is starting to consolidate semantic reasoning. The pursuit test is beginning to express what a player actually cares about. Even the local small-suite improvement is substantial — the latest recorded local landing run's slowest shard took roughly 41 seconds, with some coverage moved to CI.
>
> The biggest risk now is that we mistake the existence of these mechanisms for their widespread adoption.
>
> I'd hold off on another major package extraction, broad language redesign or large expansion of the content catalogue. We have enough architectural machinery to demonstrate something considerably better than the current experience.
>
> **The next milestone should be successful, intelligible pursuit of a self-chosen undertaking, in a world that loads quickly and remembers what happened.**
>
> That gives the language, platform, performance, integrity and game-design tracks a common test of whether they're actually succeeding.

## The lead's reading

It read main as it stood in the morning. Of its fifteen release blockers, thirteen are closed on needs-1225b, which goes
on the next batch (OR-11201 to OR-11211 but OR-11200, OR-11204, OR-11311, OR-11312), and OR-11200 was found done; OR-11106 is what
is left, and the lead's. OR-11280, OR-11281 and OR-11313 are closed on the same branch.

- **Taken as the next milestone's words:** a player forms an intention, pursues it, and understands what came of it.
- **The pursuit walk first, the gold's ranking after.** The morning gave its own proof: the Lull's aim followed press by
  press was led past the inn it named, sat a week out at the stone, and was led home to the first town the hour the
  valley opened. The met census read the same life as busy and led.
- **OR-11240 is raised to P1** and mended next: an act that tells what it did not do is an act that lies.
- **OR-11288** follows it, by the query's body read with its arguments bound, and its proof is as the review asks: the
  aim written out and the aim by its query's name are led alike.
- **Three proofs of the limits of evidence,** one each for a search (OR-11205, closed on needs-1225b), what is known and how
  (OR-8009, on bell-1225), and what is not made yet (OR-11295). No new system for it.
- **The bell's acceptance grows by one line:** a second situation of its kind written in Kyr and scenes alone.
- **The start is read again whole** once the batch has landed: the first press at once, the first way to what was left
  unmade, and the heap kept (OR-7850).
- **Held, as it asks:** another package taken out, a broad change of the language, a large growth of the catalogue.

Not taken as said: main's nightly is read each morning and its reds mended on the batch, so that no lane is run again on
main alone to be green there; the ten blocker slots hold what is being worked on, and the thirteen that are done are not
put in them to be taken out.
