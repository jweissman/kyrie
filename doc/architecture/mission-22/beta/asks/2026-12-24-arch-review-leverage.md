# From foundations to leverage: ten initiatives (a review the owner passed on, 24 December)

The owner's words, word for word: "Interesting arch review that might be good to chew over..."

The review, word for word (its links made to open from here):

# Kyrie architecture review — from foundations to leverage

My assessment is that Kyrie has reached the point where the primary architectural challenge is **making the capabilities of the underlying engine available consistently to the systems built above it**.

The relational substrate, compiler, generation machinery, command transactions, incremental computation, and presentation contracts have all matured considerably. There are still important discontinuities between them. These discontinuities explain a surprising proportion of the remaining performance, expressivity, and reliability problems.

I reviewed the checkout at `ed32ab189`, including the 16 commits since my previous review, reran the structural reports, and examined the implementation paths below. I've also reconsidered some of my earlier recommendations in light of the existing machinery.

My proposed critical path has ten substantial pieces. Each should leave the game more capable, faster, or demonstrably easier to change.

---

# I. Current state

## The maturity scorecard

| Dimension | Evidence | Assessment |
|---|---|---|
| Language infrastructure | 7/7 enablement gates | Strong |
| Language expressivity | 5/20 probes ripe, ten one requirement away | Considerable unrealized potential |
| Product/platform separation | 4/6 properties, 21 of 452 player files importing Campaign | Approaching an important boundary |
| Package extraction | 4/6 conditions | Still premature |
| Semantic hygiene | 125 remaining reads of words for meaning | Significant residual coupling |
| World construction | Deterministic generation, structural sharing, held placements, substantial typed generation | Missing an intermediate construction contract |
| Performance | 0/6 published targets met | Substantial architectural work remaining |
| Trust | Three live P0/P1 defects in the supported first hour | Release-blocking |
| Experience | 5/7 beta exit conditions structurally proved | Insufficient experiential evidence |

