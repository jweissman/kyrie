# The owner, 16 December (r4, morning): a hang at set-out, and an architecture review for sequencing

## The hang

Verbatim: "I noticed a hang after setting out (seeming p0 where game becomse unresponsive at very end of character
creation?)" — and, asked which life: "I'm not sure, I think just a human thief!"

Filed as OR-9200 (P0).

## The review

Verbatim ("In any case here's some arch review if it helps with our broader sequencing --"):

````text
Kyrie now looks like a structurally mature platform entering an integration-and-product phase. The architecture is no longer searching for its shape; the remaining work is making the established contracts complete, fast, and worthwhile in play.

I verified the central contracts directly: 22 focused tests pass for layer direction, one transaction, grounded-act commands, the gold invariant, typed inference ratchets, and engine-owned lens/fight questions across clients.

## Progress against the earlier goals

### One authoritative projection: largely achieved

This has advanced substantially.

The engine now owns:

- the current question;
- the resting menu;
- lens pages;
- every level of a fight’s hand;
- More and Back as counted rows;
- the grounded act behind a selectable row.

The terminal, runner and page now play the same lens pages rather than independently flattening or composing them. OR-8098 has closed on a census at zero for over-four menus, phantom rows and repeated intentions. Its remaining special cases have correctly become the narrower OR-9020.

This is no longer primarily an architectural risk. It is a bounded consistency cleanup.

### Command authority and integrity: strong

The command path now has:

- a client-supplied grounded act;
- validation against Campaign’s legal actions;
- one Session transaction;
- rollback across execution and telling;
- a composed command result;
- durable receipt and history.

New clients no longer need Presentation to recover an act from a row. Old transcript IDs still use the frame-based compatibility path, which is reasonable if kept isolated.

The next step is consolidation: make `CommandCoordinator` own the complete transaction contract rather than merely act resolution and result wrapping.

### Platform separation: structurally complete

The code holds:

- zero wrong-way layer edges;
- zero folder cycles;
- Tethys through the same public lifecycle;
- no generic runtime dependency on setting modules.

Only physical package extraction remains. That is no longer on the critical path. `kyrie-runtime` and `kyrie-player` should be extracted after their final contracts settle.

### Language evolution: nearly at its beta endpoint

Six of seven language gates are met:

- identity;
- binding;
- phase types;
- receipts;
- product-driven forms;
- direct silver construction.

OR-5201 is the sole remaining gate. The page’s inferred word reads have fallen from 46 to 5, and ID-spelling reads from 32 to 1. Recent commits also replaced player-layer parsing of change strings with `WorldChange`.

This is now a closure exercise, not a broad language-design program.

The larger authorial proof remains open: OR-8097 and OR-8721 show that the oubliette still does not read or play as a coherent script. That should become the next language milestone after semantic inference closes.

### Performance: improving, but still operationally immature

The latest official reading shows real movement:

- first frame: about 5.16 → 3.04 seconds;
- first act: about 5.3 → 3.16 seconds;
- decision: 20 → 18 ms.

But the targets remain unmet:

- first frame under 1 second;
- first act under 1.5 seconds;
- decision under 15 ms;
- still turn 68 ms versus 30;
- journey leg 13.7 ms versus 5;
- browser action under 300 ms p95.

The important maturity gain is diagnostic: broad caching and language parsing have been ruled out as primary solutions. The remaining costs are attributable to actual work—module installation, projection, narration, grounding, perception and watches.

### Product maturity: still the limiting dimension

The reference loop remains the weakest track:

- 17 supported first-hour P1s;
- gold can still lead into an impossible or fatal situation;
- combat remains trivial;
- the oubliette lacks coherent pacing;
- focus pages remain partly separate;
- gathering still takes too many presses;
- return does not reliably change the next expedition.

The 4-of-7 exit score understates structural progress but correctly identifies the two major failures: responsive play and played quality.

## The critical path

### 1. Restore the evidence floor

OR-8672 and OR-8924 remain first.

The broad suite has recently exposed real issues in:

- save integrity;
- browser journeys;
- page geometry;
- generated-source provenance;
- scene lowering;
- creation routes;
- world naming and seeded behavior.

Maturity requires every gating nightly shard and browser group to be green, or every excluded failure explicitly named and justified. OR-8706 should run beside this so the inner loop is affordable enough to use continuously.

### 2. Close the engine-page contract

OR-8098 is closed; do not reopen it as one large initiative. Finish OR-9020’s explicit remainder:

- riddle pages with More and Back counted;
- talk rows in the ruled order;
- Spectrum trade as one engine-hinted list;
- census coverage of every deeper page.

Also close the current lens-question propagation issue represented by OR-9021. The focused client-parity tests already pass at `HEAD`, so this should be a small filing-and-integration closure.

Then complete:

- OR-8669: focused cards and riddles remain in the one frame;
- OR-8133: gathering a pile is one act and its result tells the count.

Together these establish one question, one frame and one intention per press.

### 3. Finish the language/semantic boundary

Close OR-5201’s remaining five word reads and one ID read.

