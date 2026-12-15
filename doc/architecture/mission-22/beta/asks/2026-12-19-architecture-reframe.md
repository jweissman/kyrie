# The owner, 19 December (r4, morning): an external reframe of the architectural path

Verbatim ("Let's try to stay diligent today and make progress against our sprint goals. Here's a reframe of our
architectural path if that's helpful -- grain of salt since external review but mybe some helpful things in there for
us --"):

> The project is in a notably stronger architectural position. The platform spine is essentially proved, the language track is one gate from closure, and several formerly speculative maturity ideas have now been tested against the code and either landed or been rejected.
>
> The main issue is no longer “what architecture should Kyrie have?” It is completing the runtime protocol already emerging:
>
> ```text
> grounded act
> → one atomic transaction
> → one complete command result
> → one player projection
> → one engine page
> ```
>
> That protocol is partially implemented, but not yet the only path through the system.
>
> ## Where we stand
>
> ### Platform architecture: structurally mature
>
> The enforced platform measures now report:
>
> - zero wrong-way layer edges;
> - zero folder cycles;
> - a non-Westernesse world through the shared lifecycle;
> - no hidden setting dependency in the generic runtime/player layers.
>
> That is a major transition. Platform separation is no longer an investigative initiative. The remaining two packages—`kyrie-runtime` and `kyrie-player`—are consolidation work around contracts that increasingly exist.
>
> I would call the platform:
>
> - portable: yes;
> - directionally layered: yes;
> - contractually clean enough to extract: nearly;
> - physically packaged: no.
>
> The package count should not drive current priorities. Extract after the transaction and projection contracts settle.
>
> ### Integrity: strong foundations, one incomplete transaction seam
>
> The trust gate passes, and the live command path has several strong properties:
>
> - command failure rolls back Campaign and Session;
> - action identity survives compilation, offering, execution and receipt;
> - the world, creature state, history and transcript commit together;
> - the command result is now assembled through [command-result.ts](/home/jweissman/work/kyrie/src/campaign/command-result.ts);
> - `Campaign.result` remains open while later command phases add perceptions and telling;
> - clients can send the grounded act rather than asking Presentation to rediscover it.
>
> The important recent change is in [campaign.ts](/home/jweissman/work/kyrie/src/campaign/campaign.ts:324): `Campaign.complete` now creates the act portion and passes it through `CommandResult.act`, rather than having three unrelated writers construct the record.
>
> That is the right architectural nucleus.
>
> But the complete transaction is still distributed through [play-session.ts](/home/jweissman/work/kyrie/src/session/play-session.ts:316). `PlaySession.performing` still owns:
>
> - command resolution;
> - attention-ahead;
> - interactive combat;
> - Campaign execution;
> - lazy expansion;
> - narration;
> - pursuit settlement;
> - transcript digest;
> - attention-after;
> - receipt construction.
>
> That is not inherently wrong—Session is the coordinator—but `CommandCoordinator` is currently much smaller than its name suggests. It resolves an act, wraps the returned event, and provides a projection thunk. It does not yet own the transaction.
>
> ### Language: six of seven gates effectively complete
>
> The language track is in its best position so far:
>
> - Gate 0: one action and attention system—met.
> - Gate 1: declaration identity—met.
> - Gate 2: authoritative references/no word inference—only remaining gate.
> - Gate 3: typed compilation phases—met.
> - Gate 4: receipt-backed `once` and `done`—met.
> - Gate 5: product-driven forms—met.
> - Gate 6: direct silver construction—met.
>
> The `with person` and price forms have deleted real corpus machinery. Direct silver has removed almost all generated declaration text from startup assembly. These are genuine authorial and architectural gains.
>
> The remaining language path is concentrated:
>
> 1. OR-5201: stop deriving meaning from words and presentation identifiers.
> 2. OR-5203: finish typed narration families.
> 3. OR-8097: make the complete oubliette read as an authorial script.
>
> That is much healthier than a broad “develop Kyr” initiative.
>
> ### Performance: understood, still far from the budgets
>
> The official current measures remain red:
>
> - first frame: about 5.16 seconds versus 1 second;
> - first act: about 5.3 seconds versus 1.5;
> - decision: 20 ms versus 15;
> - still turn: 71 ms versus 30;
> - journey leg: 12.3 ms versus 5;
> - browser settlement: old accepted reading around 427–460 ms versus 300.
>
> The valuable change is that several hypotheses have been tested and rejected:
>
> - generated Kyr parsing was not the dominant startup cost;
> - repeatedly acquiring `CampaignReading` is not the main still-turn cost;
> - whole-reading caching does not survive normal movement and clock changes;
> - narrower read-key invalidation does not help much because movement genuinely changes the important binding;
> - individual fight blows are not the source of multi-second fight delays.
>
> The project now knows where the work actually is.
>
> ### Product maturity: still the limiting track
>
> There are 17 supported first-hour P1s. The strongest product subsystems remain the entrance, creation, title and basic page. The chain is weakest after entering play:
>
> - gold continuity has improved architecturally;
> - the dungeon lead still needs end-to-end closure;
> - combat remains trivial;
> - rewards and growth are thin;
> - return does not reliably create the next expedition;
> - the oubliette itself is not yet a coherent authored experience.
>
> The platform can now support the game the project wants. The game has not yet paid off the platform.
>
> ## What the recent code changes prove
>
> ### 1. A complete result is the correct seam
>
> The result-builder work should be continued, not replaced. `CampaignEvent` plus `CommandResult` is becoming the shared semantic record needed by:
>
> - receipts;
> - narration;
> - history;
> - replay;
> - consequence reporting;
> - attention;
> - Studio tracing;
> - every client.
>
> Avoid introducing another Outcome or transition-summary system beside it. Enrich the existing result until downstream code no longer reconstructs meaning.
>
> ### 2. Sending the grounded act is correct
>
> [CommandCoordinator](/home/jweissman/work/kyrie/src/session/command-coordinator.ts:18) now accepts a row’s grounded act and validates it against `Campaign.offered()`.
>
> That removes a bad authority inversion: previously Session asked Presentation to turn a presented row back into a simulation act.
>
> The legacy path remains:
>
> ```ts
> return PlayerView.resolve(campaign, command);
> ```
>
> That is justified for immutable old transcripts, but it should become an explicit compatibility adapter. New page, terminal and runner commands should always carry the act.
>
> ### 3. Gold continuity is moving upstream correctly
>
> The recent OR-8741 work is architecturally meaningful. It moved the four frontier judgments—keeper beyond, mapless, help nearby and unmet demand—from “what rows happened to be drawn?” toward world-derived readings.
>
> That corrects the authority:
>
> - the world determines what stands in the aim’s way;
> - Presentation chooses which offered row bears the gold;
> - if no row can advance it, Presentation explains the world-derived frontier.
>
> However, [aim-continuity.ts](/home/jweissman/work/kyrie/src/presentation/aim-continuity.ts:49) remains a very large policy center, and [aim-aside.ts](/home/jweissman/work/kyrie/src/presentation/aim-aside.ts:104) still performs substantial topology, knowledge, guard and help reasoning.
>
> The direction is right, but the final boundary should be clearer:
>
> ```text
> Campaign/player semantic reading:
>   Stand {
>     aim
>     next
>     obstruction
>     help
>     mapRequirement
>     state
>   }
>
> Presentation:
>   choose and mark the row witnessing Stand.next,
>   or tell Stand.obstruction
> ```
>
> Do not move all aim logic into Campaign as mutation. Instead, make `Stand` the authoritative read model and make `AimContinuity` a much smaller projection policy.
>
> ## The critical path
>
> ### 0. Restore the evidence floor
>
> OR-8672 remains first until the nightly is green or every remaining failure is explicitly dispositioned.
>
> The recent work has fixed real failures rather than merely repinning:
>
> - lost save state after a recruited member died;
> - `.scene` preparation;
> - generated source reconstruction;
> - scene-name ambiguity;
> - event ordering;
> - browser journeys using unstable generated characters.
>
> But the nightly and browser suite are still discovering supported P1s. Until they are green, structural changes cannot be trusted across the corpus.
>
> Immediate acceptance:
>
> - all gating nightly shards green;
> - browser groups green;
> - deliberate behavior changes separated from regressions;
> - corpus-scale edits run their affected adventure specs before landing.
>
> OR-8706 should proceed beside this: shorten the inner loop according to what each spec actually needs to start.
>
> ### 1. Finish the command transaction
>
> Complete the work already begun around `CommandResult` and `CommandCoordinator`.
>
> Specific steps:
>
> 1. Move the transaction body of `PlaySession.performing` behind `CommandCoordinator`.
> 2. Keep Session-owned state—attention, transcript, interactive combat—explicit inputs or collaborators.
> 3. Have the coordinator return one `Commanded` value:
>    - final result;
>    - receipt;
>    - projection;
>    - transcript step.
> 4. Ensure the result is final before it becomes externally visible.
> 5. Have every current client send `{ key, act }`.
> 6. Isolate old transcript resolution in a compatibility adapter.
> 7. Memoize the returned projection thunk so “one projection” is mechanically one evaluation if multiple consumers ask.
> 8. Retain rollback over the complete transaction.
>
> The goal is not shortening a method. It is making the transaction a public player-layer contract.
>
> ### 2. Close the final semantic gap
>
> Then finish OR-5201 and OR-5203 against the complete result.
>
> Remove remaining meaning recovered from:
>
> - row identifiers;
> - schema-name prefixes;
> - sentence patterns;
> - stringified world diffs;
> - equality between authored prose and generated prose.
>
> The result should explicitly say:
>
> - this was movement;
> - this was waiting;
> - this condition began or ended;
> - this fight concluded;
> - this aim arose or advanced;
> - this consequence was already covered by this authored event;
> - this was interrupted;
> - this was a failed but materially easing attempt.
>
> Presentation may edit and order language. It must not rediscover these facts.
>
> This closes the remaining language gate and stabilizes the Campaign–Presenter contract needed for package extraction.
>
> ### 3. Close gold continuity as a world-derived contract
>
> OR-8741 appears to have repaired the four known frontier categories, but OR-8094 remains open because acceptance is end-to-end.
>
> The remaining path is:
>
> 1. Finish the hanging deep-loop cause independently.
> 2. Run the owner-style route through every frontier.
> 3. At each turn assert exactly one of:
>    - a witnessed gold step;
>    - a grave but led step;
>    - a stated frontier;
>    - completed aim/aftermath.
> 4. Assert no two places point back at one another without changed state.
> 5. Assert the same `Stand` produces the same result in page, terminal and runner.
> 6. Close OR-8094 or split only genuinely distinct remaining failures.
>
> Once that holds, the gold system stops being a recurring defect family.
>
> ### 4. Performance: two independent fronts
>
> #### Startup: lazy activation
>
> The measured startup anatomy is approximately:
>
> - beginning/location selection: 131 ms;
> - country drawing: 825 ms;
> - composition: 1.8 seconds;
> - post-country installs: about 1 second warm;
> - first frame: 289 ms;
> - substantially more when parsing cold in CI.
>
> Deferring five distant kits saved about 0.2 seconds warm and 0.7 seconds cold. That proves the mechanism but not the target.
>
> The next sequence is:
>
> 1. Close OR-8742: portrait choice must not depend on activation order.
> 2. Mark the proven distant kits lazy.
> 3. Split first-town hooks from distant site bodies.
> 4. Defer the arcology, Howe, raiders, toll and distant word modules.
> 5. Require pending modules to contribute no actors, rules, grounding domains or rows.
> 6. Catch them up deterministically when activated.
> 7. Serve the country made ahead on the prepared path.
> 8. Measure `startRatio` and lower the baseline after each batch.
>
> This is the critical path for OR-7850, OR-23, OR-1138 and OR-7110.
>
> #### Turns: reduce work, not cache lookups
>
> Current measurement shows the principal still-turn work is done once, not accidentally repeated:
>
> - screen: roughly 31 ms;
> - leaf/narration: 23 ms;
> - legal actions: 9 ms;
> - perception: 8 ms;
> - watches: 8 ms.
>
> Therefore “one PlayerProjection” is an authority improvement, not the performance solution. It may save only a couple of milliseconds.
>
> The actual sequence should be:
>
> 1. Make projection lazy and ask it only when a consumer needs a page.
> 2. Split perception into independently invalidated parts.
> 3. Split screen construction into situation, people, items, ways, marks and page composition nodes.
> 4. Split narration into result telling and scene telling.
> 5. Increment legal grounding at the join:
>    - push the changed tuple through affected schemas;
>    - stop a grounding at its first empty condition;
>    - retain identical grounded operators where the binding is unchanged.
> 6. Apply the same dependency graph to journey presentation.
> 7. Use the existing full-recomputation oracle after every slice.
>
> Do not build a universal graph first. Convert the most expensive measured node, prove equality, measure, then continue.
>
> ### 5. Make the reference loop consume the architecture
>
> Once gold reliably reaches the dungeon:
>
> 1. OR-8098: enforce four distinct intentions.
> 2. OR-8669: cards and riddles remain in the one frame.
> 3. OR-8133: one press gathers a pile; the complete result tells its count.
> 4. OR-8129: make the first dungeon encounter genuinely risky.
> 5. Design reward, growth and return together.
> 6. Close OR-2053: the return creates a named change in the next departure.
> 7. Build the five-expedition walk around those links.
> 8. Run rubric-v2 cold play after known P1s fall.
>
> The one-press pile is a particularly good integration slice: it exercises action identity, atomic settlement, typed consequences, narration, one-frame focus and interaction count at once.
>
> ### 6. Finish the authorial proof
>
> After semantic closure:
>
> 1. Complete the oubliette in the script dialect.
> 2. Remove embedded page Kyr and the fence allowlist.
> 3. Read it aloud as a script.
> 4. Trace a source declaration through bound identity, command result and telling.
> 5. Apply the concepts to a contrasting second adventure.
> 6. Measure deleted private flags, presence guards and control rules.
>
> This is the correct next language initiative. More surface forms should wait until this proof reveals another repeated obligation.
>
> ### 7. Extract packages last
>
> With zero layer violations and zero cycles, physical extraction is now safe but not urgent.
>
> Extract when these contracts are stable:
>
> - `kyrie-runtime`: Campaign, assembly, execution, command results, receipts, persistence.
> - `kyrie-player`: Session, coordinator, player revision, projection, engine pages, narration.
> - `kyr-lang`: already established.
>
> Prove each extraction with Westernesse and Tethys. Package motion should close a contract already enforced in the monorepo, not discover one.
>
> ## Recommended working order
>
> I would organize the immediate work as:
>
> 1. Nightly/browser floor: OR-8672 and the newly exposed first-hour P1s.
> 2. Command transaction: finish coordinator/result/projection ownership.
> 3. Semantic closure: OR-5201 + OR-5203.
> 4. Gold closure: finish OR-8094 after OR-8741’s upstream repair.
> 5. Startup: OR-8742, then progressively lazy installation.
> 6. Turn cost: measured dependency nodes and incremental grounding.
> 7. Page contract: OR-8098 + OR-8669 + OR-8133.
> 8. Product loop: combat, reward, growth, changed return.
> 9. Authorial demonstration: OR-8097.
> 10. Package extraction.
>
> ## The next maturity milestone
>
> I would state the next milestone as:
>
> > One grounded act enters one atomic coordinator, yields one complete semantic result and one engine projection; the player can follow its gold into a dangerous dungeon, understand exactly what happened, return to a changed opportunity, and do it without startup or turn latency breaking attention.
>
> That milestone is the intersection of every remaining major track:
>
> - architecture: one transaction and projection;
> - integrity: complete result and witnessed consequences;
> - language: meaning survives source to telling;
> - performance: lazy installation and incremental projection;
> - product: a reason to make the next expedition.
>
> The project is no longer searching for its platform architecture. It is completing and exercising it.

## Read by the lead

The reframe's order and the lead's (maturity-order-2026-12-19.md) agree on the first four steps; where it differs, the
lead takes it:

- **The transaction moved into the coordinator.** The lead had held it back on OR-8696's own caution ("no semantics
  moved merely to shorten the method"). The reframe's reason is a different one, the transaction a public contract of
  the player layer, with the session's state (attention, the transcript, interactive combat) its explicit
  collaborators, and that reason stands: it is taken now, in the foreground, as OR-8696's remainder.
- **Semantic closure (OR-5201, OR-5203) before the gold's end-to-end walk,** as the reframe orders it.
- **OR-8706's one-process outlier** was already halved this morning: not an interaction, the corpus's cold lowering
  (perf/inner-loop-2026-12-18.md).

## Filed

OR-8750 (every client sends the act; the old transcripts' resolution an adapter of its own), OR-8751 (Stand the one
reading of the aim, AimContinuity a small policy over it), OR-8752 (the gold walked end to end, one of four at every
turn, the same in every client: OR-8094's acceptance). Already rows: the transaction into the coordinator (OR-8696),
the one projection memoized (OR-8695), the evidence floor (OR-8672), lazy activation (OR-7850), dependency nodes
(OR-8596), the page contract (OR-8098, OR-8669, OR-8133), the oubliette as a script (OR-8097).
