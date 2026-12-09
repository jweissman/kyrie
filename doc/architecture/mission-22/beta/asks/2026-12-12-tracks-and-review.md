# The owner's direction: three tracks, the inner loop, and a reviewer's reading of the architecture path (12 December)

The owner, verbatim:

> Okay, restarted both. Let's see if we can't get back on track. We really need to burn into this backlog if we're
> ever going to have any chance of getting in order so -- I think at least one track purely on defects; another track
> just on architecture/maturity/language work; then another builder working the sprint down (the same track you had a
> 'universal' builder working a stream of game/experience/content items). I also wanted to see if we could take a look
> at our test setup and landing process to see if anything could be streamlined since that does seem to affect our
> inner loop. Here's a reviewers idea about the arch path --

The review, verbatim:

---

The project has made real architectural progress, but the maturity record currently understates it. The critical path has shifted: Kyrie no longer chiefly needs more foundational architecture; it needs to finish connecting that architecture into one trustworthy, responsive, interesting loop.

The most important observation is that the current checkout is ahead of the generated health report:

- [STATUS.md](/home/jweissman/work/kyrie/doc/STATUS.md) was generated from `ef4761a03`.
- The current tree is at `573e75f96`, after consequence reporting, town topology, first-hour polish, shared belief/debt concepts, character-page work, and other material changes.
- The old report says 11 supported P1s out of 197; the current planning view says 14 out of 205. That increase is largely stricter discovery and expanded declaration, not simple regression.
- The old report says the consequence spine was future work; it now exists and its targeted tests pass.

So the first necessary action is not another design intervention. It is a fresh integrated reading of the current tree.

## Overall position

I would characterize the four tracks this way:

| Track | Position | Main remaining problem |
|---|---|---|
| Product maturity | Improving, still not demonstrated | The first hour is more coherent, but the expedition loop has not been replayed and accepted after the recent changes |
| Language | Substantial foundations, incomplete authorial proof | Identity and shared concepts exist; the dialect and repeated-concept migration must become a genuinely easier authoring method |
| Platform | Lifecycle proved, internal separation unfinished | Tethys proves portability, but 51 wrong-way edges, 28 cyclic edges, and client/session ownership debt remain |
| Integrity/performance | Semantic integrity advancing; latency still formally red | Consequences are now typed, but coverage policy is not yet mechanically airtight and no current integrated timing proves the budgets |

The project is not “loose because it lacks architecture” anymore. It is loose because several mature subsystems have not yet been closed into a single causal experience:

```text
author's intention
      ↓
bound action identity
      ↓
committed world change
      ↓
typed player-relevant consequence
      ↓
durable telling
      ↓
new opportunity / changed situation
      ↓
reason to undertake another expedition
```

The upper half of that chain is now considerably stronger. The lower half—what changed, why it mattered, and what becomes worth doing next—is still the product bottleneck.

## What has genuinely matured

### 1. Action semantics have acquired a real spine

The strongest architectural advance is no longer just aspirational. The current code carries:

- installation-qualified action identity;
- identity on committed events and receipts;
- typed consequences derived from committed changes;
- a consequence policy;
- consequence narration shared by every client;
- typed fight endings, falls, gains, and other narration events.

The central implementation is visible in [act-consequences.ts](/home/jweissman/work/kyrie/src/campaign/act-consequences.ts), [consequence-policy.ts](/home/jweissman/work/kyrie/src/campaign/consequence-policy.ts), and [told-consequences.ts](/home/jweissman/work/kyrie/src/presentation/told-consequences.ts).

I ran the focused identity, consequences, narration, text-inference, and Tethys boundary specifications: 29 tests passed. This is solid evidence that the architecture described in the sprint’s “one spine” section is now partially real, not merely planned.

### 2. The interface topology is becoming a product contract

Recent changes have reduced town fan-out, made quarters into real places, moved the phone frame toward one stable composition, and removed more client invention. That is the right kind of UI work: it simplifies the engine-owned situation instead of cosmetically rearranging one client.

OR-8098 is therefore no longer one undifferentiated problem. The town-topology portion has landed; talk, trade, paging, and frame-control remnants still need to be closed.

### 3. The language track has not actually been lost

It has been less visible because much of its progress arrived as semantic infrastructure:

- declaration identity;
- authoritative reference binding;
- parsed/bound/conformed phase distinctions;
- receipt-backed `once`/`done`;
- a script dialect;
- shared belief, testimony, fact, claim, and debt concepts;
- a real corpus conversion exercising those concepts.