For every remaining case:

- if it determines behavior, add a typed field upstream;
- if it is punctuation or grammatical formatting only, classify it outside semantic inference;
- if it supports old captures, isolate it in the compatibility adapter.

Then finish the remaining OR-5203 narration families against the composed command result.

The invariant should be:

```text
Campaign/result says what happened.
Presentation decides how to say it.
No component recovers event kind from prose or ID spelling.
```

That closes the final language gate and stabilizes the eventual runtime/player package boundary.

### 4. Close gold rather than extending it

The new gold contract is excellent: every followed aim must have exactly one witnessed gold step, a grave-but-led step, or a stated frontier.

Use it to close OR-8094 and its newly exposed cases:

- OR-8980: Cloudtower’s missing requirement;
- OR-8981: gold leading a commoner into a fatal fight;
- the remaining deep-loop hang;
- any `AimStand` frontier still derived downstream.

The commoner failure is especially important. Gold continuity is not trustworthy if it is continuous but suicidally inappropriate. The authoritative `Stand` needs to represent both progress and capability:

```text
next step
obstruction
required means
danger relative to company
available help
map requirement
```

Presentation should only choose which row witnesses that semantic stand.

### 5. Continue startup work, but do not merely defer more

Lazy activation has the right invariant: held modules contribute nothing.

The failed “hold everything through first frame” experiment showed the next necessary order:

1. Activate deferred placements in canonical world order.
2. Batch all placements due at the same boundary.
3. Project once after the batch.
4. Add declared time-based activation for early hooks.
5. Split local hooks from distant bodies where authorially honest.
6. Reuse the prepared country in the browser worker.
7. Measure first frame and first act together.

A faster frame followed by a slower first act is not a gain.

This path advances OR-7850, OR-23, OR-1138 and OR-7110 together.

### 6. Reduce actual turn work

The ordinary turn is not slow because the same complete screen is accidentally built repeatedly. The expensive work is generally performed once.

The next cuts should be measured components:

1. Split perception into independently invalidated parts.
2. Split screen projection into situation, people, items, ways and marks.
3. Separate command-result narration from scene narration.
4. Increment legal grounding at the join:
   - push changed tuples into affected schemas;
   - stop at the first empty condition;
   - preserve identical grounded operators.
5. Apply the same nodes to journey presentation.
6. Compare every incremental result to full recomputation.

This is the critical path for the 68 ms still turn and 13.7 ms journey leg.

### 7. Join language proof with product repair

Treat OR-8097 and OR-8721 as one program:

- pace Wenna’s knowledge rather than dumping exposition;
- make what she needs and knows causally explicit;
- complete the oubliette in the script dialect;
- remove embedded page Kyr;
- preserve source identity into the command result;
- read the source aloud as an actual script;
- prove the same shared concepts in one contrasting adventure.

That provides both the missing authorial demonstration and a better first played situation.

### 8. Build the expedition loop after the lead is trustworthy

Then:

1. OR-8129: consequential first fights.
2. Design cost, reward, growth and return together.
3. Close OR-2053: a return changes the next departure.
4. Prove a perk and meaningful equipment in ordinary play.
5. Run the five-expedition walk.
6. Run rubric-v2 cold play only after known P1s fall.

The recent marsh variation work is useful as a generator probe, but it should not displace the reference loop or be counted as beta product maturity.

### 9. Extract packages last

Once the transaction and projection contracts settle:

- `kyrie-runtime`: Campaign, assembly, execution, command result, persistence;
- `kyrie-player`: Session, coordinator, questions, projections and narration.

At that point extraction is consolidation, not architectural discovery.

## Recommended immediate order

1. Green nightly and browser floor.
2. Close OR-9020/9021.
3. Close OR-5201 and the remaining typed narration.
4. Close OR-8094 using the gold contract, including capability-aware danger.
5. Complete coordinator/result/projection ownership.
6. Lazy activation with canonical batched take-up.
7. OR-8669 and OR-8133.
8. Incremental perception, screen, narration and grounding.
9. Oubliette language/product proof.
10. Combat–reward–growth–return vertical.
11. Package extraction.

The next maturity milestone should be:

> A grounded act executes through one atomic transaction, yields one complete semantic result and one engine page; its gold leads a capable player through a coherent, dangerous expedition and meaningful return, within the latency budgets.

That is now the shortest shared path across architecture, language, performance and product maturity.
````

## The lead's reading (21 December)

Taken as the sequencing for the rest of r4, with the hang ahead of all of it (P0). The three streams map to it so:
maturity takes 8 (incremental turn work: act-1221 now) and then 5–6; defects takes 4 (OR-8980, OR-8981 now:
gold that is capability-aware) and then 1 (the evidence floor: OR-8672, OR-8924); variation finishes its world-gate
round and then serves 7 and 10 (the oubliette program and the expedition vertical) rather than generator probes.
The lead's foreground: the hang, then 3 (OR-5201's remaining reads, OR-5203). 2's OR-9021 is closed (four3-1219).
