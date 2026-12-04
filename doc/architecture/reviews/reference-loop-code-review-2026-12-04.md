# The reference loop: code-grounded review

4 December 2026. Read-only review of `main` at `a01e0354a6c8`.

## Executive judgment

Kyrie has a distinctive game at its centre: a poor company prepares, goes into one persistent dangerous place,
learns how it works, returns changed, and uses that change to attempt something it could not attempt before. The
combination of literary attention, material problem-solving, retreat, persistent consequences and a world not
organized around the protagonist is coherent. It is more specific than a generic simulation-first RPG.

The implementation can already realize that game. The stock adit opening is the strongest proof: light changes what
can be perceived and how danger resolves; a person can become practical help; defeating the danger reveals a tool;
the tool substitutes for the helper; a wonder is both evocative and materially consequential; and a careless route
remains possible at a cost. The problem is not lack of engine capability.

The present risk is a mismatch between three slices:

1. the best-authored slice, which gives attention a causal and dramatic payoff;
2. the most-instrumented slice, which measures facts, options, danger, coin and traversal over five expeditions; and
3. the supported product slice, whose owner's verdict is still that no fifth expedition was willingly made.

The machinery proves trust and structural activity better than it proves changed intention. Presentation reconstructs
large amounts of fictional intent from lowered rows; the expedition gate records state change more readily than a new
reason to care; the economy proves affordability more readily than desire; and the dungeon generator guarantees an
inventory of good components more readily than their dramatic composition.

The recommendation is not a new system. Author one causal spine through the first three expeditions, measure how each
return changes the next departure's decisions, compress only settled traversal, and finish the provenance path that
lets a builder see why a row is promoted. Use those proofs to simplify inference only where a repeated authorial
obligation is demonstrated.

## Scope and method

This review read the current mission, status, doctrine, sprint and architecture map; traced the player-frame,
affordance, promotion, aim-continuity, session and screen paths; inspected Kyr's retained semantic records and the
language audit; read the adit opening and its feature pin; and traced the five-expedition, return, economy, ladder and
deep-generation instruments. It made no changes and ran no tests.

The principal code and evidence were:

- `data/openings/adit/opening.kyr` and `test/features/world/under-the-fall.pin.test.ts`;
- `src/presentation/player-frame.ts`, `affordances.ts`, `promotion.ts` and `aim-continuity.ts`;
- `packages/kyr-lang/src/semantic-record.ts`;
- `scripts/quantity/expeditions.ts`, `returns.ts`, `earnings.ts`, `ladder.ts` and `measures.ts`;
- `src/world/deep/deep-pacing.ts` and `test/features/world/the-big-dungeon.pin.test.ts`;
- the open feature rows OR-1390, OR-2053, OR-4441, OR-1446, OR-1461 and OA-11.

## What should be preserved

### One authoritative projection

`PlayerFrame` works out one immutable row set for a player revision and memoizes named readings from it. Its comment
records the concrete defect it replaced: some forty asks in twenty-seven files, eleven a turn on the golden walk.
Browser, terminal, runner, screen and narration now share one authority. This is load-bearing architecture, not
incidental complexity.

### Presentation rules learned from play

`Promotion` is not an arbitrary score. Its tiers and capacity rules encode observed failures: light before an attack
in darkness; room for an aim's true step; no crowd of talks displacing the map; no one subject occupying the menu;
marked opportunities preferred without losing urgent needs. `Obligations` and `FourWhys` make displacement
inspectable. Any simplification must preserve these learned contracts.

### Honest separation of evidence

The status page distinguishes structural proof, cold play and human acceptance. The quantity gate deliberately keeps
several loop readings as reports because they do not yet warrant a ratchet. The project also keeps OR-2053 open even
though five expeditions and their fact changes are measured. That honesty is a major asset.

### High-level authorial meaning

Kyr's `SemanticRecord` retains a high-level declaration's kind, words, source span, provenance, participants, phases,
requirements, effects, lowered declarations, transitions, read/write sets and the calls it serves. The record is made
by lowering, so it cannot drift independently from compilation. This is the right basis for better explanation and
safer authoring.

## Finding 1: the adit is the product's best structural exemplar

**Evidence.** `Situation under_the_fall` names five incidents and a core obstacle in the order a player encounters
them. The lowered world then makes their relationships real:

- darkness withholds the normal passage, while groping is a costly substitute;
- light reveals food and changes the badger from a fight to the end into a yielding bout;
- Dai's fear can become willingness and companionship;
- the badger's disturbed sett reveals a crowbar;
- Dai and the crowbar are alternative means of lifting the prop;
- the starstone rewards attention with wonder, knowledge and lasting light;
- leaving Dai and proceeding blind remains possible and harmful.

