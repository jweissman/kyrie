# Architecture review: the semantic chain's joins (the owner, 17 December)

The owner: "Here's some arch feedback if it helps our sequencing at all --" Verbatim:

> My read is: Kyrie is now architecturally credible, but not yet operationally mature. The core contracts are increasingly real; the remaining weakness is that the contracts do not yet form one continuous path from authored meaning to every client.
>
> The project has moved beyond “architecture by aspiration”:
>
> | Track | Current position | Principal gap |
> |---|---|---|
> | Trust/integrity | Strong: six mechanical contracts pass, including atomic commands and client parity | The iPad P0 hang and absent cross-boundary flight recorder |
> | Logical separation | Strong: zero wrong-way edges and cycles; Tethys coexistence passes | The player/runtime API remains broad |
> | Physical platform | Early: only `kyr-lang` is extracted | `kyrie-runtime` and `kyrie-player` would currently expose accidental internals |
> | Language foundations | Strong: six of seven gates pass; identity, binding, phase views, receipts and direct silver values exist | Engine-side meaning is still inferred from words, OR-9547 |
> | Authorial expressivity | First convincing vertical proof | The Oubliette is still a large, predicate-heavy script; the second contrasting proof has not begun |
> | Performance | Architecturally promising, practically weak | Latest recorded start/turn/leg measures remain several times over their directions |
> | Product maturity | Still weakest | Combat, gold continuity, cold acceptance and the iPad failure |
>
> The focused architectural tests are healthy: 22 command, projection, layering, text-inference and scene-language tests passed locally in 2.69 seconds.
>
> ## The important integration shape
>
> The architecture wants to become one continuous semantic pipeline:
>
> ```text
> Bronze author source
> .scene / Kyr / Deem values
>           │
>           ▼
> Silver conformed module
> bound identities + provenance + semantic records + read/write sets
>           │
>           ▼
> Gold runtime command
> grounded act → structured world delta → consequences → receipt/history
>           │
>           ▼
> Player projection
> question + rows + marks + telling
>           │
>           ▼
> Clients
> page / terminal / runner render and submit only
> ```
>
> Each segment exists. The joins are incomplete.
>
> The most important missing joins are:
>
> 1. Clients do not yet universally consume the command result.
> 2. The live command result still carries stringified world changes rather than a structured delta.
> 3. High-level semantic records do not consistently follow their lowered actions into causal history.
> 4. The language’s second authorial proof is unfinished.
> 5. Presentation incrementality is a promising spike, not yet the general frame architecture.
>
> ## What has improved since the previous assessment
>
> The command architecture has made real progress.
>
> OR-9504 is closed: a command’s lazily requested projection is sealed before another command mutates the campaign. The exact A-then-B failure is now pinned in [commanded.test.ts](/home/jweissman/work/kyrie/test/small/commanded.test.ts:35).
>
> OR-9503 has also begun rather than remaining theoretical. The browser now retains the transaction’s `Commanded` value through `PlaySession.enact`, and its projection is proved identical to the page’s frame in [page-commanded.test.ts](/home/jweissman/work/kyrie/test/small/page-commanded.test.ts:32).
>
> But the browser still reconstructs:
>
> - before and after perception;
> - movement;
> - `ActionFeedback`;
> - transcript entries;
> - post-command screen state.
>
> That reconstruction remains in [engine-host.ts](/home/jweissman/work/kyrie/web/engine/engine-host.ts:223). Terminal, runner and autoplay still enter through `perform` or `leg`. Thus the public lifecycle is present but not authoritative yet.
>
> The language seam has improved similarly. Page-side semantic inference has reached zero: the map’s signs and tower forms are now world data, not guesses from place names. OR-5201 is therefore honestly closed and its remaining engine-side problem split into OR-9547. That is good register discipline.
>
> ## My recommended critical path
>
> ### 0. Treat the iPad hang as architecture work, not a browser side quest
>
> OR-9660 is a P0 and should immediately enter the active queue with OR-9661.
>
> The flight recorder should trace one request through:
>
> ```text
> input → client dispatch → worker receipt → command phases
>       → projection → response transport → page settlement
> ```
>
> It should persist the last few requests through reload, record heartbeat/frame gaps, and turn a wedged worker into an explicit recovery page. Killing and wedging the worker should be the cheap proving tests.
>
> This is not merely diagnostics. Mature layer integration requires every boundary to be observable. The same instrumentation will distinguish browser latency from engine time and make OR-9214 and OR-7614 much easier to resolve.
>
> ### 1. Finish `Commanded` as the only public act lifecycle
>
> The checked-in [commanded lifecycle plan](/home/jweissman/work/kyrie/doc/architecture/mission-22/beta/commanded-lifecycle.md:1) is sound. I would execute it before package extraction.
>
> Specifically:
>
> - Extend `Given` with explicit movement context: local act versus map journey leg.
> - Move browser journey legs, focus commands and follow commands through `command()`.
> - Let `ScreenModel` accept the returned `PlayerFrame`, rather than asking the live campaign for another one.
> - Move terminal, runner, serve and autoplay onto the same entry point.
> - Make `perform` and `leg` private or delete them.
> - Add a source gate that no client calls those legacy paths.
>
> The acceptance is stronger than parity:
>
> - one submitted value;
> - one committed command;
> - one receipt;
> - one transcript step;
> - one sealed projection;
> - no client reconstructing semantic feedback from campaign state.
>
> OR-9503 should occupy a normal blocker slot now. It is simultaneously platform, integrity and performance work.
>
> ### 2. Add the structured command delta
>
> OR-9505 is the best shared investment after OR-9503.
>
> Today `CampaignEvent.changes` remains serialized strings. `WorldChange` has made parsing consistent, but parsing the engine’s own output is still representational coupling.
>
> A live `Commanded` should carry something like:
>
> ```ts
> interface WorldDelta {
>   changes: Change[];
>   relations: Set<string>;
>   entities: Set<string>;
>   measures: Set<string>;
> }
> ```
>
> The durable history may continue storing its stable textual representation. The rule should be:
>
> - structured values inside the engine and player;
> - serialization at persistence and diagnostic boundaries;
> - no internal consumer reparses the serialization.
>
> That one delta should feed:
>
> - typed consequences;
> - narration policy;
> - projection invalidation;
> - semantic tracing;
> - the flight recorder;
> - author tools explaining what an act actually did.
>
> This is the central integration object presently missing between Campaign and Presenter.
>
> ### 3. Complete semantic lineage across Kyr → command → history
>
> Kyr already has good semantic records: source spans, participants, phases, lowered declarations, read/write sets and provenance in [semantic-record.ts](/home/jweissman/work/kyrie/packages/kyr-lang/src/semantic-record.ts:7).
>
> But `ActionIdentity` contains only installation and declaration, while `CampaignEvent` carries that identity without an explicit high-level semantic parent. Scene lowering also maintains a separate origin map. These mechanisms prove provenance locally, but they are not yet one causal spine.
>
> I would add an optional semantic lineage to the conformed action:
>
> ```text
> action identity
>   → authored semantic record
>   → source span
>   → role or phase within the construct
> ```
>
> The command event need retain only stable identities, not the whole compiler record. Tools can resolve those identities against the installed module.
>
> The proof should be one Oubliette command for each important kind:
>
> - an incident-opening act;
> - a conversation choice;
> - an incident resolution;
> - the situation’s turn or completion.
>
> From the command result, `inspect` should be able to answer:
>
> - where was this authored?
> - which Situation/Incident did it serve?
> - what participants were bound?
> - what changed?
> - which phase advanced?
> - what was told to the player?
>
> That is how high-level Kyr becomes more than convenient lowering syntax.
>
> ### 4. Close OR-9547 before adding much more grammar
>
> The page reads no semantic meaning from words now. The engine still has roughly 25 suspected cases, and OR-9547 does not yet have its required complete census.
>
> First build that census and classify each match:
>
> - semantic inference;
> - grammatical formatting;
> - diagnostics deliberately about words;
> - catalog/domain classification.
>
> Then migrate actual semantic reads family by family:
>
> - row kind from label;
> - speech from quotation or verbs such as “tells”;
> - place role from names such as “inn” or “shrine”;
> - spell family from spelling;
> - narration merging from prose.
>
> The result should be explicit fields supplied at the layer that knows the meaning. Closing this makes language Gate 2 genuinely complete.
>
> ### 5. Prove the scene language on the Adit
>
> OR-9162 is now more important than inventing another ambitious language family.
>
> The Oubliette proves exclusive ownership: zero Kyr beside its script. It does not yet prove economy. Its script is still 602 lines with a roughly 150-line glossary and many flags. Across all 62 script folders, 53,077 Kyr lines remain.
>
> The Adit is the correct contrasting proof because it exposes three concrete missing obligations:
>
> - exposing a player-selected member to a hazard;
> - a scenario-defined consumable/healing kind;
> - yielding as an authored event.
>
> Each should be classified before creating syntax:
>
> - general transition capability;
> - installable domain/catalog capability;
> - reusable situation outcome;
> - or genuinely scenario-specific composition.
>
> Acceptance should measure more than “zero Kyr”:
>
> - repeated conditions removed;
> - private flags removed;
> - generated declarations reduced;
> - fewer source-to-behaviour hops;
> - the same playable result;
> - every consequential act traceable to its script source.
>
> ### 6. Add explicit incident dependency, then stop and evaluate
>
> OR-9506/OR-8776 is the best next language form because it comes directly from two real scripts.
>
> The Oubliette currently repeats “the rats before the bar, the bar before Wenna” throughout acts and aims, while the semantic Situation record cannot say that order. A declaration such as:
>
> ```text
> wenna: Wenna behind the grille
>     after means
>     resolved when Wenna is with you
> ```
>
> should make the dependency visible to:
>
> - lint;
> - author tools;
> - the current-phase calculation;
> - gold guidance;
> - causal traces.
>
> It need not introduce a new runtime subsystem. It can lower through the existing relational machinery while surviving as semantic structure.
>
> After proving that on both Oubliette and Adit, pause. The language needs corpus migration more than another burst of productions.
>
> ### 7. Exploit forms already built
>
> The best expression metric is deleted control machinery.
>
> Immediate examples:
>
> - OR-9641: migrate the 15 remaining authored acts that address someone outside their talk, using topics or `with`.
> - Continue reference-loop migration to `once` and `done`, deleting hand latches.
> - Then take one bounded slice of the proposed common `Phases` concept. Its census—hundreds of flag ladders and state machines—is compelling, but it should be proved on one played process with semantic history before becoming a corpus-wide abstraction.
>
> A new form should be accepted only when it:
>
> 1. removes repeated author obligations;
> 2. preserves or improves the player experience;
> 3. produces better diagnostics;
> 4. retains semantic provenance;
> 5. makes at least a second case simpler.
>
> ## Performance and the presenter graph
>
> The new `PresenterNode` graph in [presenter-graph.ts](/home/jweissman/work/kyrie/src/presentation/presenter-graph.ts:28) is the right kind of architecture: keyed derived queries, tracked world reads, dependencies, early cutoff and an eager oracle.
>
> But its production use is presently concentrated in `ChartModel`. It is a successful spike, not yet a general incremental presenter.
>
> I would not “convert the presenter” wholesale. Use the timing profile to migrate expensive, stable queries one by one:
>
> 1. cast seating;
> 2. known ways and journey planning;
> 3. aim leads and continuity;
> 4. legal-action grouping;
> 5. only then broader frame components.
>
> `WorldReads` already describes query dependencies; the structured command delta describes what changed. Connecting those two is preferable to building another invalidation framework.
>
> ## Package extraction should follow these contracts
>
> The project is ready to prepare package extraction, but not to make directory motion the critical path.
>
> In parallel, it is sensible to:
>
> - establish `test/runtime` and `test/player`;
> - lower whole-world specs to fragments or page objects;
> - enforce public import entry points;
> - move scenarios and their tests together into the eventual `scenario/` layout.
>
> Actual `kyrie-runtime` and `kyrie-player` extraction should follow:
>
> 1. OR-9503 closed;
> 2. OR-9505 structured delta established;
> 3. OR-9547 closed;
> 4. player tests no longer reaching arbitrary Campaign internals.
>
> Then the packages will preserve stable contracts rather than freeze today’s broad internal API.
>
> ## The queue adjustment I would make
>
> There is enough queue capacity to make the architectural path explicit:
>
> - Add OR-9660 and OR-9661 immediately as the P0 reliability pair.
> - Add OR-9503 as a supported-slice blocker.
> - Use the third platform slot for OR-9547.
> - Take OR-9505 immediately after OR-9503.
> - Run OR-9162 in the World stream.
> - Follow it with OR-9506/OR-8776 as the next language slice.
>
> In short: the project no longer needs another general architectural conception. It needs to complete the semantic chain it has already discovered—authored concept, bound identity, structured command result, incremental projection, durable explanation—and then prove that chain makes a second substantial adventure materially easier to write.

## The lead's call, the same day

Adopted as the sequence. The active queue (doc/architecture/mission-22/planning.json) takes:
- OR-9660 as urgent and a blocker; OR-9661 closes on hang-1223's specs (the recorder and watchdog), in landing;
- OR-9503 as a blocker, the maturity helper's first;
- OR-9547 in the third platform slot.

OR-9505, OR-9162 and OR-9506 are outside the slice, so the queue cannot hold them as blockers (planning-views' rule).
They follow in order, named in OR-9503's owner line: OR-9505 after OR-9503 (maturity); OR-9162, then OR-9506, in the
World stream once the Fun Friday work lands.

Rows filed for the gaps that had none:
- OR-9742: semantic lineage (action identity → authored record → span → role or phase), proved on four oubliette commands answering inspect's six questions;
- OR-9743: the presenter graph extended one query at a time, by the timing profile, invalidated by the structured delta through WorldReads.

Package extraction waits on OR-9503, OR-9505 and OR-9547 closed and player tests off Campaign internals (platform-separation.md's order, amended). After OR-9506 is proved on both adventures the language pauses for corpus migration (OR-9641, `once`/`done`), with the review's five tests for a new form.
