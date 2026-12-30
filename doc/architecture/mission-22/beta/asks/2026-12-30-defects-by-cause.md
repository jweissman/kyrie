# How the inherited defects are brought down (the owner, 30 December, night)

> Here's some strategy ideas for defect reduction if it's useful too --

The review that came with it is given word for word, but for the paths of its links and its headings, set one level lower.
What was taken from it is DR-639; the causes are OR-13924 to OR-13930, and each defect it names is marked as waiting on its
cause in register-kinds.json (`blockedBy`).

Yes. I think there is a substantially better way to attack the 389 than working through them in priority order. And I think the defect backlog actually tells us something important about where the architecture is still immature.

**We have become quite good at fixing newly discovered problems, but remarkably little of that work is retiring the existing backlog.** Several of the underlying architectural problems are still generating variations of defects we have already fixed elsewhere.

I would make defect reduction a fourth major engineering initiative alongside language evolution, platform separation and performance, with an explicit preference for work that advances multiple initiatives simultaneously.

### 1. The backlog is barely turning over

I compared the register at `649fd22e0a`, the end of December 28, with the current `6c763362a1`.

| Buglist movement | Count |
|---|---:|
| Previously live | 367 |
| Previously live and still live | **365** |
| Previously live and since closed | **2** |
| Newly filed | 89 |
| Newly filed and already closed | 83 |
| Newly filed and still open | 6 |
| Currently live | 371 |

This comparison covers the buglist itself, including deferred rows. The full **389 open defects** comprise 370 open buglist entries and 19 defects now residing in feature files. There is one additional deferred defect.

We're resolving approximately 93% of the newly filed buglist rows in that interval, while retiring just over half a percent of the inherited backlog.

That's a very different diagnosis from insufficient engineering throughput. We're spending considerable effort discovering and repairing problems without systematically revisiting the accumulated stock.

The current distribution is also revealing.

| Area | Open defects |
|---|---:|
| Undertakings | 69 |
| Fight | 38 |
| Page UI | 37 |
| Travel | 23 |
| Adventures | 22 |
| Prose | 21 |
| Testing | 19 |
| Atlas | 18 |
| World | 17 |
| Authoring | 14 |
| Everything else | 111 |
| **Total** | **389** |

There are 245 P2, 143 P3 and one P4. The instruments report no remaining P0/P1 defects.

The first three areas account for 37% of all open defects. But even these categories obscure the more useful groupings, because the same underlying problem frequently crosses capabilities.

### 2. We've already tried this, and it worked

One particularly valuable older review is [The causes under the open defects](../../../../../doc/architecture/mission-22/beta/2026-12-26-defect-causes.md). It deserves to become a recurring engineering exercise.

The review identified groups of defects that might share a repair. Five of its principal interventions were subsequently attempted.

| Underlying cause | Expected closures | Actual closures |
|---|---:|---:|
| Incorrect detection of narrative progress | 8 | 5 |
| Dialogue selection ignoring shared circumstances | 5 | 3 |
| Inconsistent scrolling and clipping | 5 | 5 |
| Failure to lead toward someone who can unblock an aim | 5 | 1 |
| Insufficiently scoped caches and random draws | 4 | 4 |
| **Total** | **27** | **18** |

That's quite encouraging. Five interventions retired eighteen rows. It also gives us a useful calibration for evaluating future estimates. The apparent size of a defect family generally exceeds the number of defects a single change will close.

I've gone through the current open rows again, looked at the relevant implementations, and tried some small reproductions. Here are the families I would pursue now.

---

### 3. The highest-leverage repair families

#### A. Make recommendations account for their consequences

**Five immediate candidates** — OR-11755, OR-12095, OR-11713, OR-11545, OR-11329.

This is probably where I would start.

The player is variously directed to a bed that sleeps through an appointment, an inn that cannot currently provide lodging, a shrine that immediately sends them away again, or another night's sleep that confers no benefit.

There is a particularly instructive example in [aim-waits.ts](../../../../../src/presentation/aim-waits.ts) (line 162).

```ts
return comes !== undefined
  && comes > campaign.elapsed
  && comes - campaign.elapsed < this.night;

private static readonly night = 8 * 6;
```

