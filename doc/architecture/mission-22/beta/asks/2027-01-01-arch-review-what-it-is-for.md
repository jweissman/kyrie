# The architecture read again, and the Explorer (the owner, 1 January, morning)

> Even our arch crit today thinks this experiment is probably important for us --

With a review pasted, kept as it came but that its links are written out:

Happy New Year! I think we've reached an unusually interesting point in the architecture.

There have been **577 commits since yesterday morning's review**, and several of the major interventions we discussed have actually landed. Enough has changed that I would substantially revise the critical path.

My overall impression is that **we're moving from establishing architectural capabilities to learning how to exploit them**. The difficult work now is making those capabilities compose effectively, and demonstrating that they improve the experience of playing and authoring Westernesse.

There are also two significant issues I found this morning in the machinery intended to establish that deferred generation is safe, which I'll get into below.

# 1. Where we stand

My assessment of local `main` at `b8ea22ee33`.

| Track | Current position | Direction |
|---|---|---|
| Language | Shared semantic analysis is becoming real. Authorial abstractions increasingly survive compilation and inspection. | ↑↑ |
| Product-platform separation | Independent declarative world composition exists. Runtime and setting separation remain incomplete. | ↑↑ |
| Performance | Much better measurement and some excellent local optimizations. Overall costs remain stubbornly high. | ↔ |
| Trust and reliability | Stronger differential testing, guidance consistency and journey semantics. Important player knowledge and consequence gaps remain. | ↑ |
| Maintainability | First convincing demonstration that a major logic centre can be decomposed without losing behaviour. | ↑↑ |
| Defect retirement | Inherited defects are being retired substantially faster, although discovery continues to replenish the backlog. | ↑ |
| Authorability | Better building blocks and semantics. We still need to demonstrate substantially simpler human-authored stories. | ↑ |
| Product experience | More consequential relationships and richer places. Sustained player engagement remains unproven. | ↗ |
| Delivery maturity | Extraordinary throughput, persistent integration instability, expanding experimental surface. | ↔ |

The architectural progress is considerably better than the headline health numbers suggest. The product and performance results are considerably less encouraging than the volume of architectural work might suggest.

Both observations matter.

---

# 2. How far did we get along yesterday's critical path?

Quite far.

| Yesterday's recommendation | This morning |
|---|---|
| Measure the actual first four commands | **Implemented**, OR-14009 |
| Eliminate journey receipt divergence | **Closed**, OR-13908 |
| Consolidate darkness guidance | **Closed**, OR-13925 |
| Consolidate recruitment guidance | **Closed**, OR-13926 |
| Common Kyr expression inspection | **Closed**, OR-13927 |
| Make deferred generation sensitive to absence and counts | **Implemented**, OR-13906, with a further issue identified below |
| Independent world composition | **Implemented**, OR-13898 |
| Unify offered and executable journey departures | **Closed**, OR-13928 |
| Make existing situations reach players | Improved, OR-13850 remains open |
| Complete companion experience | Substantial implementation, OR-13999 remains open |
| Three materially different expeditions | Open, OR-13780 |
| Sustained cold-play acceptance | Open, OR-9867 |

I ran 22 focused tests across six files this morning, covering the new compilation semantics, named-condition readers, independent composition, journey legality, first-press measurements and creature projection. All 22 passed.

Yesterday's two compiler reproductions now have explicit regression tests, including recursion hidden inside aggregates and unbound variables in Query comparisons.

That is significant progress.

## The backlog is moving, too

I recomputed turnover across both registers using the new turnover machinery.

| Movement since yesterday's review | Count |
|---|---:|
| Previously open defects | 380 |
| Previously open defects closed | **31** |
| Newly recorded defects | 122 |
| Newly recorded and resolved | 95 |
| Newly recorded and still open | 27 |
| **Currently open** | **376** |

There is one additional deferred defect.

Of the 31 inherited closures, thirteen come directly from four of the repair families previously identified.

| Family | Inherited defects closed |
|---|---:|
| Darkness resolution | 4 |
| Recruitment prerequisites | 3 |
| Named conditions | 4 |
| Journey legality | 2 |

The undertaking category has fallen from 69 open defects two reviews ago to 48 live today.

This gives me confidence that the family-oriented approach works. The next challenge is reducing the rate at which new development introduces new manifestations of the same architectural problems.