The structural figures are from the current registers. The latest published performance and experience readings are from [nightly 51541802343](../../../../../doc/STATUS.md#L23), against the earlier revision `2ebebcdde`.

The distinction matters. The latest work has changed aspects of the product without moving the architectural scorecards.

### Progress since the previous review

Three changes are particularly relevant.

- **Individual actions on objects now appear directly in the scene.** [ThingAsked](../../../../../src/frame/thing-asked.ts) and [PlaceQuestion](../../../../../src/frame/place-question.ts#L189) have acquired more responsibility for turning semantic opportunities into final selectable rows. This simplifies play and increases the importance of carrying grounded action identities through projection.
- **Dungeon depth now belongs to the structure of the site.** [Depth.numbered](../../../../../src/presentation/depth.ts#L39) recognizes the site's levels independently of the route taken into them. This is a good correction, although it introduces an interesting future constraint on deferred realization.
- **DR-403 explicitly adopts the dungeon planning initiative.** This is a sound change in sequencing. The [decision](../../../../../doc/DECISIONS.md#L2049) and [OR-11186](../../../../../doc/features/II-world/dungeons.feature#L705) have landed. The implementation remains outstanding.

I agree with DR-403's change to the critical path. I would strengthen its implementation criteria in several places.

---

# II. The architectural diagnosis

I see five recurring causes behind the remaining difficulties.

| Architectural problem | Current manifestation | Appropriate mitigation |
|---|---|---|
| Information is recovered too late | Readers examine generated Kyr, action effects or presentation structures | Preserve semantic information through lowering |
| Computations depend on more than they need | Entire relations, action lists, modules or campaign revisions are read | Narrow dependency tracking and candidate selection |
| Different systems establish the same meaning independently | Guidance, opportunity identification, command resolution and spell targeting disagree | Authoritative semantic queries with explicit results |
| World construction requires excessive realization | Distant or dormant content participates in startup | Separate commitments, installation and activation |
| Architectural progress is measured indirectly | Structural gates improve while experience and latency targets remain unmet | Measure player-visible outcomes and marginal scaling costs |

These problems overlap. A carefully designed solution to one often advances three maturity tracks simultaneously.

The most important design discipline I would adopt is this:

> Preserve information at the point where it is understood most clearly, and let downstream systems ask for the particular portion they require.

That applies equally to an authored lock, a generated dungeon, a semantic incident, a grounded action and a historical event.

---

# III. Ten implementation initiatives

## 1. Repair the performance instruments and establish trustworthy budgets

**Priority — immediate**  
**Rows — OR-8108, OR-11187, OR-7850, OR-10800**

Performance engineering has a measurement problem significant enough to affect architectural decisions.

The latest published nightly reports 59/59 experience measures within regression bands alongside zero headline performance targets met. Both statements can be true. Several of the underlying measures also need correction.

### Problem A — the immediate press includes artificial work

[WalkTimings.walked](../../../../../scripts/quality/walk-timings.ts#L94) currently performs:

1. World startup.
2. The first frame.
3. `session.soon()`.
4. `WalkTimings.past()`.
5. `EngineTakeUp.read()`.
6. The first command.

[WalkTimings.past](../../../../../scripts/quality/walk-timings.ts#L161) forces the installation of placements carrying a future due condition. Its purpose is to establish comparable heap measurements.

The actual session has a more discriminating policy. [PlaySession.performing](../../../../../src/session/play-session.ts#L327) awaits the initial take-up and then determines which other placements are genuinely due.

The distinction amounts to five modules and 76 creatures in the recorded Iscoed case.

### Mitigation

Split the benchmark into independent executions with distinct responsibilities.

| Execution | Workload |
|---|---|
| Cold start | Fresh world through its first actionable frame |
| Immediate input | Fresh start followed immediately by the first valid command through the normal submission path |
| Reading player | Same start, with ordinary between-frame work allowed to complete |
| Retained-heap walk | Existing forced preparation, followed by the standard walk |
| Prepared world | Restore prepared material, frame and first command |

The immediate-input execution should exercise the real waiting policy. Artificially recreating it with a sum of independently measured phases risks missing first-input contention.

The browser host is particularly relevant here. [EngineTakeUp](../../../../../web/engine/engine-take-up.ts#L30) gives the player a grace period and can yield background work on input. [EngineHost](../../../../../web/engine/engine-host.ts#L263) waits on that coordination. The benchmark should eventually capture that behaviour too.

**Implementation order**

1. Separate the heap execution from the latency execution.
2. Extend [StartTogether](../../../../../scripts/quality/start-together.ts) to represent independent measurements while retaining paired first-frame and first-command reporting.
3. Record installed module counts, creatures instantiated, and placement identities at each boundary.
4. Establish new baselines from repeated CI readings.
5. Preserve the old measurements in the historical record with their workload definitions.

This is a correction to the measurement. Any apparent improvement it produces must be reported separately from an actual engine speedup.

### Problem B — the page journey benchmark can measure zero legs

I found a concrete difference between the quality workload and its existing journey oracle.

[WalkTimings.hosted](../../../../../scripts/quality/walk-timings.ts#L282) begins a new life and selects journeys from the returned frame. It grants knowledge of towns after obtaining that frame.

The [journey receipt spec](../../../../../test/journey-receipt.test.ts#L34) explicitly enters the earned stage. [Itineraries.framed](../../../../../src/presentation/itinerary.ts#L262) only supplies the full charted destinations where the map is available.

The benchmark consequently has a plausible route to finding no destinations and timing nothing.

### Mitigation

Extract the journey workload selection used by the existing receipt test into a shared testing utility.

- Establish the correct earned surface.
- Establish the required knowledge.
- Obtain a fresh frame after those changes.
- Select deterministic destinations from the offered map.
- Record attempted journeys, successful journeys, actual legs and stop reasons.

Return `null` for an empty sample. [QualityBaseline](../../../../../scripts/quality/baseline.ts#L11) already excludes null readings when writing baselines.

There is a second necessary safeguard. [QualityBands](../../../../../scripts/quality/bands.ts#L99) permits null readings. A separate workload-coverage assertion should identify that a required benchmark failed to exercise its subject.

**Exit criterion:** Every reported performance measure has a reproducible workload, a nonempty sample when required, and a clearly stated execution boundary.

---

## 2. Treat retained memory and the iPad stall as related investigations

**Priority — immediate release blocker**  
**Rows — OR-9660, OR-9665**

The current evidence indicates considerable memory pressure. It doesn't establish the cause of the iPad hang.

The [bug register](../../../../../doc/architecture/bugs.md#L609) contains useful evidence from the JavaScriptCore rehearsal. After correcting one source of retained test data, six seeds still held approximately 301–413 MB. The investigation identified substantial retained source text, imported code, cache budgets and generated material.

There was no demonstrated unbounded leak across the measured walk.

### Mitigation A — classify the failure boundary

[EngineWatchdog](../../../../../web/reader/engine-watchdog.ts#L16) and [FlightRecorder](../../../../../web/reader/flight-recorder.ts#L16) are the right starting instruments.

For each stall, distinguish:

| Observation | Investigation |
|---|---|
| Worker stops beating during startup | Large synchronous generation, compilation, allocation or failure |
| Worker continues beating with a command pending | Awaited promise, transaction coordination or lost response |
| Main page stops responding while worker continues | Rendering, image handling or main-thread work |
| New page session begins abruptly | Possible process or tab termination |
| Repeated identical engine boundary without progress | Loop, repeated computation or unresolved transition |

Include the last completed generation, installation, command, frame and persistence phase in the retained diagnostic record. Keep this bounded and lightweight enough to survive the failure being investigated.

The device evidence should determine which cause gets promoted to a regression test.

### Mitigation B — give memory an ownership model

I would introduce a memory accounting report organized by lifetime.

| Lifetime | Material |
|---|---|
| Application | Compiler, shared rules, UI, imported catalogs |
| Content edition | Parsed declarations, templates, shared country material |
| Active life | Realized world, creatures, campaign-specific indexes |
| Command | Scratch worlds, rollback state, intermediate projections |
| Persistence | Serialized saves, generated declarations retained for restoration |
| Presentation | Row caches, names, frames, charted routes |
| Images | Decoded and active visual material |

The immediate implementation opportunity is to audit retained generated material across world assembly, module installation and persistence.

A generated declaration may have several simultaneous representations. Determine which of the following are still necessary after installation:

- Original generated Kyr.
- Structured declaration values.
- Parsed declarations.
- Compiled module structures.
- Serialized material for a future restore.
- Cached lookup indexes.

Retaining two necessary representations is defensible. Retaining five without an identified consumer is a measurable optimization opportunity.

### Acceptance

- Memory sampled at startup, first command, first installation, return from a dungeon, save, restore and restart.
- Retained material attributed to a named owner.
- Previous-life installations and projections collectible after replacement.
- No regression in restoration or deterministic replay.
- The device hang closed only against evidence of its actual cause.

I would resist universally reducing cache budgets before measuring their contribution to both heap and recomputation. An overly small cache can worsen latency and transient allocation simultaneously.

---

## 3. Establish the dungeon plan as a proper construction contract

**Priority — highest-ceiling world architecture initiative**  
**Rows — OR-11186, OR-10896, OR-10800**

This is the most important opportunity to turn the world architecture into a practical capability.

There is already a considerable foundation.

- [DeepLayout](../../../../../src/world/deep/deep-layout.ts#L7) represents rooms, levels and connections.
- [DeepContent](../../../../../src/world/deep/deep-pacing.ts#L20) represents inhabitants, hazards and treasure.
- [DeepShapes](../../../../../src/world/deep/deep-shapes.ts#L24) already applies Deem to structural choices.
- [DeepSites.written](../../../../../src/world/deep/deep-sites.ts#L54) assembles the complete generated site.

The difficulty is that the construction decisions continue after the original plan is produced.

### The missing information

| Information needed | Existing owner |
|---|---|
| Layout, entrances and connections | `DeepLayouts` |
| Ordinary inhabitants, treasure and traps | `DeepPacing` |
| Display names, aspects and secondary bands | `DeepRooms` |
| Replacement inhabitants | `DeepTime` |
| Deepest keeper | `DeepSites` |
| Additional depths and wardens | `DeepBelow` |
| Guarded treasure and bosses | `DeepGuarded` |
| Access mechanisms and shortcuts | `DeepMechanisms`, `DeepShortcuts` |
| Public knowledge and recommendations | `TownTally`, `WoodsCounsel` |

The first implementation principle should be **a plan contains the decisions needed by its consumers, including decisions currently made during writing**.

For instance, [DeepRooms.dwellers](../../../../../src/world/deep/deep-rooms.ts#L56) modifies labels according to aspects and emits secondary inhabitants separately. [DeepTime.drawn](../../../../../src/world/deep/deep-time.ts#L50) independently selects replacement bands. An implementation that merely wraps `DeepPacing.plan()` would lose important semantics.

### Implementation path

#### 3.1. Extract deterministic decisions from writers

Move the selection of inhabitants, replacement waves, special chambers and guards into pure planning operations.

Preserve the existing keyed draws, identifiers and selection order. Make the existing writers consume their results.

Keep this first change behaviourally conservative. Introducing a new distribution of dungeon shapes simultaneously would make equivalence failures unnecessarily difficult to diagnose.

#### 3.2. Define the plan's structural invariants

A planned site should establish:

- Stable site, level, room, passage and inhabitant identities.
- Level ordering independent of realization order.
- Entry points and cross-level connections.
- Population commitments, including conditional arrivals.
- Distinct physical hazards and their relevant properties.
- Objectives, landmarks and access requirements.
- The provenance and conditions under which each commitment becomes active.

Keep the plan immutable once its external commitments have been published. The world retains authority over subsequent changes.

#### 3.3. Replace the town's reconstruction of dungeon information

[RegionUndertown](../../../../../src/world/region-undertown.ts#L218) currently writes the dungeon and then supplies its lines back to other systems.

Two consumers deserve particularly careful migrations.

**TownTally**

[TownTally.bands](../../../../../src/world/town-tally.ts#L50) recovers people, species, numbers, names and levels by matching emitted declarations. Its ranking and exclusions are meaningful gameplay decisions.

The new plan must reproduce:

- The existing rank calculation.
- Exclusion of devices and peaceable inhabitants.
- Selection of weaker bands for early bounties.
- Exclusion of newcomers from specific jobs.
- The special selection of the bottom-level warden.
- Existing ordering and tie-breaking.

**WoodsCounsel**

[WoodsCounsel.depths](../../../../../src/world/deep/woods-counsel.ts#L35) reconstructs membership of levels, learns species from emitted persons, and recognizes certain magical hazards by their words.

The plan should supply actual hazard kinds and encounter species. Counsel should continue deriving advice from the catalog's defenses.

A future change from “arcane glyph” to another description should have no effect on whether a priest advises bringing a pole.

#### 3.4. Establish an equivalence oracle

For the ten seeds already requested by OR-11186, compare:

- All eligible bounty targets.
- Every job's identity, location, reward and wording.
- The complete priest's advice.
- Level membership, entrances and exits.
- Ordinary inhabitants, secondary bands, wardens and replacements.
- The generated module's relevant declarations and initial facts.

Compare intermediate decisions as well as final text. A matching sentence can conceal an incorrect entity identity.

**Exit criterion:** The town's plan-dependent content can be constructed before any detailed dungeon-room declarations have been emitted.

That is a substantial architectural improvement in its own right.

---

## 4. Separate planning from installation, and installation from activation

**Priority — immediately after the planning contract**  
**Rows — OR-10800, OR-9363, OR-7850**

There is a critical complication to deferred generation that I underemphasized in my previous assessment.

**The town has executable dependencies on dungeon entities.**

For example, the [notice-board template](../../../../../data/generation/town/notice.kyrt#L188) contains rules that effectively say:

```text
When the named band is dead or routed,
the job is complete.
```

The same template supplies objectives toward dungeon rooms, discoveries in those rooms, and standing rewards for individual bands.

Consequently, constructing the town's text independently is only the first achievement. The compiler must still be able to resolve its references, and the simulation must still be able to evaluate its rules correctly.

### Mitigation — classify construction responsibilities

I would make four stages explicit in the existing assembly machinery.

| Stage | Responsibility |
|---|---|
| Plan | Determine identity, structure, participants and commitments |
| Declare | Establish externally referenced identities, signatures and necessary relationships |
| Realize | Install detailed local content, actions, people and resources |
| Activate | Begin or catch up the processes that can affect the running simulation |

This can be implemented incrementally with the existing relational world, `BundleRequest`, module installation and pending placement machinery.

There is no need for a parallel database.

### The important invariant

**An absent fact must never accidentally mean a deferred fact is false.**

Kyr's predicates use negation extensively. For example, a rule might depend on an inhabitant being absent, a door being unguarded, or an actor no longer being able.

Deferring the relevant facts can silently make such predicates true.

I would initially classify content conservatively.

| Classification | Initial policy |
|---|---|
| Facts observable by installed processes | Install eagerly |
| Structural identities referenced by objectives and rules | Declare eagerly |
| Local descriptions and detailed interactions | Eligible for deferral |
| Isolated populations with no external influence yet | Eligible after proving isolation |
| Timed processes, pressures and autonomous actors affecting others | Install or schedule before their earliest influence |
| Ambiguous dependencies | Keep eager until understood |

[PendingPlacements.unfit](../../../../../src/campaign/pending-placements.ts#L265) already recognizes several reasons something cannot safely wait. Extend that reasoning to cross-module reads, particularly negative reads and spatially indirect dependencies.

### The first safe deferred slice

I would start with the detailed content of one deep level whose dependencies can be enumerated.

Keep its level identity, entry, meaningful public facts and any externally observed population conditions available from the beginning.

Defer a bounded collection of:

- Local interactions.
- Local observations.
- Room-specific challenges.
- Detailed treasure placement where no other process refers to it.

Then expand the boundary toward its population.

This gives a real performance result sooner and reduces the risk of introducing simulation inconsistencies.

### A new risk introduced by the latest depth work

[Depth.numbered](../../../../../src/presentation/depth.ts#L41) currently determines underground level numbers using the order of entities in the installed module and the presence of underground rooms.

With deferred realization, a player entering through a lower shortcut could encounter a level before its predecessors are installed.

Level identity and ordinal should therefore be committed by the plan, available before realization, and consumed through a structural query. Preserve the existing calculation as the fallback for ordinary authored material until that representation is migrated.

Test entering via the main stair, vent and shortcut in different orders.

### Timed simulation also matters

[DeepTime](../../../../../src/world/deep/deep-time.ts#L21) supplies replacement populations. [The mechanisms template](../../../../../data/generation/deep/mechanisms.kyrt#L43) includes bands moving between levels after a breach.

These imply an important distinction between physical proximity and causal relevance.

A distant location can become active because something was breached, stolen, promised or scheduled.

Deferral should be governed by the earliest of:

- A player-visible observation.
- A reachable action.
- An external process reading the location.
- A scheduled event affecting the location.
- A committed change requiring its realization.

**Exit criterion:** Eager and deferred worlds agree on observable actions, consequences, world commitments and restoration across multiple arrival times and routes. Their starting allocation and first-input costs are measured separately.

---

## 5. Reduce the cost of activation itself

**Priority — high performance payoff**  
**Rows — OR-9363, OR-7850**

This is a distinct problem from deciding which material can be deferred.

The register records an instructive earlier result. Holding material through the first frame saved roughly half a second on one workload and made the immediate first action roughly half a second slower.

[OR-9363](../../../../../doc/features/VI-platform/startup.feature#L676) also documents several improvements already made.

The code now demonstrates why the remaining expense is difficult to remove.

### Current path

[PendingPlacements.take](../../../../../src/campaign/pending-placements.ts#L226) gathers requests and installs them in sequence.

Each passes through:

- Dependency preparation.
- Module binding and installation.
- Creature population.
- [JoinOrder.place](../../../../../src/campaign/join-order.ts#L125).
- Campaign world commitment.

The final installation performs shared projection and settlement.

That last optimization is already present. The remaining opportunity is in the work repeated before it.

### Implementation path

#### 5.1. Measure three costs independently

For each activation batch, record:

1. The intrinsic work of constructing the incoming modules.
2. The work of inserting them into the existing world.
3. The work of refreshing derived state afterward.

Count repeated list placement, fact ordering, index reconstruction and creature-store changes.

The distinction will tell you whether the next optimization belongs in compilation, joining or projection.

#### 5.2. Accumulate structural changes across compatible installations

[Campaign.install](../../../../../src/campaign/campaign.ts#L134) currently places the incoming material in its reserved order immediately.

Investigate accumulating the placement work for a batch of independent incoming modules, then producing the final ordered lists once for that batch.

Preserve sequential binding where dependencies require it. A module that stages another module, imports a role, validates a declaration or depends on an intermediate installation may require a boundary.

The natural grouping criterion is whether an intermediate result is semantically observable by the next installer.

#### 5.3. Preserve transactional cancellation

The page can interrupt background activation when a player presses something. [EngineTakeUp.yieldTo](../../../../../web/engine/engine-take-up.ts#L161) depends on this.

A larger activation transaction could improve throughput while worsening responsiveness.

Retain cancellation points between appropriately bounded units. Keep the existing rollback guarantees for held placements, joins, creature membership and world state. Test interruption after every installation boundary.

#### 5.4. Reduce country material dependent on the life

[RegionWriter.company](../../../../../src/world/region-writer.ts#L327) still produces several kinds of material, including regional activity, waterside features, settlement life and the company's own entrance and contacts.

Classify each writer by its actual inputs:

- Country seed and geography.
- Origin.
- Home settlement.
- Company size.
- Individual character identity.
- Current simulation state.

Move country-only decisions into reusable country material. Keep company-dependent decisions separate.

Be careful here. The existing [RegionUntold](../../../../../src/world/region-untold.ts) already reuses much of the first writing when the count changes. The relevant remaining target is the first writing and its genuinely repeated portions.

**Exit criterion:** After correcting the benchmark, the held configuration improves both time to the first frame and time to the first answered input relative to eager installation, without increasing later interaction tails or retained memory.

---

## 6. Give the aim one authoritative, actionable interpretation

**Priority — immediate product and architecture overlap**  
**Rows — OR-11106, OR-8751**

This is where I think the greatest immediate reliability improvement is available.

The existing [OR-11106](../../../../../doc/architecture/bugs.md#L194) cases include players receiving advice about a helper or a destination without a way to act on that advice among their presented choices.

The implementation contains several independently evaluated interpretations of help.

| Component | Current responsibility |
|---|---|
| [Outmatched.helper](../../../../../src/presentation/outmatched.ts#L117) | Selects a known and affordable companion |
| [AimAside.helping](../../../../../src/presentation/aim-aside.ts#L213) | Determines whether help lies on a known or immediate route |
| [AimStand](../../../../../src/presentation/aim-stand.ts#L22) | Retains the selected helper and location |
| [Affordances](../../../../../src/presentation/affordances.ts#L450) | Recognizes an offered route as leading toward help |
| [AimContinuity.helped](../../../../../src/presentation/aim-continuity.ts#L400) | Searches promoted actions and candidates for a matching justification |
| [PlaceQuestion](../../../../../src/frame/place-question.ts#L189) | Places the final selected actions in the available menu space |

The difficulty becomes clear at `AimContinuity.helped`. It can produce the sentence recommending a particular helper while failing to identify any corresponding action.

### Mitigation — retain the route decision and its justification

The authoritative aim reading should contain the following information.

| Field | Meaning |
|---|---|
| Objective | The undertaking being pursued |
| Condition | The fact or situation that currently matters |
| Obstruction | The reason direct progress is unavailable or unwise |
| Alternative | A known way to address the obstruction |
| Target | The entity or location involved |
| Next step | The legal action, journey or preparatory action currently available |
| Evidence | The facts, knowledge and availability supporting the recommendation |

`AimStand` already provides a useful adoption point. Extend its readings incrementally.

### Implementation path

1. Capture the failing s22 and s8 states as reproducible fixtures or checkpoints.
2. Record the helper selected, route found, first leg, available actions, promoted candidates and final four rows.
3. Make the selected route's first step part of the authoritative answer.
4. Change `Affordances` to match the retained step through its semantic identity.
5. Reduce `AimContinuity` to selecting and explaining the appropriate answer.
6. Verify the final menu preserves the required actionable witness after return routes, object actions and pagination consume their places.
7. Remove the duplicate route interpretation.

For unsafe or genuinely inaccessible alternatives, preserve honest uncertainty. A known companion can remain a useful suggestion even when reaching them requires the player to solve another problem. The system should explain the immediate obstruction and provide a legitimate available step where one exists.

### Acceptance

- The s22 helper case and s8 weary-company case no longer terminate the led player's progress.
- A remote helper cannot be identified from information unavailable to the company.
- A visible, actionable recommendation survives into the final question.
- The witness still holds after changing resources, party membership, or a passage's state.
- Returning over familiar ground remains a valid preparatory route where necessary.
- The engine avoids repeatedly directing a company into the encounter it has just judged overwhelming.

The existing [charted-journey regression](../../../../../test/small/charted-journey.test.ts) is a useful precedent. The system had disagreed about a journey's eligibility at two different layers. Establishing the journey's meaning once addressed that particular divergence.

The same principle applies here.

---

## 7. Complete the grounded action and public runtime contract

**Priority — principal product/platform separation initiative**  
**Rows — OR-8750, OR-10785, OR-8471, OR-8714, OR-2801**

The separation work is now close enough that I would be quite specific about the remaining contract.

### Current discontinuity

[CommandCoordinator.Given](../../../../../src/session/command-coordinator.ts#L32) can carry a grounded act and the revision at which it was offered.

[PlaySession.command](../../../../../src/session/play-session.ts#L277) supports stale-offer detection and returns a `Commanded` result with a lazy projection.

The browser's [perform request](../../../../../src/creation/protocol.ts#L271) carries the command and optionally its revision. [EngineHost.act](../../../../../web/engine/engine-host.ts#L225) finds the row in `PlayerFrame` again to recover the grounded action.

The terminal and other clients still have paths submitting a key alone.

There is also a contract ambiguity in [CommandCoordinator.act](../../../../../src/session/command-coordinator.ts#L70). It accepts a supplied action whenever that action is on offer, without itself establishing that the action corresponds to the particular row identified by the command key. If the supplied action is unavailable, resolution can continue through the fallback path.

This is a risk to address as the public submission contract becomes stricter. I haven't established an observed incorrect command through the present clients.

### Implementation path

#### 7.1. Separate the different kinds of submission

Express a distinction between:

- A grounded action selected from an offered row.
- A planned journey toward an offered destination.
- A session operation such as changing focus or following an aim.
- An internally executed journey leg.
- A legacy transcript command requiring compatibility resolution.

These already exist conceptually in [CommandCarrier](../../../../../src/session/command-carrier.ts#L32). Make those distinctions explicit at the public contract.

#### 7.2. Carry the actual offer through the final projection

Ensure the grounded identity survives:

```text
PlayerFrame
  → scene / glance
  → final question
  → individual selectable row
  → browser or terminal submission
  → PlaySession
```

Pay particular attention to the recently introduced `ThingAsked.acts` expansion. Multiple actions on the same subject must remain individually identifiable even when their labels are shortened or reordered.

#### 7.3. Validate the submitted pair

At submission:

- Establish that the source revision belongs to the current session.
- Establish that the row offered that particular grounded act.
- Complete any required pending installation.
- Revalidate legality if the world changed during preparation.
- Refuse or refresh an invalidated offer without silently interpreting it as another act.

[PlaySession.revision](../../../../../src/session/play-session.ts#L224) deliberately excludes take-up commands. That makes the final legality check particularly important. Preserve that revision policy where it improves continuity.

#### 7.4. Put legacy resolution behind an explicit adapter

Keep the positional and historical lookup behaviour for existing transcripts.

Measure use of that adapter separately. New interactive clients should have a zero-fallback target for grounded world actions.

#### 7.5. Finish consuming the command result

`Commanded` already provides most of the needed structure. Audit each client for independent recomputation immediately after submission.

Retain the existing special cases for a changed campaign, an active fight, or material installed between frames. [PlaySession.framed](../../../../../src/session/play-session.ts#L291) already recognizes those distinctions.

### The proof

Run the same consequential crossing:

- In process.
- Across the worker.
- Through a save and restore immediately before the act.
- Through a save and restore after it.
- With a stale offer.
- With a deliberately mismatched row and grounded act.
- With a valid alternative on the same object.
- With a pending installation occurring between offer and submission.

Compare semantic action identity, refusal reason, world delta, receipt, available next actions and resulting observation.

Then have another author implement a different crossing in another world through the same public contract.

**Exit criterion:** The second crossing requires no new command interpretation, route policy or client-specific logic.

That is the point at which I would begin aggressively retiring the remaining 21 Campaign imports.

---

## 8. Develop capability substitution as a language feature with precise semantics

**Priority — highest immediate expressivity payoff**  
**Rows — OR-11100, OR-11101**

I've refined this recommendation after examining more of the authored corpus.

A narrow lexical census of `.kyr` and `.kyrt` sources found 168 `Requires` clauses containing direct `capable(actor, …)` expressions in 79 files. Of these, 27 contained alternatives and ten contained an immediately negated capability. Fourteen contained `lockwork`.

This is a lower-bound source census. It excludes topics, indirect queries, some forms of generated conditions and other ways of expressing requirements.

The important finding is the diversity of their semantics.

| Authored case | Meaning of lockwork |
|---|---|
| [Dungeon casket](../../../../../data/generation/deep/rooms.kyrt#L17) | Open a sealed physical object |
| [Gardeners' wicket](../../../../../data/adventures/quittance/arch.kyr#L95) | Enter the city and establish entry through a particular route |
| [The Dorothea](../../../../../data/adventures/the-dorothea/ness.kyr#L45) | Retrieve a particular document from a strongbox |
| [Gosse's Company](../../../../../data/adventures/gosses-company/act4.kyr#L136) | One of several approaches during a specific event |
| [Gosse's Company fallback](../../../../../data/adventures/gosses-company/act4.kyr#L176) | A missing capability contributes to a risky alternative |

A general substitution of `capable(actor, lockwork)` with “can cast Knock” would introduce substantial errors.

### Mitigation A — distinguish the requirement from the intended effect

I would distinguish three forms of substitution.

| Form | Meaning | Example |
|---|---|---|
| Capability provision | The actor temporarily gains the ability to attempt something | Magical climbing |
| Alternative resolution | The actor uses a different means of accomplishing the same task | A tool replacing physical strength |
| Direct transition | The effect itself performs a particular change | Knock opens a lock |

The game's existing spell architecture provides a sound basis for the third case.

[Exposure.looses](../../../../../src/campaign/exposure.ts#L85) derives spell verbs from the catalog's effects. [The elements rules](../../../../../data/rules/elements.kyr#L24) already check the caster, reachability, ability to cast and target suitability. The missing information is the relationship between certain authored interactions and their physical transitions.

### Implementation path

#### 8.1. Normalize the physical transition first

For the dungeon caskets, represent the sealed-to-open transition once in the semantics understood by the existing probing machinery.

Retain the separate approaches:

- Picking the lock.
- Solving the riddle.
- Opening it magically.
- Forcing it where permitted.

Each approach retains its own costs, preconditions, attempt state, failure consequences and narration.

Avoid accidentally generating an unrestricted ordinary `Change` action in addition to the existing checked action. The [generic change rules](../../../../../data/rules/passages.kyr#L162) make that a real concern.

The implementation should distinguish the physical transition from the methods through which it can be selected.

#### 8.2. Extend inference only where it is sound

For existing authored actions, identify straightforward cases with:

- A positive capability requirement.
- A uniquely identifiable target.
- An explicit state transition.
- Compatible preconditions.
- No ambiguous side effects.

Where those conditions are present, retain the relevant information during lowering.

Where they are absent, report the action in an authoring census and require clarification of its intended physical transition through existing or minimally extended language concepts.

The objective is to reduce bespoke declarations across the corpus without pretending that the compiler can infer every fictional intention.

#### 8.3. Correct missing-skill inference

The previous review's minimal reproduction established a failure of [SkillReading](../../../../../src/presentation/skill-reading.ts#L105) on mixed positive and negative skill conditions.

There are at least two concrete source examples:

- [The secular requiem](../../../../../data/adventures/gosses-company/voices.kyr#L64).
- [The arcology's counting glass](../../../../../data/situations/arcology/senses.kyr#L16).

The existing optimization grants every missing skill simultaneously before narrowing the results. This can hide an action that would become available with exactly one skill.

Retain the existing fast path for conditions proved monotone with respect to the capabilities being supplied.

For conditions involving negation, affected query bodies or other non-monotone requirements, use individually scoped capability evaluation. Restrict it to the schemas that could actually respond to that capability.

The final authority remains exact grounding and effect admissibility.

#### 8.4. Reduce the cost of identifying candidates

[SkillReading.shape](../../../../../src/presentation/skill-reading.ts#L39) already indexes some requirements. [PresenceGate](../../../../../src/campaign/presence-gate.ts) and [SchemaFamilies](../../../../../src/campaign/schema-families.ts) already narrow action candidates in other contexts.

Use these together.

The desired sequence is:

1. Identify relevant local targets and general actions.
2. Identify the requirements those candidates depend on.
3. Determine available providers and meaningful alternatives.
4. Precisely validate the resulting candidate actions.

Keep global and indirect actions available when locality cannot safely be established.

### Acceptance matrix

| Case | Required result |
|---|---|
| Locked casket, prepared Knock | Spell offered and charged once |
| Locked casket, exhausted caster | No executable spell action |
| Pick failed previously | Spell remains eligible if independently permitted |
| Physical riddle solved | No redundant spell expenditure |
| Lockwork combined with an unrelated task | Spell cannot perform the unrelated task |
| Performance available, rites absent | Secular song preserved |
| Performance and rites available | Authored exclusion respected |
| Skill supplied temporarily | Correct expiration and subsequent availability |
| Fourth capability-providing spell | Added through data without a bespoke native handler |

This is the kind of language initiative that improves the value of hundreds of existing authored situations.

---

## 9. Unify semantic progress, possible endings and recorded consequences

**Priority — major language, trust and performance overlap**  
**Rows — OR-11104, OR-11112, OR-10286, OR-11005**

The new story bricks make this particularly timely.

The core issue is that a small family of related questions currently have different implementations.

- Could an action affect a situation?
- Could it advance that situation?
- Could it resolve an incident?
- Could it select one of several endings?
- Did it actually resolve the incident?

These questions require different degrees of precision, but they can share substantial machinery.

### Problem A — ending inference discards logical structure

[ProcessEnds](../../../../../src/process/process-ends.ts#L33) splits disjunctions and extracts atoms. [ProcessNeeds.atoms](../../../../../src/process/process-needs.ts) collects positive calls under conjunctions.

In the previous review, I demonstrated that equivalent resolution conditions could produce different classifications of ending actions.

This affects the expressivity of nested stories. Authors should be able to factor an expression into a query, introduce a prerequisite, or combine two situations without learning the incidental limitations of presentation inference.

### Mitigation — retain a semantic dependency analysis

Use the existing `SemanticRecord` and its resolution predicates as the source of truth.

Derive two complementary readings.

**Static reading**

- Which predicates an incident depends on.
- Which declarations and effects may influence those predicates.
- Which outcomes may establish or remove relevant facts.
- The incident's installation, participants and alternatives.

**Dynamic reading**

- Which prerequisites currently hold.
- Which available actions could materially alter the condition.
- Which possible outcomes can satisfy it.
- Whether its resolution was actually achieved.

The static reading should be conservative and cheap. It helps avoid examining irrelevant actions. The dynamic reading preserves the original predicate's semantics.

### Avoid a potential performance trap

Do not expand every compound logical condition into disjunctive normal form. Nested alternatives can grow exponentially.

Maintain the existing predicate structure and evaluate it with shared subexpressions and short-circuiting. Where useful, cache the static dependency analysis per installed module.

For a deterministic direct action, examining the relevant changes against an immutable world fork is plausible. Restrict this to actions selected by the static analysis.

For combat, checks, cascading rules and indirect resolutions, distinguish several levels of confidence. An action that might decide a situation is meaningful even when the exact outcome is uncertain.

The final semantic claim should always be grounded in the committed world.

### Problem B — actual command lineage scans everything

[CommandLineage.of](../../../../../src/campaign/command-lineage.ts#L7) evaluates every semantic record and incident, then examines phase transitions before and after a command.

The previous isolated experiment showed that the existing dependency machinery can reduce the predicate checks dramatically for independent situations. That result warrants a production investigation.

### Implementation path for incremental lineage

1. Build a dependency index over each semantic record's incident conditions and phases using [KeyedReads](../../../../../packages/kyr-lang/src/keyed-reads.ts#L42).
2. Index explicitly served incidents by their qualified action declarations.
3. Determine affected records using the existing world stamps and [LineReads](../../../../../packages/kyr-lang/src/line-reads.ts).
4. Include newly installed records and conservatively evaluated conditions.
5. Run the current full semantic evaluation on that selected set, preserving original declaration order.
6. Compare the result with the existing whole-module implementation.
7. Measure index construction, retained bytes, and command work on actual journeys before enabling the optimized path.

Two details are essential.

First, an action can **serve** an incident without changing its resolution predicate. Explicitly served records must be included independently of their dependencies.

Second, [Campaign](../../../../../src/campaign/campaign.ts#L369) computes an initial delta before perception settles. Additional consequences can occur afterward. The selection must account for the final world against which lineage is currently evaluated.

The index must also respect forks, restores, rollback and module replacement. `LineReads` requires a coherent world lineage. A separate comparison of declared dependency keys to the actual execution's changed keys is worth considering where that assumption is inconvenient.

### A smaller optimization I would pursue independently

[ProcessActs.held](../../../../../src/process/process-acts.ts#L78) currently scans a relation even when every argument is concrete.

Use an exact stored fact lookup for fully bound calls, an indexed first- or second-argument query where possible, and retain matching for genuinely open calls.

Similarly, [WayBars.opening](../../../../../src/process/way-bars.ts#L44) can use the existing second-argument index for `changeOf`.

These improvements reduce the work of answering the query and the number of unrelated changes capable of invalidating it.

### Acceptance

Expand [story-ends](../../../../../test/small/story-ends.test.ts) and [command-lineage](../../../../../test/small/command-lineage.test.ts) coverage to include:

- Equivalent factored and expanded predicates.
- Conjunctions with outstanding prerequisites.
- Negative resolution conditions.
- Relevant effects on failure.
- Nested situations with different installation identities.
- Explicit service without resolution.
- Rule-induced resolution.
- Save, restore and rejected commands.

The decisive result is an author being free to introduce a richer resolution condition while the engine continues to understand its dramatic significance.

---

## 10. Make incremental presentation and durable history the next shared infrastructure

There are two closely related investments remaining. Both concern the lifetime of derived information.

### 10A. Make the presenter incremental at the right granularity

**Rows — OR-10281, OR-10284, OR-10285, OR-10286, OR-10802**

The existing performance work provides a useful lesson.

The [incremental register](../../../../../doc/features/VI-platform/incremental.feature#L1108) documents several local improvements to recruitment, light and lead-related readings. Individual improvements were demonstrated. Whole-turn medians often overlapped.

I would change the optimization strategy slightly.

Establish a cost decomposition for each kind of interaction and concentrate on its dominant remaining work.

| Interaction | Most promising investigation |
|---|---|
| Decision | Legal grounding, creature projection, perception settlement |
| Ordinary turn | Frame construction, grouping, glance, observation |
| Journey leg | Rules awakened over elapsed time, attention, arrival |
| First interaction in a place | Cold scans and newly installed material |
| Repeated interaction | Dependency invalidation and projection reuse |

#### The important detail in row grouping

[ChoiceGrouping.group](../../../../../src/ui/choice-grouping.ts#L147) has row-local work and set-wide work.

For example, whether an exit needs a distinct label depends on the existence of other passages to the same destination. Other grouping decisions depend on the available carriers, leaders, strikes, news and ordering.

Caching a grouped action solely by its identity would be unsound.

I would split grouping into:

1. **Action-local interpretation.** What the grounded action does, who performs it, its subject, labels, intrinsic costs and grouping destination.
2. **Set-level reconciliation.** Which alternatives collide, which labels require disambiguation, which leaders represent a group, and which actions fold together.
3. **Final selection.** Current focus, approach, immediate dangers, guidance and menu limits.

Retain the first layer through narrowly tracked dependencies. Recompute the latter layers over the current candidate set.

Use [PresenterNode](../../../../../src/presentation/presenter-graph.ts#L35) where world-only dependencies suffice, and [ReadoutReads](../../../../../src/campaign/readout-reads.ts) where creature versions, membership and other campaign data are necessary.

I would avoid introducing another cache framework. The project already has the necessary instrumentation and cold-comparison oracles.

#### The simulation side

[OR-10286's profile](../../../../../doc/features/VI-platform/incremental.feature#L1225) is instructive. Changing `temper_yields` reduced examined facts enormously and primarily benefited travel.

The remaining decision cost needs its own investigation.

I would examine:

- Groundings that are invalidated by movement and immediately produce unchanged actions.
- Calls to creature projection where no relevant creature revision has changed.
- Repeated perception settlement within the same command.
- Rules asked broadly despite having an identifiable local participant.

For each optimization, require an attributable reduction in actual work and a cold-versus-incremental equivalence comparison. Do not retain a complex cache solely because a helper function became faster in isolation.

### 10B. Preserve causality for later authored use

**Rows — OR-11005, OR-2330, OR-2331, OR-2220**

The stolen writing remains the correct language milestone.

There is a particularly important distinction in the implementation.

[ActConsequences.things](../../../../../src/campaign/act-consequences.ts#L115) derives acquisition and expenditure from changes involving the company. Where one company member loses a thing and another receives it, the item may deliberately disappear from that particular summary.

That is appropriate for some forms of narration. It makes the narration-oriented consequence list insufficient as a general custody history.

Fortunately, [CommandRecord](../../../../../src/campaign/command-record.ts#L32), [CommandLedger](../../../../../src/campaign/command-ledger.ts) and [EventDelta](../../../../../src/record/event-delta.ts#L17) already provide the basis for something stronger.

#### Implementation path

**First, establish durable transfer identity.**

Select one existing writing and preserve its item identity across every relevant transfer. Distinguish the item from its kind and from the representation of its current holder.

**Second, retain attributed transfers.**

At the point where the action or process commits the transfer, preserve:

- The item.
- Previous and subsequent custodian.
- The committing command and part.
- The responsible actor or process.
- The semantic means of transfer.
- Relevant time and place.

Some reasons can be obtained directly from declared action identities or resolution types. Others will need explicit semantic support. A removal and addition of `ownedItem` alone cannot distinguish a purchase from a theft.

Multiple transfers occurring inside a single command also deserve care. The net delta may conceal an intermediate handover.

**Third, integrate the record transactionally.**

Follow the lifetime of [CommandResult](../../../../../src/campaign/command-result.ts#L20). A transfer under consideration should become durable only when the corresponding command is committed. Failed and undone commands must leave no phantom history.

Use the stable command and part identity already maintained by the ledger.

**Fourth, expose a narrow historical reading to Kyr.**

The later situation should be able to ask about the relevant writing's last transfer and its cause without iterating the entire campaign's history.

Make the index reconstructible from committed records. Keep current custody in the authoritative world.

**Fifth, separate testimony from truth.**

Allow a witness to have observed something, heard something, or made an assertion about it. The assertion should carry provenance and visibility appropriate to the first use case.

Begin with one witness whose account can be contradicted by evidence. That is enough to establish the important distinction before designing the broader epistemic system.

### Acceptance

Use two independently authored situations and at least three recovery methods.

| History | Required later distinction |
|---|---|
| Writing stolen and recovered by force | Current custody and theft remain distinguishable |
| Writing purchased from its thief | Payment and the earlier theft both matter |
| Writing surrendered by negotiation | Voluntary handover is recognized |
| Witness provides a false account | The assertion doesn't become an objective world fact |
| Save between the situations | All distinctions survive restoration |
| Failed or rolled-back transaction | No durable transfer is invented |

The language payoff is substantial. This begins to support evidence, competing claims, debts, betrayal, institutional memory and relationships that develop across adventures.

---

# IV. How these initiatives fit together

I would organize the technical dependencies as follows.

```text
                   Reliable performance instruments
                                │
             ┌──────────────────┴──────────────────┐
             │                                     │
      Construction plan                    Incremental runtime
             │                                     │
      Stable commitments                 Semantic dependencies
             │                                     │
      Deferred realization                 Cheaper observation
             │                                     │
      Efficient activation                 Reliable guidance
             │                                     │
             └──────────────────┬──────────────────┘
                                │
                     Authoritative participation
                                │
                        Grounded commands
                                │
                    Committed consequences
                                │
             ┌──────────────────┴──────────────────┐
             │                                     │
      Capability substitution              Durable story history
             │                                     │
      New approaches to old places        New stories about old acts
             │                                     │
             └──────────────────┬──────────────────┘
                                │
                    Independent authored worlds
```

Some of these can proceed concurrently as design and investigation. In particular, the language's two proof cases should remain visible while the expensive foundation work progresses.

The strict dependencies are fewer:

- Safe deferral requires an explicit account of externally observed construction commitments.
- Reliable incremental evaluation requires trustworthy dependency information.
- A public command contract requires precise offer identity and refusal semantics.
- Historical authoring requires committed causal information.
- Package extraction requires consumers exercising the intended boundary.

---

# V. Performance economics

The last published measurements give a sense of the scale of the task.

| Measure | Last published reading | Ultimate target | Required reduction |
|---|---:|---:|---:|
| Cold first frame | 4,122 ms | 1,000 ms | 76% |
| First answered action | 4,240 ms | 1,500 ms | 65% |
| Immediate first action | 6,059 ms* | 1,500 ms | Re-measure |
| Ordinary non-travel turn | 83 ms | 30 ms | 64% |
| Decision | 21 ms | 15 ms | 29% |
| Journey leg | 19.9 ms | 5 ms | 75% |

\* Existing immediate-press workload includes the additional forced take-up discussed above.

These are sufficiently large gaps that a sequence of small local optimizations is unlikely to close every target.

For example, even eliminating a hypothetical 10 ms of presenter work from an 83 ms turn leaves 73 ms. You still need to remove another 43 ms.

That requires eliminating categories of work from common paths.

## Suggested staged milestones

I agree with the recently adopted DR-403 intermediate milestones. I would accompany them with explicit structural evidence.

| Stage | Startup | Immediate act | Ordinary turn | Required architectural evidence |
|---|---:|---:|---:|---|
| Baseline | Re-measure | Re-measure | Re-measure | Reliable workload and phase attribution |
| A | 3 s | 4 s | 60 ms | Less material generated and installed, fewer broad reads |
| B | 2 s | 2.5 s | 45 ms | Deferred interiors, efficient activation, incremental frame components |
| C | 1 s | 1.5 s | 30 ms | Bounded active material and narrow incremental computation |

These are proposed milestones and the existing ambitions, not forecasts of the gains from individual changes.

The experiment I would particularly like to see is the budget of the first meaningful scene.

Measure the contents of the world at that point:

- Facts actually read before the first command.
- Entities examined by grounding, perception and presentation.
- Generated declarations actually participating in the first observation.
- Required scheduled processes.
- Objects allocated on behalf of content that remains completely unobserved.

That gives a concrete estimate of the gap between today's startup workload and the workload inherently required by the game.

---

# VI. A scaling and architecture acceptance suite

I would add three primary experiments, consistent with DR-403, plus several smaller correctness workloads.

These should exercise the instrumented production implementation.

## A. Ten times the dormant adventures

Hold the initial life, world geography and playable opening constant. Increase the library or number of dormant placements through controlled fixtures.

Measure separately:

- Selection and manifest discovery.
- Content parsed.
- Material installed.
- Initial and first-command heap.
- First playable frame and answered command.

An increase in candidate-selection work may be inevitable. A proportional increase in installed creatures, resident action schemas or initial perception work would identify a violation of the intended architecture.

## B. Ten times the distant inhabitants

Keep the local scene identical and add distant populations representing different activity classes.

Include:

- Inactive inhabitants.
- Scheduled inhabitants.
- Independent offscreen processes.
- Inhabitants whose effects legitimately reach the company.

This is important because worldwide simulation cannot be expected to have constant cost when its genuinely active population grows.

The desired result is that local grounding and presentation costs follow locally relevant changes, while increasing global simulation work remains separately attributable.

## C. Ten times the historical consequences

Keep the current world and observation equivalent while varying the amount of committed history behind it.

Measure:

- Action lookup.
- Current perception.
- Historical evidence queries.
- Glance construction.
- Save size and time.
- Restore and index reconstruction.

An ordinary observation should avoid walking the entire past. Asking for a historical account can legitimately incur additional cost.

## D. Smaller continuous tests

| Contract | Regression case |
|---|---|
| Epistemic isolation | Unknown remote information cannot influence the offered recommendation |
| Logical equivalence | Equivalent resolution predicates yield equivalent classifications |
| Activation order | Entering through different doors preserves planned identity and depth |
| Command identity | Reordered rows preserve the committed act |
| Incremental computation | Unrelated changes preserve a cached reading |
| Transaction integrity | Rejected commands leave no transfer, receipt claiming success or partial activation |
| Compositional authoring | New approaches and complications require no edits to their hosts |

I would place small, deterministic versions at the lowest reliably executable rung. Large generated-world comparisons belong in CI alongside the existing oracles.

---

# VII. Register and sequencing recommendations

I would use the existing register for most of this work. There is already an abundance of architectural direction. The useful additions are specific missing contracts rather than another collection of broad ambitions.

## Existing rows I would actively advance

| Order | Work | Principal rows | Concrete dividend |
|---:|---|---|---|
| 1 | Reliability and correct measurement | OR-9660, OR-9665, OR-8108, OR-11187 | Trustworthy evidence |
| 2 | Actionable guidance | OR-11106, OR-8751 | Players regain a meaningful route forward |
| 3 | Dungeon plan | OR-11186, OR-10896 | Town and dungeon generated from shared decisions |
| 4 | First safe deferred interior | OR-10800, OR-7850 | Less work before play |
| 5 | Efficient activation | OR-9363 | First press and later arrivals become cheaper |
| 6 | Grounded participation | OR-8750, OR-10785, OR-8471 | One reliable engine interaction across clients |
| 7 | Capability substitution | OR-11100, OR-11101 | New solutions appear across old content |
| 8 | Incremental simulation and observation | OR-10281, OR-10284–86, OR-10802 | Lower recurring interaction cost |
| 9 | Composable situations and causality | OR-11104, OR-11005, OR-2220, OR-2331 | Stories can build on one another |
| 10 | Scale and extraction | OR-11006, OR-8703, OR-8704 | Demonstrated platform independence |

## Gaps I would consider filing

These are proposed scenarios, without assigning register IDs prematurely.

| Proposed scenario | Kind | Acceptance |
|---|---|---|
| A missing capability can exclude another approach | Defect, reduced reproduction available | Secular song and counting-glass conditions agree with individual capability grounding |
| Logically equivalent endings produce equivalent guidance | Defect, reduced reproduction available | Factored and expanded predicates agree across prerequisite states |
| A deferred level preserves its public identity | Requirement | Shortcut, stair and restored arrival give identical depth and identity |
| A deferred population cannot make an installed negative condition true by omission | Requirement | Eager and deferred interpretations agree across the supported boundary |
| A submitted grounded action belongs to the selected offer | Requirement | Stale and mismatched pairs are refused without substitution |
| Semantic lineage follows affected records | Performance requirement | Complete lineage matches the full calculation with bounded additional storage |
| A compound command retains the cause of each material transfer | Requirement | Two transfers within one committed command remain distinguishable |
| World growth has a measured marginal cost | Performance requirement | Comparable 1× and 10× runs published by layer |

I would also put OR-11106 into the active blocker queue explicitly. The current planning report recognizes it as a first-hour P1 while the active blocker queue lists only the two device-related rows.

That is exactly the sort of discrepancy the planning instruments should make actionable.

---

# VIII. The longer-term architecture I would aim for

I would keep the following division of responsibility in view as these changes land.

| Component | Owns |
|---|---|
| **Kyr language** | Declarations, types, predicates, operations, semantic records, diagnostics |
| **World substrate** | Identity, relations, measures, constraints, transactions, deltas, indexes and structural sharing |
| **Construction** | Deterministic plans, commitments, placement, realization and structural validation |
| **Simulation runtime** | Legal actions, effects, time, autonomous activity, transactions and committed history |
| **Rules domain** | Skills, abilities, resources, combat and domain-specific resolutions |
| **Participation** | Knowledge-limited opportunities, intentions, assistance, routes, risks and receipts |
| **Presentation** | Selection, grouping, ordering, wording and visual hints |
| **Product** | Westernesse's setting, adventures, world-generation content, artistic direction and authored behaviour |
| **Clients** | Rendering, input and transport |

These are ownership boundaries. They needn't become nine physical packages.

The most important additions to the present architecture are **construction** and **participation** as independently understandable responsibilities.

Construction answers how a world comes to exist and continues to elaborate.

Participation answers how a particular actor can meaningfully interact with that world, given their capabilities and knowledge.

Campaign presently coordinates a considerable portion of both. Presentation reconstructs a considerable portion of the latter.

Those are the two responsibilities I'd most like to see become explicit.

---

# IX. What I would do first

If I were directing the next landing sequence, I would make the first six changes unusually concrete.

1. **Correct `WalkTimings.hosted` and separate immediate-input timing from forced heap preparation.** Establish the real baseline.
2. **Turn the failing s22 and s8 guidance states into lower-level regressions.** Carry an actionable first step through the existing aim reading.
3. **Extract the complete planned population of one dungeon**, including secondary bands, replacement waves and wardens. Feed it to the existing writer unchanged.
4. **Move the bounty board and priest onto the plan.** Establish ten-seed parity and delete their dependency on emitted room declarations.
5. **Correct mixed-capability inference and compound-ending inference.** Both have small, reproducible cases and directly protect the intended language evolution.
6. **Identify the earliest genuinely deferrable portion of the reference dungeon.** Remove it from startup, measure first action and first arrival together, and compare against eager simulation.

Continue the device investigation alongside those changes, with the existing P0 taking precedence whenever its reproduction becomes actionable. Follow the construction work with the authoritative crossing that DR-398 already defines.

I would maintain a very high bar for introducing new architectural machinery in this period. Every new abstraction should either eliminate an existing interpretation, eliminate a class of unnecessary computation, or enable an authored behaviour that currently requires native intervention.

---

## Overall assessment

I think you've made considerably more architectural progress than the performance measurements alone suggest. The measurements also establish that the work is far from finished.

The next level of maturity is achieved when the following become ordinary properties of the engine:

- A new spell makes old adventures richer.
- A new complication fits an existing situation.
- A new dungeon supplies opportunities to the town before its interiors are realized.
- A new offscreen population has little effect on local interaction costs unless its activity becomes relevant.
- An action is understood consistently from its authored declaration through its offered row and its committed historical consequences.
- A second world can exercise those capabilities without additions to the engine.

**The central opportunity is to make the cost of playing Kyrie depend increasingly on the consequences currently unfolding, while the richness of the authored world can continue to grow.**

That is the architectural payoff I would organize the next stage around.

---

*This was a read-only technical review. I made no repository changes or prototypes. I reran the current architecture and planning reports, inspected the recently changed implementation, and performed a static census of authored capability conditions. The reduced reproductions and incremental-lineage experiment referenced above are from the preceding review. I have not rerun the full world, browser or performance suites, so proposed savings remain hypotheses until demonstrated against those workloads.*