The presenter assumes eight hours of sleep.

The actual [lodging action](../../../../../data/rules/services.kyr) (line 16) uses `untilMorning(clock)`, whose [implementation](../../../../../src/time/fictional-time.ts) (line 58) permits a sleep lasting between six and eighteen hours, depending on the time.

I reproduced this using the existing [needs-answered fixture](../../../../../test/small/needs-answered.test.ts) (line 104), changing the objective to require a bell to be rung at 10 p.m.

| Current time | Recommended action | Wake time under lodging rules |
|---|---|---|
| 8 a.m. | Go to bed | 4 p.m. |
| 1 p.m. | Go to bed | 7 a.m. tomorrow |
| 2 p.m. | Go to bed | 7 a.m. tomorrow |
| 3 p.m. | Wait for the bell | — |

I also played through the 2 p.m. recommendation and confirmed that the actual lodging action woke the company at 7 a.m. the following day.

The existing regression test passes because its particular appointment happens to fall inside the eight-hour approximation.

**The deeper problem is that the presenter carries a second implementation of part of the simulation.**

I would introduce a small, read-only assessment of a proposed rest, derived from the same semantics as the action itself.

It should establish:

- Whether the company can reach the proposed bed.
- Whether lodging will be available on arrival.
- Whether it can afford the service.
- When it will wake.
- Whether the rest will achieve the desired recovery or development.
- Whether it will miss something important.

Use that assessment consistently in the recommendation, the approach to the bed, the service itself and the explanation of any conflict.

This gives us a concrete start on a much bigger architectural capability: **the engine understanding the prospective consequences of its own actions.**

I would test all five reports against this change. I've reproduced the underlying deadline defect, although the original seeded reports still need independent verification.

#### B. Give darkness a coherent resolution strategy

**Four candidates** — OR-11036, OR-12532, OR-13215, OR-10868.

These are variations of a very recognizable failure:

- The player is led into a lit dead end and back again.
- Gold alternates between two rooms when the light runs out.
- The player is encouraged to light successive objects in a place where no flame can illuminate anything.
- Both lighting the torch and escaping into daylight are presented as the singular next step.

[CompanyLight](../../../../../src/presentation/company-light.ts) (line 66) currently has a wonderfully revealing predicate.

```ts
private static seen(w: World, here: string, id: string): boolean {
  return id !== here && !Lights.unlit(w, id);
}
```

A place being lit is a much weaker condition than going there resolving the company's predicament.

The actual reasoning is distributed between [CompanyLight](../../../../../src/presentation/company-light.ts), [AimNeeds](../../../../../src/presentation/aim-needs.ts) and [AimKindle](../../../../../src/presentation/aim-kindle.ts).

I'd consolidate the decision into a small assessment with ordered alternatives.

1. Can the company proceed directly toward its objective into daylight?
2. Can an available light actually illuminate this place?
3. Is there a known, reachable supply of useful light?
4. Is there a lit refuge with a useful onward route?
5. Otherwise, explain the obstruction and leave the legitimate alternatives available.

The selected answer should produce both the recommendation and its explanation.

**Acceptance:** following the recommendation either improves the relevant condition, advances the aim, or explains a genuine obstruction. A two-room loop with an unchanged situation must fail the test.

#### C. Establish a common way to pursue prerequisites

**Three immediate recruitment candidates** — OR-10869, OR-12661, OR-11693.

There is a much larger family behind these.

The company is told that a fight requires help. Depending on the location, it can be led to a helper, led past an inn where someone would join, or told that nothing bears on its aim despite knowing a suitable person two doors away.

Look at the interaction between [AimMeanwhile](../../../../../src/presentation/aim-meanwhile.ts) (line 281) and [HandsSought](../../../../../src/presentation/hands-sought.ts) (line 35). There are several local decisions about who can help, how far away they are, which site has been entered and whether to offer a journey.

I'd like to see the engine express something structurally equivalent to:

```text
Current aim       Enter the lower chambers
Obstruction       The company is outmatched
Prerequisite      Obtain assistance
Known resolution  Ask Hob to join
Next step         Cross the green
Completion        Return to the original aim
```