The weekly turnover instrument still exits unsuccessfully because OR-14265 lacks a recognized proving-spec citation. That's worth repairing immediately.

---

# 3. The most important architectural development

## World composition has crossed a meaningful threshold

Yesterday, the story graph still had to instantiate a campaign to obtain a composed world.

This morning, Composing.whole (`src/campaign/composing.ts#L48`) can assemble a country's declarations independently.

It produces:

- The composed module.
- Its definition and budget.
- Its ordered composition steps.
- The role conditions that remain to be answered.
- The situations awaiting activation.

The story graph (`scripts/story-graph/composed-worlds.ts#L31`) consumes this result. CampaignAssembly (`src/campaign/campaign-assembly.ts#L35`) uses the same underlying composer while installing the world into a running campaign.

The distinction between declaring something and bringing it into a living world has become explicit.

I think this is the strongest architectural achievement of the last day.

### Where we are relative to the original world-database ambition

| Capability | Current position |
|---|---|
| Generate topology independently | Yes |
| Compose declarations without beginning play | Yes |
| Inspect structural reachability independently | Yes |
| Establish commitments before realization | Yes, for selected properties |
| Check deferred placements against other declarations | Yes, within the current analysis |
| Install composed declarations into the runtime | Yes |
| Construct a complete independent initial fact world | Further work |
| Query and transform that world through a general interface | Further work |
| Reuse an independently prepared world directly across different runtime instances | Limited |
| Evolve a world independently of the campaign's domain machinery | Further work |

The architecture I would pursue from here is:

```text
Authored Kyr       Deem patterns       Imported data
      │                  │                   │
      └──────────────────┼───────────────────┘
                         ▼
                Composed declarations
                         │
                         ▼
                  World construction
             facts · identities · topology
             commitments · pending units
                         │
            ┌────────────┼────────────┐
            ▼            ▼            ▼
        Inspection    Simulation    Preparation
        Story graph      │          Snapshots
                         ▼
                  Player experience
                         │
            ┌────────────┼────────────┐
            ▼            ▼            ▼
          Reader      Explorer      Narrator
```

We're close enough to this that I'd resist introducing another general-purpose database abstraction.

The next useful separation is between **world construction and world evolution**. The composer has established an excellent starting point for it.

The original `kyr-world` idea is looking increasingly practical.

---

# 4. A significant reliability issue in the new deferral analysis

This is probably the most important specific technical finding from my investigation today.

The semantic infrastructure we discussed yesterday now exists in ExpressionWalk (`packages/kyr-lang/src/expression-walk.ts`). It understands comparisons, aggregates, alternatives and negation.

The new held-answers analysis (`scripts/held-answers.ts`) uses that infrastructure to establish whether delaying a placement could change an answer elsewhere in the world.

This is precisely the right architectural direction.

However, I found a case where the analysis silently loses a possible effect.

## Finding A — exceeding the analysis budget can look like impossibility

ExpressionWalk.ways (`packages/kyr-lang/src/expression-walk.ts#L24`) expands alternatives into possible combinations, with a default limit of 64.

When it exceeds that budget, it returns an empty array.

```ts
if (ways.length + left.length > most) {
  return [];
}
```

PlacementWrites.run (`scripts/held-answers/placement-writes.ts#L48`) subsequently iterates over the result to discover the facts a rule may establish.

I constructed small Kyr modules containing a rule guarded by successive independent alternatives. Each rule's condition was true in the initialized world. Another module asked whether the resulting fact was absent.

Here is what I measured using the actual expression traversal and placement analysis, with a minimal surrounding environment.

| Independent alternatives | Possible combinations | Rule actually true | Possible write detected | Warning to dependent reader |
|---|---:|---|---|---|
| 5 | 32 | Yes | Yes | Yes |
| 6 | 64 | Yes | Yes | Yes |
| 7 | 128 | Yes | **No** | **No** |

The limit is reasonable. The interpretation of exceeding it is unsafe.

This is a synthetic reproduction. I haven't established that a currently shipped adventure triggers it.

### Mitigation

Make the result of bounded analysis distinguish three outcomes explicitly:

- The possibilities were enumerated.
- The condition is impossible.
- The analysis exhausted its budget.

For deferred-placement validation, the third outcome must conservatively retain potentially relevant writes, or require eager realization until a stronger proof is available.

