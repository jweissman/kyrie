# An architecture review passed on by the owner, the night of 23 December: the crossing, then the stolen writing

Word for word, the owner's own two sentences first and the review after them:

> Try to be thoughtful and run only 5-6 agents overnight; you can let everything running finish out but you're up to 7 it looks like! Here's some thoughts on architecture if it changes our sequencing at all
>
> ```
> I’d use the existing toll crossing to prove the first set of changes, then use the Barrow’s stolen writing to test whether Kyr can carry identity, evidence, and consequences across several expeditions. At `cd3b221cf`, the live report still reads **4/6 maturity properties, 4/6 extraction conditions, 7/7 language gates, and 5/20 ripe expressivity probes**. The formal extraction blockers are **OR-10785 and OR-8471**. The language bottleneck is different. Kyr can express individual actions and situations, and command history already preserves typed consequences and authored lineage. It still takes too much bespoke machinery for one situation to reuse the people, objects, or evidence left by another. I checked the live registers and source paths for this review. I did not rerun the proving suites or change the register. [Maturity gates and expressivity probes](/home/jweissman/work/kyrie/doc/architecture/mission-22/beta/gates.json:53) · [Command event and lineage](/home/jweissman/work/kyrie/src/record/command-event.ts:6)
>
> ### 1. Finish the platform boundary through a crossing a player can actually take
>
> **Start with OR-8750 as the first slice of OR-10785.** Carry the grounded act and the offer revision from the engine row through submission. Return a typed reason when the crossing is withheld. The command path already accepts a grounded act, but the coordinator can still resolve a row ID through `PlayerView`, and its host helper can reopen the frame to find the act. Make the toll crossing the acceptance case: reading the grant or paying the toll changes the crossing’s availability, an earlier offer is refused after the revision changes, and browser and terminal submit the same act. **OR-10747** gives this slice a concrete trust defect to close: a map opportunity needs a reachable supporting action. [Command coordinator](/home/jweissman/work/kyrie/src/session/command-coordinator.ts:61) · [Grounded submission row](/home/jweissman/work/kyrie/doc/features/VI-platform/incremental.feature:892) · [Offer contract](/home/jweissman/work/kyrie/doc/features/VI-platform/layers.feature:1703) · [Map defect](/home/jweissman/work/kyrie/doc/architecture/bugs.md:599)
>
> **Prove OR-8471 in the allotment society and Westernesse.** Run the civic vote and the crossing through install, frame, submit, receipt, checkpoint, and resume using the same contract in-process and across the worker. Have the player specs assert the public offers and consequences. Keep world-level assertions in runtime specs or behind named inspection. Then finish **OR-8714** and **OR-2801**, the two rows that hold the client-authority property open. The web still chooses when to flatten a group, and terminal and runner still construct their combat hands from battle data. Once the extraction gate holds, **OR-8703** should deliver the practical benefit of packaging: player and runtime suites that start only their own layer and run independently. [Transport contract](/home/jweissman/work/kyrie/doc/features/VI-platform/incremental.feature:717) · [Web flattening](/home/jweissman/work/kyrie/web/reader/stage/glance.tsx:420) · [Combat hand row](/home/jweissman/work/kyrie/doc/features/IV-experience/rows.feature:269) · [Independent suites](/home/jweissman/work/kyrie/doc/features/VI-platform/layers.feature:1452)
>
> ### 2. Make the second scenario cheaper to author
>
> **Use OR-7956 and OR-9515 to ship one reusable family before scaling OR-9211.** *A Toll on the Crossing* already has several real outcomes: the grant is shown, the toll is paid, the post is pulled down, or the carriers turn back. The useful next proof is a second placement that gives the roles to people already in that world, draws one meaningful variation, and lets a later situation read the result. **OR-8870** is the concrete row for reusing residents. Try the landed role-binding machinery from **OR-10640** before introducing another manifest form. If a source adventure duplicates the same logic, retire the duplicate and count the literal words removed. That makes this work pay toward the corpus budget in **OR-10360** as well. [Toll outcomes and resident casting](/home/jweissman/work/kyrie/doc/features/II-world/adventures.feature:1195) · [Reusable scenarios](/home/jweissman/work/kyrie/doc/features/II-world/adventures.feature:1360) · [Deem composition](/home/jweissman/work/kyrie/doc/features/VI-platform/layers.feature:913) · [Corpus budget](/home/jweissman/work/kyrie/doc/features/V-language/authored-patterns.feature:160)
>
> For this slice, I’d record **native code touched, private control facts removed, and time from edit to passing proof**. OR-9516 already reports the first measure across content commits. Its closure explicitly leaves the other two unmeasured. Add those to this proof before investing in a larger authoring instrument. [Creative dividend](/home/jweissman/work/kyrie/doc/features/VI-platform/layers.feature:919)
>
> ### 3. Use one durable object to drive the next language work
>
> **Make OR-2334, the stolen writing, the integration story for OR-2330, OR-2220, and OR-2331.** The register already picked this case for good reason: the same writing changes custody, several actors have competing accounts of it, and recovery can happen through purchase, bargaining, theft, or fighting. I’d deliver it in three steps:
>
> 1. **OR-2330 first.** Carry one writing’s stable identity and custody through a transfer, a save, and a later command that can identify who transferred it and why. Extend the existing command record and delta for that case. Make present custody and its historical cause separately queryable.
> 2. **First slice of OR-2220.** Bind the writing once across two situations. Buying it back or recovering it by another means can satisfy the same declared continuation. Play through an interruption and resume, and prove the continuation and reward happen once.
> 3. **First slice of OR-2331.** Keep one claim about the writing with its speaker and grounds. Later evidence corrects the claim and changes an available action. That gives witnessed inference a consequence a player can see.
>
> The full stolen-writing direction also calls for rights and autonomous agency, **OR-2332 and OR-2333**. Bring those in when a claimant’s rights or a keeper’s independent decision changes the story. I’d move **OR-10602** ahead of them only if a concrete resolution needs to remember two people’s distinct contributions. This ordering gives us a coherent story sooner and a better basis for deciding which language concepts deserve to become general. [Stolen-writing proof](/home/jweissman/work/kyrie/doc/features/II-world/dungeons.feature:302) · [History, evidence, participation, rights, and agency rows](/home/jweissman/work/kyrie/doc/features/VI-platform/layers.feature:451)
>
> ### Two register additions I’d make
>
> - **Split the first acceptance case out of OR-2330.** “A later situation can read the cause of a durable object’s custody change after resume.” OR-2330 currently spans identity, form, custody, condition, rights, and causal history. One independently closable slice would give OR-2334 a real first dependency and leave the broader direction intact.
> - **Add a follow-on to OR-10641 for a shared placement operation.** OR-10482 already records a source-free keep spike, and the shipped house proves planner/runtime agreement. The outstanding question is whether two real consumers can use the **same placement operation** to propose an ordinary delta. Use a second structural constraint, such as joining two existing spaces, and require headless inspection, atomic refusal, and in-play commit and replay. That evidence would inform a `kyr-world` package decision. Another freestanding construction demo would add little. [World substrate proof and spike](/home/jweissman/work/kyrie/doc/features/VI-platform/layers.feature:1756) · [Shipped house acceptance](/home/jweissman/work/kyrie/doc/features/VI-platform/layers.feature:1846)
>
> For the next architecture window, I’d put **the offer-to-receipt slice** and **the second authored crossing** ahead of the broader work, then move the named object and its history into the Barrow. The current beta sprint still gives its exit blockers priority. Where the live adventure-entry work already exposes a missing or misleading offer, use that failure as the first proof and let it advance both paths. [Beta scope and held architecture rows](/home/jweissman/work/kyrie/doc/architecture/mission-22/beta/sprint-2026-12-28-beta.md:49)
> ```

## The lead's reading (DR-384)

- **Helpers:** five or six at once at most from now on. What runs may finish; nothing new starts, and no builder goes on
  to its next slice, while more than five run.
- **Taken, after the sprint's exit blockers:** (1) OR-8750 as OR-10785's first slice, the toll crossing its acceptance,
  with OR-10747; (2) a second placement of the crossing cast from people already there (OR-7956, OR-9515, OR-8870), its
  cost counted three ways; (3) the stolen writing (OR-2334), by OR-11005, then the first slices of OR-2220 and OR-2331.
- **Rows added as asked:** OR-11005, split from OR-2330; OR-11006, which follows OR-10641.
- **What changes tonight:** nothing in the order of landings. A wrong or missing offer that OR-8125's lives turn up is to
  be taken as OR-8750's first proof, as the review says.
