# The owner, 15 December, night: an architecture review, and the close of the revision

The owner's words, verbatim, with the review they passed on:

> Please do cleanup the old rows the spin-down review flagged; and yes feel free to purge quarantined tests if they
> have replacements. But agree overall with recommendations on (1). For (2) let's capture something if we can in the
> regsiter. As for (4) note we have several days until the close of the sprint (although you should probably plan to
> just work single-file and not spin up a helper once this one is finished and mostly just prep for handover).
> However, here's some more architecture thoughts on (3) --

The review, as passed on:

````text
The current checkout is much more mature architecturally than the generated health page suggests. The platform spine is nearing its beta endpoint; the language track has just delivered two major lifts; performance now has specific causes rather than a vague “engine is slow” problem. The limiting factor is increasingly the integration of those gains into a compelling reference loop.

One caution: the generated health reading is from an older revision than `HEAD`. It still reports OR-8067 and OR-6503 as blocked and layer debt at 34 edges/11 cycles, while newer commits and the handover show direct-silver construction landed, the `with` form broadly migrated, cycles at zero, and wrong-way edges reduced close to the floor. The next nightly reconciliation should change several gates.

## Current position

| Track | Position | Main blocker |
|---|---|---|
| Architectural integrity | Strong | Remaining semantic inference and incomplete consequence closure |
| Platform separation | Beta proof essentially achieved | Contract/package consolidation, not basic portability |
| Language evolution | Strong foundations; now producing leverage | Finish Gate 5, eliminate text inference, complete the dialect |
| Performance | Diagnosed, materially unresolved | Eager module installation, cast selection, journey/frame recomputation |
| Product maturity | Weakest track | The expedition chain breaks after the opening and first fight |
| Delivery maturity | Recently exposed as fragile | Nightly remained red while push CI was green |

The project has crossed from “architecture under construction” into “architecture awaiting closure and exploitation.”

## 1. Architecture and platform

### What is now strong

The core architecture has substantial proof:

- one engine-owned question and action projection;
- clients make no independent semantic decisions;
- strict Atlas census passes;
- action identity survives binding, installation, event and receipt;
- phase types distinguish parsed, bound, conformed and installed forms;
- committed-action receipts replace private `done_*` latches;
- Tethys runs through the same public lifecycle without Imbar;
- runtime and player layers no longer import setting files;
- canon, realisation, catalog, creatures and generation now pass through ports;
- folder cycles have reportedly reached zero;
- generated declarations can enter assembly directly as values.

The platform is therefore no longer blocked on proving that it can host another world. It can.

The remaining package count—only `kyr-lang` exists of the intended three—is less concerning than the old layer debt was. Package extraction can now follow proved obligations instead of guessing boundaries.

### What remains immature

There are still two different meanings of “platform complete”:

1. **Portable lifecycle:** essentially proved.
2. **Independently maintainable packages:** not yet achieved.

The public seams exist, but the repository has not finished turning them into `kyrie-runtime` and `kyrie-player`. That should happen after the remaining critical contracts stabilize:

- event/consequence contract;
- session/player-page contract;
- campaign assembly and lazy-install contract;
- presentation graph contract.

Extracting before those settle would mostly convert moving internal boundaries into package churn.

### Platform critical path

1. Reconcile the current layer census and close the now-satisfied separation rows.
2. Finish the consequence/event contract.
3. Finish lazy module installation as an assembly contract.
4. Make the session’s page/frame contract the `kyrie-player` boundary.
5. Extract `kyrie-runtime` around campaign assembly, execution, receipts and persistence.
6. Extract `kyrie-player` around session, questions, presentation and creation.
7. Prove both packages with Westernesse and Tethys before moving more directories.

The call: package extraction is a consolidation track, not the next blocker to beta maturity.

## 2. Language evolution

This track has advanced considerably.

### Gates 0–4 are genuinely strong

Kyr now has:

- one action system;
- stable declaration identity and source spans;
- authoritative import/reference binding;
- typed compiler phases;
- receipt-backed `once` and `done`;
- runtime traces that retain an action’s installed identity.

These are not visible syntax features, but they are what make safe language evolution possible.

### Gate 6 has effectively landed

OR-8067 now passes generated declarations to the bundle as values rather than reparsing generated Kyr text. In the reference world, generated text reaching the bundle reportedly fell to four deliberately textual declarations.

The important finding is that this did **not** improve startup materially. Interleaved measurements stayed around 3.8 seconds.

That is valuable negative evidence:

- direct silver is architecturally correct;
- generated values remove an unnatural text round-trip;
- parsing those declarations was not the startup bottleneck;
- performance work should now leave the language representation alone and attack assembly.

This cleanly separates language maturity from performance speculation.

### Gate 5 is close

The new `Action … with <someone>` form is real and broadly exercised:

- 562 acts migrated across five batches;
- manually repeated presence machinery fell from 1,546 to 1,011;
- the codemod exhausted the mechanically recognizable cases;
- focused tests pass.