The recent fading-hero work is particularly important. It replaces six private flags with shared concepts whose causal meaning can survive outside that one adventure. That is exactly the kind of “fewer, stronger concepts” maturity Kyr needs.

### 4. Portable-platform proof exists

The Tethys lifecycle spec passes without Imbar dependencies. That means the most important separation question—“can another rules-distinct world use the public lifecycle?”—has a positive answer.

This makes broad package extraction less urgent than it once was. Separation is still incomplete, but it is no longer the critical existential risk.

## Where the architecture is still weaker than it appears

### The consequence policy is useful, but not yet a trust contract

The new pipeline is the right architecture, but its present classification mechanism still contains policy debt:

- Many kernel relations are manually divided among `silent`, `covered`, `merged`, and `deferred`.
- Any namespaced relation containing `__` defaults to `covered`.
- “Covered” does not yet necessarily carry a mechanical witness identifying the line or page that covers it.
- Some coverage detection still consults the entities named by authored observation text.

The `name.includes('__') ? 'covered'` fallback is especially risky. It can turn an unknown setting-specific world change into an apparently accounted-for change without proving that the player was told. That is too permissive for the doctrine “trust contracts enforced mechanically.”

The mature form should make every committed relation fall into one of these cases:

1. It produces a typed consequence.
2. A typed authored event explicitly covers it.
3. It is declared internal bookkeeping by the relation’s owning schema.
4. It is deferred to a named focused page or transition.
5. Compilation or the continuity census fails.

There should be no “namespaced, therefore probably covered” escape hatch.

### Product maturity still lacks an integrated proof

The recent work closes many local failures, but the governing question remains unanswered: does a player willingly make a fifth expedition?

The current evidence cannot answer it:

- The owner’s recorded verdict remains 2/10 and predates much of this work.
- The cold score of 84 used the earlier rubric, which the project subsequently recognized as overly generous.
- The sprint correctly prohibits a fresh cold round while known P1s remain.
- The current owner-style routes have not yet been replayed against the full new composition.

This means the next maturity milestone is not “more features.” It is one repeatable life that proves preparation, danger, discovery, consequence, return, and a reason to go out again.

### Performance knowledge is stale

The official reading still reports every target unmet:

- first frame: 4.73 seconds;
- first act: 4.85 seconds;
- decision: 17 ms;
- ordinary still turn: 63 ms;
- journey leg: 17 ms;
- browser act: roughly 427–460 ms p95.

But the current code is materially newer than those measurements. The consequence pipeline also performs a before/after change analysis for each action, so it must be measured as part of the real command path rather than assumed cheap.

The immediate performance problem is therefore epistemic first, algorithmic second: obtain a quiet, current, staged measurement, then optimize the dominant stage.

## The adjusted critical path

### 1. Reconcile and measure the current tree

Before choosing more implementation:

- regenerate health and exit evidence from the current revision;
- rerun the owner-style supported routes;
- measure consequence coverage and unclassified committed writes;
- measure browser p95 and kept-country startup by stage;
- update the language gates to distinguish landed implementation from full acceptance.

This should produce one new baseline, not a planning exercise. It prevents work from being driven by already-closed rows or obsolete timing attributions.

### 2. Finish semantic closure

Treat OR-8131, OR-5203, and OR-5201 as one program until all three are genuinely closed.

Specific completion criteria:

- Every offered action carries its authoritative identity into the command.
- Every committed player-relevant change becomes a typed consequence.
- Every “covered” consequence has a typed witness, not sentence matching.
- Every narration merge operates on typed events.
- The continuity census fails on unknown or unwitnessed change classes.
- History preserves both what occurred and the words the player actually saw.
- Terminal, page, and runner agree without reinterpretation.
- Browser p95 does not regress.

This is the highest-leverage maturity work because it advances language semantics, integrity, client parity, observability, and player comprehension together.

### 3. Complete one causal expedition loop

After semantic closure, finish only the pieces needed for a second expedition to feel caused by the first:

1. Close OR-8094’s remaining gold-path loops and silent stops.
2. Finish OR-8098’s talk/trade/frame-control remainder.
3. Close OR-8133 through the consequence pipeline.
4. Make the first dungeon’s fights genuinely costly under OR-8129.
5. Make progression/perk selection occur on a real played route under OR-8123.
6. Ensure the return changes the settlement or the available preparation for the next departure.
7. Replay the same owner-style routes.
8. Only then run a new rubric-v2 cold round.

The acceptance question should be: “What specifically makes expedition two different because expedition one happened?” If the answer is only prose or new menu availability, the loop is not mature.

### 4. Advance language through one complete authoring demonstration

Do not attack all 58 adventures as a migration project yet.

