# An architecture review for r5's sequencing, and a few work streams (the owner, 28 December, night)

The owner's words, verbatim:

> Okay, here's an arch review if it helps our sequencing -- why don't you start a few work streams and see about making progress in the foreground on derisking upcoming work?

The review the owner passed on, verbatim:

> Kyrie no longer has a boundary-discovery problem. The intended architecture is visible and substantially built. It now has a boundary-completion problem: important values exist, but several layers still reconstruct meaning or amend records after the fact.
>
> My overall reading is:
>
> - The structural skeleton is strong: zero wrong-way layer edges, one client lifecycle, one projection, setting isolation, semantic declaration records, keyed runtime randomness, rollback, and extensive contract instrumentation.
> - The semantic center is unfinished: Campaign owns execution, but presentation still interprets a surprising amount of story meaning.
> - The command is atomic operationally, but not yet a finalized value architecturally.
> - Generation remains primarily text production followed by parsing, which is now the common blocker for expressivity, variation, startup performance, and cheap testing.
> - Physical package extraction remains correctly deferred, but the public contract should not be deferred as long as the current plan suggests.
>
> The present architecture is therefore at a convergence point, not a restructuring point.
>
> ## What has genuinely advanced
>
> This is much more mature than the earlier Campaign/Presenter architecture.
>
> - `PlaySession.command` is the one lifecycle, with clients receiving a `Commanded`.
> - Clients have reached zero measured decision divergence.
> - The language retains seven kinds of high-level semantic records with source, participants, phases, reads, writes, and lineage.
> - Tethys proves a canonless campaign can coexist through the shared lifecycle.
> - Layer lint reports zero wrong-way imports.
> - The semantic word-read census is down to 29.
> - The oubliette’s 46 acts and eight incidents are now substantially represented through source identity, world facts, and lineage.
> - Fights have structured blow records and typed body consequences.
> - The presenter graph and kept grounding infrastructure provide a credible incremental-computation foundation.
>
> That is real progress. The project has built the spine it was trying to discover.
>
> But the maturity gate is not sealed. Only `kyr-lang` is physically extracted, and the player layer still has extensive direct knowledge of Campaign internals. More significantly, story meaning is still heavily interpreted in classes such as [undertakings.ts](/home/jweissman/work/kyrie/src/presentation/undertakings.ts:28), rather than supplied as runtime process state.
>
> ## The most important architectural seam
>
> The current command lifecycle says “final before anyone sees it,” but the implementation still has temporal mutation.
>
> In [campaign.ts](/home/jweissman/work/kyrie/src/campaign/campaign.ts:348), response words and named places are determined before the final world delta is calculated at line 363. Then [command-result.ts](/home/jweissman/work/kyrie/src/campaign/command-result.ts:53) writes an entry into history, retains a reference to it, and later mutates its perceptions, voice, unsaid words, and named places at lines 62–74. The coordinator similarly records the result, narrates it, and then adds telling information afterward in [command-coordinator.ts](/home/jweissman/work/kyrie/src/session/command-coordinator.ts:126).
>
> So rollback integrity is strong, but value integrity is incomplete. This matters beyond neatness:
>
> - Narration can still be an independently assembled interpretation of an act.
> - An undertaking cannot safely treat command history as an immutable causal ledger.
> - Save, replay, inspection, and projection do not yet consume exactly the same finalized value.
> - The runtime/player package contract cannot honestly be cut around `Commanded` while its result is still temporally open.
>
> The fight-specific OR-10210 work is legitimately closed, but it did not close the larger architectural node. That remainder should be stated separately rather than treating OR-10210 as still open.
>
> There is also a hidden prerequisite: intermediate history entries currently affect draw occurrence and receipt identity, as OR-8743 records. Before history can be finalized cleanly, command ordinals and random keys must cease depending on mutable log shape.
>
> The proper sequence is:
>
> 1. Give every command a stable ordinal independent of `history.length`.
> 2. Key fights and subordinate draws by command identity plus part identity.
> 3. Execute, watch, expand, and collect structured changes without appending a partially complete record.
> 4. Derive response, perceptions, voice, named places, and unsaid material from those structured results.
> 5. Finalize an immutable event—or immutable vector of fight parts.
> 6. Append it once.
> 7. Produce the receipt, digest, projection, and telling from that same value.
>
> A useful acceptance test would freeze every appended history event and deliberately fail if any later phase tries to mutate it.
>
> ## The generation path is correctly identified, but larger than it looks
>
> OR-10361 really is first. The present assembler chooses once across the entire candidate set in [world-assembler.ts](/home/jweissman/work/kyrie/src/world/world-assembler.ts:217), while `RegionThreads` shuffles an option pool and distributes it positionally in [region-threads.ts](/home/jweissman/work/kyrie/src/world/region-threads.ts:16). Adding a candidate can therefore reshuffle unrelated content.
>
> The experimental identity-ranked selection is promising, but calling this an “S” change understates the migration. Its full-suite experiment produced 79 distinct failures and changed 15 of 16 original countries. The code change is small; the semantic migration is not.
>
> I would land it as an explicit generation-version transition:
>
> - Use weighted rendezvous ranking by stable candidate identity.
> - Key each settlement’s thread independently, rather than shuffling a shared pool.
> - Prove that reordering the library changes nothing.
> - Prove that adding a candidate changes only worlds and slots in which that candidate wins.
> - Treat current support seeds as compatibility fixtures: inspect every changed opening, origin, route, and adventure rather than mass re-pinning.
> - Record a generator algorithm version in the world’s provenance, even without promising general save migration.
>
> Once that is done, the lake → hut → fisherman → picayune chain is exactly the right next consumer. It makes the abstraction answer to real content before typed generation is generalized.
>
> But the first chain needs two additional readings:
>
> - Startup and heap cost per attached/staged module.
> - Whether a hut inside a shore tract is correctly reachable, painted, and represented on the map.
>
> `Stage` currently installs a module per roll. A charming chain at one lake proves semantics; hundreds of attachments could make startup materially worse.
>
> ## The true language path
>
> The key discovery is sound: the missing story layer should be lifted from semantic records, not built as another quest engine.
>
> Currently [semantic-record.ts](/home/jweissman/work/kyrie/packages/kyr-lang/src/semantic-record.ts:6) explicitly describes records as compiler output for tools, “never” read by the runtime. That line is now the architectural frontier.
>
> The dream shape should be:
>
> ```text
> authored Situation / Promise / Stage
>               │
>               ▼
>  installed semantic definition
>               │
>               ▼
> world facts + pure phase evaluation
>               │
>               ▼
> command lineage records phase movement
>               │
>               ▼
> player policy chooses how to present or follow it
> ```
>
> The undertaking should not be a mutable TypeScript quest object alongside the world. Its durable state should remain world facts. The runtime definition should provide:
>
> - Stable identity and source.
> - Bound participants and roles.
> - Phase predicates.
> - Lifecycle policy: proposed, active, fulfilled, abandoned, failed.
> - Reads and writes.
> - History obtained from command lineage.
> - Optional explicit commitment facts where player adoption matters.
>
> Presentation may decide which undertaking leads, how to fold it, and how to word its obstruction. It should not infer the underlying process from objective text, screen exits, naming conventions, or scattered relations.
>
> The oubliette is a good first proof because it stresses scope, interruption, alternative resolutions, and failure. It is not a sufficient generalization case. The second proof should be something structurally unlike an opening—probably the lent-lamp picayune or a small Carth thread.
>
> ## One adjustment I would make to the published critical path
>
> I agree with:
>
> - Keyed choice first.
> - A real generative chain before general typed generation.
> - Immutable structured command meaning before undertaking history.
> - Package motion last.
>
> I would change one thing: do not postpone the public player contract until after the undertaking.
>
> Physical extraction can wait, but a narrow logical boundary should exist before adding the story layer, or the undertaking will increase the already-large Campaign dependency surface.
>
> That contract need only cover:
>
> - Install/start/resume.
> - Frame and grounded offers.
> - Submit a revision-bound offer identity.
> - Finalized `Commanded`.
> - Checkpoint/replay.
> - Read-only process views needed by presentation.
>
> It should be proved with Tiny and a canonless scenario. Then the undertaking has somewhere intentional to cross into the player layer. After that proof, moving files into `kyrie-runtime` and `kyrie-player` becomes mechanical rather than exploratory.
>
> This is also where I would move aim authority: the runtime supplies the factual stand—next process phase, obstruction, participants, relevant place—while the player layer decides promotion and gold. Today too much of that factual reconstruction remains inside presentation.
>
> ## The resulting critical-path graph
>
> ```text
> Current evidence floor
>         │
>         ▼
> Keyed selection ──► real RegionElements chain ──► typed generation
>         │                          │                     │
>         │                          └── scale/start cost ─┤
>         │                                                │
>         └► stable command ordinal ─► immutable result ───┤
>                                                          ▼
>                                             runtime undertaking
>                                                          │
>                                             contrasting second case
>                                                          │
>                                                beats / shapes / sagas
>                                                          │
>                                     complete player contract + packages
> ```
>
> Performance has two related but distinct paths:
>
> - Prepared-world snapshot work improves the immediate browser opening and should remain a bounded r5 lane.
> - Fresh-world startup will not approach its target through snapshots alone. Typed generation, lazy attachment, and avoiding parse/compile of generated text are the architectural solution.
> - Decision and journey-leg latency remain an incremental-computation track. They should keep one bounded platform slot with cold oracles, but they should not interrupt the language path after every small fluctuation.
>
> ## What I would do next
>
> The disciplined next sequence is:
>
> 1. Re-establish the evidence floor on current HEAD. The generated health reading still describes `6feae5c96`, while the checkout has moved considerably. Current planning still reports 11 supported P0/P1 rows, but performance and cold-play evidence come from several different revisions.
>
> 2. Complete OR-10361 as a deliberate generation migration, including `RegionThreads`, reference-route verification, and property-based proofs of library stability.
>
> 3. Land the real lake/hut/fisherman chain, but include attachment-count, startup, heap, reachability, map, and painting readings.
>
> 4. Separate command ordinal from history shape, then make the complete command result immutable and append-only. Split this remainder into a precise live row rather than overloading closed OR-10210.
>
> 5. Establish the minimal runtime-to-player contract before undertaking work expands the semantic surface.
>
> 6. Replace generated-text ambiguity with typed template holes and existing Module/SemanticInput values. Avoid inventing a second generated-world IR.
>
> 7. Lift one runtime undertaking from `Situation`/`Promise`/`Stage`, prove it in the oubliette, then prove a contrasting generated picayune.
>
> 8. Only then extract `kyrie-runtime` and `kyrie-player`.
>
> The largest risk now is not choosing the wrong grand architecture. It is allowing three nearly-correct systems—semantic records, command results, and generation—to remain almost joined while more surface is built around their gaps. Sealing those joins is the path from a sophisticated monolith to an expressive platform.

**The builder's calls:**
- **Streams under the one-builder ruling (DR-343):** the foreground builder stays single and on r5's path. The streams
  beside it are derisking agents that read and measure and land nothing: the command's ordinal and immutable result
  (OR-8743 and OR-10210's remainder); the first chain's scale (heap and start per staged module, reachability, map,
  painting); the minimal runtime-to-player contract. Their findings come back as rows, not documents.
- **The sequence adopted:** the review's two additions go onto the path. The stable command ordinal and the
  immutable result come before the undertaking; the minimal player contract, proved on Tiny and a canonless
  scenario, comes before the undertaking too. Physical extraction stays last.
- **OR-10361 landed as a generation-version transition:** the world's provenance records the algorithm's version,
  and every moved opening, origin, route and adventure is read and re-pinned with its reason, never re-pinned en
  masse.
- **The evidence floor:** a nightly dispatched on main's head, so that the readings are of one revision.