The feature pin proves an attentive route, a careless route and the change in combat stakes. It selects only rows the
frame actually offers and checks durable world facts after each consequential act.

**Limit.** The pin proves availability and causality, not comprehension or curiosity. Its attentive route is a
regex-scripted sequence, and it draws a full world to prove a compact episode.

**Mitigation.** Treat this episode as an authoring and review template. For each principal expedition episode ask:

1. What is initially perceptible?
2. What changes when the player attends?
3. What new plan becomes possible?
4. What substitutes exist?
5. What does proceeding without understanding cost?
6. What survives the scene and matters later?

This is an editorial test over ordinary Kyr, not a request for another runtime.

## Finding 2: presentation reconstructs intent that the author has already expressed

**Evidence.** `Affordances` derives candidates and their reasons from legal choices, bindings, schemas, knowledge,
places, aims, history, prices and company needs. `Promotion` then ranks them, fills a four-row capacity under subject
and kind constraints, substitutes marked opportunities for weaker rows, and meets scene obligations. `AimContinuity`
repairs the followed route through darkness, danger, maps, closed ways, retreat and return.

This is defensible inference, but it is broad. A new fictional idiom can require presentation to recognize another
lowered pattern. Small changes to lowering can alter which reason is inferred even where the authored situation did
not change.

Meanwhile, `SemanticRecord` already retains situations, occasions, promises, routes and their participants, phases,
effects and serving calls. By design these records are compiler/tool evidence, not runtime truth. Presentation
therefore cannot simply consult them, nor should it become a second executor of source semantics.

**Mitigation.** Complete the direction already chosen by the language audit: high-level forms lower intent into typed
transition and action-row metadata. A legal row may carry the identity of the process and phase it serves, its
participant role, whether it advances, resolves, complicates or substitutes, and the expected affected facts.
Promotion remains the authority over what fits now; it no longer has to rediscover why the row matters.

OA-11's development view, “why is this gold?”, is the right first slice. Before adding another promotion category, a
builder should be able to inspect a row's source process, participant, phase, reason and expected resolution. Where
that explanation cannot be made from authoritative evidence, the missing semantic boundary is exposed directly.

## Finding 3: the loop measures changed state more strongly than changed intention

**Evidence.** `QuantityExpeditions` is a substantial automated player. It prepares, follows the first lead, stages at
the dungeon, delves under a cautious policy, distinguishes decisions from traversal and administration, retreats for
health and mortal danger, returns, sells, and records each trip.

`QuantityReturns.compare`, however, reduces a return to four counts:

- selected world facts added or removed in the reference loop;
- facts newly known by the company;
- the change in the number of able dungeon bands;
- newly added relationship or memory facts.

The “new options” count records newly offered command ids at selected staging places. A new purchase, a new attack and
a new route can each increase it despite having different strategic meaning. The repository correctly leaves OR-2053
open: nothing yet proves that the last expedition changed the next departure's preparation, route, relationship,
capability, danger or interpretation.

**Mitigation.** Add a typed departure-state comparison rather than another aggregate score. For every return, name at
least one causally linked change in:

| Dimension | Meaningful evidence |
|---|---|
| Preparation | a newly relevant choice, not merely a newly legal purchase |
| Route | a shortcut, opened barrier, changed approach or newly intelligible destination |
| Company | a recruit, opinion, obligation, absence, injury or changed relationship |
| Capability | a capacity around which the next expedition can be planned |
| Danger | a threat removed, moved, identified, strengthened or made avoidable |
| Interpretation | evidence that changes what the expedition appears to be about |

Each difference should cite the event in the preceding expedition that caused it. This is OR-2053's existing
acceptance made concrete; it need not become a new register row.

## Finding 4: the economy proves affordability more readily than desire

**Evidence.** `QuantityEarnings` asks whether the first expedition is profitable, whether a fifty-coin debt becomes
payable, whether the second return affords a ware the first did not, and whether the start remains poor. The ladder
groups wares into price rungs. `DeepPacing.treasure` gives rooms a base purse adjusted by depth and generosity, while
the world gate holds the first, second and deeper levels to escalating value bands.

These are useful balance constraints. They do not show that the newly affordable ware answers a desire created by
play. Raising treasure near the second stair could pass the affordability measure while leaving the expedition's
meaning unchanged.

**Mitigation.** Give each reference-loop price rung a small number of legible objects whose need was demonstrated
before purchase: better light after a known depth defeated the last light; armour after a witnessed near-death; a
specialist after an unresolved obstacle; a tool after a discovered mechanism; recovery after a durable injury.

Measure the causal chain as well as the price:

- the ware was shown before it became affordable;
- previous play established why it mattered;
- it was chosen within the next two departures;
- it enabled a materially different approach;
- it retained utility afterward.

OR-4441 is stronger than another treasure adjustment: the rescued delver's word, the king's door and the missing
party make the third expedition a different question. That authored consequence should be the critical path.

## Finding 5: the dungeon generator guarantees inventory, not composition

**Evidence.** The Big Dungeon pin proves six or more reachable floors, increasing wardens, hoards, riddles,
forewarned traps, camps, leads, climbs and deterministic variation across purposes and seeds. It explicitly starts no
world; several assertions inspect the generated Kyr text with regular expressions.

That is a good cheap generator contract. It cannot prove that the warden, riddle, trap, camp and hoard bear on one
another, that evidence above prepares the player for below, or that retreat changes later interpretation. A dungeon
can satisfy the census while still feeling like a succession of generated obligations.

**Mitigation.** Preserve generated topology, bands, traps, treasure and side rooms, but author one causal spine across
the first three expeditions. A plausible existing spine is:

1. discover that another party entered and retreated;
2. encounter what they changed, rescue or confront a survivor, and learn why the sealed door matters;
3. return with the person or capability suited to that door and meet the consequence of the prior intervention.

Seeds may vary the route and local problems without varying away the questions and consequences that make a return
necessary. This follows the standing rule that authored content is written for variation.

## Finding 6: repeated traversal is a more immediate experience cost than imperfect recommendation

**Evidence.** OR-1461 records traversal and administration at 74 percent of post-first-expedition moves. OR-1911
records roughly the same share after the way down was made safe, with about twenty-one traversal presses per later
trip below. Some of this is an instrument artifact, but it reveals that the player repeatedly expresses settled
intentions between decisions.

**Mitigation.** Compress traversal only across known, unchanged ground:

- every segment is known and materially passable;
- no unresolved decision lies on the route;
- world time, needs and autonomous events still advance leg by leg;
- an interruption or relevant change stops at its first meaningful point;
- the player remains spatially oriented when control returns.

This is not teleportation. It is one engine act for an already chosen plan, with the simulation retaining every leg.
The existing journey, receipt, watch and known-room instruments are sufficient to verify it. It directly serves the
doctrine by removing interface work between decisions.

## Finding 7: performance has the right instruments but lacks a current explanatory headline

**Evidence.** `Costs` attributes parsing, binding, installation, generation, campaign load, session start, rows,
screen, narration, legal actions, execution, journey and checkpoint work. `WalkTimings` distinguishes cold start,
prepared-world take-up, first frame, first act, decisions, ordinary turns, runner legs and page-hosted legs.

The current status nevertheless reports 7.14 seconds to the first frame and none of the five mission targets met. The
maintained performance narrative still foregrounds October measurements, which do not explain the supported path's
present seven seconds.

**Mitigation.** Put the current start-stage breakdown beside the headline reading and fix its dominant stage:

- installation/compilation: ship or cache a versioned conformed bundle;
- composition: prepare the reference world before Play while preserving seed, save and restart identity;
- projection: invalidate readings by their dependencies instead of rebuilding broad projections;
- browser transfer or keeping: narrow protocol and checkpoint payloads at the receipt boundary.

Do not optimize `Promotion` because it is large. The existing cost boundaries should first demonstrate that it is
material to the unmet budget.

## Planning implications

The existing plan already contains the principal work. This review recommends an order, not new intake:

1. **OR-4441:** author the third expedition as a different dramatic question, built from the second return.
2. **OR-2053:** compare departure decision topology and cite the preceding expedition's cause.
3. **OR-1461 / OR-1911:** compress settled traversal without compressing world time or interruptions.
4. **OA-11:** expose authoritative provenance for promotion and gold.
5. Use OA-11's evidence to consolidate presentation inference only where a repeated missing semantic is proved.
6. Publish the current start-stage breakdown and address its dominant cost.
7. Broaden dungeon generation only after the authored three-expedition spine is compelling.

The governing trade-off is straightforward. Procedural breadth makes the world larger; authored causality makes the
next expedition necessary. Until a player willingly makes the fifth, the latter should win.

## Documentation observations

Two small documentation discrepancies appeared during the review:

- `doc/architecture/README.md` still locates Kyr under `src/lang` and names `src/ui/promotion.ts`; Kyr now lives in
  `packages/kyr-lang`, and promotion in `src/presentation`.
- The status block written on 4 December cites a cold-play round dated 5 December. If intentional because of the
  report's source clock, it should say so; otherwise it weakens an otherwise carefully sourced health page.

These are housekeeping observations, not architectural findings.