The big payoff comes when the same representation works for obtaining food, paying for passage, finding a healer, acquiring a key or waiting for a particular hour.

Start with recruitment and rest. Derive the common representation from those two implementations once they work.

This could eventually remove a significant amount of complexity from the undertaking machinery.

#### D. Make the language's semantic analysis consistent

**Four immediate candidates** — OR-11553, OR-11554, OR-11556, OR-11557.

This is the best combined language-maturity and defect-reduction opportunity I found.

I reproduced two of these directly against the compiler.

| Fragment | Current behaviour |
|---|---|
| `Query loop() means loop().` | Correctly rejected |
| `Query loop() means count(loop()) >= 1.` | Accepted |
| A rule comparing an unbound `n(?x)` | Correctly rejected |
| `Query many() means n(?x) >= 1.` | Accepted |

The reason for the recursive case is apparent in [query-cycles.ts](../../../../../packages/kyr-lang/src/query-cycles.ts) (line 18). Its dependency traversal handles calls, negation and conjunction/disjunction, then returns an empty result for everything else. A query underneath an aggregate inside a comparison escapes detection.

[ModuleCompiler](../../../../../packages/kyr-lang/src/module-compiler.ts) (line 110) also checks query bodies differently from the corresponding rule conditions.

The other two defects concern downstream consumers inspecting predicates. For example, [CoinReading](../../../../../src/presentation/coin-reading.ts) (line 16) looks structurally for price comparisons. Giving the equivalent condition a Query name can make its meaning disappear from the presentation.

I would make two related changes.

1. **An exhaustive, scope-aware traversal of Kyr expressions**, shared by dependency analysis and binding validation.
2. **A common semantic inspection interface**, through which the presentation and authoring tools can inspect named and inline conditions consistently.

The second needs to preserve parameter substitution, variable scope, alternatives and negation. It shouldn't indiscriminately flatten everything into conjunctions.

The existing [named-condition contract](../../../../../test/small/named-condition-contract.test.ts) is an excellent starting point.

This work gives authors something extremely valuable: the freedom to refactor a complicated condition into a named abstraction without changing the behaviour of the rest of the platform.

#### E. Unify route offers and route execution

**Two immediate candidates** — OR-10747 and OR-11053, with wider implications for Atlas validity.

One report describes 28 map marks across eight routes pointing to places whose opening passage cannot be taken. Another describes offered journeys being refused on selection.

The separation is visible between [Itinerary](../../../../../src/presentation/itinerary.ts) (line 249), which builds the map's plans, and [Travel.step](../../../../../src/session/travel.ts) (line 124), which checks the actual grounded movement command and additional restrictions.

I would distinguish three things in the engine:

- A destination the company knows about.
- A route the company knows about.
- A journey the company can actually begin now.

The third should require the same initial-leg assessment used by execution. Later journey interruptions remain legitimate.

This also has a performance benefit if implemented carefully. Compute the available departures once per relevant world revision, index them by passage and destination, and reuse that result across map offers. Avoid grounding movement separately for every destination.

It is a particularly good example of making the existing architecture pay for itself.

#### F. Reserve personal identities at the country level

**Three candidates** — OR-11231, OR-12020, OR-12919.

The player meets different people with the same given name because the generation of origins, town inhabitants, hirelings and deeper sites does not consistently share the same reservation scope.

There is already machinery for this in [StoryPeople](../../../../../src/world/story-people.ts) and [StoryCasts.drawApart](../../../../../src/campaign/story-casts.ts) (line 49).

I'd extend the existing machinery so that the country assembly plan owns stable name reservations covering:

- People explicitly named by the origin.
- Generated inhabitants.
- People generated by installed adventures.
- Companions and hirelings.
- People belonging to deferred sites.

This has a useful connection to deferred generation. We should be able to commit to the identity of someone living under the hill without materializing the entire adventure under the hill.

Test the same world with different realization orders, and verify both uniqueness and deterministic identity.

This is precisely the kind of work I would like to see coming out of the world-database initiative.

#### G. Systematically eliminate presentation clipping

**Five immediate fight candidates** — OR-11146, OR-11147, OR-11330, OR-11633, OR-11634.

These include party names, telegraphed attacks, costs, risks and controls falling outside the available viewport.

