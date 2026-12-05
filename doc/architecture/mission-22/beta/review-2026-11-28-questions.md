# Questions the architecture is not asking yet (the seventh review, 28 November)

An external architecture review shared by the owner on 28 November, after the sixth ("One authoritative player model",
platform-separation.md). It is kept whole below. The lead's reading, and the register rows it became, are at the end.

## 1. What is the unit of retained state?

The project carefully measures time, but it is only beginning to treat memory and retention as architectural concerns.
The quality baseline now records roughly 921 MB of heap retained by a turn, which is large enough to deserve a causal
model rather than ordinary optimization.

The important questions are:

- Which objects belong to a campaign, installation, world revision, player revision, or process?
- Which caches are bounded, and by what?
- What becomes unreachable after a turn?
- Does a generated region remain because the world needs it, or because a cache captured it?
- Can a cache retain an old `World`, compiled module, frame, or creature store through a closure?
- What is retained after ten expeditions rather than one golden walk?

`WeakMap<Campaign, …>` prevents campaigns themselves from being retained accidentally, but it does not prevent a live
campaign from retaining every historical revision through nested values.

I would add a retention map parallel to the performance map:

| Lifetime | Examples | Required bound |
|---|---|---|
| Process | parsed shared rules, immutable assets | explicit LRU or permanent justification |
| Installation | compiled domain, catalogs | released with installation |
| Campaign | durable world indexes | proportional to realized world |
| Revision | rows, projection, screen | one or a small fixed number |
| Command | speculative state, traces | released at commit/undo |
| Request | temporary grouping/render values | released after response |

The proof should be a repeated-turn and repeated-expedition heap plateau, with retained-object attribution when it
fails.

## 2. What is reconstructible, and what is authoritative?

The system has many valuable derived objects: compiled modules; projected creature facts; player revisions; screens;
charts; grounded actions; narration leaves; presentation resources.

But the architecture does not yet appear to have one explicit classification of data as:

1. durable authority;
2. durable historical evidence;
3. reconstructible compiled artifact;
4. disposable projection;
5. cache.

That distinction affects saves, memory, invalidation, debugging, and compatibility.

For example, narration is correctly durable because it preserves what the player saw. A screen should generally be
reconstructible. A compiled module may be reconstructible but expensive. A command receipt is historical evidence. A
player revision is disposable.

I would require every major type to answer:

```text
Owner:
Lifetime:
Persisted:
Reconstructible from:
Invalidated by:
Identity:
Safe to share:
```

This is more useful than another package diagram. It exposes objects that currently have ambiguous status.

## 3. Can the engine explain why nothing happened?

The architecture is increasingly good at explaining what ran, but mature simulations also need negative causality:

- Why was this action absent?
- Why did this rule not wake?
- Why did the journey continue?
- Why did the Atlas not mark this row?
- Why did an undertaking not advance?
- Why was this NPC not perceived?
- Why was a cached result reused?

This matters because many Kyrie failures are absences: no useful act, no consequence, no way forward, no mark, no
changed expedition.

A causal trace that records only fired rules cannot diagnose those failures. Conversely, recording every failed
predicate is too expensive and noisy.

The missing architectural question is: what bounded counterfactual evidence should each boundary preserve?

A useful model might record, on demand:

```ts
type Refusal =
  | { kind: "missing-fact"; query: TypedQuery }
  | { kind: "unknown-to-player"; fact: FactRef }
  | { kind: "unmet-capability"; capability: CapabilityRef }
  | { kind: "out-of-scope"; question: QuestionId }
  | { kind: "unchanged-dependency"; dependency: ReadKey };
```

This would serve the dev oracle, author tooling, test failures, and performance diagnostics without putting verbose
traces into normal play.

## 4. What is the architecture of attention?

`ArrivalAttention` is an excellent beginning, but attention is broader than travel interruption.

The game's doctrine is fundamentally about attention:

- What becomes prominent?
- What remains available but quiet?
- What earns interruption?
- What is remembered later?
- What should disappear after being answered?
- What makes the next act feel causally connected?

Today these decisions are distributed among promotion, marks, aims, narration, questions, journey interruption, and
menu grouping. They share a design purpose but do not yet appear to share an explicit semantic contract.