There is already a precedent in Questions.around (`scripts/held-answers/questions.ts#L56`), which falls back to the conditions known to hold across alternatives.

I would also add the boundary case to the language and held-answer tests, with a corpus report counting how often analysis falls back.

This deserves attention before expanding deferred generation substantially.

## Finding B — named-condition equivalence still breaks at the runtime boundary

OR-13927 did the important work of making named conditions inspectable by the compiler, presentation readers and lints.

The runtime still has a remaining inconsistency recorded as OR-13858 (`doc/architecture/bugs.md#L848`).

I independently reproduced it this morning.

Given a relation and a named condition equivalent to:

```kyr
Query accounting() means arrived(party).
```

I asked `CampaignTick.heardAnywhere` whether a rule should be treated as potentially announcing something everywhere.

| Condition | Classified as heard everywhere |
|---|---|
| `arrived(party)` | No |
| `accounting()` | **Yes** |

CampaignTick.asksCompany (`src/campaign/campaign-tick.ts#L215`) still inspects some predicates structurally, and PendingPlacements.unfit (`src/campaign/pending-placements.ts#L379`) depends on that answer.

Consequently, giving an authored condition a meaningful name can change whether its containing story is eligible for deferred realization.

That is a particularly good illustration of the relationship between language maturity, authorability and performance.

**I would fix these two issues together as the next semantic-analysis intervention.**

---

# 5. Performance — why aren't we getting faster?

The honest answer this morning is that the local optimizations are real, but their effect is being consumed by the growing workload.

## Latest nightly comparison

| Measure | Previous | Current | Target |
|---|---:|---:|---:|
| Fresh first frame | 4,429 ms | 4,796 ms | 1,000 ms |
| Fresh first act | 4,571 ms | 4,942 ms | 1,500 ms |
| Immediate first act, including all held work | 5,795 ms | 6,418 ms | 1,500 ms |
| Decision median | 20 ms | 20 ms | 15 ms |
| Ordinary turn median | 87 ms | 92 ms | 30 ms |
| Ordinary turn p95 | 187 ms | 225 ms | Ratchet |
| Journey leg median | 17.3 ms | 17 ms | 5 ms |
| Journey leg p95 | 77.9 ms | 81.4 ms | Ratchet |
| Heap after first act | 285.1 MB | **265.5 MB** | Ratchet |
| Later heap | 373.5 MB | **359.1 MB** | Ratchet |

Source: nightly health readings (`doc/architecture/health.json#L59`). The latest nightly was taken at `b5cd2fd40`, 69 commits behind the checkout I reviewed. These are comparisons of recorded runs, subject to variation.

There are several important qualifications.

### The measurement gap from yesterday has been addressed

FirstPresses (`scripts/quality/first-presses.ts#L84`) now executes four real host commands at different reading speeds, alongside a fully realized comparison.

The nightly reports `pressedUnlike: 0`.

That means the tested sequences produced matching rows and records across those execution strategies.

Excellent.

The new timings are normalized against fixed work, using the least observed time across rounds for each press. They are particularly useful for detecting regressions. I'd retain an additional median and tail view for actual user-facing latency.

### Independent composition didn't make startup faster

The recorded composition experiment (`doc/features/VI-platform/startup.feature#L695`) is extremely valuable because it tests a plausible architectural hypothesis and finds little immediate benefit.

| Experiment | `kite` |
|---|---:|
| Before | 4,130 ms |
| Stepwise composition | 4,117 ms |
| Whole country composed ahead | 4,210–4,346 ms |

The separation itself has a negligible effect on the amount of work performed.

We need to use it to **eliminate work**.

## The next performance strategy

The current stage accounting identifies several substantial independent costs.

| Fresh start stage | `kite` | `s0` |
|---|---:|---:|
| Modules read and compiled | 1,194 ms | 2,104 ms |
| Country written | 872 ms | 1,392 ms |
| First frame | 807 ms | 1,027 ms |
| Country drawn and kits placed | 653 ms | 732 ms |
| People and fact projection | 568 ms | 757 ms |
| Joining, checking and settling | 468 ms | 538 ms |

These are recorded Bun profiling experiments, separate from nightly timings.

I would pursue four interventions.

### A. Deferred generation before writing and compilation

Today we defer substantial installation work. Some of the things we're deferring have already been generated, written and prepared.

Move the boundary earlier.

A distant dungeon should initially require only the commitments visible outside it:

