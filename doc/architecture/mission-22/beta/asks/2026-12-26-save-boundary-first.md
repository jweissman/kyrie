# The save boundary first, and what counts as success: a review the owner passed on, 26 December

The owner's words, word for word: "Here's some more arch crit --"

The review, word for word (its links made to open from here):

I’d revise my previous ordering in one important way. **The first production use of the silver-world boundary should be service persistence.** We already have a case where a missing boundary costs time on *every command*. The country-placement rewrite is still worthwhile, but its measured payoff is smaller and occurs less often.

At `79405209ad`, I see three decisions that would unlock the most work: **what gets written once per world, what an author means by completing an undertaking, and which rule owns the final value when several rules affect it.** Each has a concrete failure in the current code.

## 1. Performance and separation meet at the save boundary

The service already shares country generation across rooms. Its remaining problem is what happens after the player acts. On s0, **13.7 MB of a 20.6 MB room file is the world module**. Every command writes it again. The recorded service run took 1.5–1.9 seconds per command on a loaded machine, with a second or more attributed to the rewrite. By comparison, the second country write targeted by OR-11296 cost 93–169 ms on three measured fresh starts and is already skipped for a second life opened in a kept country. These are different workloads, but the frequency and size make persistence my first performance bet. [Service measurement](../../../../../doc/features/VI-platform/saves.feature#L92) · [Placement measurement](../../../../../doc/features/VI-platform/startup.feature#L1091)

`FileSessionRepository` is the right place to make the change. Its public contract already reads and writes a complete `StoredSession`. Keep that contract. On disk, store the exact module artifact once under its digest. Have the room record refer to it alongside that room’s mutable checkpoint state, receipts and retry records. Write the artifact before publishing the room revision that references it. When a lazy installation changes the module, write a new artifact and advance only that room’s reference. Two rooms can share a starting country and later need different installed modules; a seed alone cannot identify the right one. [Repository interface and storage model](../../../../../src/cli/service/session-repository.ts)

I’d require four proofs:

- An ordinary command writes **zero module bytes** after the first save.
- Room A installs a deferred site. Room B keeps its previous module. Both resume with the correct facts and available actions.
- A restart between publishing the artifact and publishing the room leaves the previous revision playable. Retrying an acknowledged purchase returns its original receipt.
- Existing self-contained room files still open. The timing comparison reports serialization, bytes written, command latency and resume time separately.

This gives “silver” a precise first responsibility: **reusable, immutable definition data with a lifetime independent of a player’s turn**. It also tests the value of the boundary before committing to a `kyr-world` package. The saved module is one artifact we can share today; it needn’t settle the eventual format of an entire prepared country.

## 2. Language evolution needs a positive account of success

Kyr’s `Objective` currently has an ID, a `when` predicate, text, and optional `toward` and route fields. `when` tells the engine when an objective is active. In the beacon fixture, both lighting the beacon and removing the people hanging from the rail can make that predicate false. Only one fulfills the undertaking. Today the guidance reader treats certain named and negated clauses differently to infer the author’s intention. The completion reader separately flattens predicate leaves and matches them against reasons an act might have concluded an aim. That explains how equivalent source forms can yield different guidance or feedback. [Objective declaration](../../../../../packages/kyr-lang/src/module.ts#L137) · [Guidance reader](../../../../../src/process/process-needs.ts) · [Completion reader](../../../../../src/campaign/aims-concluded.ts#L70)

My design call would be to **give ambiguous objectives an explicit success condition**, lowered to the same predicate representation Kyr already evaluates. Choose the surface spelling by writing the beacon and one real homecoming in it. Then use the bound condition in two places. Before an act, guidance can identify a step that advances it. After the act, settlement can record whether the condition became true, which objective it concluded, and which event witnessed it. Eligibility still governs whether the undertaking is available; setting it aside remains a player choice.

The decisive test is small:

| Player does this | Expected result |
|---|---|
| Lights the beacon while the undertaking is active | Completion with the beacon event as witness |
| Removes the circumstance that made the undertaking applicable | Lapse, with no completion credit |
| Chooses another undertaking while the beacon is still available | Suspension; the original can be resumed |
| Writes the same condition as a named query | Identical guidance, outcome and receipt |

I would do this before introducing reusable named changes under OR-11271. **First let the author reliably say what counts as success.** Then use the Tethys favour to discover which consequences genuinely need a reusable form. A favour accepted aboard, owed to someone else, allowed to expire and remembered later will test that distinction better than another grammar exercise. [Existing failing beacon case](../../../../../test/small/named-condition-contract.test.ts#L108) · [Tethys authoring exercise](../../../../../doc/features/V-language/other-genres.feature#L66)

## 3. The inn exposes an ownership problem the world DB cannot solve by itself

I’d correct one detail of my last roadmap. I suggested making the haggle last until a particular purchase or expiry. **The existing rule gives it a different scope:** one argument with the merchant changes what they ask for their wares. A successful haggle lowers the price. The town’s toll rule sees a price below its target and sets it back. Both rules work locally; together they make the merchant’s promise false. A cleaner database would faithfully preserve the wrong result. [Haggling rules](../../../../../data/rules/services.kyr#L134) · [Toll rules](../../../../../data/generation/town/settlement.kyrt#L58) · [Observed defect](../../../../../doc/architecture/bugs.md#L334)

The smallest repair I’d try is to apply the toll’s increment **once when the town first becomes tolled** and remove that increment **once when its last tolled road opens**. Preserve the merchant’s independently earned adjustment. Test both orders—haggle then toll, toll then haggle—plus two tolled roads, the existing minimum price, repeated watches and save/resume. If the minimum price makes the adjustments order-dependent, retain the underlying price contributions and compute the payable price in one place. That failing case would justify the extra representation.

Only then add the innkeeper’s explanation. It should be possible for the keeper to say that food is dear because of the road, and still honor the bargain they just made. That is a stronger end-to-end proof than seeing the right number in an inspector: **two independent pieces of authored content compose, the stock and price remain correct over time, and the player can ask why.** [Innkeeper acceptance](../../../../../doc/features/III-simulation/prices.feature)

## The composed sequence I’d actually run

| Order | Deliverable | Decision it unlocks |
|---|---|---|
| **1. Start two independent cuts** | **Platform/performance:** split module persistence behind `SessionRepository` and measure the same commands before and after. **Language/Game:** make the four beacon cases agree through guidance and settlement. | Establishes whether sharing the artifact pays off and whether the existing language model can carry intent through play. Neither effort waits on the other. |
| **2. Apply the semantics to one return** | Use a ruin’s teller or Pellam’s existing undertakings. Let a person acknowledge the particular outcome, offer a consequence and accept the player walking away. | Distinguishes “the next aim was available” from “the player understood why they might want it.” The s8 warrior has improved from 58 aimless pages in 120 to 30; inspect the first remaining gap. [Homecoming evidence](../../../../../doc/architecture/bugs.md#L930) |
| **3. Prove two authors’ rules can coexist** | Fix toll plus haggle, then expose its cause through conversation. Carry the economic consequence into the second outing. | Tests the actual promise of a common world model: independent rules can affect one situation without silently erasing each other’s results. |
| **4. Cut the construction round trip** | Supply typed rooms, ways and adjacency to the existing kit placer. Keep its binder, keyed draws and ordering. Compare ten seeds and add one impossible placement, because the ten current seeds contain no refusals. | Establishes whether a generated region can supply the real planner directly. Report construction savings separately from the service-save gain. [OR-11296](../../../../../doc/features/VI-platform/startup.feature#L1091) |
| **5. Try a second setting and take the release reading** | Author the timed Tethys favour, record every native intervention, then run the integrated build’s cold play and timings on the same revision. | Shows which semantics are portable, which costs actually fell, and whether a player uses a consequence on the next expedition. |

**If I had one builder, I’d take the save boundary first and the objective contract second. If I had two, I’d start them together.** The save change addresses a measured recurring cost and gives the monorepo a real artifact boundary. The objective change removes a semantic ambiguity currently paid for by the author, the presenter and the player. The homecoming is where I’d insist on seeing both investments pay off: the game resumes promptly, remembers exactly what the player accomplished, and gives someone in the world a credible reason to care.

I inspected the implementation and recorded measurements at `79405209ad`. The timing figures are the project’s loaded-machine readings; the proposed persistence saving and objective design still need their own measurements and proofs.
