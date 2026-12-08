# The critical path reframed: an external review the owner passed on

**The owner, 8 December (night)**, verbatim:

````text
Here's the feedback -- 

Grain of salt since external review but maybe something useful in there for us
````

**The review**, verbatim as the owner pasted it:

````text
The critical path has changed because the project finally has fresh acceptance evidence. The increase from six to fifteen supported-slice P1s is mostly discovery, not regression: two cold rounds and the owner’s play exposed contracts the old measurements were not seeing.

The project should now stop framing maturity as “advance language, platform, performance, and integrity in parallel.” The better frame is:

> Build one causal, trustworthy, responsive expedition loop; use it to force the language and platform into their mature shape.

The fifth expedition remains the north star, but it is too distant to schedule work directly. The immediate product milestone should be:

> A new player understands why they are in danger, can act on an offered intention in one press, returns with a durable change, and willingly chooses a second expedition.

That is narrower, observable, and currently blocked by identifiable code and product contracts.

## Current position

### Product evidence is healthier, even though the defect count rose

The December 5 careful-reader completed three expeditions, rated continuation 3/4, and named concrete unresolved reasons to return: the glyph, king’s door, Pendle, and the Lull. That proves the underlying loop can work.

The newer opening has changed the experience substantially, however, and the current evidence found:

- the opening’s premise is unclear;
- actions can promise a specific conversational act but only open a talk page;
- important aims are buried;
- the Bonfire’s promise is not durable;
- the fight page is incoherent;
- presentation can flash, clip, or lose focus.

So the product problem is no longer “there is no loop.” It is:

> The loop’s causality and interaction grammar are not consistently legible.

That is a much better problem to have—and a much more useful maturity driver.

### Integrity has moved from parity to promise fidelity

Client parity and engine authority are largely established. The new failures occur at a higher semantic level:

- a row says it will do something but instead opens another page;
- an aim leads somewhere no presently legal act advances it;
- an earned promise is not kept;
- a job is followed under the wrong conditions;
- a dangerous opening exists without a reason the world holds;
- rule semantics differ between the host and reference interpreter.

These are all versions of one contract:

> A player-visible promise must have one semantic cause, one execution path, and one durable consequence.

That should become the central definition of integrity.

### Performance knowledge has improved

The kept-country start is now measured at about 1.97 seconds, with a useful breakdown:

- asking where the life begins: 138 ms;
- region drawing/writing taken up again: about 390 ms;
- composition: about 1,059 ms;
  - country restore/copy: 115 ms;
  - company installation: 340 ms;
  - last kit and settling: 220 ms;
  - joined check: 130 ms;
- first frame: 274 ms.

This is enough to define a concrete route to OR-7850.

Other investigations eliminated false leads:

- `offered()` is already retained per world, so caching it again is not the performance solution;
- forecast trials showed no current hotspot;
- skipping map charting produced a large apparent gain, but broke 35 specs because engine navigation still implicitly depends on map-derived data.

That last result is architecturally important. It means:

> “The map is hidden” is not yet equivalent to “the map capability is absent.”

Subtractability is blocked by ownership, not a conditional.

### The language remains ahead of its scorecard and behind its intended architecture

The compiler phases, symbol table, `once`/`done`, scene scripts, and settled rules have landed, but:

- the official language gates do not describe the landed slices accurately;
- binding remains partly a side table rather than an authoritative runtime representation;
- `done(action)` still lowers to a private relation latch;
- generators still hand 3,738 declarations across the boundary as Kyr text;
- the host and reference interpreter disagree about rules at module start;
- 22 of 59 adventures are in scene form.

So “finish language evolution” is not a useful goal. The next language goal should be:

> Make one player-visible intention survive intact from script source to committed consequence.

The conversation defect OR-2324 is an excellent proving case.

# Reframed goals

## 1. Product: causal continuation, not content volume

Old framing:

- make five expeditions;
- add encounters, variation, economy, and openings.

