# An architecture review: semantic-spine consolidation (the owner, 26 December)

The owner: "Interesting arch review if it helps our sequencing at all --". The review, verbatim:

> The project has crossed an important threshold: the architecture is beginning to produce leverage, but it has not yet harvested that leverage into performance, package separation, or consistently trustworthy play.
>
> My overall judgment is: Kyrie is now in semantic-spine consolidation, not foundational exploration. The right move is to finish and exploit the command result you have built—not introduce another architectural center.
>
> | Track | Where it stands | Principal gap |
> |---|---|---|
> | Integrity | Structurally strong and improving | Telling and presented claims are not yet wholly derived from committed changes |
> | Language | Semantically credible | Runtime/presenter still infer 55 meanings from words; too little corpus uses the stronger model end-to-end |
> | Platform | Logical boundaries strong | Only `kyr-lang` is physically extracted; the player still broadly consumes concrete campaign APIs |
> | Performance | Measured honestly, all targets unmet | Incremental computation has not yet been built on the new delta/version machinery |
> | Product | Still the weakest track | Gold continuity, meaningful combat, responsive play, and the iPad hang remain beta blockers |
>
> ## The architectural achievement that matters most
>
> The new command result is real architecture, rather than bookkeeping.
>
> A completed command now joins:
>
> - the world delta;
> - creature HP, slots, conditions, possessions, XP, mana, gold and uses;
> - typed consequences;
> - authored bindings and Situation lineage;
> - perceptions and rule answers;
> - the durable historical record.
>
> That join happens in [command-result.ts](/home/jweissman/work/kyrie/src/campaign/command-result.ts:24), while creature state is included through [creature-delta.ts](/home/jweissman/work/kyrie/src/campaign/creature-delta.ts:31). Creature records have per-creature versions and one controlled write path in [creature-store.ts](/home/jweissman/work/kyrie/src/creature-store.ts:25). Authored Situation identity now survives into play history through [command-lineage.ts](/home/jweissman/work/kyrie/src/campaign/command-lineage.ts:3).
>
> That combination is potentially the common answer to three maturity goals:
>
> ```text
> Kyr declaration
>       ↓
> bound command
>       ↓
> atomic world + creature delta
>       ↓
> typed consequences and lineage
>       ↓
> telling / projection / inspection / invalidation
> ```
>
> I ran the relevant delta, lineage, consequence, and forecast specs: 35 passed in 10.6 seconds. So this is working code, not merely the direction expressed in planning documents.
>
> The limitation is visible inside `Campaign.complete`: it still constructs response prose, combat events, consequences, resolution, perception and lineage through several paths, then assembles them near the end [campaign.ts](/home/jweissman/work/kyrie/src/campaign/campaign.ts:329). In particular, `response` is decided before the complete delta exists, at [campaign.ts](/home/jweissman/work/kyrie/src/campaign/campaign.ts:347). `CommandResult` also still has post-write mutation operations for heard, voiced and named material [command-result.ts](/home/jweissman/work/kyrie/src/campaign/command-result.ts:54).
>
> So the semantic spine exists, but it is not yet the exclusive source of truth.
>
> ## The critical path
>
> ### 1. Resolve the iPad P0 from evidence
>
> OR-9660 remains the first interruption to all other priorities. The instrumentation and watchdog now exist; the next step is not more speculative browser repair. Obtain the flight record from the exact device failure and classify it:
>
> - worker died or was killed;
> - worker remained alive but a command stopped at a named boundary;
> - page thread stopped painting;
> - tab reloaded under memory pressure.
>
> Then pin the cause at the cheapest applicable level. OR-9665’s 356–388 MB retained JSC heap is serious, but it should not be declared causal without the device record.
>
> ### 2. Finish “one command, one truth”
>
> This is the shared architectural critical path. Complete OR-10210 through OR-10213 before undertaking more package work.
>
> The next disciplined slices should be:
>
> 1. Render every blow, heal, fight summary and round entry from the structured delta. Delete the corresponding before/after snapshots and independently composed summaries. This is the unfinished part explicitly recorded in [narration.feature](/home/jweissman/work/kyrie/doc/features/IV-experience/narration.feature:467).
>
> 2. Enforce at `PlaySession.command` that an offered act either:
>
>    - commits a meaningful delta;
>    - advances a named authored process;
>    - or returns a typed refusal with its reason.
>
>    A narration string by itself must not count as “something happened.”
>
> 3. Give told events stable identity. Re-projecting a frame must never make an old occurrence look new.
>
> 4. Mechanically verify present-tense claims: a promised place must be reachable, a lead must become an actionable fact, and a promised time must be scheduled. That is the missing world-keeps-its-words contract described at [narration.feature](/home/jweissman/work/kyrie/doc/features/IV-experience/narration.feature:546).
>
> 5. Finish one-fact/one-reckoning beyond combat. The forecast is a good proof: the same constructed encounter is now forecast, calibrated and joined. Apply the same discipline to “healing is available here,” rest, danger and other facts shown simultaneously in banners, rows and gold.
>
> Completion should mean deletion: no independent snapshot comparison, prose parser or parallel fact computation remains for the migrated family.
>
> ### 3. Convert the semantic spine into performance
>
> This is now the most important unrealized payoff.
>
> The last generated health reading predates the latest delta work, but remains the current measured baseline:
>
> - decision: 20 ms against 15;
> - still turn: 71 ms against 30;
> - journey leg: 16.7 ms against 5;
> - first frame: 3.53 s against 1 s;
> - browser act: 427–460 ms against 300.
>
> See [health.json](/home/jweissman/work/kyrie/doc/architecture/health.json:267).
>
> The next performance work should consume changed keys and creature versions:
>
> - Each `PresenterNode` or equivalent derived query declares its world relations, creature IDs and installation inputs.
> - After a command, invalidate only nodes intersecting the command delta.
> - Retain a cold full recomputation as the oracle.
> - Prove incrementally projected frame equals cold projected frame.
> - Measure decision, still turn and journey leg after each migrated node family.
>
> Creature versioning already provides exactly the right invalidation key. The forecast cache demonstrates the pattern. The first targets should be legal actions, scene rows, gold, and place presentation—not incidental micro-optimizations.
>
> Startup is a related but separate branch. Adventure heads should not be wired while they add roughly three seconds and 47 MB. First close:
>
> - OR-9820: shared rule declarations installed once;
> - OR-9821: heads compiled once and the lowering cache bounded.
>
> Those requirements and their measured costs are recorded in [adventures.feature](/home/jweissman/work/kyrie/doc/features/II-world/adventures.feature:1543). They jointly advance performance, heap health, compactification and world availability.
>
> ### 4. Harvest the language work
>
> The language track has not been lost, but its payoff is partially stranded.
>
> Declaration identity, authoritative bindings, phase views, committed-action receipts, stronger action forms and a direct silver constructor are all proved. The new lineage is especially important: authored Situation phases now survive compilation and can be inspected in history.
>
> But the runtime/presentation census still reports 55 semantic reads from words. Until that reaches zero, authors can express meaning structurally and then watch parts of the engine rediscover it from labels.
>
> I would make OR-9547 a migration programme attached to the command spine:
>
> - eliminate the remaining act-kind-from-command-spelling reads;
> - then speech inferred from punctuation or verbs;
> - then place/spell kinds inferred from names;
> - finally narration merging based on text.
>
> Do not add a new major grammar form yet. Instead, choose one real scenario and migrate it completely:
>
> - authored Situation and Incidents;
> - explicit bindings;
> - typed action and refusal;
> - lineage in history;
> - delta-derived telling;
> - `inspect --why command`;
> - no private latch or semantic word inference.
>
> That vertical proof is more valuable now than a seventh language construct.
>
> ### 5. Delay physical package extraction until the API is earned
>
> Logical platform separation is good: zero wrong-way edges and zero folder cycles. Physical separation remains one of three packages, as recorded in [health.json](/home/jweissman/work/kyrie/doc/architecture/health.json:703).
>
> The code still has roughly 138 player-side files importing concrete campaign paths, and there are no distinct `test/runtime` and `test/player` horizons. Meanwhile, 864 of 2,640 specs start the corpus and 472 start a world. A folder move today would publish a broad, unstable `Campaign` API and preserve expensive testing habits.
>
> The extraction gate I would use is:
>
> - command result complete and stable;
> - OR-9547 near zero;
> - public lifecycle expressed as install → begin/resume → frame → submit → receipt/frame → checkpoint;
> - runtime and player contract suites that do not install Westernesse;
> - one real scenario exercised through that public lifecycle.
>
> Then move `kyrie-runtime`, followed by `kyrie-player`. At that point extraction should mostly enforce an architecture already true.
>
> ## What I would focus on today
>
> I would make the next queue:
>
> 1. Capture and resolve OR-9660.
> 2. Complete delta-derived fight telling, OR-10210.
> 3. Enforce act-does-something-or-refuses and event identity, OR-10212.
> 4. Enforce world-keeps-present-tense-claims, OR-10213.
> 5. Apply delta/version invalidation to one expensive projection family and lower a measured performance baseline.
> 6. Remove the next coherent family of OR-9547 word inference.
> 7. Return to one cold run only after those invariants land.
> 8. Spend the resulting trust on OR-8094 gold continuity and OR-8129 consequential combat.
>
> The important reframing is that performance, language and integrity are no longer three independent tracks. The complete semantic command result is their common critical path. Finish it, make projection incremental from it, and author one whole scenario through it. Package separation and product repair should then become substantially cheaper consequences of the same work—not parallel architecture programmes.

The lead's call: adopted as the sequence, and it agrees with the turn of the morning (asks/2026-12-26-structure.md).

**In flight:**
- blows-1226 (OR-10210: every blow, heal, round entry and summary from one record, the snapshots deleted);
- reckon-1226 (OR-10211: one reckoning a fact beyond combat, a changed forecast told with its cause);
- lenses-1226 (a lens never hides the way on; a heal told with its amount, in general).

**Cold play** waits until OR-10210..10213 land, as the review says (item 7).

**Filed:**
- OR-10216: narration alone is not "something happened" at PlaySession.command. Taken as a census that only falls before it becomes a breach, since some acts of the corpus are words alone by design.
- OR-10217: invalidation by the command's delta and creature versions, one projection family first (legal actions), with the cold recomputation as the oracle and the decision, still turn and leg measured.
- OR-10218: the oubliette migrated whole as the vertical proof: no private latch, no word inference, `inspect --why command` at its script lines.

**OR-9660 (the iPad hang)** needs the flight record from the owner's own device, which only the owner can capture. It is asked for in the reply, and is not waited on.

**Package extraction** is held behind the review's gate. OR-9547 goes on, family by family: the speech family next after the act spellings.