- Identity and seed.
- Entrance and external connections.
- Named people whom other stories can reference.
- Consequential facts visible elsewhere.
- Important threats or opportunities known externally.
- A recipe for its eventual realization.

Measure how many rooms, declarations, bytes, people and rules can remain entirely unconstructed.

The first candidate is the deeper portion of a dungeon. The stage profile estimates that deep places account for roughly a quarter of `s0`'s writing cost in one reading.

The objective is to save the writing, compilation and projection costs associated with the same deferred material.

### B. Make installation cost proportional to actual dependencies

OR-13911 (`doc/features/VI-platform/startup.feature#L1708`) is an unusually revealing defect.

An innkeeper mentioning a fourth opportunity can cause the inn's entrance to become substantially slower.

PendingPlacements.alongside (`src/campaign/pending-placements.ts#L246`) currently uses a cutoff of three placements. A group of four can fall outside that optimization entirely.

Replacing the count with an estimated computational cost is a good immediate mitigation.

The deeper question is why the innkeeper's ability to mention a great abbey requires installation of so much of the abbey's story.

I'd introduce a lightweight declaration of the information offered at the inn, whose references resolve against the committed identity of the deferred place.

This also makes adding authored opportunities cheaper.

### C. Reuse the composer to eliminate generated-source round trips

A country currently incurs substantial cost writing and subsequently reading its own generated modules.

Where generation already possesses typed values, carry those values into the composer with their declaration identities, source information and diagnostics.

Evaluate this on one high-volume family first. Compare the existing text-and-parse path with direct typed composition for:

- Resulting declarations.
- Initial world facts.
- Generated identities.
- Installation order.
- Replay results.
- CPU time and retained memory.

Keep textual Kyr available for inspection and authored work.

This is a much more compelling use of the new composition architecture than extracting another package immediately.

### D. Treat ordinary-turn performance as a separate problem

The journey measurements are particularly informative.

| Layer | Latest recorded reading |
|---|---:|
| Elementary move | 21.37 µs |
| Batched movement commitment | 4.6 µs |
| Headless campaign leg | 15.03 ms |
| Rule processing within profiled legs | 8.79 ms |
| Other world processes | 4.87 ms |
| Derived and player-facing processing | 13.46 ms |

The component readings use a separate profiling methodology and shouldn't be summed against the median.

But the conclusion is clear. We already have elementary operations on the microsecond scale. The cost arises from the amount of computation those operations initiate.

The next substantial optimization should identify:

- Rules awakened without a relevant change.
- Queries repeated with the same effective inputs.
- Decisions recomputed for unrelated aims.
- Projection invalidations crossing unnecessary module boundaries.

I would start with OR-13907 and the readings of undertakings beside the currently followed one.

---

# 6. Maintainability — I think we finally have a good model to follow

The recent work on CreatureFacts (`src/campaign/creature-facts.ts`) is an excellent example.

The old centre of logic has become a small composition of sources. Each source declares its inputs, outputs and circumstances for recomputation.

The recorded comparison (`doc/features/VI-platform/incremental.feature#L2234`) covers:

- 23 sources.
- 96 led lives.
- 13,891 readings.
- 2,234,485 changes in the same order.

The measurements report equivalent behaviour without an increase in cost.

This is the kind of structural refactoring I would repeat.

## The next centre is clearly aim guidance

The diagnosis behind DR-704 (`doc/DECISIONS.md#L6230`) is persuasive. The previous refactoring reduced the size of Glance, but considerable volatility moved into the neighbouring aim files.

Even since yesterday's review, nineteen `aim-*` files have changed.

AimLeading.step (`src/presentation/aim-lead.ts#L97`) remains an ordered collection of special cases involving routes, placements, waits, prerequisite chains, teachers, exploration, obstructions and supplies.

The problem is that a new shape of story can require another ordering decision.

I agree with the proposed search-based direction, with one important limitation.

**The search should answer how the current aim can be advanced. It should have no authority over which human concern deserves the player's attention.**

The existing analysis categorizes 101 historical changes to the aim machinery. Of 78 player-facing changes, approximately 42 could have been addressed through the proposed search. The remainder concern care, attention, explanations and other decisions.

That distinction is architecturally valuable.

### The shape I would aim for

