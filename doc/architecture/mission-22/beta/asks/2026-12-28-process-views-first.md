# The runtime-to-player contract is the longest pole (the owner, 28 December, passing on a review)

Verbatim (its links to files made relative):

> Here's some arch feedback if it helps our sequencing -- I would say feel free to say 3-4 subagents on different aspects of this?
>
> ```
>
> The critical path has advanced materially. Keyed generation, the first real generative chain, and command finalization are no longer blockers. The bottleneck has moved to the runtime-to-player semantic contract—specifically, getting story/process meaning out of presentation before the undertaking expands it.
>
> ## What is now behind us
>
> Three former critical-path nodes are substantially closed:
>
> - OR-10361: scenario selection is keyed by stable identity and generation is versioned in [world-assembler.ts](../../../../../src/world/world-assembler.ts).
> - OR-10375: `RegionElements` now builds the lake → hut → fisherman → picayune chain in real generated worlds. It limits staged stories to twelve and records their cost as roughly 17–25 ms and 43 KB each in [region-elements.ts](../../../../../src/world/region-elements.ts).
> - OR-10373: command parts remain provisional during execution, then are finalized together, copied, deeply frozen, and appended in [command-result.ts](../../../../../src/campaign/command-result.ts) and [command-record.ts](../../../../../src/campaign/command-record.ts).
>
> The stale-offer hole has also been closed: a client submits the frame revision and the session refuses an offer from a superseded frame. That is an important maturation of the public lifecycle, not merely a bug fix.
>
> So I would remove “keyed choice,” “first chain,” and “immutable command history” from the forward critical path. They should now be protected invariants.
>
> ## The new longest pole: the semantic boundary
>
> OR-10374 is now the most important architectural node.
>
> `CampaignView` has cut direct Campaign imports roughly in half—from the recorded 164 to 82—and the exact `campaign.ts` imports are now much lower. That is useful progress. But [campaign-view.ts](../../../../../src/campaign-view.ts) is still a broad read-only window over:
>
> - The compiled module.
> - Operators and grounded offers.
> - The entire history.
> - Creature-store views.
> - `tickState`.
> - Installation details.
>
> That is a safer dependency, but not yet a platform contract. It prevents writes; it does not establish semantic ownership.
>
> The clearest symptom is that [aim-lead.ts](../../../../../src/presentation/aim-lead.ts) is still about 440 lines and `AimContinuity` about 557. Presentation receives world data and reconstructs what the undertaking means: its target, phase, obstruction, help, unexplored depth, and relevant people and places.
>
> The next boundary should therefore not be “make CampaignView slightly smaller.” It should be a dedicated process view supplied from below:
>
> ```ts
> interface ProcessView {
>   id: string
>   kind: 'situation' | 'promise' | 'undertaking' | ...
>   phase: string
>   participants: readonly Participant[]
>   places: readonly string[]
>   openIncidents: readonly string[]
>   waitsOn: readonly string[]
>   advancesBy: readonly ActionIdentity[]
>   obstruction?: ProcessObstruction
>   history: readonly LineageEntry[]
> }
> ```
>
> The runtime owns those facts. The player remains responsible for policy:
>
> - Which process is followed.
> - Which eligible row leads.
> - Whether it is promoted into the four.
> - How its obstruction is explained.
> - Whether it receives gold.
>
> That distinction keeps the runtime from becoming a presenter while stopping presentation from being a second story interpreter.
>
> ## The revised dependency graph
>
> ```text
> Completed foundation
>   keyed draws ─ first chain ─ frozen command result
>                             │
>                             ▼
>           narrow runtime/player contract
>           process views + finalized Commanded
>                      │
>           ┌──────────┴──────────┐
>           ▼                     ▼
>  thin typed generation     runtime undertaking
>  for the real chain        from semantic records
>           │                     │
>           └──────────┬──────────┘
>                      ▼
>        generated undertaking/picayune
>                      │
>                      ▼
>           threads → beats → shapes
>                      │
>                      ▼
>           physical package extraction
> ```
>
> This is more focused than the previous path because the two large future programs now have concrete integration fixtures:
>
> - Typed generation has `RegionElements`.
> - The undertaking has the oubliette and generated picayunes.
> - Command lineage and frozen results provide their causal history.
> - The canonless allotment provides the boundary proof.
>
> ## What I would do in order
>
> ### 1. Finish OR-10374, but by capability rather than import count
>
> The remaining work should be:
>
> - A runtime-supplied process view.
> - A runtime-supplied `Stand`: ways, bars, process obstruction, and relevant help.
> - `Commanded` and `CommandTelling` passed downstream instead of consumers rediscovering the last command in history.
> - The Tiny and canonless allotment tests importing only the public lifecycle.
> - A census that distinguishes broad runtime data imports from actual semantic dependency.
>
> Do not try to eliminate all 82 imports mechanically. Remove one family at a time with an actual replacement contract.
>
> ### 2. Establish the `kyr-lang` stream contract
>
> OR-10369 is now more important because the next work is genuinely language work. Give `kyr-lang`:
>
> - A held public-export snapshot/version.
> - Its own timings.
> - Its own package tests and lane.
> - Corpus lint as an integration contract.
> - A language backlog centered on roles, typed holes, threads, and beats.
>
> This permits language evolution without every language change becoming an application-wide expedition.
>
> ### 3. Type only the generation path we now understand
>
> `RegionElements` is typed in TypeScript, but its template protocol still consists of textual directives such as `>> spawns`, `storied`, and strings which become Kyr and are parsed again.
>
> Do not begin by typing all generation. Type the one real chain:
>
> - Element kinds.
> - Spawn declarations and probabilities.
> - Story attachment.
> - Role bindings.
> - Text/name/number/condition holes.
> - The generated `Stage` declaration.
>
> The output should use the existing Module/SemanticInput representation, not introduce another IR. Measure whether this removes parse/compile work and makes lint diagnostics land on the template’s own line.
>
> ### 4. Build the thinnest runtime undertaking
>
> Once the process view exists, lift one semantic record into runtime use:
>
> - Begin with existing `Situation`/`Stage` identity.
> - Keep durable state as world facts.
> - Evaluate phases from existing predicates.
> - Derive history from command lineage.
> - Add explicit lifecycle facts only for adoption, abandonment, failure, or fulfillment.
> - Expose it through `ProcessView`.
>
> The oubliette is the structural proof. A generated lent-lamp or crossed-lines picayune should be the contrasting proof. That second case is essential: otherwise the undertaking may quietly become an opening-specific quest abstraction.
>
> ### 5. Add threads and beats only after that vertical slice
>
> Threads should bind a participant and its vocabulary once. Beats should stage situations lazily and be checked against the undertaking’s declared stakes and actual command deltas.
>
> Avoid a broad “story framework” design phase. Winter in Carth or Low Water should force each addition.
>
> ### 6. Extract packages last
>
> At that point:
>
> - `kyrie-runtime` contains execution, installed process definitions, process views, history, save/replay, and command results.
> - `kyrie-player` consumes process views and produces frames.
> - Westernesse supplies generation, setting rules, catalogs, and presentation resources.
>
> The file move should be anticlimactic. If extraction still requires design decisions, the logical boundary is incomplete.
>
> ## Performance has split into two paths
>
> The prepared-world path has improved dramatically:
>
> - First screen: about 106–125 ms.
> - An immediate press answered: about 1.05–1.37 s.
>
> That is close to, or within, the intended product experience. OR-7110 should be closed on consolidated browser evidence rather than allowed to remain a perpetual general performance row.
>
> Fresh creation remains different:
>
> - Current nightly: 3.46 s to first frame.
> - 3.55 s to first answered act.
> - 5.05 s when pressed immediately with take-up work.
> - Overall: zero of six original performance targets met.
>
> The fresh-start architectural path now runs through typed and lazy generation, not more snapshot machinery. Ordinary turn and journey-leg costs remain a separate incremental-computation lane with cold oracles. They should not block undertaking work unless measurements show that the new process view regresses them.
>
> ## Product path beside the architecture
>
> The chain is built, but the demo payoff is not yet established. Cold play remains around 39/100, with no scored run above 60, trivial combat, and weak returns.
>
> The product sequence remains:
>
> 1. Make the new elements discoverable and worthwhile in the actual hex—OR-8125.
> 2. Give danger persistent cost and variation—OR-8129.
> 3. Make a return reveal, change, or advance something.
> 4. Use the undertaking to connect town investigation, the hex, the deep, and aftermath.
>
> That is where the architecture and game reunite. A runtime undertaking that does not produce a reason for a second expedition is structurally interesting but has missed the mission.
>
> ## My immediate queue
>
> I would keep the next queue extremely small:
>
> 1. Close the remaining OR-10374 process-view slice.
> 2. Close OR-7110 on one consolidated prepared-start reading.
> 3. Establish the `kyr-lang` contract.
> 4. Type the `RegionElements` chain’s declarations and bindings.
> 5. Run one undertaking from authored declaration through frozen command history to player projection.
> 6. Prove the same mechanism on one generated picayune.
>
> One evidence detail also needs reconciliation: the current planning view reports 11 supported P0/P1 rows total, while the generated status prose says one P0 plus eleven P1. The nightly is green, so OR-8672 may also now be closable. Neither changes the architecture, but the beta close should not rest on disagreeing gate counts.
>
> The short version is: the ground is built. The critical path is now to turn semantic records into runtime process values, pass those values through a narrow lifecycle, and use them in one generated story before expanding into threads and beats.
>
> ```

**The builder's calls:**
- **Adopted as the sequence.** OR-10361, OR-10375 and OR-10373 are invariants now, no longer steps.
- **Four streams began on it** the same day: the process views (OR-10374), kyr-lang's contract (OR-10369), the one
  generated chain typed (OR-8707), and the gates by component with what slows a landing.
- **The undertaking has rows of its own:** OR-10480 (one record lifted, the oubliette its proof) and OR-10481 (the same on
  a generated picayune).
- **The two counts of P0/P1 rows disagreed by one:** OR-10391, closed, was read as live for want of its proving spec's
  line, with three more like it. Mended, and held by test/small/feature-files.
- **OR-8672 closed** on the nightly of 22 December (run 51050104861, every job green), and **OR-7110** on its one reading.