Better framing:

> Prove one complete causal loop whose next expedition is wanted for a reason produced by the previous one.

The loop should prove:

1. the opening has a world-state cause;
2. dialogue communicates that cause;
3. a row’s words correspond to the act it performs;
4. the act changes the world;
5. the return acknowledges that change;
6. the change creates a specific next desire;
7. the second departure is easy to find.

Several openings should wait. OR-8023 would multiply confusion if OR-8022’s single opening is not first made causally coherent.

Likewise, more adventure content should wait unless it strengthens this chain.

## 2. Integrity: promise fidelity

Instead of treating integrity as a broad collection of parity, replay, determinism, and continuity checks, define its player-facing unit:

```text
invitation
  → selectable row
  → committed act
  → world change
  → durable receipt
  → later consequence
```

Every link should retain semantic identity. This reframes several current P1s as one program:

- OR-2324: invitation and act differ;
- OR-8003: a follow row is worded as a deed rather than a question;
- OR-7987: a promise is not durable;
- OR-7537/OR-7989: guidance does not lead to the currently useful act;
- OR-5201/OR-5203: downstream meaning is inferred from words;
- OR-8022: the situation lacks a causal world-state premise.

This is the integrity critical path.

## 3. Language: intention-preserving authoring

The language goal should not be “more forms” or even “all references bound.” It should be:

> An author can state an intention, cause, and consequence once, and every runtime and presentation layer preserves them.

The first proof should use the talk/action problem:

- an authored topic or compound action has a stable identity;
- the row carries the intended operation, not merely a label;
- selecting “Ask Wenna X” either asks X or is labelled “Talk to Wenna”;
- the continuation into the talk page is engine-owned;
- the question is already selected when appropriate;
- narration knows what occurred from the event, not the sentence;
- replay and save preserve the same action identity.

This would advance:

- Action/Topic binding;
- OR-2324;
- OR-5201;
- engine-owned questions;
- semantic tracing;
- one-projection integrity.

That is much more valuable than a mechanically isolated new syntax form.

## 4. Performance: disappearance at two seams

Keep exactly two performance objectives active:

1. a kept country to first frame under one second;
2. an ordinary browser act under 300 ms p95.

But treat them as separate programs.

For startup, the critical path is installation and settling:

```text
persist region drawing
  → restore country without copying unaffected structures
  → install only company delta
  → validate only joined delta
  → settle once
  → project only affected player state
```

For acts, the p95 is still concentrated in first ways and module take-up, not ordinary simulation:

```text
prepare likely take-up while player reads
  → batch installation
  → incremental joined check
  → no hidden instrument work
  → changed projection sections only
```

Do not commission a broad incremental engine yet. Prove it on the first-way case that currently breaks OR-7614.

## 5. Platform: subtractability before packages

The failed map optimization clarifies the real platform goal.

Old framing:

- `kyrie-runtime`;
- `kyrie-player`;
- zero wrong-way edges;
- no cycles.

Better framing:

> A capability absent from the engine page has no runtime or presentation cost and no client substitutes for it.

The map is the first proof:

1. `MapRows` owns all map ways;
2. ordinary travel consumes engine navigation data that is not secretly a rendered map;
3. clients compose no ways;
4. when no map is earned or open, charting and itinerary presentation are absent;
5. journey behavior remains identical;
6. the 147 → 27 ms gain can land without breaking navigation specs.

This puts OR-7610 before OR-7965. The attempted optimization was directionally right but skipped the ownership prerequisite.

Similarly, OR-7613 should complete session ownership of attention before any further UI/player extraction.

Package extraction should follow these proofs, not lead them.

## 6. Authoring maturity: scripts as leverage, not conversion percentage

“22 of 59 adventures raised” is useful progress, but 59/59 is not by itself a maturity outcome.

Reframe OR-7825 as:

> Reference content is story-first, and each conversion either deletes legacy machinery or demonstrates a missing language capability.