```text
             Current undertaking
                     │
                     ▼
           Desired world condition
                     │
                     ▼
        Known producers and prerequisites
                     │
                     ▼
            Candidate next actions
                     │
                     ▼
        Legality · knowledge · risk · cost
                     │
                     ▼
             Recommended resolution
                     │
          ┌──────────┴──────────┐
          ▼                     ▼
     Explanation           Attention policy
                                │
                                ▼
                        The four offered rows
```

The initial implementation should extend AimChain (`src/presentation/aim-chain.ts#L42`).

It already reads prerequisite chains and uses company knowledge to locate relevant steps. It has something concrete to grow from.

I would begin with three families:

1. An object required before an action.
2. A person who must be found and spoken to.
3. A passage whose prerequisite must be satisfied.

Run the search alongside the existing implementation without influencing play, as OR-14208 proposes. Record every discrepancy, its explanation and the computational cost.

Then remove one old decision family at a time.

The temptation will be to build a universally intelligent planner. Resist that. A bounded search over known causal prerequisites would already eliminate considerable complexity.

---

# 7. Trust — the next frontier is epistemic correctness

I suspect this is becoming one of the most important product-level concerns.

We have spent considerable time establishing that a pip has a witness, that an action exists, that a journey can begin and that clients agree.

The next question is:

**Does the player have a legitimate reason to know the thing the engine is telling them?**

OR-14177 (`doc/architecture/bugs.md#L1622`) is an excellent example.

The guidance names gnolls standing in a gate-hall that the company previously visited. The gnolls arrived after the company departed, and nobody has informed them of their presence.

Guarded.keeper (`src/presentation/guarded.ts#L39`) establishes that the party has visited the place, then consults current keepers and danger.

Visiting a place previously is insufficient evidence of its current occupants.

Similarly, OR-14175 (`doc/architecture/bugs.md#L1620`) describes a company being told to wait for an event whose preconditions still include speaking to a person it hasn't met.

The new search architecture must address both situations.

I would require its conclusions to carry their grounds.

| Kind of conclusion | Required supporting information |
|---|---|
| A passage exists | Seen, described or established by a known map |
| Someone is there | Observation, testimony, or explicitly uncertain last-known position |
| A fight is dangerous | Observed enemy, communicated warning or perceivable sign |
| An act requires payment | Known price or a currently available offer |
| An aim waits for time | All other relevant enabling conditions satisfied |
| A particular action advances the aim | A causal relationship between the action and the desired condition |

The search may consult the complete world to determine legality. Its recommendations and explanations must respect player knowledge.

I would make this a shared contract for the storybook, Explorer, autonomous players and the narrator.

It would be especially unfortunate to build a sophisticated new planner that appears brilliant chiefly because it knows the author's secrets.

---

# 8. Cold play — there's a measurement problem and a product problem

The newly recorded version-three results are more informative than the old aggregate.

The current instrument reports:

- 39 judged runs.
- One without a basic fault, scoring 66.
- Zero consecutive passes.
- Three consecutive passes above 60 required.

I also ran the fault-family analysis over the last ten recorded failures.

| Failure family | Runs affected |
|---|---:|
| World state contradicted or forgotten | **7/10** |
| Action failed to do what it promised | **7/10** |
| Gold guidance looped or stopped silently | 5/10 |
| A consequence occurred without being communicated | 5/10 |
| A control did nothing | 3/10 |
| An unexpected loss | 2/10 |

These categories overlap.

This suggests that **promise fidelity and consequence communication should be treated as first-class product initiatives**, alongside the aim search.

The latest defect OR-14263 (`doc/architecture/bugs.md#L1664`), where “Look at a blasting charge” actually sets it off, is almost a perfect example.

### The measurement problem

I found that ColdRuns.read (`scripts/health/cold-runs.ts#L58`) only recognizes verdicts headed by:

```text
# FAILED RUN
# PASSED RUN
```

The latest stored wanderer report (`doc/architecture/mission-22/beta/cold/results/2026-12-31-wanderer-v3-2/judge.md#L5`) uses:

```text
## FAILED RUN
```

It is omitted from the count.

There are therefore at least forty judged version-three reports in the checked-in results, including that failure. The one passing report remains the same.

Furthermore, several January 1 defects cite newer blind sessions whose complete judgments I couldn't find in the checked-in results.

The reported zero streak is useful evidence, but the dashboard isn't yet a complete record of the most recent play.

