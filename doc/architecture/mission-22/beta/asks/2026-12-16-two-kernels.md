# The owner, 16 December: Campaign and Presentation as two kernels, and the seam between them

Verbatim ("Interesting reading of our Campaign and Presenter logic centers --"):

> Yes. Kyrie has two computational kernels:
>
> - Campaign is the truth-and-transition kernel.
> - Presentation is the attention-and-projection kernel.
>
> That is a reasonable architecture for this kind of engine. The danger is that their boundary is porous enough that Presentation can become a second simulation authority, while Campaign can accumulate player-facing interpretation. That boundary is probably the most important architectural seam to clarify now.
>
> ## What each center currently does
>
> Campaign and its collaborators own:
>
> - module assembly and installation;
> - authoritative world state;
> - action legality and grounding;
> - command execution;
> - time, rules and combat settlement;
> - atomic commit;
> - events, receipts and consequences;
> - save, restore, copy and replay.
>
> Presentation owns much more than formatting:
>
> - action promotion and grouping;
> - affordances;
> - aim continuity and advancement;
> - known ways and itineraries;
> - danger interpretation;
> - what is doable;
> - company recall;
> - narration;
> - character and chart models;
> - current player rows and marks.
>
> The file sizes make the shape visible. `Campaign` itself is only about 467 lines because its work has been decomposed into `CampaignAssembly`, `CampaignTick`, grounding, installations and other collaborators. Presentation is a distributed center: `affordances`, `promotion`, `aim-continuity`, `glance`, `itinerary`, `choice-list`, `action-feedback`, `danger-sense` and `player-view` are each substantial semantic modules.
>
> That distributed presentation kernel is probably the more architecturally risky center now.
>
> ## The right division
>
> I would define the boundary as:
>
> ### Campaign answers: what is true and what may happen?
>
> Campaign should authoritatively determine:
>
> - what entities and relations exist;
> - which actions are legally executable;
> - why an action is refused;
> - what action identity is being executed;
> - what changes commit;
> - what happened causally;
> - which opportunities objectively exist;
> - what the character knows;
> - what routes and destinations are possible;
> - what a command costs;
> - what its receipt and typed consequences are.
>
> ### Presenter answers: what deserves the player's attention now?
>
> Presentation should determine:
>
> - which legal possibilities are relevant to the current situation;
> - which four intentions are promoted;
> - how rows are grouped or filtered;
> - which witnessed marks appear;
> - how an event is narrated;
> - what engine page and render hints represent the situation;
> - what detail is folded, deferred or foregrounded.
>
> It should be a pure function of authoritative inputs. It may select and express meaning, but should not discover new world truth.
>
> That distinction is subtle but essential:
>
> ```text
> Campaign: "This action opens way W and teaches fact F."
> Presenter: "Fact F is relevant now; show its row in blue."
>
> Campaign: "These seven actions are legal."
> Presenter: "These four distinct intentions belong on this page."
>
> Campaign: "The company cannot traverse this route."
> Presenter: "The gold thread ends here with this stated obstruction."
> ```
>
> ## Where the boundary currently leaks
>
> ### 1. Presentation still reconstructs semantics
>
> The remaining OR-5201/OR-5203 work is direct evidence. Presentation has historically inferred rolls, gains, levels, moments and duplicated narration from words.
>
> Typed narration has removed several families, but the fundamental rule should be:
>
> > Presentation may interpret a typed semantic value; it may never recover that value from prose, IDs or relation-name conventions.
>
> This is why the consequence spine matters beyond narration. It is the formal Campaign → Presenter contract.
>
> ### 2. Presentation performs broad world queries
>
> Modules such as affordances, promotion, aim continuity, danger sense and glance inspect enough campaign state to create a second semantic evaluation pass.
>
> This causes two problems:
>
> - correctness: Campaign and Presentation can disagree about what an action means;
> - performance: a small committed change can trigger broad re-grounding and reprojection.
>
> The new `CampaignReading` and presenter graph point toward the right repair: Presentation should consume a stable read interface with tracked semantic dependencies, rather than freely traversing the mutable Campaign.
>
> ### 3. "Offered" mixes legality and attention
>
> Campaign already exposes offered actions, while Presentation promotes, groups and filters them. This seam needs explicit vocabulary:
>
> - `legal`: executable under world and rule truth;
> - `relevant`: belongs to the current situation/focus;
> - `promoted`: one of the page's four intentions;
> - `visible`: present in the current engine page;
> - `marked`: has a mechanically witnessed opportunity.
>
> Campaign should own the first two where relevance is causal—focus, conversation, combat and other situation boundaries. Presentation should own promotion and rendering. Otherwise "the current situation" can be reconstructed differently by different presenters.
>
> ### 4. Aim continuity straddles both centers
>
> This is especially visible in OR-8094. A gold path is not merely a visual choice:
>
> - whether a route exists is Campaign truth;
> - whether it advances the aim is causal semantics;
> - whether a blocker interrupts it is Campaign truth;
> - which advancing row is emphasized is Presentation;
> - how the obstruction is explained is narration.
>
> If `AimContinuity` has to rediscover topology, action effects or completion conditions, it is operating too far upstream. Campaign should provide an authoritative next-step or obstruction object; Presentation should decide how to place and word it.
>
> ## The missing third center: Session
>
> There is also a smaller but important orchestration center in `PlaySession`.
>
> Session should own:
>
> - the currently active campaign;
> - interaction focus and attention state;
> - journey/fight/question lifecycle;
> - command submission;
> - persistence checkpoints;
> - the current engine page;
> - orchestration between commit and projection.
>
> It should not own independent game semantics.
>
> The clean runtime flow would be:
>
> ```text
> PlayerCommand
>       ↓
> PlaySession
>       ↓
> Campaign.execute(command)
>       ↓
> CommittedEvent
>   - action identity
>   - receipt
>   - typed changes
>   - consequences
>   - invalidated reads
>       ↓
> Presenter.project(reading, event, attention)
>       ↓
> EnginePage
>   - question
>   - up to four intentions
>   - witnessed marks
>   - narration
>   - render hints
>       ↓
> Every client
> ```
>
> That gives three clear authorities:
>
> | Authority | Owns |
> |---|---|
> | Campaign | truth, legality, transition and causal record |
> | Session | lifecycle, focus and orchestration |
> | Presenter | attention, telling and engine-page projection |
>
> Kyr and Deem sit before these at assembly time: they supply semantic declarations, not another runtime authority.
>
> ## The contract I would build around
>
> The pivotal object should be the committed event, not Campaign itself.
>
> Something conceptually like:
>
> ```ts
> interface CommittedEvent {
>   command: CommandIdentity;
>   action?: ActionIdentity;
>   revision: number;
>   result: Success | Refusal | Failure;
>   changes: TypedChange[];
>   consequences: Consequence[];
>   opportunitiesChanged: OpportunityDelta[];
>   focusTransition?: FocusTransition;
>   routeTransition?: RouteTransition;
>   invalidated: SemanticRead[];
>   receipt: Receipt;
> }
> ```
>
> And Presentation should consume a constrained reading:
>
> ```ts
> interface CampaignReading {
>   revision: number;
>   situation: SituationView;
>   legalActions: LegalAction[];
>   knowledge: KnowledgeView;
>   opportunities: Opportunity[];
>   topology: TopologyView;
>   company: CompanyView;
> }
> ```
>
> The exact types can remain incremental. The architectural point is that Presentation reads a versioned semantic projection, not arbitrary mutable Campaign internals.
>
> ## Why this is also the performance architecture
>
> The two logic centers correspond almost exactly to the two major cost centers.
>
> Campaign-side costs:
>
> - eager module installation;
> - rule settlement;
> - legal-action grounding;
> - journey processing;
> - simulation and combat initialization.
>
> Presenter-side costs:
>
> - portrait seating;
> - affordance and promotion scans;
> - route and aim reconstruction;
> - full screen/frame rebuilding;
> - narration and derived models.
>
> A committed event can bridge them with invalidation:
>
> ```text
> Campaign commits:
>   at(company): cellar → pit
>   opened(grate): false → true
>
> Invalidates:
>   current-place
>   local-ways
>   aim-next-step
>   visible-opportunities
>   scene-painting
>
> Presenter recomputes those nodes only.
> ```
>
> This is better than caching whole screens or sprinkling memos through both centers. The Campaign supplies the semantic change footprint; the presenter graph maps it to affected projections.
>
> That one design advances:
>
> - ordinary-turn latency;
> - journey-leg latency;
> - explainability;
> - cache correctness;
> - consequence narration;
> - Studio tracing;
> - deterministic replay.
>
> ## Why this is also the language architecture
>
> Kyr's job is to put strong semantic objects into Campaign:
>
> ```text
> authored Action / Occasion / Promise / Route
> → bound declaration identity
> → conformed semantic value
> → installed Campaign object
> → committed event
> → Presenter projection
> ```
>
> If Presentation must infer what an authored declaration meant, Kyr's semantic identity has already been lost.
>
> So the next language work should be judged by whether its meaning reaches the Campaign–Presenter seam:
>
> - `with person` should produce explicit participant identity;
> - `for gold` should produce explicit cost and transfer consequences;
> - Occasion should produce explicit focus transitions;
> - Route should produce topology and progression objects;
> - Promise should produce obligation, progress and aftermath events.
>
> This is also why OR-5201 is more foundational than it looks: every remaining read from words is a place where the semantic pipeline breaks between the two centers.
>
> ## Recommended architectural initiative
>
> I would make the next architectural program:
>
> > One committed-event contract and one tracked CampaignReading between Campaign, Session and Presenter.
>
> In slices:
>
> 1. Inventory every Presentation call that reads Campaign directly.
> 2. Classify each read as truth, legality, relevance, attention or formatting.
> 3. Move truth and legality behind `CampaignReading`.
> 4. Finish typed events/consequences for OR-5201, OR-5203 and OR-8131.
> 5. Give each reading a semantic dependency key.
> 6. Have committed events publish invalidated keys.
> 7. Convert the most expensive presenter family first—probably cast seating or aim/ways.
> 8. Prove unchanged engine pages and traces before removing the old reads.
> 9. Make direct Campaign traversal from Presentation a counted ratchet.
> 10. Use the resulting contracts as the eventual `kyrie-runtime`/`kyrie-player` package boundary.
>
> I would not begin by creating a giant `Presenter` facade or moving directories. The current decomposition is useful. What is missing is a narrow, mechanically enforced protocol between the two distributed kernels.

## Measured the same day (the lead)

On main at 7851249c0, of src/presentation's 245 files: 109 import Campaign directly (117 anything under src/campaign),
61 query the world themselves (solve, holds, a relation tested), 6 read through CampaignReading. Slice 1's inventory
and slice 9's ratchet start from these counts.

## Filed

- OR-8671: the committed-event contract and one tracked CampaignReading between Campaign, Session and Presenter
  (the ten slices), slice 9's ratchet first.