Prioritize conversions in this order:

1. the current opening;
2. the home and return;
3. the reference dungeon’s first two expeditions;
4. the conversations exhibiting OR-2324;
5. content used by the cold-player routes;
6. the remaining corpus in batches.

For each conversion, require:

- stable IDs unchanged;
- reach unchanged;
- prose and choices intentionally reviewed;
- no embedded coordinate work unless spatially necessary;
- language friction filed;
- legacy source deleted.

The authoring guide should be rewritten story-first after these reference slices establish the form authors should imitate—not merely after an arbitrary percentage.

# The actual critical path

## Gate 0: restore the project’s ability to know its state

This is the first blocker.

The health page is still reporting December 4 while the supported gate has moved from six to fifteen P1s. The nightly also found OR-7975: the host and reference interpreter disagree at module start.

Before another architecture campaign:

1. resolve OR-7975 without weakening the oracle;
2. return the nightly to producing current readings;
3. refresh health and exit artifacts;
4. reconcile the language rows through OR-7951;
5. make the current fifteen-defect supported gate visible everywhere.

A stale readiness score must not determine priority.

## Gate 1: burn down the fresh cold-round P1s by failure family

Do not run another broad cold player yet. The standing cadence says the last round’s P1s come down first.

### Family A: action honesty

- OR-2324;
- OR-8003.

Fix these through one semantic Action/Topic path. This is the strongest shared product/language slice.

### Family B: guidance continuity

- OR-7537;
- OR-7989;
- any remaining OR-8040 progress wording.

The rule should be: gold leads to the nearest currently legal act that advances the followed aim. If none exists, it leads to the prerequisite or quietly stops.

### Family C: durable world truth

- OR-7987;
- the opening premise, OR-8022.

A promise or present-tense consequence must exist as world state, not only prose.

### Family D: basic presentation trust

- OR-8021;
- OR-7976;
- OR-7978;
- OR-8024.

These are not an aesthetic campaign. They are visible breaks in continuity: flashes, focus that never settles, and a fight page whose pieces do not explain one another.

Combat redesign OR-8025 should remain a design task until the existing page’s head is coherent. Avoid implementing action meters, AP, or a new combat system before deciding what information a fight must communicate.

## Gate 2: replay the same acceptance routes

Once these P1 families close:

- replay the gold-follower;
- replay the impatient phone player;
- require their routes as lower-rung tests;
- then run one new cold round of a stated kind;
- ask specifically whether the player chooses the second expedition and why.

The immediate success condition is not a rubric score. It is a concrete, causally grounded desire to leave home again.

## Gate 3: close the startup seam

Drive OR-7850 using its measured parts:

1. persist the region drawing beside the country;
2. make the joined check delta-only;
3. remove duplicate whole projection/settling;
4. make company installation proportional to the company;
5. remeasure after every landing.

A plausible budget allocation under one second would be:

| Stage | Budget |
|---|---:|
| Resolve beginning | 75 ms |
| Restore country and drawing | 125 ms |
| Install company/origin/kits | 300 ms |
| Check and settle delta | 200 ms |
| First screen/frame | 250 ms |
| Margin | 50 ms |

The exact allocation can move, but it prevents one stage from consuming the entire target.

## Gate 4: make the talk/action slice semantically complete

This is the next language maturity landing after the urgent product repairs:

1. reconcile the broad rows;
2. make Action/Topic binding authoritative;
3. carry identity into the selected row;
4. execute the promised question in one press;
5. emit a typed committed event;
6. remove one text-inference consumer;
7. preserve source provenance;
8. hold compile, bind, and startup budgets.

Then implement a real committed-action receipt and delete the `done_<id>` latch for that slice.

## Gate 5: establish true subtractability

After OR-7610:

- re-land the hidden-map optimization on the correct boundary;
- prove travel without map presentation;
- ensure map rows are the only map controls;
- remove chart/itinerary work from mapless frames.