That is exactly what a successful language form should do: express fictional intent and delete repeated control machinery.

The remaining cases are likely qualitatively different. They should not be forced through the codemod merely to reach zero. Classify them:

- true `with person` cases requiring explicit parameters;
- calls involving changing or ambiguous participants;
- presence constraints that are genuinely about place rather than interlocution;
- legacy machinery exposing another missing form.

Then close OR-6503 on its actual acceptance and split any new concept.

### The language track’s real remaining frontier

The next language problem is not more syntax. It is completing semantic closure:

```text
source declaration
→ bound identity
→ conformed value
→ offered action
→ committed event
→ typed consequences
→ durable narration and trace
```

OR-5201, OR-5203 and OR-8131 are one initiative:

- remove remaining reads of meaning from words and IDs;
- finish event-kind narration for all migrated families;
- classify every committed player-relevant change;
- require a witness for anything considered “covered”;
- preserve the exact player-facing telling in history;
- expose the causal trace back to source.

After that, OR-8097 should complete the oubliette as the authorial demonstration: no embedded Kyr on a page, a readable script, unchanged behavior, and fewer private mechanisms.

### Language critical path

1. Finish and close OR-6503; classify the non-mechanical remainder.
2. Reconcile and close OR-8067.
3. Close OR-5201’s remaining semantic reads.
4. Complete OR-5203 + OR-8131 as one typed consequence/narration spine.
5. Finish the entire oubliette in the script dialect.
6. Apply the resulting shared concepts to one contrasting adventure.
7. Add source-to-event inspection through the minimal Studio slice.
8. Only then choose the next form from measured corpus repetition.

This would move Kyr from “a language with a compiler” toward “an authoring language whose fictional concepts survive play.”

## 3. Maturity and integrity

The official exit stands at 4 of 7:

- trust and integrity: structurally met;
- authorial leverage: met;
- portable platform: met;
- independent acceptance: met;
- defect gate: unmet;
- responsive play: unmet;
- played quality: unmet.

That shape is slightly misleading. Structural trust passes, but first-hour experiential trust still has known P1 failures:

- gold paths can stop or loop;
- consequences are not universally told;
- narration still contains semantic text handling;
- menu limits remain violated;
- a newly revealed room can collide with a fight’s telling.

So I would distinguish:

- **Engine integrity:** strong.
- **Projection integrity:** strong.
- **Causal explanation integrity:** incomplete.
- **Product trust:** incomplete.

The highest-leverage maturity work remains the consequence spine. It joins action identity, committed world truth, narration, history, debugging and every client.

A mature consequence policy should permit only:

1. typed and told;
2. typed and explicitly covered by a witnessed event;
3. internal bookkeeping declared by the owning relation;
4. deferred to a named focused page;
5. rejected as unclassified.

A namespaced setting relation should not be presumed covered simply because its name looks private.

## 4. Performance

Performance now has four distinct problems, and they should not be mixed.

### Cold start

Fresh start is roughly:

- world start: 4.3 seconds;
- first frame: 4.6 seconds;
- first act: 4.8 seconds.

The largest attributed stages are:

- post-country module installation: about 2.2 seconds;
- installation overall: about 1.9 seconds;
- world drawing: about 0.9 seconds locally, higher in one CI reading.

Thirty-five modules are installed up front, including distant material such as Howe, Arcology and Tinkers.

The structural repair is already implied by the architecture: retain module descriptors and install their bodies lazily by proximity or discovery. Undiscovered distant adventures should contribute neither rules, actors, actions nor startup work.

Critical path:

1. classify modules as eager kernel, eager local, or lazy placed;
2. install only the reference country and immediate reachable horizon;
3. activate a lazy module deterministically when its placement becomes relevant;
4. preserve stable identities independent of activation order;
5. prove save/replay and campaign isolation;
6. lower the first-frame baseline only after CI measurement.

This overlaps directly with the world’s latent-adventure architecture.

### Ordinary browser acts

Recent browser instrumentation has shown substantially better steady-state results than the old 427–460 ms figure, but OR-7614 must close on its authoritative browser spec.

The major remaining attribution is cast seating: each person is scored against much of the painting corpus.

The next cut is an eligibility index—sex, station, era and other hard exclusions first—then expensive likeness scoring only among plausible portraits. The index must be derived from the same corpus and produce the identical chosen painting.

### Fight initiation

A blow inside a fight is already measured around 48 ms p50, with 122 ms worst in the spike. The reported 5.4-second attack was therefore probably the first transition into combat, including reckoning-ahead work, not combat resolution itself.

Instrument and separate:

- beginning engagement;
- constructing combat state;
- legal combat rows;
- reckoning ahead;
- first combat frame;
- subsequent blows.

Then move safe speculative/reckoning work before the input or make it incremental. Do not optimize individual blows to solve a transition problem.

### Routine headless work