Instead:

- finish the entire oubliette in the dialect;
- read the resulting source as an author would;
- count private flags, duplicated laws, control rules, and source hops eliminated;
- finish one shared concept across two contrasting adventures;
- preserve source identity and provenance through compilation and play;
- expose the trace through the minimal Studio slice;
- then decide the next form from the remaining repeated machinery.

The language gate should not prescribe “an act with a person” and “an act for gold” merely because those were once plausible examples. The next form should be whichever real corpus repetition deletes the most private control machinery while remaining readable.

The recent belief/testimony/debt work suggests a better sequence:

```text
script dialect
→ shared fictional concepts
→ semantic trace into runtime
→ inspect/edit/replay workflow
→ direct silver construction where generated families need it
```

That is a coherent language evolution story. It joins authorial experience to runtime semantics rather than adding syntax in isolation.

### 5. Measure, then cut performance

Once the consequence spine is stable:

- OR-7614 first: separate acknowledgment, first act, first way, and ordinary tail.
- Remove repeated module take-up or `Sittings` construction on the first way.
- Recheck the ordinary tail rather than optimizing only a spectacular cold path.
- OR-7850 next: measure restore, drawing, company installation, joined checks, settlement, and first frame independently in CI.
- Promote OR-8067 only if direct silver construction is shown to remove a dominant parsing/binding cost.

Every performance change should retain a semantic invariant: same action identities, offers, consequences, history, and world state.

### 6. Keep separation as a ratchet, not the main construction project

Close OR-7613 so attention state truly belongs to the session. After that:

- prevent new wrong-way dependencies;
- remove existing violations only when critical-path work touches the seam;
- extract a package only after its public contract is exercised by both Westernesse and Tethys;
- do not interrupt the first-hour loop for directory movement.

The portable-platform exit is already structurally proved. The remaining 51 edges and 28 cyclic edges matter, but they are debt to retire systematically, not the immediate blocker to a mature beta.

## What I would deprioritize

For now I would hold:

- mass conversion of all 58 adventures;
- Kyrie TV;
- broad Studio functionality beyond source → edit → lint → replay;
- generalized model checking before the fragment horizon is cheap;
- further package extraction;
- new visual surfaces beyond defects in the supported loop;
- new world breadth that is not discovered through a causal hook.

The corpus census already found the core problem: 58 adventures can be nominally placed while essentially none are reachable in the reference hex. “All content installed” is therefore a misleading maturity measure. Prove three adventures—one found by exploration, one through a keeper, one through evidence—and require that undiscovered material adds no body, rules, actors, startup cost, or menu rows.

## The next disciplined milestone

I would define the next milestone as:

> One owner-style life can prepare, descend, face a costly fight, discover something, acquire or lose something, return, see every relevant consequence clearly told, and encounter a materially changed reason to depart again—within the latency budgets, through the same semantic rows on every client.

That milestone cuts across all four maturity dimensions:

- Product: a coherent expedition and return.
- Language: the situation is authored in the dialect using shared concepts.
- Integrity: committed changes are classified, witnessed, narrated, and durable.
- Platform: every client consumes the same session-owned frame.
- Performance: the exact integrated route is measured and held.

That is now the shortest path to platform maturity. The architecture is sufficiently advanced to stop treating architecture itself as the product; the work should now force the architecture to pay rent in one complete, trustworthy life.

---

## The lead's calls (12 December)

- **Taken as the architecture track's order:** (1) one fresh integrated reading of the current tree (STATUS, the
  continuity census, staged timings); (2) semantic closure as one program, OR-8131 + OR-5203 + OR-5201, its first cut
  the `__ → covered` fallback replaced by a witnessed classification that fails the census when unknown; (3) the
  oubliette finished in the dialect as the one complete authoring demonstration; (4) measure, then cut (OR-7614,
  OR-7850); separation held as a ratchet.
- **Taken as the sprint track's order:** the causal expedition loop, the reviewer's seven steps (OR-8094, OR-8098's
  remainder, OR-8133, OR-8129, OR-8123, the return changing the town, OR-8170's conversion), after the character
  page's slice 4, which is half built.
- **The defects track:** the buglist's open defects by priority, the supported slice first, each closed on its spec.
- **Held, as the reviewer advises:** mass conversion of the 58 adventures, Kyrie TV, Studio beyond source → edit →
  lint → replay, model checking, package extraction, new surfaces, new breadth without a causal hook.
- **The inner loop and landing:** the lead's own study in the foreground (doc/architecture/mission-22/beta/
  inner-loop-2026-12-12.md), its cuts landed as they are found.
