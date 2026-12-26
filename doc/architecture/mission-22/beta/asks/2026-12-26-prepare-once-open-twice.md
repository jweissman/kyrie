# A town prepared once and opened twice: a review the owner passed on, and a standing stream, 26 December

The owner's words, word for word: "Some more interesting arch review -- increasingly think we should have 1-2 agents auditing and derisking maturity path continuously more or less"

The review, word for word (its links made to open from here):

**Kyrie already has a world that can exist without Kyr source. The next maturity step is a country that can be prepared, opened and advanced without first assembling a campaign.** Those are different amounts of work. The first is already demonstrable. The second reaches into placement, time, rule scheduling, deferred generation and saves.

I checked this on main at `dcd00e84c3`. I constructed a `WorldDefinition` directly in TypeScript, created a `World`, asserted `tolls(collector, road)`, then retracted it. The three world revisions answered `false → true → false`. The original still answered `false` after both changes, and the intermediate delta named the exact relation and arguments. No source file, parser, player or campaign was involved. That was a functional check of the relational kernel. It did **not** exercise the inn’s pricing rule, advance a watch or resume a save. Those are precisely the next boundaries to test. [World definition](../../../../../packages/kyr-lang/src/world-definition.ts#L1) · [World implementation](../../../../../packages/kyr-lang/src/world.ts#L23) · [Structured delta](../../../../../packages/kyr-lang/src/world-delta.ts)

## What “one world database” should mean

I’d keep four kinds of information distinct, even if they share the same IDs and relational machinery:

| Kind | Example | Authority |
|---|---|---|
| **Definition** | A road connects two places. A toll can affect the price of rations. | The bound, versioned country definition. Kyr, a generator or a direct API can produce it. |
| **Construction commitment** | This kit claimed this site, minted this keeper and selected this module for this seed. | The ordered assembly record. Later construction can rely on the decision and explain its provenance. |
| **Current fact** | This keeper currently tolls the road. The inn has three rations. | One running world at one revision. Separate lives opened from the same country can diverge. |
| **Observation** | This party has heard about the toll. The innkeeper just blamed it for today’s price. | The party’s knowledge and the event that produced the statement. A viewer receives the facts and explanations available to them. |

This distinction matters because the assembly ledger is **already implemented using `World`**. `Ledger.commit` adds a commitment. `Ledger.measure` refuses a contradictory value. `Ledger.restore` rebuilds the relational view from the ordered commitments and retained ways. Those semantics are right for construction. During play, however, imposing and then lifting a toll are both valid. The same query and indexing machinery can serve both phases while their write contracts remain distinct. [Assembly ledger](../../../../../src/world/compose/ledger.ts#L8)

That’s where I think the medallion lens earns its keep. **Silver is a prepared country from which multiple lives can start.** It contains the bound definition, initial facts, construction decisions and the inputs needed to reproduce its derived answers. Gold is a particular life’s evolving state and receipts. An author’s inspector can read silver directly. A campaign opens it into gold. A map or player page reads a knowledge-limited projection. This preserves both reproducibility and campaign isolation. [Existing silver/gold decision](../../../../../doc/DECISIONS.md#L1051)

## The first production seam is hiding in the inn’s rumours

Following one kit explains why country construction currently goes through text:

1. `WorldAssembler` writes the country into bundle files.
2. `RegionHeld` places kits against the country as written. Composition reads the preceding regions into an assembly ledger. A kit binds slots, claims a site, mints identities and produces module requests. Its result can include the words to tell about that site.
3. `RegionHeld` matches the placed site against the sites the inn knows about. If that changes a rumour, the assembler writes the country again. It hands the composition onward so the campaign can reuse the placement.

There is a good reason for this order: the inn ought to describe the thing that actually occupied the site. The avoidable dependency is needing a first written country to answer the placement question. The code already says the changed rumour is outside the inputs the ledger reads. That gives us a particularly promising boundary to cut. [Assembler](../../../../../src/world/world-assembler.ts#L134) · [Rumour and placement handoff](../../../../../src/world/region-held.ts#L12) · [Composition reuse](../../../../../src/world/compose/composition.ts#L24)

**My first production change would be to give one generated region a typed path into the existing composition ledger.** Keep the same planner, kit ordering, keyed draws, refusal rules and binder. Run the existing path and the typed path side by side on ten seeds. Compare **bound entity IDs, ordered commitments, slot choices, refusals and reasons, selected modules, and the inn’s final rumour**. Equal placement counts alone would miss a swapped keeper or a different first eligible site. Once those outputs agree, write the country once. This is OR-11296 with a concrete cutover criterion. [Placement construction](../../../../../src/world/compose/composer.ts) · [OR-11296](../../../../../doc/features/VI-platform/startup.feature#L1090)

One trap here: `RegionLedger` already sounds like the desired abstraction, but it knows about `innkeeper`, `merchant`, `priest`, settlement naming and phrases such as `{home.inn}`. That code belongs on the **producer** side. Westernesse can supply people, posts, names and claims. The reusable world layer needs to validate identities, relations, constraints and commitments. Moving `RegionLedger` wholesale would give the package a new name while leaving the setting embedded in it. [Region ledger](../../../../../src/world/region-ledger.ts#L23)

## The toll is a stronger test than a database demo

The current implementation is unusually revealing. `CountryLines.economy` enumerates the roads entering a town. It generates an **OR** over roads for “anyone is collecting a toll” and an **AND** over their negations for “all roads are open.” The settlement then uses those predicates in three rules: raise the price, restore the ordinary price, and restock near dawn when the roads are open, losses are low and inventory is below its cap. An observation explains the dear food. One world condition therefore affects economics, scheduled evolution and the player’s account of events. [Generated road conditions](../../../../../src/world/country-lines.ts#L79) · [Actual pricing and restocking rules](../../../../../data/generation/town/settlement.kyrt#L58)

I would use **two roads and one inn** as the acceptance case:

| Operation | Required result |
|---|---|
| Open the same prepared town into lives A and B. Impose a toll on the east road in A. | A’s inn becomes dear at the appropriate rule boundary. B retains its initial price and stock. |
| Keep the east-road keeper deferred and advance across the restock watch. | A still sees the toll and misses the restock. Querying absence or count yields the eager-world answer. An unloaded keeper cannot silently turn a tolled road into an open one. |
| Add a west-road toll, then remove the east-road toll. | The inn remains dear. This catches implementations that react to “a toll ended” without checking the other inbound road. |
| Save before dawn, resume, lift the last toll and cross the eligible watch. | Straight-through and resumed runs agree on price, stock and ordered effects. Exactly one eligible ration is added, subject to the existing cap and losses condition. |
| Open the resulting life through the normal player. | The inn offers the resulting price. The page can explain the toll to the extent the character can observe or learn about it. |

The difficult engineering question is **who advances the watch**. Today `CampaignTick.rules` has ordered passes, while `WatchLoop` also handles NPC decisions, arrivals, interruptions, consequences and player perception. Even an action taking zero watches can trigger rules. I’d first make the existing **rule-settlement operation** callable with explicit world, bound rules, clock and deterministic inputs. Keep campaign orchestration around that operation. Match the existing order and results before moving a second responsibility. Pulling the entire watch loop into a world package at once would take combat and narration along with it. [Rule passes](../../../../../src/campaign/campaign-tick.ts#L146) · [Watch orchestration](../../../../../src/campaign/watch-loop.ts#L22)

There is also a concrete persistence lesson here. The existing composition cache stores ordered commitments **and the ways used to calculate distances**. On restore it reinstalls the computation from those inputs. A dump of the relation rows alone would lose answers the world can currently give. Equally, `WorldDelta` contains `ReadonlySet` indexes that ordinary JSON serialization does not preserve as sets. A durable country artifact therefore needs an explicit encoding and a round-trip test of **observable answers**, not just a successful deserialize. The composition cache already provides a useful example. [Cache encoding and restoration](../../../../../src/world/region-held.ts#L64) · [Delta representation](../../../../../packages/kyr-lang/src/world-delta.ts)

## What I would actually prioritize

1. **Keep the product blocker in front.** OR-11106 is still the one open P1 in the supported slice. The retained-undertaking walk has now landed, and the warrior’s first-hour proof reaches the king’s grave. Use its first unexplained press to choose the next product repair. Overnight’s OR-11771 is instructive: a page at a toll bridge failed because guidance evaluated a comparison separately from the clause that bound its subject. The facts could be sound while a downstream reader still misused them. Fixing that class requires preserving bindings through guidance as well as improving world storage. [Observed toll-bridge failure](../../../../../doc/architecture/bugs.md#L959) · [Warrior’s first-hour proof](https://github.com/jweissman/kyrie/commit/6c76715188)
2. **Use the two-road toll as the contract and the inn-rumour path as the first migration.** The toll establishes the observable meaning of independently opening and evolving a country. The rumour change makes a real consumer simpler and can eliminate repeated work. Either can expose a flaw in the proposed boundary before it spreads across the repository.
3. **Measure opening a world separately from answering the player.** On the same revision and seeds, time source-to-bound-definition, placement, opening prepared state, first rule settlement, projection, and immediately pressing the first offered act. Include cold and warm runs. Report both the individual stage and end-to-end result. The existing `RegionWays` change cut s0 story placement from 829 to 223 ms with ten-seed parity. That is a stage-level result we can build on; it does not tell us today’s time to an actionable game. [Recorded placement result](../../../../../doc/features/VI-platform/startup.feature#L1070)
4. **Make package extraction the consequence of successful reuse.** After the same prepared world serves the generator, a headless evolution test and normal play, exercise the second structural operation: join two existing spaces, inspect the proposed delta, refuse an invalid join atomically, then traverse and resume a valid one. At that point the imports and data contracts that belong in `kyr-world` should be evident. [Structural acceptance](../../../../../doc/features/VI-platform/layers.feature#L1931)

**The milestone I’d put on the board is: prepare a town once, open it twice, change the economy in one life, resume it, and show the player exactly why the price changed.** Alongside it, eliminate the country’s first write/read cycle for one real placement workload. Together those deliver a player-visible consequence, a test of language independence, an isolation guarantee and a measurable opportunity for speed. I verified the small relational operation this turn; the independent rule settlement, persistence parity and startup gains remain to be demonstrated.