I'd give cold-play outcomes a small structured record with version, revision, session identity, completion status, basic failures, score and judgment provenance. Generate the human-readable report alongside it.

This feels particularly worthwhile now that blind play is one of the three active platform objectives.

---

# 9. Product architecture — the next three expeditions

The most important correction to yesterday's product assessment concerns the reachability of stories.

Yesterday we were discussing 25 stories that were nearby but never communicated.

The new investigation (`doc/design/2026-12-31-stories-near-and-never-said.md#L64`) substantially revises that diagnosis.

Across four led lives:

| Stage | Stories |
|---|---:|
| Present in their worlds | 68 |
| Never nearby | 41 |
| Nearby and never mentioned | 5 |
| Mentioned | 22 |
| Acted in, median per life | 2 |

Most of the improvement in the apparent number of nearby stories came from correcting how geographical reach was measured.

And the most telling result is that the repairs didn't cause those four players to act in any additional stories.

That should change our emphasis.

We need to understand why something mentioned or available becomes something the player *cares about*.

## I would make OR-13780 the central product proof

The question to ask after each expedition is:

> What can this company now do that it couldn't do before, and why would it want to?

For example:

| Expedition | Change in the world or company | Reason to continue |
|---|---|---|
| First | Discovers a sealed chapel and rescues someone | Learns who can open the chapel |
| Second | Recruits that person's estranged sister and obtains the key | She asks the company to spare someone inside |
| Third | Discovers the chapel's history and chooses whom to help | A relationship and a route through the town change |
| Fourth | Returns to find the consequences of that decision | A previously unavailable undertaking becomes possible |
| Fifth | Uses the accumulated knowledge, resources and relationships | The player has a purpose of their own |

This is an illustrative proving story. The existing content should be used wherever possible.

We now have a surprisingly large amount of the machinery required.

The companion work, promises, personal obligations, changing relations, deferred stories, architectural structures and persistent consequences are all relevant.

I would prioritize connecting them into one continuous experience over adding more independent systems.

---

# 10. The Explorer and the architectural experiments

The recent work on the hall, figures, lighting, water, movement, structural plans and the other visual experiments is fascinating.

There is a very good reason to continue some of it from a platform perspective.

**The Explorer may be our strongest yet independent test of the separation between simulation and player experience.**

DR-693 (`doc/DECISIONS.md#L5930`) establishes the right principle. An explorer can move freely within a room. Crossing a threshold or interacting with the world invokes the existing engine's commands.

I would make the architectural acceptance test extremely concrete:

1. Begin a normal Westernesse life in the storybook.
2. Enter a generated building.
3. Open the Explorer on that same life.
4. Approach and open a door.
5. Speak to someone and take an object.
6. Return to the storybook.
7. Observe precisely the resulting world state, time, knowledge and consequences.
8. Save and resume through either experience.

If the Explorer needs its own inventory, door state, quest state, character state or alternative interpretation of command legality, that's a genuine platform-separation defect.

If it can accomplish the sequence through the existing world and command interface, that's a very strong architectural proof.

I would keep this experiment independent of beta acceptance, as already ruled. It can expose platform problems without becoming another prerequisite for delivery.

---

# 11. My revised critical path

I would organize the next phase into twelve interventions, grouped by dependency.

## Phase I — Establish reliable evidence

| # | Intervention | Acceptance |
|---|---|---|
| **1** | Resolve the remaining nightly failures and incomplete proof citations | Green scheduled nightly, turnover passing, no weakened gates |
| **2** | Repair cold-play accounting and preserve current judgments | Every completed run counted exactly once, failures included, valid streak calculation |
| **3** | Close the two semantic-analysis gaps identified above | Named and inline deferral equivalent, exhausted analysis cannot silently establish safety |

## Phase II — Translate architectural work into leverage

| # | Intervention | Acceptance |
|---|---|---|
| **4** | Establish the new aim search beside the existing implementation, OR-14208 | Differences classified, knowledge restrictions held, measured computation cost |
| **5** | Make player knowledge explicit in guidance and its explanations | OR-14175 and OR-14177 reproduced and closed, hidden changes never disclosed without grounds |
| **6** | Separate external commitments from realization of distant places | OR-13911 and OR-13929 addressed, unseen interior generation unnecessary for external references |
| **7** | Avoid writing and compiling one substantial deferred family | Identical eager and deferred semantics, measured fresh-start improvement outside runner variation |
| **8** | Extend dependency-sensitive recomputation | OR-13907 advances, fewer repeated rule and presentation readings, ordinary turns measurably cheaper |

