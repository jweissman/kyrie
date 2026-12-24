# A review of three hot centres, Glance, AimContinuity and Campaign, passed on by the owner, 28 December, night

Word for word, the owner's own sentence first and the review after it:

> Interesting analysis of some of our hotspots/logic centers:
>
> ```
>
> I’d start with **the seam between `Glance` and `AimContinuity`**, then tackle `Campaign`. The first two are hot for the same reason: several passes can decide where the player should go, and a later pass can revise the rows or gold that an earlier pass chose. `Campaign` has a different problem. It owns the right things, but its command path interleaves world changes, time, perceptions, and telling closely enough that moving one operation can change what happened.
>
> I used your churn report to pick the files and traced them at `4a0a1d4bd`. This is a code review and decomposition proposal. I did not change the tree or run behavioral tests.
>
> ## 1. `AimContinuity`: separate what stands in the way from what the page leads with
>
> **This is the best first cut.** There’s already an `AimStand`, an `AimLeading`, and an `AimActing`. The code has most of the pieces we want. What’s missing is a rule about where each decision is made.
>
> `AimContinuity.aimed` reads a lead and a stand, checks demands and care, examines the currently gilded row, and can strip gold and call itself again. Its later helpers still search for routes, work out which destinations the aim seeks, and inspect light and risk. `AimActing` also resolves a first leg and matches candidates to it. Then `WayPast.led` can rewrite both the rows and the continuance after `AimContinuity` has returned. A change to route policy therefore has several plausible homes. [Aim selection](/home/jweissman/work/kyrie/src/presentation/aim-continuity.ts:60) · [Aim-to-act matching](/home/jweissman/work/kyrie/src/presentation/aim-acting.ts:24) · [Later retreat rewrite](/home/jweissman/work/kyrie/src/presentation/way-past.ts:99)
>
> The recent **OR-11001** fix is the best proving case. The way home, the way out of a site, and the way to a light now share a search that accounts for danger. Its policy is simple enough to test in isolation: if there’s a clear way around a known dangerous band, use it. If the dangerous way is the only exit, keep it available and explain the danger. It can be led plainly, with care offered first when appropriate. It never gets gold just because it’s the only exit. [Shared route rule and acceptance](/home/jweissman/work/kyrie/doc/features/I-play/gold-thread.feature:568)
>
> I’d take **OR-8751** forward by giving that case three independently testable parts:
>
> | Part | Its job | Small proof |
> |---|---|---|
> | Route reading | Given the company’s known ways and a destination, supply the first available leg, the first leg of a clear alternative, or the obstruction. Keep the passage and the source of the warning. | A tiny graph with a dangerous short path, a clear longer path, and a case where the dangerous path is the sole exit. |
> | Aim decision | Given the aim’s next step, the route reading, and offered candidates, choose the continuation or explain why there’s none. Multiple needs can coexist, so keep the precedence explicit. | A table that covers care, light, a keeper, a wait for daylight, and a safe way. Include the cases where two apply at once. |
> | Row placement | Put the selected witness into the existing page or drawer. Carry its continuation through changes in grouping, pagination, and row order. | The same selected act still says it continues the aim when shown as Back or under “More ways…”. |
>
> Start with **retreat and light only**. Have them consume the same route answer, and resolve that case before rows are gilded. Leave the other aim cases on their current path until the shared route proof holds. Then move `onward`, `sought`, and the remaining topology reads behind the same boundary. `AimStand` is a natural place to expose the answers on demand. The present `Standing` mixes facts with already-worded explanations, so I’d first move one obstruction through as a reason with IDs and let the player layer word it. There’s no need to convert every reason at once. [Current stand](/home/jweissman/work/kyrie/src/presentation/aim-stand.ts:4) · [OR-8751 and its remaining reads](/home/jweissman/work/kyrie/doc/features/VI-platform/incremental.feature:910)
>
> ## 2. `Glance`: make row selection a decision with explicit inputs
>
> `Glance.of` is valuable as the engine’s place to assemble a scene. The trouble is that its middle is both a reader and a decision-maker. It builds a broad `Reading`, produces candidates, applies several kinds of suppression, and calls promotion from inside a suppression callback. The main pass then promotes, adjusts for aim continuity, handles fallback and retreat, folds the results, and records what was led for future decisions. Only after joining the surfaces does it apply grounds. [Glance assembly](/home/jweissman/work/kyrie/src/presentation/glance.ts:46) · [Inputs to candidate construction](/home/jweissman/work/kyrie/src/presentation/glance.ts:203)
>
> I’d make these boundaries explicit:
>
> - **Read what’s true for this revision.** Build the facts about an offered act once, keyed by grounded identity where available. Supply a candidate’s known destination, legality, relationship to an aim, and reasons it merits attention. Start with the ways: `Glance.toward`, `Glance.ways`, and `AimActing` already show where the repeated route interpretation is. Keep these readings narrow and lazy so a talk or fight doesn’t pay for every route question. [Way classification](/home/jweissman/work/kyrie/src/presentation/glance.ts:355)
> - **Choose what gets attention.** Use the existing `Promotion` policy and its obligation tests. Give it candidates, the explicit aim decision, and a snapshot of attention history. Make the result explain which rows won, which were suppressed, and which duties couldn’t fit. Preserve the distinctions the code already needs: *withheld* is different from *legal but repeatedly passed over*, and both differ from *legal but spent as an opportunity*. That gives **OR-2055** a real answer to “Why didn’t I see this?” [Suppression and remembered offers](/home/jweissman/work/kyrie/src/presentation/led-unchosen.ts:54) · [Existing promotion obligations](/home/jweissman/work/kyrie/test/small/promotion-obligations.test.ts:59)
> - **Assemble the surfaces and record what was led.** The four, drawers, map, and final question can arrange the same opportunities differently while keeping their supporting act IDs. Keep Atlas fulfillment separate from promotion reasons, as **OR-10743** calls for. Make the point that records what was led explicit. `Glance.of` currently calls both `LedAgain.led` and `LedUnchosen.led`, and those store inputs to later decisions against the campaign log. Before moving that bookkeeping, pin whether an extra frame read, inspection, or lens visit changes the *next* recommendation. That gives **OR-2052** a concrete test here. [Attention writes](/home/jweissman/work/kyrie/src/presentation/glance.ts:101) · [Atlas inference row](/home/jweissman/work/kyrie/doc/features/IV-experience/atlas.feature:355) · [Schedule-independence row](/home/jweissman/work/kyrie/doc/features/VI-platform/testing.feature:94)
>
> The recent **OR-10910** defect shows why a test at the `Glance` boundary alone is insufficient. A row could be gold on the final page and still lack the signal that it continued the aim, because it came from the question’s rows instead of the primary four. I’d compare **act identity, continuation, and reachability on the final engine page**, with representative map and drawer cases. Then use **OR-10281** to measure one repeated reading removed. There’s already evidence that local caching wins can disappear in the whole-turn timing. [Final-row defect](/home/jweissman/work/kyrie/doc/architecture/bugs.md:670) · [Glance performance results](/home/jweissman/work/kyrie/doc/features/VI-platform/incremental.feature:1108)
>
> ## 3. `Campaign`: separate the stages of settling a command
>
> **Keep Campaign as the owner of the world and the rollback boundary.** I’d make one part of its command path easier to reason about before moving functions wholesale. `CommittedWorld`, `CommandRecord`, and `CommandResult` already mark useful boundaries. `CommittedWorld`, for example, owns the relation between the live immutable world and the facts materialized for a save. [World ownership](/home/jweissman/work/kyrie/src/campaign/committed-world.ts:6) · [Command record](/home/jweissman/work/kyrie/src/campaign/command-record.ts:15)
>
> The hard part is `Campaign.complete`. It settles the action and freezes guarded changes, determines preliminary success, applies or defers changes, may depart on a journey, runs the watches, decides interruption or arrival, computes a delta, and settles perceptions and their consequences. `ToldNames.act` is sampled before the watches and before the final result is known. Moving it to the end indiscriminately could change what the company was entitled to perceive at the moment the act happened. [Current settlement order](/home/jweissman/work/kyrie/src/campaign/campaign.ts:331)
>
> I’d use **one interruptible rest** as the first proof, with an immediate act and a journey leg as contrasting cases:
>
> 1. **Determine when effects are due.** Preserve the existing order in which guards are frozen. Make it explicit whether the act applies immediately, on completion, or on arrival. The rest case should say exactly what time and costs survive an interruption and which recovery never happened.
> 2. **Collect the outcome as values.** Carry the interruption or arrival, the relevant perception at the point it was sampled, and the world and creature changes into the result builder. Keep the moment an observation was made separate from the final state used to account for the command.
> 3. **Publish through the existing transaction.** Give telling, lineage, and the receipt the settled outcome. Preserve the distinction between working command parts and frozen history. Inject a failure after watches or during projection and prove rollback covers world, creatures, clock, record, and session. Keep the current digest boundary and draw identities unless a separate change deliberately revises them.
>
> That’s a bounded slice of **OR-8671** and a good prerequisite for **OR-11005**, where a later situation will depend on what the committed record means. `execute` and `executeAsync` also duplicate the initial-fight and subsequent-assault sequence. I’d compare their results on a multi-part command before deciding how to share that orchestration. The shared settlement path is where I’d spend the first effort. [Sync and async execution](/home/jweissman/work/kyrie/src/campaign/campaign.ts:270) · [Coordinator publication and undo](/home/jweissman/work/kyrie/src/session/command-coordinator.ts:125) · [Frozen-record tests](/home/jweissman/work/kyrie/test/small/record-frozen.test.ts:40) · [Committed-event direction](/home/jweissman/work/kyrie/doc/features/VI-platform/incremental.feature:843)
>
> **My first ticket would be the OR-8751 slice:** one shared answer for a known dangerous crossing, used by the aim, the retreat, and the light-seeking case, with one final continuance decision. It has an observed failure, a tiny graph that can prove the route policy, and a real page that can prove the player sees the right next move. Follow it with the attention-history boundary in `Glance` and the interrupted-rest settlement in `Campaign`. Judge each cut by the questions its callers can stop asking. A smaller file is welcome, but deleting a second decision is what will keep the next defect from touching three places.
>
> ```

What was made of it: DR-387.
