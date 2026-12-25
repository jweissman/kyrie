# Computation and play gathered round what matters now: a review the owner passed on, 24 December

The owner's words, word for word: "Some more arch thoughts overall if it's helpful for sequencing at all --"

The review, word for word (its links made to open from here):

**We have built an architecture capable of representing a great many things, but we haven't sufficiently organized computation and play around the things that matter at a particular moment.**

- For performance, we construct and consider too much of the world.
- For expressivity, authors must specify too much of the machinery behind their intentions.
- For play, we expose too many individually reasonable possibilities without creating a sufficiently compelling sequence of developments.

There are some fairly concrete ways forward here.

# 1. Taking stock

I've reviewed the latest health readings, performance instruments, generation code, presentation code, recent cold-play judgments and the newer authored situations.

My assessment is roughly this.

| Track | Where we are | What would constitute a breakthrough |
|---|---|---|
| Startup performance | Prepared starts are excellent, fresh creation remains expensive | Construct only the immediately necessary world |
| Runtime performance | Incremental machinery is working, but substantial repeated computation remains | Cost proportional to relevant change |
| Language | Powerful underlying semantics, considerable authoring friction | Authors can introduce reusable fictional mechanisms |
| Generation | Sophisticated generators with considerable bespoke implementation | Constructive plans become authorable and composable |
| Trust | Stronger mechanical contracts, lingering semantic inconsistencies | Every important claim originates in authoritative evidence |
| Cold play | Repeated failures, some promising moments, weak sustained momentum | Players form intentions and see them through into further intentions |
| Creative variety | Very large supply of material | More consequential combinations encountered in ordinary play |

There are also several indications that our measurements are obscuring the picture somewhat.

---

# 2. Performance — how do we actually get there?

## 2.1 The current gap