The fight card has numerous container-specific adaptations, including explicit truncation in [fight-card.css](../../../../../web/reader/fight-card.css) (line 217).

I'd treat the remaining cases as a common information-priority problem. Establish which information must always survive, which can have a shorter representation, and which can move to a secondary view.

Then hold the contract across a fixed matrix of:

- 390 portrait and 844 landscape.
- 1024 and 1280 desktop.
- Normal and larger text.
- One and four party members.
- Long names and long action consequences.

There are also **fourteen still-open visual defects** identified in the December 26 review that could be reassessed by extending the existing contact-sheet coverage to the map's route card, Options and larger text.

We don't know how many of those fourteen still reproduce. A single scheduled visual investigation could settle their status.

---

### 4. There is probably a meaningful backlog of already-fixed defects

This deserves its own workstream.

For example, [OR-11361](../../../../../doc/architecture/bugs.md) (line 1112) says that a person seen in a subsequently installed country is forgotten unless spoken to, and guidance differs after reloading.

Meanwhile [OR-12073](../../../../../doc/architecture/bugs.md) (line 214) describes a remarkably similar problem that has already been fixed.

I ran the existing [seen-in-joined-country tests](../../../../../test/small/seen-in-joined-country.test.ts) (line 66), and additionally checked the actual gold guidance before and after checkpoint restoration using the same fixture.

| Location | Live session | Restored session |
|---|---|---|
| Cellar | To the hall | To the hall |
| Hall | To the hearth | To the hearth |

The person had been seen without being spoken to.

This looks like a strong candidate for closure by extending the existing regression test to cover guidance after restoration and linking the old row to the proof.

I suspect there are considerably more of these.

I would give a builder responsibility for finding older open rows whose affected implementation has undergone a subsequent repair, starting with the following:

- The undertaking and gold-continuity rewrites.
- Company recall and installed-world knowledge.
- The recent fight presentation changes.
- The named-condition work.
- Movement and travel legality.
- The newer world-generation isolation fixes.

For each candidate, replay the original reproduction against current main. If it passes, retain the cheapest appropriate proof and close it. If it fails, we've acquired a current reproduction.

That is valuable work even when it retires no rows.

### 5. The larger architectural opportunity

Stepping back, a considerable portion of this backlog seems to arise from **different subsystems trying to infer the same truth independently**.

| Question | Current source of disagreement | Desired authority |
|---|---|---|
| Can I do this? | Offer versus execution | Grounded action legality |
| Will this help me? | Recommendation versus actual consequence | Action assessment |
| Can I get there? | Route planning versus movement | Executable first leg |
| What am I missing? | Individual presenter heuristics | Semantic condition analysis |
| Who do I know? | Installed modules versus historical knowledge | Company knowledge projection |
| What should I do next? | Competing local promotion rules | One resolved recommendation |
| Who lives here? | Independent generation passes | World assembly commitments |

These are also some of the most promising intersections with our broader maturity goals.

I would particularly invest in three pieces of architecture.

#### 1. Action assessment

A cheap, read-only description of the relevant consequences and conditions of an action.

It needs to be selective. We shouldn't have to clone the world and simulate every possible action to render a page. Duration, resource requirements and deterministic effects can usually be established more cheaply. Uncertain outcomes should remain uncertain.

#### 2. Prerequisite resolution

A way to retain the player's aim while pursuing an intermediate condition that would make it possible.

The information needed for the next step should come from known world facts, the company's capabilities and the available actions. A missing prerequisite becomes something the engine can help with consistently.

#### 3. Semantic inspection of authored rules

The language should provide enough structured information for other layers to understand the conditions and effects that authors express.

This is the foundation for better diagnostics, more meaningful Atlas indicators, reliable recommendations and genuinely composable authoring.

These three capabilities reinforce one another. They would also give the presenter a much smaller job.

I would develop them through the concrete defect families above, resisting a general-purpose planning engine until those implementations establish what it actually needs to do.

---

### 6. How I would organize the next burn-down

The seven families above identify **26 distinct immediate defect candidates**, plus fourteen additional visual rechecks and the remembered-person case.

That gives us a reasonably concrete first investigation of **41 existing rows**. It does not establish that 41 can be closed immediately.