I would ask whether "attention" should become a first-class result—not a universal scoring system, but a small
vocabulary:

```ts
type AttentionClaim = {
  subject: EntityRef;
  reason:
    | "danger"
    | "answer"
    | "discovery"
    | "consequence"
    | "promise"
    | "need"
    | "change";
  witness: CausalRef;
  urgency: "interrupt" | "promote" | "available" | "remember";
};
```

This could unify: journey stopping; four promoted menu items; Atlas witnesses; "what changed" after an act; journal
pips; continuation after conversation.

The risk is creating a generic relevance engine. The guardrail is that every claim must have a concrete witness, and
each consumer retains its own simple policy.

## 5. Does the architecture support subtraction?

Most architectural plans describe how to add capabilities. Compactification asks a different question: can a
capability be absent cleanly?

Examples: no map until found; no journal without a scribe; no encyclopedia without a library; no calling in a civic
domain; no fantasy currency; no lenses; no long-distance routes in the reference slice.

This is a strong test of modularity. An optional feature should not mean: it is fully calculated and hidden; empty
arrays are threaded everywhere; a default fantasy implementation silently supplies it; clients still carry its state
machine; tests require its whole dependency horizon.

For each optional instrument, I would test three properties:

1. It contributes no controls.
2. Its projection is not computed.
3. Its dependencies need not be installed.

That is a more demanding and useful definition of modularity than successful imports.

## 6. What is the cost of changing a rule?

The project measures runtime cost and test duration, but not change amplification.

A mature architecture should make a small semantic change small to implement and prove. Useful measures might include:
files changed for one new Kyr effect; layers touched for one new engine question; tests booting a whole campaign for one
rule change; clients changed for one new activity; switch statements edited for one new relation or command kind;
generated artifacts needing refresh.

This would reveal architectural friction that latency profiles cannot.

A practical "change budget" could be tested through representative exercises: add one new knowledge-producing act; add
one nonfantasy resource; add one focused question; add one journey interruption; add one setting-specific presentation
resource.

If each requires edits across runtime, presentation, page, terminal, and test harnesses, the boundary is not mature
even if layer lint passes.

## 7. How does the system behave under cancellation and supersession?

The command model covers commit and undo, but browser-driven systems also face: a world generation superseded by
restart; a route calculation made stale while pending; a save completing after a newer save; background frontier
preparation finishing for the wrong game; a player closing or reloading during expansion; worker messages arriving out
of order.

`EngineHost` already uses game IDs and delayed saving in places, suggesting these are real concerns. But they deserve
one explicit concurrency contract.

Every asynchronous operation should declare: the revision/game it belongs to; whether it may commit after
supersession; how cancellation is observed; whether its result is immutable and reusable; what happens if cancellation
occurs after external work but before publication.

The invariant should be: stale work may finish, but it cannot become authoritative.

## 8. Is determinism defined narrowly enough?

"Same seed, same world" is insufficient once the system includes: lazy realization; background preparation; multiple
campaigns; keyed randomness; async module installation; caches; locale-sensitive ordering; optional projections.

The stronger question is: which observations must be invariant under irrelevant execution order?

Examples:

- Opening the map before talking should not alter later random treasure.
- Running Westernesse beside another campaign should not alter either.
- A warm cache should not alter semantics.
- Inspecting a prospective Outcome should not consume randomness.
- Background frontier preparation should produce the same result as foreground realization.
- Building a screen twice should not change any later draw.

This suggests schedule-independence properties, not only replay tests:

```text
A then inspect then B == A then B
warm execution == cold execution
campaign X interleaved with Y == X alone
background realization == foreground realization
```

These would uncover hidden coupling that ordinary seeded walks miss.

## 9. Where does editorial meaning live after compilation?

Semantic tracing is a declared direction, but I would press it further. The real authorability question is not simply
whether `Occasion` survives lowering. It is whether an author can inspect the running world using the concepts they
wrote.

Can the system answer: which authored situation is active? Which incident just advanced? Which promise created this
gold lead? Which source line created this row? Which generated template supplied this person? Which consequence
fulfilled or contradicted the authored intention? What part of this experience is authored, generated, or inferred?

If diagnostics stop at generated rule IDs, the language remains operationally low-level even if its syntax is
expressive.

The gold standard is a round trip:

```text
authored declaration
  → compiled semantic object
  → runtime causal record
  → player-facing consequence
  → author inspection at the original declaration
```

That should be proved with one substantial process before adding more grammar.

## 10. Does the architecture make the fifth expedition different?

This is the most important product-level architectural question.

The system is very capable at producing breadth: countries, routes, situations, people, rules, and views. The new
reference direction asks for depth in one place. That requires architectural support for: persistent depletion and
replenishment; partial knowledge; altered routes; changed inhabitants; escalating resistance; recovery between
expeditions; new affordances from learned capabilities; consequences that change preparation; lazy depth that remains
deterministic.

If the world architecture treats an expedition as merely another walk through installed content, editorial work will
fight the engine.

I would model the reference loop explicitly as a state-transition test:

```text
expedition N
  preparation state
  → dungeon state encountered
  → irreversible changes
  → knowledge/resources gained
  → town response
  → newly meaningful preparation for N+1
```

The acceptance is not five different transcripts. It is that each return changes the decision topology of the next
departure.

## 11. Are the instruments themselves current enough to govern?

There is visible drift:

- `STATUS.md` still reports 1,123 rows and 488 live, while the generated view reports 1,848 and 763.
- `performance-map.md` is dated 25 November and reports a 74 ms leg, while the current quality baseline reports 53 ms
  in CI.
- Several architectural documents describe work now closed.

The register remains authoritative, but stale summaries distort prioritization. Instrument maturity needs a freshness
contract: generated documents carry source revision; checked-in generated views fail when stale; narrative status
states the date of its last reconciliation; closed architecture steps disappear from "next" recommendations; current
measurements are linked to the run that produced them.

This is not documentation polish. A maturity program governed by stale evidence will repeatedly choose yesterday's
bottleneck.

## Where I would expand the maturity program

Alongside the current frame-tree and performance work, I would add four architectural investigations:

1. **Retention and lifetime map.** Explain the 921 MB heap baseline and establish repeated-expedition plateaus.
2. **Attention contract.** Test whether arrival, promotion, post-act continuation, marks, and journal memory can share
   witnessed attention claims without acquiring a generic scoring system.
3. **Schedule-independence suite.** Prove cold/warm, inspected/uninspected, interleaved/isolated, and
   background/foreground equivalence.
4. **Fifth-expedition transition model.** Identify which runtime objects carry persistent dungeon change, recovery,
   knowledge, and newly opened preparation.

The broader architectural question I would keep asking is:

> Does this structure merely make the current implementation cleaner, or does it make consequential play cheaper to
> author, faster to execute, easier to explain, and more capable of becoming different the next time the player
> returns?

## The lead's reading (28 November)

The four investigations are adopted into the maturity programme as rows. So are the freshness contract (§11), whose
drift is confirmed (STATUS.md still says "As of 23 November"), subtraction (§5) and negative causality (§3). The rows
are listed below. They sit behind the sixth review's frame tree and the active queue (planning.json), never displacing
a live defect.

How they meet work already in hand:

- **§1, retention:** OR-1740's fix (a life let go) was the first plateau proof for one life. The map generalises it.
- **§3, negative causality:** it is the other half of the Atlas epistemology census (atlas-1128). That census asks
  "why is this mark justified"; this asks "why is this one absent".
- **§4, attention:** the six consumers it names are the frame tree's promotion, the Atlas witnesses and ArrivalAttention.
  A witnessed claim is the census's own unit.
- **§5, subtraction:** it is the owner's ruling that a life begins with nothing and the diamond absorbs the rail,
  stated as a test.
- **§8, schedule independence:** last night's boundary-coexist proof (campaign X interleaved with Y equals X alone) and
  the horizons plan's "eager-equal at every install" are two of its four properties already.
- **§10, the fifth expedition:** the world gate now has five expeditions on three lives, all reaching the fifth. The
  transition model asks the stronger question: does each return change the next departure's decisions?

Rows (28 November):
- OR-2050, the retention and lifetime map;
- OR-2051, the attention contract;
- OR-2052, the schedule-independence suite;
- OR-2053, the fifth-expedition transition model;
- OR-2054, the instruments' freshness;
- OR-2055, bounded negative causality;
- OR-2056, subtraction;
- OR-2057, each major type's classification.
