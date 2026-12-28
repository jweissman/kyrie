# Kyrie’s architectural intentions, traced to current evidence

Reviewed against local main `f3d23fe03e`. Historical links refer to the revision containing the review. Historical timings and census counts describe the workloads quoted there. Current links are pinned to the reviewed revision. This is a selective audit of decisions bearing on the language, platform, performance and player experience.

## Reading the findings

The original experiments often reached further than subsequent roadmaps suggest. In several cases the engineering work remains open because a more demanding consumer has appeared. Each entry below distinguishes the earlier result from the next useful proof. The proposed work is sequenced advice, not a change to the register.

## 1. World rules shared across installations

The academy spent fifteen coins, posted a watcher and offered a new conversation only when the tower was also installed. Live, restored and replayed results agreed. The reviewers still objected that the academy had learned distant news instantly.

Iscoed’s reeve takes one book. Two independently authored situations read its custody. Go one step further with OR-11005: transfer it twice in a single command, resume, and have a witness answer from the available report. A party without the news should still meet the previous conversational baseline. [October experiment](https://github.com/jweissman/kyrie/blob/b5edef03f2/doc/architecture/next-phase-independent-review/phase-3/probes/two-institutions.out) · [Original knowledge reservation](https://github.com/jweissman/kyrie/blob/b5edef03f2/doc/architecture/next-phase-independent-review/phase-3/B-contracts-and-decisions.md#L60) · [Current consumers](https://github.com/jweissman/kyrie/blob/f3d23fe03e/test/iscoed-reeve-book.test.ts#L8)

## 2. Language forms that keep their identity

The October authoring review found phases and interventions encoded in private flags across five large adventures. Its November successor asked for an explanation of an authored process after lowering.

Quittance’s route, promise and hearing already have executable tracing proofs. Extend the inspector to aim handoffs. Compare the explanation after renaming the stages and after another aim becomes eligible on the same turn. Keep player choice and automatic story succession distinguishable. [October authoring review](https://github.com/jweissman/kyrie/blob/9416336e52/doc/authoring/if-fitness-and-affordances.md#L206) · [November language review](https://github.com/jweissman/kyrie/blob/704c57d11d82ac3be968839d331e37ebb6056920/doc/history/reviews/kyr-language-evolution-2026-11-20.md#L91) · [Current tracing proof](https://github.com/jweissman/kyrie/blob/f3d23fe03e/test/semantic-tracing.test.ts#L32) · [Handoff heuristic](https://github.com/jweissman/kyrie/blob/f3d23fe03e/src/presentation/undertakings.ts#L281)

## 3. A working author’s edit loop

The November throughput review separated semantic fixtures, installed authored modules, generated worlds and honest-start journeys. December’s minimal Studio proposal supplied a practical definition of success.

OR-8136 asks an author to locate a row in its source, add a question, lint, replay to the same moment and ask it within a minute. Measure elapsed time and engine-source consultations on a real authoring exercise. Changed-spec selection and parse caches help this task, but their counters alone cannot establish its time. [Fixture design](https://github.com/jweissman/kyrie/blob/704c57d11d82ac3be968839d331e37ebb6056920/doc/history/reviews/2026-11-09-development-throughput-performance-review.md#L238) · [Original Studio proposal](https://github.com/jweissman/kyrie/blob/704c57d11d82ac3be968839d331e37ebb6056920/doc/design/assessment-2026-12-09-campaign-structure.md#L66) · [Acceptance](https://github.com/jweissman/kyrie/blob/f3d23fe03e/doc/features/V-language/three-interfaces.feature#L49)

## 4. Compiler authority and the cost of achieving it

The November 26 context spike reproduced a real cross-installation cache error. Its broad fix nearly doubled warm start in that experiment. The November 27 symbol prototype reparsed three files and cost 4.33 times the baseline on that narrow workload.

The installation symbol table and definition-aware cache tests are real gains. ModuleBundle still calls ModuleShadow.text and reparses a colliding source. Use one collision across two installations, quoted prose and a braced reference as the next migration. Require the same binding, diagnostic span and visible text, plus no extra parse for the migrated case. OR-744’s typed accessors are a separate consumer problem. [Context review](https://github.com/jweissman/kyrie/blob/704c57d11d82ac3be968839d331e37ebb6056920/doc/history/reviews/compilation-context-review-2026-11-26.md#L13) · [Symbol proposal](https://github.com/jweissman/kyrie/blob/704c57d11d82ac3be968839d331e37ebb6056920/doc/history/reviews/kyr-symbol-table-proposal-2026-11-27.md#L3) · [Current call site](https://github.com/jweissman/kyrie/blob/f3d23fe03e/src/campaign/module-bundle.ts#L501) · [Definition-key proof](https://github.com/jweissman/kyrie/blob/f3d23fe03e/test/small/kind-definition-keys.test.ts)

## 5. Meaningful variation in authored work

The November repertoire review pointed out how often the protagonist helped another person finish a predetermined story. The November 18 critique found repetition even when settings and prose varied substantially.

The Leaving Supper already distinguishes quality of preparation and offers genuinely different boons. Its selected boon is remembered in local events. Make one beneficiary’s changed circumstances observable through an ordinary world query or a later independent conversation. Use two preparations and two player choices. Completing the cooking route is a separate proof. [Repertoire review](https://github.com/jweissman/kyrie/blob/37f7800ceb/doc/adventures/repertoire-2026-11-03.md#L46) · [Creative review](https://github.com/jweissman/kyrie/blob/704c57d11d82ac3be968839d331e37ebb6056920/doc/history/reviews/creative-invigoration-report-2026-11-18.md#L9) · [Existing branches](https://github.com/jweissman/kyrie/blob/f3d23fe03e/data/adventures/leaving/supper.scene#L42) · [Current boon test](https://github.com/jweissman/kyrie/blob/f3d23fe03e/test/leaving.test.ts#L39)

## 6. Atlas accuracy and completeness

The opportunity review found 49 of 130 sampled openers with an aspect absent from their descendants. A later audit could find grounds for every sampled mark while also finding stretches with a missing actionable lead.

Keep the engine’s leaf witnesses and folded explanations. Take a held-intention walk with a progress action that exists and check that a player can find it through the promoted row or its drawer. Compare two worlds differing only in undiscovered information. Record false marks, missing opportunities and loops separately. [Opportunity audit](https://github.com/jweissman/kyrie/blob/156c50a283da55cb069a1f9c911242903f7481c0/doc/architecture/reviews/opportunity-architecture-2026-11-19.md#L25) · [Epistemology audit](https://github.com/jweissman/kyrie/blob/704c57d11d82ac3be968839d331e37ebb6056920/doc/history/reviews/atlas-epistemology-census-2026-11-28.md#L9) · [Current explanation](https://github.com/jweissman/kyrie/blob/f3d23fe03e/src/frame/mark-asked.ts#L9) · [Paired-world proof](https://github.com/jweissman/kyrie/blob/f3d23fe03e/test/small/knowledge-noninterference.test.ts#L7)

## 7. Objective and movement identity

The November 9 travel review distinguished a story’s subject, the place an action can occur, and the next known route. It also confined cross-hex movement to trusted journey legs.

The kitchen can be the place to finish a supper whose subject and destination are in the square. Carry that distinction through the process answer and the author inspector. OR-12660 and OR-9750 make good paired tests: a detour preserves the hour, while a scripted traveller uses the same movement authority as the page. [Original travel contract](https://github.com/jweissman/kyrie/blob/704c57d11d82ac3be968839d331e37ebb6056920/doc/history/reviews/2026-11-09-quest-intent-and-travel-contract.md#L9) · [Time decision](https://github.com/jweissman/kyrie/blob/f3d23fe03e/src/process/process-ahead.ts#L38) · [Legacy movement on current scripts](https://github.com/jweissman/kyrie/blob/f3d23fe03e/src/session/journey.ts#L255)

## 8. Preparation and return as choices

The November pull review asked for a companion, a cost, another person’s interpretation and a lasting change at home. December’s loop review added a concrete economic test: earlier experience creates demand for something the next departure can use.

The bell’s return now has four integration cases. Five-expedition tests inspect changes across departures. The next half is behavioral. Use OR-12647 for the blind homecoming and OR-11670 or OR-4441 for an outing whose destination or method changes because of the last one. Ask the player which prior event affected the decision. [Pull review](https://github.com/jweissman/kyrie/blob/704c57d11d82ac3be968839d331e37ebb6056920/doc/history/reviews/design-pull-and-astonishment-2026-11-13.md#L30) · [Loop review](https://github.com/jweissman/kyrie/blob/156c50a283da55cb069a1f9c911242903f7481c0/doc/architecture/reviews/reference-loop-code-review-2026-12-04.md#L132) · [Departure proof](https://github.com/jweissman/kyrie/blob/f3d23fe03e/test/departures.test.ts#L15) · [Blind homecoming](https://github.com/jweissman/kyrie/blob/f3d23fe03e/doc/features/III-simulation/lasting-bonds.feature#L48)

## 9. Standing commitments and offstage agency

December’s campaign-structure review proposed three shared mechanisms. A standing commitment belongs to somebody, has a clock and a policy, and can be observed or interrupted. A player’s selected aim covers only one use.

Use the registered Aled errand, OR-9263, after beta. Send him with a named budget and deadline. A blocked route or an encounter should affect his return, his purchases and his report. Compare the same facts after absence and a save. If a simple ordinary rule suffices for one errand, wait for a second caller before generalizing. [Original assessment](https://github.com/jweissman/kyrie/blob/704c57d11d82ac3be968839d331e37ebb6056920/doc/design/assessment-2026-12-09-campaign-structure.md#L12) · [Standing commitment](https://github.com/jweissman/kyrie/blob/f3d23fe03e/doc/features/III-simulation/holdings.feature#L29) · [Delegation story](https://github.com/jweissman/kyrie/blob/f3d23fe03e/doc/features/III-simulation/delegation.feature#L7)

## 10. World construction as a commitment to future answers

October’s world-semantics note already made a road toll observable in another module’s stock, prices and traffic. The Esquire discussion subsequently distinguished facts already determined from details physically realized.

The deferred-toll proof checks positive, negative and enumerating questions before and after realization. The independent keep proves construction without source. Keep those equivalence tests and the two-consumer join study. A faster index or a package cut earns its place by preserving these answers and improving a named workload. [October causal web](https://github.com/jweissman/kyrie/blob/704c57d11d82ac3be968839d331e37ebb6056920/doc/history/architecture-2026-10/world-semantics.md#L30) · [World proposal as adopted for study](https://github.com/jweissman/kyrie/blob/f3d23fe03e/doc/architecture/mission-22/beta/asks/2026-12-25-world-determined.md#L74) · [Held toll test](https://github.com/jweissman/kyrie/blob/f3d23fe03e/test/small/held-settles.test.ts#L58) · [Package sequencing](https://github.com/jweissman/kyrie/blob/f3d23fe03e/doc/DECISIONS.md#L2840)

## 11. Cost paid on first arrival

October identified tens of thousands of grounded operators. November identified whole-world invalidation and the burden of realizing a site after many hours. These concern different operations and have different cures.

Fine-grained stamps and the unplayed-town oracle already exist. For OR-3180, compare arriving immediately, after quiet watches and after an interruption at the same distant site. Capture wall time and ordered consequences alongside startup. Optimize quiet spans only after the eager and deferred versions agree. The archived OR-2403 latency is a historical example. [October profile](https://github.com/jweissman/kyrie/blob/85205ef19c/doc/architecture/performance.md) · [November retrospective](https://github.com/jweissman/kyrie/blob/fdded5eeec/doc/architecture/mission-21/performance-retrospective.md) · [Time oracle](https://github.com/jweissman/kyrie/blob/f3d23fe03e/test/watch-unplayed.test.ts#L15) · [Arrival cost record](https://github.com/jweissman/kyrie/blob/f3d23fe03e/doc/features/VI-platform/startup.feature#L155)

## 12. Speculation and isolation

The campaign-structure review asked for a hypothetical run that cannot change live time, facts, draws or knowledge. It proposed a service only after a real caller established its requirements.

A fight rehearsal now uses the ordinary fight and has isolated outcomes. Before expanding OR-8473, take a second caller with different needs, such as a hypothetical journey. Compare the next real command after observing and discarding the branch with a control that never opened it. Include the player-visible frame, its knowledge and the receipt. [Speculation proposal](https://github.com/jweissman/kyrie/blob/704c57d11d82ac3be968839d331e37ebb6056920/doc/design/assessment-2026-12-09-campaign-structure.md#L19) · [Fight proof](https://github.com/jweissman/kyrie/blob/f3d23fe03e/test/small/rehearsal-fight.test.ts) · [General direction](https://github.com/jweissman/kyrie/blob/f3d23fe03e/doc/features/VI-platform/incremental.feature#L765)

## 13. Durable narration and competing accounts

An October contract proposal would have reconstructed narrative from line IDs and bindings. DR-013 subsequently made the actual words seen by the player durable. The November chronicle proposal gave an object and its witnesses several defensible accounts of the same events.

Retain the witnessed words alongside semantic evidence. Prove one transfer, a mistaken claim, and a correction after resume before attempting the six-account chronicle. The missing-bell witness is an existing correction proof. Morrow’s sister is a registered later case of a different interpretation shared in good faith. [October proposal](https://github.com/jweissman/kyrie/blob/b5edef03f2/doc/architecture/next-phase-independent-review/phase-3/B-contracts-and-decisions.md#L84) · [Chronicle proof proposed](https://github.com/jweissman/kyrie/blob/156c50a283da55cb069a1f9c911242903f7481c0/doc/reviews/high-fantasy-chronicle-2026-11-28.md#L486) · [Current ruling](https://github.com/jweissman/kyrie/blob/f3d23fe03e/doc/DECISIONS.md#L1011) · [Witness repertoire](https://github.com/jweissman/kyrie/blob/f3d23fe03e/doc/features/III-simulation/witnesses.feature#L7)

## 14. Scope and evidence of a mature release

October checkpoint failures could be reproduced by suspending expansion mid-command. November’s defect-centres review pointed out that most disappointment arrived across several correct subsystems. The compactification brief then narrowed attention to a town, a deep and a return. DR-258 later reopened exploration.

The checkpoint race has a direct regression. The priority gate’s printed scope still names the two Iscoed routes. Preserve its membership and history, publish alongside it the current reference-loop coverage and cold verdict, and state exactly which family each passing proof covers. Zero known priority rows and a failed rendered walk can both be accurate. [Checkpoint investigation](https://github.com/jweissman/kyrie/blob/b5edef03f2/doc/architecture/next-phase-independent-review/report.md) · [Defect-centres review](https://github.com/jweissman/kyrie/blob/704c57d11d82ac3be968839d331e37ebb6056920/doc/history/reviews/defect-centres-and-process-2026-11-20.md#L11) · [Checkpoint proof](https://github.com/jweissman/kyrie/blob/f3d23fe03e/test/checkpoint-race.test.ts#L22) · [Current scope](https://github.com/jweissman/kyrie/blob/f3d23fe03e/doc/architecture/mission-22/planning.json#L6) · [Current world ruling](https://github.com/jweissman/kyrie/blob/f3d23fe03e/doc/DECISIONS.md#L444)

## Verification

I reran the standalone world, staging-role and once-only-action package specs at the reviewed revision. All 20 tests passed, with 82 assertions. Larger integration and browser tests are cited for the behavior they exercise. Their outcomes belong to their recorded CI or cold-play runs.