The current official readings remain above target:

- decision: roughly 17–24 ms versus 15;
- still turn: 63–89 ms versus 30;
- journey leg: 12–17 ms versus 5.

OR-8432 should use the presenter/read dependency graph rather than special-casing the golden walk:

```text
committed changes
→ invalidated semantic reads
→ invalidated presentation nodes
→ recomputed frame fragments
```

This is the long-term performance architecture. It should eventually serve decisions, turns and journey legs, not just travel.

### Performance critical path

1. Restore and trust the nightly floor.
2. Lazy-install distant modules: OR-7850, OR-1138, OR-7110, OR-23.
3. Profile and index portrait eligibility: OR-7614.
4. Isolate fight-entry reckoning from individual attacks.
5. Use the presenter dependency graph to invalidate incrementally.
6. Re-measure the four budgets in CI and lower their ratchets.
7. Resume heap bisection after the critical latency cuts.

## 5. Product maturity

This is now the weakest and most important initiative.

The feature map shows strong openings, creation, title and page machinery. The chain becomes weak after the player reaches the game:

1. Way in: strong.
2. Town and discovered work: thin.
3. Lead to dungeon: broken in places.
4. Dungeon stakes: weak.
5. Reward: undesigned.
6. Growth: thin.
7. Reason to return: missing.

That is why the game can accumulate sophisticated infrastructure without answering the governing question about a fifth expedition.

The strongest product move is not “more adventures.” None of the 59 adventures is currently in the reference hex at start, and a led life enters at most one. Compactification needs a coherent placement/activation model, not wholesale copying into the starting location.

### Product critical path

1. Build the end-to-end fifth-expedition walk and record at each expedition:
   - lead;
   - preparation;
   - stake;
   - cost;
   - reward;
   - growth;
   - changed reason to return.
2. Fix the gold handoff at the dungeon mouth first.
3. Design combat stakes, rewards, growth and return together.
4. Prove that design on the requested tabletop/economy model.
5. Implement one thin vertical:
   - dangerous first dungeon encounter;
   - meaningful expenditure;
   - meaningful reward;
   - visible character/company improvement;
   - changed next expedition.
6. Run the same loop through the four-item menu contract.
7. Repeat through five expeditions.
8. Only then run a new rubric-v2 cold round.

## The shared critical path

The tracks overlap in four high-leverage architectural improvements:

### A. Lazy activation

Advances:

- cold-start performance;
- world compactification;
- deterministic generation;
- platform assembly;
- adventure placement;
- authorial modularity.

### B. Typed consequence and causal trace

Advances:

- OR-5201, OR-5203 and OR-8131;
- player comprehension;
- durable narration;
- terminal/page parity;
- debugging and Studio;
- semantic Kyr identity;
- trustworthy return consequences.

### C. Incremental semantic reads

Advances:

- decisions;
- ordinary turns;
- journey legs;
- browser frames;
- module activation;
- explainable performance attribution.

### D. The fifth-expedition fixture

Advances:

- played quality;
- world design;
- combat and economy;
- growth;
- acceptance;
- performance realism;
- language proof on actual situations.

## Recommended initiative ordering

I would run three tightly bounded lanes:

1. **Performance/assembly:** lazy module installation, then cast indexing and fight-entry attribution.
2. **Language/integrity:** close OR-6503 and OR-8067 administratively, then OR-5201 → OR-5203/OR-8131 → OR-8097.
3. **Game:** OR-8094 first, menu census beside it, then one designed stakes–reward–growth–return loop.

The non-negotiable floor is a green nightly read every morning. The recent four-day unnoticed red is itself a maturity failure: a platform is not reliable if its broad evidence can be red while normal delivery appears green.

## Bottom line

Architecture is no longer the principal weakness. The architectural spine is credible, portability is proved, and the language has begun deleting real corpus machinery. Performance has identifiable structural causes rather than demanding a rewrite.

The next level comes from closing three loops:

- **assembly loop:** only install what this life can reach;
- **semantic loop:** every authored intention survives as identity, event, consequence and telling;
- **product loop:** every expedition creates the reason and capability for another.

If those three close on the same reference life, the remaining package work becomes consolidation rather than discovery—and Kyrie begins to look like a mature engine supporting a mature game, rather than a mature engine waiting for one.
````

**The lead's reading:**
- The review agrees with the hand-over's three lanes and the product's critical path, and sharpens them.
- **Lazy activation** is named as the change that serves four tracks at once: the start, compactification, assembly and placement. It joins the start's spike (perf/spikes-2026-12-15.md) and compactification's exit (OR-8657).
- **The consequence policy's five allowed classes** go into OR-8131's acceptance. A namespaced relation is no longer presumed covered by its look.
- **On OR-6503:** the review's classification of the remainder is the lead's `before` ruling (OR-8662) plus the irregular rest, left as written.

Rows touched: OR-8131 (the five classes), OR-8657 (lazy activation as compactification's model).