The latest [nightly health readings](../../../../../doc/architecture/health.md#L54) give us the following.

| Measure | Current | Goal | Improvement needed |
|---|---:|---:|---:|
| Headless first frame | 4,120 ms | 1,000 ms | 4.1× |
| First act answered | 4,240 ms | 1,500 ms | 2.8× |
| First act pressed immediately | 6,060 ms* | 1,500 ms | 4.0×* |
| Headless decision | 21 ms | 15 ms | 1.4× |
| Ordinary turn | 83 ms | 30 ms | 2.8× |
| Journey leg | 19.9 ms | 5 ms | 4.0× |
| Chromium ordinary action, p95 | 214–268 ms | 300 ms | Met |
| Prepared browser first frame | 120–123 ms | 1,500 ms | Met |
| Fresh browser first frame | 5,998–9,453 ms | 1,500 ms | 4–6.3× |

The immediate-press measurement has a known instrumentation problem, discussed below.

The particularly encouraging result is that **we already know how to deliver a world almost instantly**. The prepared browser path demonstrates that.

The fresh-world problem is substantially a construction problem.

The ordinary-turn problem is substantially an incremental evaluation problem.

The journey problem is substantially a simulation locality problem.

I would pursue those as distinct engineering projects.

## 2.2 First, correct the instruments

There are two existing tickets that I would expedite immediately.

### OR-11187 — stop charging the first press for the future

In [WalkTimings.walked](../../../../../scripts/quality/walk-timings.ts#L94), we currently do this between the first frame and the first action.

```ts
await journey.session.soon();
await this.past(journey.session);
EngineTakeUp.read(journey.session);
```

`past()` explicitly takes up placements whose due dates may be several game days away. It does so to make heap measurements comparable.

That is legitimate for its memory experiment, but it contaminates the immediate-press timing.

The browser's actual [EngineTakeUp.soon](../../../../../web/engine/engine-take-up.ts#L116) has a different workload.

I'd separate the heap experiment and the latency experiment completely. The latter should reproduce the actual browser lifecycle, including any work the first press genuinely waits for.

### OR-8108 — an empty benchmark must never pass

The hosted journey measurement in [WalkTimings.hosted](../../../../../scripts/quality/walk-timings.ts#L282) can finish without taking any legs. The quantile helper returns zero for an empty sample.

A measurement of zero journeys needs to be recorded as unavailable, and the instrument should have a deterministic fixture that exercises a real journey.

I'd also retain separate measurements for:

- Prepared world, immediate press.
- Prepared world, reading before pressing.
- Arbitrary new seed, immediate press.
- Returning to a locally stored world.
- The actual current default road opening.

The existing golden walk deliberately exercises a particular historical opening and earned capabilities. It's valuable as a stable comparison. The new default experience deserves its own measurement alongside it.

These corrections might make some numbers look better and others worse. Either outcome is useful.

---

## 2.3 The largest opportunity — stop materializing the dungeon to describe it

I strongly support the direction of DR-403 and OR-11186, having now looked more closely at the current generation path.

There is an extraordinary example of the problem in [RegionUndertown](../../../../../src/world/region-undertown.ts#L218).

The system constructs the deep site, writes its Kyr, then passes the written declarations to other subsystems to determine things the town needs to know.

[TownTally.bands](../../../../../src/world/town-tally.ts#L50) does this.

```ts
for (const line of deep.join('\n').split('\n')) {
  const m = /^\s*Person (\S+) "([^"]+)" at (\S+) \{/.exec(line);
  // ...
}
```

It reads rank, species, population and placement back out of the generated language.

[WoodsCounsel.depths](../../../../../src/world/deep/woods-counsel.ts#L35) similarly reconstructs the dungeon's levels, rooms and inhabitants from written declarations.

Meanwhile, considerably earlier, we have:

- [DeepLayout](../../../../../src/world/deep/deep-layout.ts), with rooms, levels and connections.
- [DeepPacing.plan](../../../../../src/world/deep/deep-pacing.ts#L53), with the planned content.
- [DeepSites.written](../../../../../src/world/deep/deep-sites.ts#L54), which elaborates those into declarations, additional inhabitants, mechanisms, histories and developments.

The structured representation disappears prematurely.

The consequence is that the town's knowledge of its dungeon depends on having written the whole dungeon.

That is simultaneously a performance problem, a language problem and a creative limitation.

### The implementation path

I would make the dungeon a persistent constructive plan with several independently usable levels of detail.

| Representation | Contents | When needed |
|---|---|---|
| Site identity | Name, history, purpose, entrances, principal prize | World creation |
| Site plan | Levels, connections, major occupants, landmarks, gates, commitments | Town creation and strategic reasoning |
| Level plan | Rooms, encounters, mechanisms, treasure allocation | Before the level can affect play |
| Realized level | Installed entities, facts, actors, operational rules and observations | When approached or otherwise required |
| Changes | Deaths, removals, openings, claims, damage, developments | Throughout simulation |

Make the board, priest, merchant and rival parties consume the plan.

Keep the eager implementation as an oracle during migration.

Preserve the keyed draws and compare the resulting jobs and advice across the existing ten-seed acceptance. Then extend the comparison to world facts, encounters, actions and consequences after realization.

The important dividend arrives when we can actually **omit the realization of irrelevant levels**.

I would require a follow-on ticket to OR-11186 explicitly achieving that. The plan itself is an enabling improvement. Its existence alone guarantees no startup gain.

### A subtle but important constraint

A deferred dungeon cannot be a dungeon that conceptually doesn't exist.

Suppose a rival party has already taken the prize. The player questioning the innkeeper, a generated rumour, or a rival returning to town may need to reflect that development before the player visits the dungeon.

The plan therefore needs stable identities and commitments that:

- Can be referenced from outside.
- Have an explicit realization dependency.
- Can record externally relevant developments.
- Materialize consistently with those developments.

Where an operation requires details the plan cannot answer, the engine realizes the necessary fragment.

This is a very good proving ground for the world database idea. It would exercise the hardest aspects of deferred generation in a bounded, useful context.

## 2.4 The dungeon alone won't solve startup

The evidence under [OR-10800](../../../../../doc/features/VI-platform/startup.feature#L617) is instructive.

An earlier V8 profile found approximately:

| Work | CPU time |
|---|---:|
| Writing the country | 2.0 s |
| Composing and checking modules | 1.0 s |
| Parsing files | 0.65 s |
| Garbage collection | 0.58 s |
| First frame | 0.49 s |
| Beginning the world | 0.48 s |

These were historical measurements on a particular machine. They aren't an additive decomposition of today's nightly.

The important finding is that no individual application function dominated.

I would pursue three additional structural cuts.

### A. Compile the world's reusable machinery once

The current [StartSnapshots](../../../../../src/session/start-snapshots.ts#L21) are keyed to an exact request. That delivers impressive speed when the request is available.

The next level of reuse should be below the exact finished session.

Separate:

1. Installed setting, rules and vocabulary.
2. Seed-dependent geographical and social construction.
3. Origin and company-dependent installations.
4. The immediately playable local world.
5. The mutable history of this particular life.

The first layer should be reusable across virtually every life under the same content version. The second should support different characters and origins in the same country. Neither should require full duplication because a player changed a calling or name.

The existing country cache and separation of the company's writing provide a starting point. I'd advance OR-10800 by measuring how much work remains dependent on the party unnecessarily.

### B. Make installation incremental in bulk

The [OR-9363 evidence](../../../../../doc/features/VI-platform/startup.feature#L676) identified a particularly important failure mode. Deferring work improved first-frame time while making an immediate first action slower.

There have been improvements since, but the lesson remains.

We should install a batch of related fragments through one coherent update of:

- Module indices.
- Entity and relation membership.
- Join ordering.
- Creature projections.
- Validation of changed interfaces.
- Initial settling.

Preserve the semantics of ordered installation and rule firing. Use the eager path as the comparator.

Track the number of times each expensive operation happens per batch. A batch of twenty modules must not entail twenty reconstructions of a large shared index.

### C. Reduce the amount of installed world per active life

I would make this an explicit economic property of the architecture.

> Increasing the number of distant adventures, unvisited settlements or unreachable dungeon levels should have a tightly bounded effect on startup and ordinary turns.

Run scale experiments with otherwise equivalent scenarios.

| Experiment | 1× | 10× | 100× |
|---|---|---|---|
| Unvisited locations | Baseline | Compare | Compare |
| Inactive situations | Baseline | Compare | Compare |
| Distant NPCs | Baseline | Compare | Compare |
| Reserved encounters | Baseline | Compare | Compare |

Measure startup, heap, active rule count, legal-action work and ordinary-turn times.

Some growth in a compact index or plan is reasonable. Growth in the per-turn cost of talking to the same innkeeper is a much more serious problem.

This is the experiment I'd want before considering a storage rewrite or native implementation.

---

# 3. Runtime performance — finish the incremental architecture

There is already some excellent evidence that the approach works.

One finding in [OR-10286](../../../../../doc/features/VI-platform/incremental.feature#L1223) deserves particular attention.

A single rule, `temper_yields`, consumed 568 of 645 milliseconds spent solving world rules in one instrumented walk. Changing its query to begin with the company's circumstances reduced the facts it examined from 133,329 to 1,182.

That's an enormous improvement in the actual amount of work.

The reported measurements also honestly distinguish its substantial improvement to journey legs from the uncertain improvement to ordinary decisions.

I'd generalize that lesson.

## 3.1 Give the relational engine a cost-aware query planner

Right now, writing a logically equivalent condition in a different order can have very different computational consequences.

Kyr already knows quite a lot about query modes and binding.

I would extend that analysis to estimate:

- Bound versus unbound arguments.
- Available indices.
- Approximate relation cardinality.
- Estimated intermediate result sizes.
- Whether a query is local to the actor or place.
- Which predicates can safely be reordered.

A query like this, expressed conceptually,

```text
Find a band
    which is outmatched
    which is bargaining
    which is here with the company
```

should normally begin with the small set of parties present with the company.

The author should be free to express the condition in the most intelligible order.

Start with positive, deterministic conjunctions whose result semantics are well understood. Preserve binding scope, negation, deterministic ordering and any observable selection semantics.

This is a case where the formal language work directly enables runtime performance.

## 3.2 Give each expensive interpretation an explicit dependency boundary

The current [Glance.of](../../../../../src/presentation/glance.ts#L44) remains instructive.

It combines arrival, recollection, attention, the current situation, opportunities, aims, helping, promotion, continuation, fallback, presentation and other decisions.

We've extracted many components, but a large composite interpretation is still assembled surprisingly often.

I would target five independently reusable computations.

| Computation | Principal dependencies |
|---|---|
| Local opportunities | Place, participants, capabilities, reachable actions |
| Situation progress | Active process facts and incident outcomes |
| Route and obstruction | Relevant topology, knowledge, gates and possessions |
| Immediate attention | Event, threat, perception and changed circumstances |
| Page composition | Available opportunities, current question and presentation context |

We have important foundations already in `WorldReads`, `CampaignReading`, `AimStand`, and the projection oracles.

The next step is to make the pieces reusable **between actions**, wherever their actual dependencies agree.

OR-10281 and OR-10285 are well targeted. But their own measurements indicate that a few isolated improvements to `Glance` won't get an 83 ms turn under 30 ms.

I'd use the following as a proposed engineering allocation for an ordinary headless turn.

| Work | Budget |
|---|---:|
| Command and transaction machinery | 2 ms |
| World effects and reactive rules | 5 ms |
| Participants, projections and legality | 7 ms |
| Perception and situation interpretation | 5 ms |
| Guidance and opportunity selection | 5 ms |
| Narration and frame composition | 4 ms |
| Remaining overhead | 2 ms |
| **Total** | **30 ms** |

These are proposed budgets, not measurements of the present implementation. Their purpose is to make it impossible for several individually acceptable subsystems to consume the same budget.

## 3.3 Make an uneventful journey leg fundamentally cheap

[Travel.step](../../../../../src/session/travel.ts#L89) already grounds only the relevant movement schemas. [ArrivalAttention](../../../../../src/presentation/arrival-attention.ts#L45) has an indexed route to determining whether something requires the player's attention.

We shouldn't spend time rediscovering those improvements.

The remaining opportunity is the cost of advancing the world.

A leg should pay for:

- Moving the party.
- Its immediate resource consequences.
- Scheduled events now due.
- Rules whose actual inputs changed.
- A determination that the player must or need not intervene.

The [current journey profile](../../../../../doc/features/VI-platform/incremental.feature#L1380) reports roughly 299 rule inquiries per leg in the profiled workload.

I'd instrument the reason each one is asked.

Distinguish genuine changes, conservative invalidations, broad relation invalidations, clock wakeups and repeated evaluation of unchanged bindings.

In particular, a clock changing should not force every NPC to reconsider every possible intention.

The long-term solution is a combination of keyed dependencies, due-time scheduling and retaining stable commitments until something relevant happens.

That same solution makes a substantially larger simulated society feasible.

---

# 4. Creative headroom — what would actually unlock it?

I think we have been underestimating the difference between **the number of things we can author** and **the number of interesting situations those things can produce together**.

The latest [health assessment](../../../../../doc/architecture/health.md#L9) captures this surprisingly well.

- Seven of seven language gates met.
- Five of twenty expressivity probes ready.
- Ten further probes waiting on one requirement each.

That is an extraordinary discrepancy.

It tells me our language gates mostly establish capabilities that exist in isolation. The expressive work lies in composition.

## 4.1 I would invest in four creative primitives

### A. Transformation

Things should be capable of becoming other things.

- A tree becomes logs.
- A slain beast becomes meat, hide and bone.
- A shattered relic becomes identifiable fragments.
- A written accusation becomes evidence.
- A settlement's informal market becomes an institution.
- A person temporarily assumes another form.

Some of these transformations preserve identity. Some create new identities and retain provenance. Some alter several participants at once.

The immediate proving cases are the existing OR-2330, OR-10600 and related item-state work.

I'd begin with an item becoming generated pieces, preserving the relationship between the pieces and the source.

That one mechanism would support crafting, investigation, destruction, repair, harvesting and a great deal of more unusual fiction.

### B. Relational participation

Two or more entities should be able to participate in a process together in a first-class way.

- Two people carry a wounded companion.
- One distracts a guard while another enters.
- A character holds the rope while the player descends.
- A group maintains a barricade.
- A witness and an accuser confront someone together.
- Several parties compete to reach a place.

OR-10602 is especially attractive here.

Current party participation is often reducible to individual capabilities, hidden prerequisites or particular authored exceptions.

I'd want an author to be able to express the following sort of mechanism.

```text
Crossing the flooded passage requires
    someone to hold the rope
    and someone to cross

The holder must be able to bear the crossing.
The crossing leaves the two participants on opposite banks.
```

That's illustrative syntax, but the formal requirement is quite precise. Distinct typed roles, bindings, joint requirements and a coordinated transition.

This would make companions tremendously more interesting.

### C. Evidence and revisable knowledge

We should give authors much stronger tools to distinguish:

- Observing something.
- Being told something.
- Suspecting something.
- Believing something.
- Discovering contradictory evidence.
- Learning that a belief was mistaken.
- Convincing someone else.

There are already foundational mechanisms here. OR-2331 is an obvious high-leverage direction.

The creative dividend is that investigation and conversation become consequences of the same world model.

The player can discover a discrepancy because the game models two incompatible accounts. They can use something they found to change another person's mind.

This would also address a surprisingly large family of cold-play complaints about things being marked as seen, known or remembered without adequate grounds.

### D. Constructive commitments

This is the bridge to `kyr-world`.

An author should be able to specify that a household, workshop, expedition, ruin or institution exists, has certain properties, requires certain participants and can develop further.

A construction is valuable even before every detail is realized.

Imagine this authoring sketch.

```text
A ruined monastery

    belongs to a dissolved order
    has a chapel, a burial ground and a concealed treasury
    the treasury can be reached by two independent routes

    someone in the nearest settlement knows the old entrance
    someone else has a reason to deny it exists

    one former member of the order still lives
```

Deem could supply particulars. The world could establish the commitments. Kyr could define the behavior. Scene authors could contribute the distinctive human encounters.

All of these should operate over the same identities.

That's a much more compelling creative platform than another dozen individually functioning procedural generators.

---

# 5. Make composition pay off in the existing story bricks

I think the recent work on [False Tokens](../../../../../data/situations/false-tokens/situation.scene) and [Own Kin](../../../../../data/situations/own-kin/situation.scene) is among the best things we've done.

A separate complication can supply a reason for the examiner to stand aside. That changes the resolution of the host situation.

This is real creative multiplication.

The next step is to make the idea more general and easier to author.

I would give a fragment typed interfaces of roughly these kinds.

| Interface | Example |
|---|---|
| Participant | A keeper, witness, claimant or pursuer |
| Place | A home, crossing, workshop or destination |
| Condition | An outsider supplies the meaning of safety |
| Effect | The host permits a particular consequence |
| Outcome | The complication can establish a resolution |
| Commitment | Somebody undertakes to do something later |
| Construction | The fragment requires a further compatible fragment |

Then create a few distinctly different reusable complications.

- Somebody involved is a relative.
- A debt connects the two parties.
- A necessary object is damaged.
- Someone is falsely accused.
- The person who could resolve it is frightened.
- The weather or hour changes the available approaches.

I'd judge these by their ability to alter the actual affordances and consequences of existing stories.

Changing the names, amounts and adjectives is useful variation. Changing who can help, which evidence matters, what is at risk and whether violence is avoidable is the more consequential achievement.

## The necessary compiler work

I would carry forward three recommendations from the language review.

1. Separate conditions from effects.
2. Retain typed outcomes and explicit participation through lowering.
3. Make fragments independently executable with suitable bindings.

The last one is particularly urgent.

An author should be able to open a small situation, instantiate it under three circumstances, explore its outcomes, change some dialogue, and replay it immediately.

I'd make a resident authoring process with a sub-100 ms incremental preview an eventual target, alongside the player performance targets.

The creative feedback loop is itself a performance requirement.

---

# 6. Cold play — I think we need to change our approach

This is probably the area where I would make the most immediate adjustment to priorities.

## 6.1 The evidence is more complicated than the headline suggests

I read the twelve rendered version-three judgments in the checkout and ran the current reporting reader over them.

| Cohort | Runs | Passed |
|---|---:|---:|
| Careful reader, desktop | 8 | 0 |
| Impatient presser, phone | 4 | 0 |

The median of 39 that appears in the status report belongs to the older, scored, terminal-based version-two cohort.

The newer runs have **failed before scoring**.

There are three important qualifications.

First, all twelve were on `talirawe`. That's valuable for repeating failures, but insufficient to characterize the variety of the generated experience.

Second, the player dispositions and devices are entangled. All the careful readers played at 1280, all the impatient pressers at 390. We cannot reliably distinguish a disposition problem from a phone problem.

Third, the newest two stored judgments are against `c44f3b41`. Several subsequent repairs directly address their findings, and the default opening has changed. We need the next round to establish whether those repairs worked.

I would be quite cautious about concluding that the current game is exactly as poor as those reports describe. I would be equally cautious about treating those problems as resolved from the individual specs alone.

### There is also a small reporting defect

[Played.run](../../../../../scripts/health/played.ts#L14) counts numbered findings before a limited set of section headings.

In the [latest impatient-presser judgment](../../../../../doc/architecture/mission-22/beta/cold/results/2026-12-28-impatient-presser-v3-4/judge.md), there are twelve numbered failures and three numbered recommendations.

The reader reports fifteen failures. I reproduced that directly.

Correcting that one case changes the recent phone rate from 11.1 to approximately 10.5 findings per hundred inputs. It doesn't change the failure verdict.

More importantly, [the exit reader](../../../../../scripts/health/exit.ts#L47) considers all the scored rounds on the latest scored rubric in a rolling window, while failed runs are counted separately. That's a different predicate from three consecutive successful rendered rounds above 60.

I would retain the existing historical reporting and add an explicit chronological acceptance measure that includes failed runs as streak breakers.

## 6.2 We are fixing incidents faster than we are eliminating families of incidents

The [latest careful-reader report](../../../../../doc/architecture/mission-22/beta/cold/results/2026-12-28-careful-reader-v3-8/judge.md) has something quite encouraging in it.

The player wanted to return for Aled. They acquired help. They spent money. They stopped playing because the game gave them no intelligible route back.

The [latest impatient-presser report](../../../../../doc/architecture/mission-22/beta/cold/results/2026-12-28-impatient-presser-v3-4/judge.md) describes something similar.

The player discovered the sister's pin and the reason she went into the mine. That was one of the most interesting moments of the game. Guidance then disappeared.

These are different specific defects. Several of their immediate causes have since been addressed in OR-10860 through OR-10865.

But they have a common structure.

**The game successfully creates an intention in the player's mind, then loses the thread of that intention.**

That seems to me much more serious than a conventional navigation defect.

And it is still reflected in the current [OR-11106](../../../../../doc/architecture/bugs.md#L194). Six of sixteen led lives originally reached a point where the page led nowhere. Its current acceptance specifically includes getting the company to work it can actually undertake when its aim is beyond it.

I would make this one of the most important product tickets in the project.

---

# 7. The architectural answer to cold-play failures

I'd pursue three very specific contracts.

## 7.1 An intention has a continuing, intelligible status

Whenever the player is pursuing something, the engine should be able to answer one of these questions.

| Status | Required experience |
|---|---|
| Immediately actionable | A concrete action is available |
| Reachable | A first step or meaningful journey is available |
| Obstructed | The obstruction is explained, with an available response where one exists |
| Beyond current capability | A concrete preparation, ally or alternative is available where known |
| Waiting | An intelligible reason and means of passing the relevant time |
| Resolved | The resolution and its consequences are acknowledged |
| Lost or impossible | The loss is acknowledged and the world reflects it |
| Multiple resolutions available | The alternatives are visible and left to the player |

This is where I'd accelerate **OR-8751**.

[AimStand](../../../../../src/presentation/aim-stand.ts#L20) already collects a considerable amount of this information.

But [Glance](../../../../../src/presentation/glance.ts#L50), `AimAside`, `AimContinuity`, promotion, fallback and filtering continue to participate in determining the actual next step.

I want the engine to compute a single authoritative answer first, with an identifiable action or obstruction as evidence, and then choose how to present it.

That would improve both trust and performance.

There is a useful negative example in [AimMet](../../../../../src/presentation/aim-met.ts#L10).

At present, it infers that an aim was met when the followed objective has disappeared and there was a qualifying experience gain.

I tried the helper in isolation with an objective disappearing and an unrelated milestone being awarded. It reported the aim met.

That is a synthetic demonstration of insufficient evidence in the helper, not a claim that I've reproduced that particular mistake in a played campaign.

The better structure is an explicit connection between:

```text
Action outcome
    → condition changed
    → incident resolved
    → objective concluded
    → subsequent possibilities opened
```

The application should know *which* objective concluded and why.

This is another case where the language, architecture and player experience tracks converge.

## 7.2 Every significant act has a consequence the player can recognize

The recent [ActConsequences](../../../../../src/campaign/act-consequences.ts#L17) work is moving in the right direction.

I'd extend the existing command record to make the following chain reliable.

```text
Offered row
    → identified actor and intended act
    → actual outcome
    → authoritative changes
    → consequences perceived by the player
    → durable memory
```

The player should never have to wonder:

- Who actually spoke?
- Where did my companion go?
- Was the action successful?
- What was taken from me?
- Why did the direction disappear?
- Why do I know this?
- Does anyone remember?

Some of these are very difficult to validate by scanning an isolated screen. They are straightforward to express as relationships between successive states and their records.

I'd turn those relationships into ongoing cheap acceptance tests.

For example:

> If a named companion leaves the participating company, the command or intervening development identifies the reason and accounts for their whereabouts to the extent the player can know them.

That catches a family of failures, including disappearance on retreat, separation, dismissal, capture and death.

## 7.3 A return must be different from a visit

I think this is one of the largest missing creative opportunities.

The first visit to town establishes a relationship.

The first return should demonstrate that the relationship has changed.

The second return should reveal that the world has developed further.

The third return should bring a complication or consequence that belongs to this particular life.

There is a subtle measurement issue here as well.

In [Met.life](../../../../../scripts/census/met.ts#L24), returning to a previously visited place increments `back`. [MetNight](../../../../../scripts/census/met-night.ts#L15) treats the fraction of places crossed again as something to minimize.

That is useful for detecting wandering. But the measure also penalizes purposeful returns to familiar places.

I'd keep it for comparison and add distinctions between:

- Repeated movement with no relevant progress.
- Returning with something newly acquired.
- Returning to collect a reward or recover.
- Returning to changed circumstances.
- Revisiting a relationship that has developed.
- Revisiting an area through a new route.

Our ambition of making a fifth expedition depends considerably on the quality of revisitation.

We should measure that explicitly.

---

# 8. The particular game I would build next

If I could direct one integrated creative and engineering effort right now, I would choose **the wager and the bell**.

The project has already made an excellent start on this.

[The wager origin](../../../../../data/origins/wager/origin.kyr) establishes a simple proposition.

You have bet twelve coin that you can enter the old workings and return with a bell.

The implementation has a real item, an outward objective, a return objective, a payment, a transfer of ownership, a milestone, and a further story about the depths.

[The road-meeting test](../../../../../test/road-meeting.test.ts) can follow the wager to payment.

Excellent.

I would make that loop the proving experience for the next several improvements.

## Expedition one — earn something

Get to the workings. Find the bell. Survive a meaningful obstacle. Return.

The opening has several crucial virtues.

- The objective is easy to understand.
- The reward is concrete.
- The player can assess progress.
- Retreat makes sense.
- There is a recognizable destination to return to.
- The player has an opportunity to use their calling.

It should be possible to achieve a satisfying little victory early in the life.

## Expedition two — discover that the bell mattered

Here is a proposed creative development.

The bell had a purpose. Perhaps it warned the settlements above when something came through a lower passage.

When it rings on the counter, an old delver recognizes it.

They have a reason to ask the company to go back.

The player has several possibilities.

- Restore the bell.
- Learn what the warning meant.
- Find another means of sealing the passage.
- Keep the money and refuse involvement.

Crucially, these should be different developments of the world. The missing bell could affect a warning, a gate or the conduct of another party.

The companion favour initiative, [OR-11135](../../../../../doc/features/I-play/companions.feature#L320), would fit beautifully here.

## Expedition three — return to a world altered by the first two

Now someone else has taken an interest.

Perhaps a rival company has descended while the player rested. A creature has moved through the unguarded passage. Someone has been injured. The innkeeper remembers that you brought the bell up.

What matters is that the new development arose from established circumstances.

The player has a basis for caring because they participated in creating those circumstances.

This becomes a proving case for:

| Architecture | Creative payoff |
|---|---|
| Dungeon plan | The bell has a real structural purpose |
| Deferred realization | Deeper inhabitants can be committed before being installed |
| Typed effects | Removing, transferring and restoring the bell have coherent semantics |
| Knowledge and evidence | The old delver recognizes something the player doesn't understand |
| Companion participation | A companion contributes a distinctive solution |
| Processes | The consequences of the missing bell develop with time |
| Aim continuity | The company can follow or refuse each opportunity |
| Durable history | Town and dungeon remember the outcome |
| World generation | The underlying circumstances can vary between seeds |

I'd then prove the same machinery against the lost sister or the toll-dish, where the dramatic structure differs substantially.

This is how I'd test whether we've created genuine expressive leverage.

---

# 9. How I'd attack cold-play acceptance operationally

I'd keep the strict version-three rubric. I would change the experimental design around it.

### Maintain two separate streams of evidence

**Regression verification**

Replay previously failing circumstances with the same world, disposition, viewport and relevant origin. Preserve the mill as a regression fixture through its player-accessible perk.

Each identified failure gets a cheap deterministic reproduction wherever possible.

**Independent discovery**

Run consecutive blind players against the deployed game, using the current default entry and additional naturally reachable starts.

Vary worlds, devices and dispositions independently. In particular, try a careful reader on a phone, an impatient player on desktop, and a wanderer who ignores guidance.

Continue following DR-404's sequential execution and independent judgment.

### Measure the journey to a score

The failed-run criterion should remain uncompromising. Alongside it I would add:

| Measure | What it tells us |
|---|---|
| Press of first basic failure | Whether reliable play is expanding |
| Repeat failure families | Whether repairs eliminate underlying causes |
| First personally meaningful decision | Whether play begins with agency |
| First self-formed intention | Whether the fiction creates interest |
| First successfully completed intention | Whether the game sustains that interest |
| First consequential return | Whether the world remembers |
| Voluntary second departure | Whether another expedition has pull |
| Consecutive clean rounds | Whether scoring is meaningful |

Collect these diagnostically even on failed runs, without awarding a rubric score.

That lets us distinguish a life that falls apart on its fifth press from a convincing hour spoiled by one late issue.

### The most useful new inexpensive instrument

I'd add a **pursuit walk** to the existing led-life census.

Instead of following the first recommendation at every moment, it would retain a chosen intention until there is a meaningful reason to change it.

It would check:

- Can the offered opportunity actually be pursued?
- Does a meaningful step remain after changing location?
- Does an obstruction have an intelligible status?
- Does the route enter an unchanged cycle?
- Can the company retreat and resume?
- Is the outcome acknowledged?
- Does the world offer an intelligible development afterwards?

It would be particularly valuable to record the first divergence between the player's intention and the engine's recommendation.

This would bring a large proportion of the cold-play failure families down the acceptance ladder.

It wouldn't establish that the game is fun. It would give blind players a much better chance of experiencing enough of it to make that judgment.

---

# 10. The critical path I'd actually execute

I would organize the next work into something like this, with a deliberately small number of simultaneous architectural initiatives.

| Order | Initiative | Principal rows | Acceptance |
|---|---|---|---|
| 1 | Correct startup, journey and cold-play instruments | OR-11187, OR-8108, OR-9867 | Representative samples, explicit failures and accurate counts |
| 2 | Establish the current road-opening cold baseline | OR-10895, OR-10898 | Fresh rendered evidence across devices and dispositions |
| 3 | Eliminate lost intentions | OR-11106, OR-8751 | All sixteen led lives retain meaningful options, blocked aims explain themselves |
| 4 | Make outcomes authoritative and inspectable | OR-10218, OR-8187 | Objective completion, participation and important consequences have explicit evidence |
| 5 | Establish the dungeon plan | OR-11186, OR-10896 | Town, jobs, counsel and strategic facts available before room realization |
| 6 | Realize the first substantial startup dividend | OR-7850, OR-10800, OR-9363 | Fresh start under the first 3 s milestone, measured immediate press under 4 s, with equivalent play |
| 7 | Close runtime locality gaps | OR-10286, OR-10802, OR-10281, OR-10285 | Decision approaching 15 ms, ordinary turn under 60 ms then 45 ms, cheaper journey legs |
| 8 | Make world fragments genuinely authorable | OR-10365, OR-7450, OR-8156 | Typed effects, independently playable scenes and predictable editing |
| 9 | Make the second expedition a consequence of the first | OR-11135, OR-2331, OR-10602 | At least two different subsequent expeditions emerge from the player's decisions |
| 10 | Prove the machinery beyond the original story | OR-8157, OR-2330, OR-9515 | Contrasting story and generated variations using the same mechanisms, followed by independent cold runs |

The numerical milestones in steps six and seven are intermediate targets. The original budgets remain the end goals.

I would keep the urgent device, data-loss and gamebreaking defects ahead of this queue whenever they occur.

## What I would resist doing right now

- A wholesale world-store rewrite before measuring the cost of repeated and unnecessary materialization.
- Another broad round of package extraction without an observable consumer benefit.
- Increasing dungeon size or combat count substantially before improving the consequences and tactical interest of each.
- Adding many new grammar productions before making the existing authoring language predictable.
- Producing large amounts of new adventure material before demonstrating that the existing material can interact.
- Treating a lower defect count or a green structural gate as sufficient evidence of enjoyable play.

I agree with the recent DR-401 decision to prioritize the quality of fights and levels before multiplying them.

---

# 11. Where I would put the emphasis

If I had to allocate the next body of work, I'd suggest something like:

| Investment | Share |
|---|---:|
| Actual play quality, intention continuity, consequence and cold-play repairs | 35% |
| Deferred construction and startup | 25% |
| Language, constructive composition and authoring workflow | 20% |
| Incremental simulation and projection performance | 15% |
| Measurement integrity and evaluation tooling | 5% |

The important part is that these streams share the same playable examples.

I would want the next architecture review to be able to say something like:

> We can begin an unfamiliar world in a fraction of the former time. An author can create a new complication in a small scene without touching the engine. A player can accept a wager, discover something unexpected, return to people who remember it, and choose to go back for reasons of their own.

There is a coherent technical path to that.

My strongest conviction is that **the next level of maturity is going to come from making the world more causally connected while making its implementation more local**.

Those objectives reinforce each other. A well-defined fictional relationship tells us which consequences matter, which computations need to run, which facts an author needs to specify, and which developments the player should learn about.