I would run the following sequence.

| Order | Intervention | Candidates | Primary payoff |
|---|---|---:|---|
| 1 | Replay inherited defects against subsequent repairs | 15 identified | Cheap verified closures |
| 2 | Rest consequences and availability | 5 | Trust and simulation consistency |
| 3 | Query validation and semantic inspection | 4 | Language integrity |
| 4 | Darkness and usable escape | 4 | Guidance reliability |
| 5 | Fight information layout | 5 | Readability and trust |
| 6 | Recruitment prerequisites | 3 | Undertaking architecture |
| 7 | Country-wide identity reservation | 3 | World assembly |
| 8 | Executable route offers | 2 | Atlas and performance |
| | **Total** | **41** | |

The first four could proceed as a small set of independent investigations, respecting the existing active-queue limits.

I'd set **15–25 verified inherited closures** as a reasonable first target for this batch. That's a planning estimate informed by the previous family-repair exercise, not a prediction of which rows will pass.

After that, repeat the exercise against the remaining set, prioritizing the next recurring causes.

### 7. Change the instruments so this effort actually persists

There are a few small changes to the engineering process that I think are essential.

#### Measure inherited backlog separately

Every reporting interval should show:

| Metric | Purpose |
|---|---|
| Open at beginning | Fixed cohort |
| Previously open and now closed | Actual backlog retirement |
| Newly discovered | Inflow |
| Newly discovered and repaired | Responsiveness |
| Reopened | Reliability of previous repairs |
| Remaining open | Net position |

The existing total obscures the difference between fixing twenty old defects and discovering twenty new ones that are immediately repaired.

I would make inherited retirement one of the weekly quality measures.

#### Record common causes mechanically

The existing `blockedBy` machinery is useful, but I found only 21 of the 389 open defects associated with it.

Extend the existing register metadata to represent shared causes, with links to the actual repair and regression specification. Keep the individual defect IDs and acceptance conditions.

This would allow a generated view along the lines of:

```text
Rest assessment
    5 open reports
    3 distinct failure modes
    1 shared implementation
    1 parameterized regression suite
```

No additional manually synchronized planning document is necessary.

#### Require a family search before repairing a recurring defect

When a builder encounters a new gold loop, missed appointment, impossible journey or clipped fight card, search the existing register for related open reports before making the repair.

Test those reports against the proposed change.

The marginal cost of checking another manifestation is particularly low while someone already has the relevant implementation in their head.

#### Preserve discovery

I wouldn't slow down cold play or discourage filing defects to improve the number. Both would weaken our trust in the resulting product.

I would reserve approximately a third of near-term engineering capacity for inherited defect families until we establish sustained downward movement, while retaining the existing precedence for urgent failures.

---

### 8. What would success look like?

I would think in stages.

| Milestone | Engineering objective |
|---|---|
| **389 → 350** | Revalidate stale reports and repair the most obvious shared semantic discrepancies |
| **350 → 300** | Consolidate guidance, route legality, presentation constraints and language inspection |
| **300 → 200** | Address deeper prerequisite resolution, knowledge boundaries, fight forecasting and long-running actions |
| **Below 200** | Increasingly concentrate on individual authored situations, unusual interactions and experience quality |

These are proposed milestones. The later stages will require fresh analysis of the remaining rows and the rate of new discovery.

The important thing is that the first sixty or ninety closures should leave us with a meaningfully stronger platform.

**My strongest recommendation is to start with the bed.** It is almost a miniature of the entire architectural problem. The authored language knows how long the action takes. The simulation implements it correctly. The presentation independently approximates it. That approximation causes the player to miss something important. A regression test exists and passes.

Repairing that discrepancy properly gives us an entry point into action assessment, semantic reuse, trustworthy recommendations and eventually cheaper incremental evaluation.

That's the kind of defect reduction that could make the next hundred capabilities substantially easier to build.

*Review scope: I inspected the current register and relevant source paths, compared historical register snapshots, ran five focused existing tests successfully, and performed additional in-memory compiler, lodging and restoration probes. I haven't changed the checkout or closed any register rows. The broader seeded and visual candidates still require their individual acceptance checks.*
