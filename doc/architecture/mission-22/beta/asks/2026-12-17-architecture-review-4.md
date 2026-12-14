# The owner, 17 December: an external architecture review (the fourth), the suggested path

Passed on by the owner at r3's close ("Here's suggested arch path from external review, I wonder if it shifts anything
about our upcoming sprint plan?"). Verbatim:

> The central architectural problem is now:
>
> > A command is authoritative inside Campaign, but producing the next player-visible page still requires broad, repeated reinterpretation of Campaign by Session and Presentation.
>
> That seam is responsible for the remaining semantic defects, much of the ordinary-turn cost, and some difficulty evolving Kyr. The next level comes from making one command produce a complete semantic result and one player revision produce one incrementally derived page.
>
> ## What the code actually does
>
> The live command path is approximately:
>
> ```text
> PlaySession.performing
>   resolve the presented command again
>   inspect aims and attention
>   Campaign.executeAsync
>     ground the action
>     run combat
>     apply action
>     run watches and rules
>     settle perceptions
>     diff the world
>     derive consequences
>     append CampaignEvent
>   expand lazy content
>   reconstruct narration from Campaign + event
>   settle undertakings
>   digest/checkpoint
>   mutate attention
>   append receipt
>   later build Screen
>   later build Narrator leaf
> ```
>
> The main coordinator is [play-session.ts](/home/jweissman/work/kyrie/src/session/play-session.ts:304). It does much more than coordinate:
>
> - resolves the command;
> - reads existing aims;
> - derives attention-ahead;
> - manages combat;
> - expands content;
> - records perceptions;
> - narrates;
> - advances undertakings;
> - computes a digest;
> - records the transcript;
> - updates attention;
> - constructs the receipt.
>
> Its transaction boundary is commendably strong: failures after execution roll the Campaign and session back. But the semantic result of a command is assembled across Campaign, Session and Presentation rather than committed as one complete value.
>
> Campaign's core commit occurs in [campaign.ts](/home/jweissman/work/kyrie/src/campaign/campaign.ts:330). It creates a useful `CampaignEvent` containing:
>
> - stable action identity;
> - result;
> - world diff;
> - typed consequences;
> - combat events;
> - response;
> - perceptions;
> - optional causal resolution.
>
> That is the right nucleus. It simply does not yet contain enough authoritative meaning for the downstream code to stop reconstructing it.
>
> ## The immediate floor: restore trustworthy delivery
>
> OR-8672 must remain first until the nightly is green or every remaining red has an explicit disposition.
>
> This is not merely process housekeeping. The recent corpus raise exposed genuine semantic regressions:
>
> - scene names resolved to words inside thing names;
> - `.scene` files were prepared without lowering;
> - rules changed temporal order;
> - generated values lost source reconstruction;
> - seeded checks shifted;
> - adventures changed reachability and endings.
>
> Those failures occurred precisely at the language → Campaign boundary. Until the nightly is trustworthy, further architecture work has no reliable broad oracle.
>
> So the first gate is:
>
> 1. green nightly;
> 2. green browser groups;
> 3. each accepted behavioral change deliberately re-pinned;
> 4. future corpus-scale changes run the affected adventure specs before landing.
>
> ## Critical path 1: finish the committed semantic result
>
> This is the shared path through OR-5201, OR-5203 and OR-8131.
>
> ### What is already good
>
> Campaign derives consequences from the actual before/after worlds at commit time:
>
> ```ts
> ActConsequences.on(playerActor, before, after, ...)
> ```
>
> That is much stronger than having Presentation infer outcomes from prose.
>
> Typed narration is also already used for fight endings, falls, saves, rolls and gains.
>
> ### What still leaks
>
> The narrator continues to recover meaning from incidental representations. In [narrator.ts](/home/jweissman/work/kyrie/src/presentation/narrator.ts:434):
>
> - it looks the operator up again from `event.action`;
> - it distinguishes changes with `/^change_thing/`;
> - it distinguishes waits with `/^wait/`;
> - it recognizes a bare response through prose comparisons;
> - it detects weariness through a string in `event.changes`;
> - it suppresses arrival through `/^You arrive at /`;
> - it decides whether feedback repeats discoveries through text equality.
>
> Action feedback also contains textual semantic recovery. It recognizes high-place observations from a sentence beginning "To the …" and searches narration to see whether a route was already stated.
>
> These are not merely cleanup details. They show that `CampaignEvent` is not yet the complete contract between the two logic centers.
>
> ### The required result
>
> Campaign execution should finish with something closer to:
>
> ```ts
> interface CommandResult {
>   command: CommandIdentity;
>   action: ActionIdentity;
>   outcome: 'success' | 'failure' | 'refused';
>   changes: TypedChange[];
>   consequences: TypedConsequence[];
>   perceptions: Perception[];
>   transitions: {
>     movement?: Movement;
>     focus?: FocusTransition;
>     undertaking?: UndertakingTransition[];
>     combat?: CombatResolution;
>   };
>   telling: {
>     authored?: AuthoredUtterance[];
>     events: SemanticEvent[];
>     coveredConsequences: ConsequenceWitness[];
>   };
>   invalidated: SemanticRead[];
>   receipt: Receipt;
> }
> ```
>
> Presentation may choose order, economy, person and tone. It should not have to decide whether something was movement, a wait, a gain, a fight ending, a new aim or a condition by inspecting IDs, diffs or sentences.
>
> ### Slices
>
> 1. Move `wait`, `movement`, `activity`, `change`, `condition` and `fight` distinctions onto typed events.
> 2. Replace `event.changes.includes("+ weary(...)")` with a typed condition consequence.
> 3. Give every covered consequence a witness identifying the semantic event that told it.
> 4. Remove narrator schema-prefix checks family by family.
> 5. Remove prose comparisons used to determine whether something has already been told.
> 6. Record the final ordered telling durably on the command result.
> 7. Make terminal, runner and page read that same result.
>
> This is the highest-leverage architectural work because it simultaneously closes:
>
> - language Gate 2;
> - OR-5201;
> - OR-5203;
> - OR-8131;
> - durable narration ambiguity;
> - part of Studio's semantic trace;
> - multiple player-facing "what happened?" failures.
>
> ## Critical path 2: one player revision, acquired once
>
> The current performance evidence says a still turn is around 104 ms locally:
>
> - screen: 34 ms;
> - narration: 23 ms;
> - perception: 21 ms;
> - watches: 9 ms;
> - execution/settlement: about 45 ms, with overlap among measurements.
>
> `CampaignReading.of` is asked 39 times per turn and costs about 10 ms whole, 5.3 ms self.
>
> The code explains why.
>
> ### CampaignReading is coarse-grained
>
> [CampaignReading](/home/jweissman/work/kyrie/src/presentation/campaign-reading.ts:19) uses one identity key containing:
>
> - world identity;
> - installation count;
> - elapsed watch and minutes;
> - running status;
> - followed aim;
> - history length and last event;
> - creature store and version;
> - offered action list.
>
> Any ordinary action changes several of these, so a new `CampaignReading` discards its whole `readings` map. Even a local change invalidates perception, rows, screen, narration and many derived readings together.
>
> Cache hits also call `WorldReads.all()` when reused inside another tracked computation. That is correct conservatism, but it broadens outer dependencies and reduces the value of fine-grained invalidation.
>
> ### Consumers reacquire global context
>
> `PlayerRevision.of`, `PlayerFrame.of` and `CampaignReading.of` are convenient globals. They are called throughout Presentation rather than handed down as one turn context.
>
> Screen construction does the right thing locally by acquiring one frame and passing it into `built`, but its helpers frequently reacquire `PlayerFrame`, `PlayerRevision` or Campaign-derived readings.
>
> For example:
>
> - `AimContinuity` repeatedly asks `PlayerFrame.of`;
> - `HeldLead` does the same;
> - `TalkWeight`, `Glance`, `ArrivalAttention`, `CoinReading`, `SkillReading` and others reacquire revision state;
> - narration independently acquires the revision again.
>
> The memoization means these are not 39 full recomputations, but they are 39 boundary crossings, identity checks and dependency effects.
>
> ### First performance slice
>
> Before expanding the presenter graph, introduce an explicit per-turn projection context:
>
> ```ts
> interface PlayerProjection {
>   revision: PlayerRevision;
>   frame: PlayerFrame;
>   snapshot: PlayerSnapshot;
>   screen: Screen;
>   result?: CommandResult;
> }
> ```
>
> Acquire it once in `PlaySession` after commit and pass it through:
>
> - feedback;
> - screen construction;
> - narration;
> - attention transition;
> - clients.
>
> Acceptance:
>
> - `CampaignReading.of` called once or a very small constant number per completed command;
> - identical rows, screen, leaf and trace;
> - no new mutable ownership;
> - still-turn time falls measurably;
> - the full oracle remains available.
>
> This is a bounded change. It does not require converting Presentation into a new monolith.
>
> ### Second performance slice
>
> Then replace the coarse reading invalidation with typed dependency nodes for the most expensive derived values:
>
> 1. player snapshot/perception;
> 2. legal and visible rows;
> 3. current place/situation;
> 4. known ways and aim continuation;
> 5. portrait eligibility;
> 6. narration inputs.
>
> The existing [PresenterNode](/home/jweissman/work/kyrie/src/presentation/presenter-graph.ts:30) has the right mechanics:
>
> - tracked world reads;
> - node dependencies;
> - early cutoff;
> - an oracle against full recomputation.
>
> But it should not be spread indiscriminately. Move one expensive, semantically bounded family at a time and require a measured improvement.
>
> The governing performance flow should become:
>
> ```text
> Campaign commit
>     ↓
> typed change/read invalidation
>     ↓
> affected PresenterNodes
>     ↓
> new PlayerProjection
>     ↓
> one engine page
> ```
>
> That is the real incremental-computation architecture.
>
> ## Critical path 3: startup through genuine lazy installation
>
> The cold path remains structurally separate from ordinary-turn work.
>
> [CampaignAssembly](/home/jweissman/work/kyrie/src/campaign/campaign-assembly.ts:33) still iterates the campaign manifest and installs every module not held by `PendingPlacements`. Each installation:
>
> - loads and binds the module;
> - prepares the joined module;
> - populates actors and world;
> - commits a new world;
> - may project;
> - may settle rules;
> - may recursively install staged modules.
>
> Direct silver eliminated generated text round-tripping but did not make startup faster. That confirms parsing was not the dominant cost.
>
> The architectural repair is narrower:
>
> 1. Establish the eager closure:
>    - canon/rules required by the starting country;
>    - starting company;
>    - reference town;
>    - immediate opening and reachable dungeon entrance.
> 2. Keep all other modules as stable placement descriptors.
> 3. Activate a module only when proximity, evidence or an explicit lead makes it relevant.
> 4. Preserve declaration and random identities independent of activation order.
> 5. Ensure a pending module contributes no rules, actors, grounding domains or presentation rows.
> 6. Persist activation state and reproduce it on replay.
> 7. Measure first frame after every slice.
>
> This work advances OR-23, OR-7850, OR-1138 and OR-7110 together. It also supplies the correct architecture for placing the adventure corpus without loading it into the first hour.
>
> ## Critical path 4: make Session a coordinator rather than a third semantic center
>
> `PlaySession.performing` currently owns too much semantic sequencing.
>
> Some of that is legitimate: Session owns focus, journeys, interactive combat and transaction coordination. But undertakings, telling, event amendment and attention transitions currently make it a second place where the meaning of a completed command is assembled.
>
> The desired boundary is:
>
> ```text
> Session:
>   submit command
>   supply interactive combat choices
>   atomically coordinate commit
>   install returned focus transition
>   publish PlayerProjection
>
> Campaign:
>   determine legality
>   settle the command
>   return complete CommandResult
>
> Presenter:
>   turn CommandResult + authoritative reading into EnginePage
> ```
>
> The transaction can still span Campaign and Presenter—failure to produce the committed telling must still roll everything back. But the value crossing each phase should be explicit.
>
> A practical refactor is:
>
> 1. Extract the current transaction from `performing` into `CommandCoordinator`.
> 2. Keep it in the player/session layer.
> 3. Have it return `{ result, projection, receipt }`.
> 4. Move no semantics merely to shorten the method.
> 5. Ratchet direct `Campaign.execute*` callers to the coordinator.
> 6. Make every client consume the returned projection.
>
> This gives `kyrie-player` a real contract and prepares package extraction without directory-first motion.
>
> ## Critical path 5: the product chain
>
> Even perfect Campaign–Presenter architecture will not answer the fifth-expedition question by itself.
>
> The product order remains:
>
> 1. OR-8691: repair the world/creation boundary because it corrupts the way into both products.
> 2. OR-8094: make the lead cross the dungeon's mouth without looping or silence.
> 3. OR-8098 and OR-8669: one frame, four intentions, focus as an engine question rather than a separate page species.
> 4. OR-8133: one-press gathering, told through typed consequences.
> 5. OR-8129: genuine combat stakes.
> 6. Design reward, growth and changed return as one loop.
> 7. Prove a second expedition differs because of the first.
> 8. Extend the same proof to five expeditions.
> 9. Run rubric-v2 cold play only after the known P1s fall.
>
> OR-8094 comes before combat/economy work because a broken lead prevents the player from reliably reaching the systems being improved.
>
> ## Language path from the code
>
> The successful `with person` migration and direct-silver work mean the next language priority is no longer another form.
>
> The code says the remaining sequence should be:
>
> 1. Complete semantic events at the Campaign–Presenter boundary.
> 2. Remove the final word- and ID-derived meaning.
> 3. Finish the oubliette dialect.
> 4. Ensure its source identities survive into `CommandResult`.
> 5. Use one second adventure to test whether the same concepts generalize.
> 6. Add source → action → event → consequence inspection.
> 7. Choose the next form only from repeated machinery that remains.
>
> This keeps Kyr's evolution tied to runtime meaning rather than syntax volume.
>
> ## What I would not do now
>
> I would not prioritize:
>
> - package extraction by moving directories;
> - a comprehensive presenter graph conversion;
> - mass migration of all adventures;
> - further encyclopedia or title surface beyond P1 defects;
> - more generalized caches;
> - a new outcome subsystem parallel to `CampaignEvent`;
> - broad simulation coverage unrelated to the reference loop.
>
> `CampaignEvent` should evolve into the missing contract; it should not be replaced by a competing authority.
>
> ## Ordered critical path
>
> My actual ordering would be:
>
> 1. **OR-8672:** restore the nightly floor.
> 2. **OR-8691 and any blank/lying/softlocking first-hour defect:** preserve the supported entry.
> 3. **One per-command `PlayerProjection`:** eliminate repeated acquisition across the Campaign–Presenter seam.
> 4. **OR-5201 + OR-5203 + OR-8131:** complete `CampaignEvent` as the semantic command result.
> 5. **Lazy module activation:** close the dominant cold-start structure.
> 6. **Convert perception/rows/ways to dependency nodes:** attack still-turn and journey-leg recomputation.
> 7. **OR-8094:** repair the product chain into the dungeon.
> 8. **OR-8098/8669/8133:** one frame and one intention per press.
> 9. **Combat–reward–growth–return vertical:** make expedition two causally different.
> 10. **OR-8097:** prove the authoring language on the resulting real situation.
> 11. **Package extraction:** consolidate the now-proved runtime/player protocols.
>
> The deepest shared improvement is therefore not simply "more Campaign" or "more Presenter." It is a narrow, typed, incremental protocol between them:
>
> ```text
> one command
> → one complete semantic result
> → one invalidation set
> → one player revision
> → one engine page
> → every client
> ```
>
> That is the shortest code-grounded path I see to better integrity, lower latency, clearer language semantics, and a product loop that can finally carry the architecture.