Then use the same pattern for other optional instruments.

## Gate 6: direct silver construction

Only once binding identity is authoritative:

1. choose one generated reference-country family;
2. emit declaration values rather than Kyr text;
3. run them through the same binder/conformer;
4. compare semantic output with the text path;
5. delete the writer and associated parse/cache path;
6. ratchet 3,738 generated-text declarations downward.

This is the shared route to language maturity, platform separation, and fresh-process performance.

# How I would operate the streams now

Keep the two active directions, but make their work much more explicit.

### Game stream

Burn down the acceptance failures in the current opening and interface:

- action honesty;
- guidance;
- flash/focus;
- coherent fight head.

No new surface until the current cold-round P1s are closed.

### World stream

Strengthen one causal loop:

- cause the opening;
- keep the Bonfire’s promise;
- make the return change the next departure;
- ensure the second expedition has a specific unresolved object.

No second opening until the first is causally sound.

### Instruments stream

Strict sequence:

1. OR-7975 and fresh nightly evidence;
2. OR-7951 register reconciliation;
3. OR-7850 kept-country startup;
4. Action/Topic semantic slice through OR-2324/OR-5201;
5. OR-7610 → OR-7965 subtractable map;
6. OR-7614 first-way/browser p95;
7. first direct-silver generator.

This is deliberately one Instruments item at a time.

# What I would stop using as primary goals

For now, I would demote these from goal status to diagnostic status:

- total live defects;
- total wanted scenarios;
- percentage of represented capabilities;
- total scene-script conversions;
- wrong-way edge count;
- package count;
- total generated Kyr declarations;
- the stale 3-of-7 readiness score.

They remain valuable measurements. They do not tell us what to do next.

# Bottom line

The new evidence suggests the project is closer to a compelling loop than the raw defect count implies, but farther from semantic maturity than the strong parity and replay machinery imply.

The critical path is now:

```text
restore fresh evidence
  → make offered intentions honest
  → make their causes and consequences durable
  → prove a wanted second expedition
  → remove the startup wait
  → carry Action identity end-to-end
  → make optional capabilities truly subtractable
  → replace generated text with bound silver values
```

That path advances product quality, language expressivity, integrity, performance, and platform separation through the same small reference experience.
````

**The lead's reading** (taken with the owner's grain of salt; adopted where tonight's evidence agrees):

- Adopted: integrity as promise fidelity (one cause, one path, one durable consequence); the cold-round P1s burned
  down by family (A action honesty: OR-2324, OR-8003; B guidance: OR-7537, OR-7989, OR-8040; C durable truth: OR-7987,
  OR-8022; D presentation trust: OR-8021, OR-7976, OR-7978, OR-8024); OR-8023 (several openings) waits on OR-8022;
  OR-8025 stays a design until the fight's head is coherent; OR-7610 (map ownership) before OR-7965's cut is re-landed;
  the scene-form conversions ordered by the reference experience, each deleting legacy source, rather than by count.
- Gate 0 is under way: OR-7975 fixed on rest-1213 (oracle 0 differ; CI pending); the nightly read and filed on
  7 December; the health and exit pages still to be refreshed, and OR-7951 still to be reconciled.
- Kept, against the review: the cache registry (OR-7971) runs on, because the owner asked for footprint rewards in the
  same night's ask (asks/2026-12-08-three-streams.md); and tonight's wanderer round, already begun, is read as
  evidence, but no further cold round runs before Gate 1's families close.
- The Instruments stream takes the review's sequence after the registry: OR-7951, then OR-7850, then the Action/Topic
  slice through OR-2324 and OR-5201.

**Rows:** OR-2324, OR-8003, OR-7537, OR-7989, OR-8040, OR-7987, OR-8022, OR-8021, OR-7976, OR-7978, OR-8024, OR-7975,
OR-7951, OR-7850, OR-7610, OR-7965, OR-7614, OR-7825, OR-8023 (held), OR-8025 (design).