## Phase III — Demonstrate expressive and product maturity

| # | Intervention | Acceptance |
|---|---|---|
| **9** | Complete the companion relationship over an entire expedition | OR-13999, a player understands recruitment, equipment, obligations, shares and departure |
| **10** | Make homecoming produce consequential alternatives | OR-13781, the first three returns repeatedly offer meaningful competing uses of resources |
| **11** | Author three substantially different situations through the same causal machinery | No new aim cases or product-specific presenter logic required, consequences persist into later play |
| **12** | Demonstrate three advancing expeditions and sustained blind play | OR-13780, followed by three passing OR-9867 runs, then the five-expedition proof |

These phases needn't be sequential in calendar time.

The dependency graph is approximately:

```text
                Reliable acceptance evidence
                            │
           ┌────────────────┼────────────────┐
           ▼                ▼                ▼
    Semantic analysis   Aim resolution   Companion flow
           │                │                │
           ▼                ▼                │
    Safe commitments   Knowledge and trust   │
           │                │                │
           ▼                ▼                ▼
    Deferred creation   Expressive stories   Homecoming
           │                │                │
           ▼                └────────┬───────┘
    Incremental execution           ▼
           │                Three advancing trips
           │                        │
           └────────────┬───────────┘
                        ▼
                 Blind acceptance
                        ▼
              A voluntary fifth trip
```

---

# 12. What I would put people on immediately

After repairing the outstanding nightly failures, I would allocate the existing engineering capacity approximately as follows.

| Responsibility | Immediate assignment |
|---|---|
| Game lead | OR-13780 and OR-13781, one retained company across three consequential expeditions |
| Runtime and guidance | OR-14208, shadow search with the two knowledge defects as initial stress cases |
| Language | OR-13858 and conservative bounded analysis, then shared dependency inspection |
| Performance | OR-7850, OR-13911 and an experiment deferring deep-place construction before writing |
| Inherited defects and trust | OR-13948, identity collisions, remaining companion and visual families |
| World and authorship | Three situations composed around existing people, places and obligations |

The experimental visual work can continue within its existing independent remit.

I wouldn't open another large platform initiative until we've measured the results of these.

## The milestones I would look for next

| Measure | Current | Proposed next milestone |
|---|---:|---:|
| Open defects | 376 | Below 350 |
| Fresh first frame | 4.80 s | Below 3.5 s, with equivalent work |
| Ordinary turn median | 92 ms | Below 65 ms |
| Journey leg median | 17 ms | Below 12 ms |
| Basic-fault-free blind play | 1 recorded pass | Three consecutive passes above 60 |
| Advancing expeditions | Unproven | Three, over four builds and three seeds |
| Guidance extension | Frequent changes to existing cases | Three new stories with no new cases |
| Independent composition | Declarative composition | Independently initialized and inspectable world |

The intermediate performance figures are my proposed planning milestones. The original beta targets remain in force.

---

# Overall judgment

I think we're at the most promising architectural position we've reached so far.

We have meaningful separation of composition from play, a considerably stronger language inspection layer, experimentally validated incremental computation, a mechanism for deferred commitments, several genuine presentation-independent consumers, and a demonstrated way to dismantle complicated logic centres.

We also have almost 400 open defects, a red nightly, substantial performance debt and insufficient evidence that our extraordinarily rich world consistently produces engaging lives.

The danger now is pursuing more foundational capabilities simply because we're becoming quite good at building them.

**I'd make the next architectural objective the elimination of special cases and unnecessary computation, and the next product objective the creation of consequences worth returning for.**

Those two objectives should reinforce each other. A story that can be added without changing the aim machinery, whose distant rooms cost nothing until approached, whose consequences survive across expeditions, and which can be experienced through several clients would demonstrate almost everything we've been trying to achieve.

That is the proof I would organize the next stretch of work around.

*Review scope: I inspected local main, the register and its turnover, the latest recorded nightly, the new composition, guidance, language and performance implementations, and the stored cold-play results. I ran 22 focused tests and the additional in-memory semantic probes described above. I made no repository changes, and did not run the full nightly, world or browser suites. The latest 69 commits still await comparable nightly evidence.*