## The lead's reading (17 December, r3's close)

**Adopted, as the next revision's order.** The review names the same seam our hand-over had put second (OR-8671, "one
committed-event contract and one tracked CampaignReading"), grounds it in the code, and orders the work within it better
than we had. What it shifts:

1. **A cheap, measured first seam move before the censuses.** We had put OR-8667's census of what is pressable first in
   the seam cluster; the review puts one per-command `PlayerProjection` first (filed OR-8695). It is bounded, it is
   proved by the oracle it keeps (identical rows, screen, leaf and trace), and it gives every later slice one context
   to pass instead of 39 global acquisitions. OR-8667's census stays, beside OR-8098 (step 8).
2. **The typed command result before the menu work.** OR-5201, OR-5203 and OR-8131 move ahead of OR-8098/8669/8133:
   the four and the item page are told through the typed consequences, so building them first would be built twice.
   `CampaignEvent` grows into the contract; no parallel outcome type (OR-8671's wording, kept).
3. **Lazy activation named as its own step** (OR-7850, OR-23, OR-1138, OR-7110 together), after the result, before
   the dependency nodes; first frame measured after every slice.
4. **The gold into the dungeon (OR-8094) before the frame's four.** A lead that loops keeps the player from the
   systems being improved.
5. **Session a coordinator** (filed OR-8696, `CommandCoordinator`), extracted with no semantics moved, its callers
   ratcheted; done alongside step 4, since the result it returns is that step's.

**Kept from our own plan:**
- The world gate (OR-8692) beside the nightly in step 1: the review counts only the nightly and the browser groups, and
  the quantity job is the other red the floor holds.
- The queue's batching and CI's long pole, landed at the close: they make "a green nightly read every morning" cheap.

**Already met at the close:** OR-8691 (step 2) closed, door-1217; its remainder OR-8693 (Tethys looked at in the
Spectrum, a talk and the browser spec left).

**Not taken:** nothing in it is against a standing ruling. Its "would not do now" list matches the owner's held
directions (packages by contract not by directory; no comprehensive graph conversion), and it is recorded here so that a
builder reaching for one of them finds why not.
