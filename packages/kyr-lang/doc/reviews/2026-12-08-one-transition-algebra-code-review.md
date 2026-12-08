# One transition algebra: a code-grounded review

**Review date:** 8 December 2026  
**Subject:** World Kyr, Effect Kyr, Mercy, host actions, time, combat and perception  
**Status:** Design review and proposed migration; not a registered project decision

## Judgment

Kyr already has the beginning of the right unification: `packages/kyr-lang/src/transition.ts` defines a typed
`Transition`, a seven-phase lifecycle, capability calls, an immutable `World` commit and a causal trace. The reference
interpreter runs its ordinary actions through that lifecycle. The production host runs two action families—thing
changes and talk—through it, and runs watched activities through it at their end.

It is nevertheless not yet the common algebra of the product. It is an island of semantic authority surrounded by
adapters:

- most production `Operator`s are still inspected and executed through their old fields;
- Effect Kyr has about twenty operation variants, while `Transitions.ofEffect` represents only effects with an
  `amount`, and only passes `target` and `amount` to a capability;
- combat mutates a separate creature store and emits `CombatEvent`s through a procedural lifecycle;
- Mercy commands describe UI navigation as well as acts, while Mercy phrases and macros substitute text and parse
  World Kyr again;
- time is partly transition metadata and partly an imperative host loop;
- perception has a good independent reader, but learns by a separate write-and-settle path and consumes host events
  that are not transition events;
- presentation and planning still infer meaning directly from `Operator.resolve`, `success` and `failure`.

The right response is not to force every subsystem into one giant AST or to reduce combat, time and perception to
raw `Change[]`. They are different semantic domains. They should share one **transaction protocol**:

> A declared process is grounded against typed state, planned without mutation, admitted as a whole, committed once,
> emits durable semantic events, and may schedule typed continuations. Queries and projections read the resulting
> state and events without inventing new consequences.

That protocol is the algebra Kyr needs. `Transition` should become its declaration; a `Plan` should become its
prepared transaction; a receipt should become its durable result. World facts, creature state and clocks may remain
specialized stores behind typed capabilities, provided every capability participates in the same prepare/commit
boundary.

## 1. What exists in the code

### 1.1 World Kyr

`packages/kyr-lang/src/module.ts` is the oldest semantic center:

- `Predicate` describes tests over calls, Boolean composition and numeric comparison.
- `Change` describes fact assertion/retraction and measure set/increase/decrease.
- `Operator` combines identity, requirements, success/failure changes, a resolver call, time, interruption,
  narration, senses, conversation metadata and presentation hints.
- `WorldRule` combines a predicate, changes, narration, anchoring, teaching and scheduling flags.
- `Observation` and `Objective` are separate query/projection declarations.

`World` is immutable in use: changes produce another world. It can test predicates, reject inadmissible changes and
apply a set of changes as one moment. This is the strongest existing state model and should remain the canonical
relational substrate.

`Operator`, however, is both declaration and runtime protocol. Code throughout `src/campaign` and
`src/presentation` reads its fields to rediscover what an act means. A repository search at this revision finds 57
direct readings of `action.resolve` in those two directories and 37 direct semantic inspections of success changes.
The exact counts will move; the architectural fact is that consumers still pattern-match the pre-transition
representation.

### 1.2 The transition IR

`packages/kyr-lang/src/transition.ts` defines:

- `Term`: an entity reference, number or requested roll;
- `Step`: a World write, a named capability invocation, or a guarded choice of means;
- `Takes` and `Watching`: time/cost and interruption metadata;
- `Transition`: parameters, requirements, steps, source identity, speaker and senses;
- `Plan`: grounded changes and capability events prepared against a world;
- `TransitionTrace`: phases, outcome, selected means, changes and events;
- `Transitions.run`: `ground → require → resolve → plan → admit → commit → emit`.

This is a real executable semantics, not only a proposed shape. `KyrInterpreter` converts all reference-supported
actions with `Transitions.ofOperator`, plans them when offering, and commits the already prepared plan when they are
taken. The prepared-plan detail is important: offer and execution do not independently roll or choose a means.

The implementation also makes two sound decisions:

1. a capability returns proposed changes and events rather than mutating `World`;
2. a command invocation selects a declared transition and supplies arguments rather than constructing executable
   syntax.

`test/small/transition-proving.test.ts` proves three narrow cases: ordinary World acts, a thing change with two means,
and a healing Effect capability. It also proves that one invocation form can select a World act or Effect-derived
transition.

### 1.3 The production bridge

`src/campaign/host-transitions.ts` is deliberately incremental. `HostTransitions.families` contains only
`change_thing`; talk is recognized from `topic`/`answers`. Those families are offered and committed through the IR,
with an optional oracle comparing the old Operator path. Watched non-check activities also use a transition at their
end.

For every other act, `HostTransitions.apply` falls back to `world.apply(successOrFailure)`. This is safe migration
scaffolding, but it means the transition lifecycle is not yet the host's lifecycle.

`src/campaign/campaign.ts::complete` remains the actual orchestration protocol. It:

1. settles a battle or field resolution;
2. decides success from combat events and creature survival;
3. applies or defers World changes;
4. departs or completes a journey;
5. advances watches and handles interruptions;
6. performs shelter/recovery work;
7. records aftermath, perception and a `CampaignEvent`;
8. relies on a checkpoint around the whole command for rollback.

This is a useful transactional shell, but its semantics are implicit in control flow rather than represented in a
plan or receipt.

### 1.4 Effect Kyr and combat

`packages/kyr-lang/src/parse.ts` defines a substantial `Effect` union: attack, damage, heal, revive, random/cycle,
cast, drain, enervate, defend, flee, apply/remove, kill, gain, learn, summon, travel and a World verb attempt, with
saves, resistance, target traits, chains, touch attacks and other modifiers.

`Transitions.ofEffect` currently accepts only an effect with an `amount`. It constructs one capability invocation
with `target` and `amount`. Consequently it cannot faithfully represent most Effect variants and loses relevant
fields even for several amount-bearing variants: damage type, save, resistance, status, duration, resource, target
mode, chain and provenance.

The real Effect semantics remain in `src/ability-use.ts`, `src/effects.ts` and their collaborators. `AbilityUse.perform`
validates and pays for an ability, selects and redirects targets, rolls resistance and saves, applies effects in
sequence, mutates fighters, runs reactions and perks, and appends `CombatEvent`s. This is a mature domain lifecycle,
not something that should be rewritten as a few World measure changes.

The healing capability in `src/fight-capabilities.ts` is therefore a proof of the boundary, not coverage of Effect
Kyr. It demonstrates that a combat operation *can* prepare World changes without mutating its input. It does not yet
show that a whole ability, with payment, targeting, partial outcomes, reactions and multiple affected bodies, is one
atomic transition.

### 1.5 Resolver calls and field actions

`Operator.resolve` is nominally a typed `Call`, but its effective type is a string-dispatched sum. In
`src/campaign/field-resolver.ts`, names such as `recover`, `rough`, `raise`, `restore`, `reward`, `invoke`, `purchase`,
`acquire`, `equip`, `consume`, `expose`, `transfer_item`, `check` and others select separate procedures. Argument
meaning is positional and sometimes depends on entity lookup or `action.schema`.

Other campaign and presentation modules also branch on these names to infer encounter type, shelter, exposure,
companions, witnesses, presentation category and aftermath. This is the clearest present example of several semantic
universes connected by strings.

### 1.6 Mercy

Mercy is currently at least four related experiments:

- `MercyCommands` parses client commands, including UI navigation (`lens`, `facet`, nested row paths) and grounded
  acts.
- `MercyMacros` expands declaration templates into World Kyr text.
- `MercyPhrases` matches authorial phrases, substitutes holes into statement text, splits sentences and reparses a
  synthetic World action for validation.
- `MercyOntologies` and Mercy perks describe other typed authoring surfaces.

The command reader is a useful wire syntax, but only its `act` case resembles `Invocation`; lenses, facets and row
paths are navigation through a projection. The phrase and macro systems preserve authorial convenience but cross a
text boundary: their result becomes meaningful only after another parse. `SceneLowering` likewise produces World Kyr
text and maintains a separate line map back to the scene source.

This is better than executing a second scene language, because World Kyr remains the runtime language. It is still
weaker than typed lowering: identity, types and provenance must be reconstructed across generated text.

### 1.7 Time and perception

Time has been partly moved into the transition model. `Transitions.takes` and `Transitions.watch` are now the stated
readers of an act's time, cost and interruption data. `ActionTime` and `WatchLoop` use those adapters.

Execution is nevertheless split. A transition plans its final writes, while `Campaign.complete` and `WatchLoop`
imperatively advance watches, install/remove `meanwhile` facts, process encounters, decide interruption, land a
journey and finally call `Transitions.ended` for one class of activity. There is no first-class continuation saying
what was begun, what remains, what interrupts it or which prepared effects are still pending.

Perception is semantically cleaner. `KyrObservations` reads declarations against a World; the reference interpreter
and host are held to the same observation reader. But `KyrInterpreter.learn` applies learned facts and settles rules
outside the transition lifecycle. In the host, `Perceptions.settle` consumes campaign happenings and adds notes to a
`CampaignEvent`. Combat events, transition events, rule firings and observations therefore do not yet share a durable
event vocabulary or causal chain.

## 2. The target algebra

“One algebra” should mean closure under composition and one lifecycle, not one undifferentiated data type.

### 2.1 Five layers

#### A. Typed state ports

A transition reads a versioned snapshot through declared ports:

- relational World facts and measures;
- creature/fighter state;
- inventory/economy state;
- clocks and scheduled continuations;
- deterministic random streams.

The first is already explicit. The others may remain optimized domain stores, but a transition must declare or
derive what it reads and writes. A port owns invariants for its state and can prepare a patch without mutation.

#### B. Process declaration

`Transition` should describe a process, not a fully grounded execution:

```text
Transition<P> = {
  identity and provenance
  typed parameters P
  requirements
  resolution alternatives
  operations
  temporal policy
  narration/perception policy
}
```

An operation is either a primitive World write or a typed request to a domain capability. Capability names should be
resolved during compilation/installation to typed handles, not discovered only at execution.

#### C. Prepared transaction

Planning grounds parameters, chooses deterministic identities for random requests, asks each capability to prepare a
patch, validates cross-port invariants and returns:

```text
Prepared = {
  transition identity
  input version/read stamp
  bindings and selected means
  patches by state port
  semantic events
  continuations to schedule/cancel
  narration candidates
}
```

Preparation is pure with respect to campaign state. Any random result is keyed and recorded. A prepared transaction
can be inspected, compared or rejected before commit.

#### D. Atomic commit and receipt

Commit verifies that the read snapshot is still current, applies every port's patch or none, appends events and
continuations, and returns a durable receipt. The receipt—not a fresh scan of the `Operator`—answers what happened,
which means succeeded, what was spent, what changed, what was perceived and what remains pending.

The campaign's existing checkpoint rollback remains a valuable outer guard while this is introduced. The eventual
goal is that expected refusal never requires rollback because no mutation occurs before commit; rollback remains for
unexpected faults in projection or persistence.

#### E. Projection

Perception, legal actions, narration, Atlas marks and client pages are projections of state, declarations, pending
continuations and durable events. They do not execute domain effects. Perception therefore participates in the same
semantic system without pretending to be a combat operation.

### 2.2 Algebraic operations

The useful operations are:

- **bind** parameters to typed identities;
- **guard** a process by a predicate;
- **choose** one named means, with its reason retained;
- **sequence** operations within one atomic preparation;
- **parallel/product** independent patches that commit together;
- **invoke** a typed domain capability;
- **emit** a semantic event;
- **defer** a continuation to a clock or condition;
- **compensate**, only where an external side effect cannot participate in atomic commit;
- **project** state and events into knowledge, narration and offered action rows.

Notably absent is arbitrary mutation during planning. A capability that must mutate to discover its answer is not yet
a capability in this algebra.

## 3. Concerns and intended mitigations

### C1. The IR is authoritative only for a small subset

**Evidence.** `HostTransitions.family` recognizes `change_thing` plus talk. Other acts fall back to direct
`World.apply`. The reference interpreter covers a broader but host-light subset.

**Risk.** Two execution courts remain. A feature may work through `Operator` inspection while being unrepresentable
or observably different as a transition.

**Mitigation.** Migrate by semantic family, keeping the existing oracle pattern. Add a generated coverage report:
every compiled action is `transition-native`, `transition-adapted`, or `legacy`, with the unsupported construct named.
Move the next narrow family only when offer, refusal, commit, receipt and replay agree over a seeded walk.

**Proof.** A ratchet on legacy action families; differential tests for each migrated family; no fallback inside a
family marked native.

### C2. `Operator` remains a semantic god object

**Evidence.** `Operator` combines process semantics, time, interruption, speech, presentation, movement and topic
metadata. Consumers inspect `resolve`, `success` and `failure` directly.

**Risk.** Adding a new process mode changes a broad structural type and invites another reader to infer meaning.

**Mitigation.** Split the compiled result into `Transition` plus `Offer` plus explicit presentation/narration policy.
Keep `Operator` as a compatibility view generated from those records until no production reader needs it. Add lint or
an import boundary preventing new semantic reads of `Operator.resolve/success/failure` outside the adapter.

**Proof.** The production act path accepts a transition id and binding; deleting an Operator semantic field changes
only the compatibility adapter and its tests.

### C3. Capability invocation is stringly typed

**Evidence.** `Step.invoke` names a capability with `string` and passes `Record<string, Term>`. Missing capabilities
fail at runtime. `FieldResolver` is a larger string dispatch over positional `Call.args`.

**Risk.** Invalid calls parse and compile; refactors break at runtime; tools cannot know reads, writes or outcomes.

**Mitigation.** Introduce a capability registry with input/output schemas and state-port declarations. Compilation
resolves a symbolic call to a `CapabilityRef<I, O>`. Replace positional resolver calls incrementally with named,
typed request records. Do not encode every capability as a new grammar production; libraries register them.

**Proof.** Unknown capability, missing argument, wrong entity kind and undeclared state write fail at compile/install
time with source spans.

### C4. Capability planning can hide mutation

**Evidence.** The `Capability` type receives an immutable `World` and returns changes, which is good, but it can close
over and mutate a creature store or another service. Existing Effect execution does mutate fighters and events.

**Risk.** `Transitions.plan` may cease to be speculative and idempotent. An offer or forecast could spend mana, roll
twice or damage a creature.

**Mitigation.** Give capabilities read-only snapshots and a patch builder, never live stores. Separate `prepare` from
`commit`; make patches serializable and validate ownership by port. In development, freeze snapshots and run a
capability twice with the same keyed randomness to assert equal patches and events.

**Proof.** Planning leaves byte-equivalent campaign state; repeated planning is equal; a rejected multi-port plan
changes no port.

### C5. Effect Kyr is much richer than `ofEffect`

**Evidence.** `Effect` has roughly twenty operation variants and many orthogonal modifiers. `ofEffect` accepts only an
amount-bearing effect and forwards only target and amount.

**Risk.** Calling Effect Kyr “unified” would be false, and naive expansion would reproduce `AbilityUse` piecemeal in
the language package.

**Mitigation.** Lift an entire `ArenaAbility` to one domain request first, not each Effect to an impoverished World
transition. The combat domain prepares an `AbilityPatch` containing resource payment, fighter changes, target and save
results, reactions and semantic events. Only after that boundary works should individual Effect operations gain typed
IR nodes where inspection or composition requires them.

**Proof.** Representative abilities—weapon attack, save-for-half area damage, lasting condition, summon, travel and
revive—produce the same fighter state and public events through the prepared capability as through `AbilityUse`, for
the same semantic random ids.

### C6. Combat state is outside atomic World commit

**Evidence.** `AbilityUse` mutates fighters and appends events. `Campaign.complete` relies on a whole-command
checkpoint to recover from later failure.

**Risk.** The transition trace can claim atomicity while only relational state is atomic. Failure after combat but
before frame construction requires procedural rollback, and speculative execution is unsafe.

**Mitigation.** Define a creature-state port with immutable snapshot and patch. Commit World and creature patches in
one campaign transaction. Retain checkpoint rollback until persistence and projections consume the resulting receipt
successfully.

**Proof.** Fault injection at every commit phase leaves both ports unchanged or both advanced; save/restore and replay
reproduce the same receipt.

### C7. Success is decided outside the transition

**Evidence.** `Campaign.complete` derives success from battle outcome, checks, survival, interruption, journey landing
and shelter safety, then chooses `success` or `failure` changes. `Transition` represents only a local choice of means.

**Risk.** The recorded transition does not contain the actual resolution logic of the act. Forecasting, receipts and
replay must understand campaign control flow separately.

**Mitigation.** Model resolution as a typed result supplied by a capability or continuation: `succeeded`, `failed`,
`partial`, `interrupted`, `retreated`, with domain evidence. Transition alternatives select operations from that
result. Keep player-facing success separate from whether the transaction committed: a failed attempt can commit costs,
time and consequences.

**Proof.** The receipt distinguishes commit status from fictional outcome and carries the evidence used to select the
outcome; no caller supplies a naked Boolean `success` to commit.

### C8. Time is metadata plus imperative control flow

**Evidence.** `Takes` and `Watching` are in the IR, but watch advancement, `meanwhile`, journey legs, interruption and
final effects live in `Campaign.complete` and `WatchLoop`. `Transitions.ended` replaces the original requirement with
`true` and relies on the host to remember that it held at the beginning.

**Risk.** Long actions have no durable semantic identity between beginning and ending. Save/restore, interruption,
explanation and replay depend on scattered host state.

**Mitigation.** Make beginning a transaction that creates a `Continuation` with transition id, binding, start
snapshot/stamp, keyed randomness, pending operations, watch policy and deadline. Each clock step is another
transaction. Completion or interruption consumes the continuation exactly once and emits its outcome.

**Proof.** Save/restore in the middle of an activity, journey or recovery resumes the same continuation; every elapsed
cost and interrupting cause is in its receipt; no completion can occur twice.

### C9. Randomness is requested as an unstructured expression

**Evidence.** `Term.roll` is a string and `TransitionContext.roll` receives only that expression. Combat has richer
seeded streams based on command and domain identity.

**Risk.** Two identical dice expressions in one transition are indistinguishable. Reordering steps can change draws,
and a prepared plan cannot explain which semantic decision consumed a value.

**Mitigation.** Replace `roll: string` with `{ id, expression, domain }`, where `id` is stable within the declaration
and is combined with transition identity, binding and occurrence identity. Record the result in the prepared plan and
receipt.

**Proof.** Reordering independent operations does not change their draws; replay needs no ambient sequential RNG;
duplicate roll ids are a compile error.

### C10. Events and receipts are fragmented

**Evidence.** The code has `TransitionEvent`, `CombatEvent`, `CampaignEvent`, rule firings, consequences, happenings
and perception records. `TransitionEvent.kind` is an open string and capability details are a shallow record.

**Risk.** Causal explanation stops at subsystem boundaries. Presentation again infers meaning from action schemas or
event shapes.

**Mitigation.** Define a durable envelope with stable event id, transition/continuation id, parent cause, source
declaration, participants, time and visibility. Domain payloads remain discriminated domain types. A command receipt
references all events and patches caused before settlement, including rule firings and learned facts.

**Proof.** Starting from any narrated consequence, tooling can walk to the act, capability, rule and source span that
caused it; clients render from the same receipt without inspecting `Operator.resolve`.

### C11. Perception is shared as a reader but separate as causality

**Evidence.** `KyrObservations` gives reference/host conformance for declared observations. Learning applies facts and
settles rules on another path; host happenings and combat events have separate visibility logic.

**Risk.** “What happened,” “what was perceptible,” “what was perceived” and “what became known” can diverge. A private
flag can accidentally substitute for a world consequence.

**Mitigation.** Treat perception as a projection over committed semantic events plus World observations. It produces a
prepared knowledge patch (`learned`, `witnessed`, durable narration) committed as a causally linked follow-up
transition. Keep truth, signal, perception and knowledge as distinct types.

**Proof.** Every learned fact names its evidence event or observation; darkness/sense filtering is shared; an event
not perceived cannot silently teach; a present-tense claimed consequence has a state patch or explicit told status.

### C12. Rules have a different lifecycle and ambiguous temporal semantics

**Evidence.** `KyrRest` settles reference rules to a fixed point. The host normally reads them by watch and declaration
order unless `Rules settle.` is present. Rule changes and narration are not transition receipts.

**Risk.** “The same Kyr” has two temporal meanings, and rule chains are absent from the common transaction trace.

**Mitigation.** Compile each rule firing as a derived transition with trigger evidence. Make the scheduler policy
explicit in the module (`fixed-point` or `per-watch`) and include it in conformance. Fixed-point settlement prepares a
bounded batch of derived transactions before the outer command closes; per-watch rules schedule candidates for the
clock transaction.

**Proof.** Traces name the fact/event that made a rule eligible, detect non-settling strongly connected components and
state whether declaration order can affect a result.

### C13. Mercy conflates command identity with UI navigation

**Evidence.** A Mercy command may be an act, lens, facet, name or nested row path. Only the grounded act has the shape
of `Invocation`. Row labels and indexes are presentation addresses.

**Risk.** Commands are not stable semantic identities; a reorder or relabel can change navigation strings. Engine and
client protocols remain coupled to a page projection.

**Mitigation.** Define two protocols: `Intent` for projection navigation/focus and `Invocation` for a stable offered
act token plus arguments/version. The engine resolves Intent to a current invocation; only Invocation reaches the
transaction lifecycle. Preserve Mercy as a readable textual encoding of both, but keep their types disjoint.

**Proof.** All clients ultimately submit the same invocation for the same row; stale offered tokens are explicitly
refused; relabeling a row does not change replay identity.

### C14. Mercy phrases and macros cross an avoidable text boundary

**Evidence.** `MercyPhrases.fill` performs lexical substitution, splits statements and reparses generated World Kyr.
`SceneLowering` emits Kyr text and separately stores a line map.

**Risk.** Hygiene, typing and source identity are approximated after expansion. Diagnostics and semantic tooling must
reverse-map generated strings.

**Mitigation.** Parse phrase/macro bodies once into typed templates with explicit holes and source spans. Expansion
substitutes AST/silver values, assigns derived stable identities and preserves an origin chain. Keep pretty-printed
World Kyr as an inspection artifact, not the compilation boundary.

**Proof.** Expansion cannot capture names accidentally; wrong hole types fail at the call site; every silver node
reports both definition and use spans; formatting generated Kyr cannot change meaning.

### C15. Planning and presentation infer semantics from writes

**Evidence.** Journey, provocation, knowledge, aims and presentation modules search `action.success` for relation
names or branch on resolver names. This violates the intended “one authoritative action meaning” even when the
inference is correct today.

**Risk.** A semantically equivalent capability or derived form becomes invisible to the UI, Atlas or planner because
it no longer has the expected syntactic write shape.

**Mitigation.** Give transition operations and receipts explicit semantic facets derived during compilation:
movement, transfer, teaching, danger, conversation, cost and so on. Derivation may inspect canonical typed
operations once; consumers read the facet record, never scan raw changes independently.

**Proof.** Equivalent World-write and capability implementations produce the same facets; a census finds no semantic
`Operator` pattern matching outside the derivation module.

### C16. The current plan has no read-set/version contract

**Evidence.** `Plan` keeps bindings, changes, events, means and phases, but not what was read or a snapshot version.
`KyrInterpreter` safely commits the plan because nothing intervenes. A general host may advance time or domain state
between planning and commit.

**Risk.** A prepared plan can commit after its guard, target, cost or capability assumptions have gone stale.

**Mitigation.** Reuse Kyr's existing keyed-read/stamp machinery to attach read stamps by port to each prepared plan.
Commit validates them. Offer tokens carry the plan/version or cause a deterministic replan with an explicit stale
refusal.

**Proof.** Mutating an unrelated key does not invalidate a plan; mutating a read key does; no stale plan commits.

## 4. Proposed migration order

The migration should burn down semantic duplication without interrupting the game stream.

### Slice 1: make coverage and authority visible

Add a generated transition-coverage instrument and classify every action family. Add a boundary lint against new
direct semantic reads of `Operator.resolve/success/failure`. This changes no behavior but makes regression countable.

### Slice 2: durable receipt for existing native families

Carry the full `TransitionTrace` from thing changes and talk into `CampaignEvent`, with stable event ids and causal
parents for subsequent rule and perception work. Make presentation of those acts consume the receipt.

### Slice 3: typed resolver registry

Replace one small `FieldResolver` branch family—item transfer is a good candidate—with a typed capability request and
prepared patch. Keep the old branch as the differential oracle. This proves named arguments and a non-World port
without taking on combat.

### Slice 4: continuations for one focused activity

Represent one interruptible search or recovery as a durable continuation. Prove mid-activity save/restore,
interruption and exact-once completion. Only then generalize to journeys and other watches.

### Slice 5: one whole combat ability as a prepared capability

Choose healing first only if it includes payment and event production; otherwise choose a simple attack. Snapshot
the relevant fighters, prepare the complete ability result, commit it with World consequences and compare against
the existing `AbilityUse` path. Expand by representative semantic difficulty, not effect catalog order.

### Slice 6: causally linked perception

Project the new receipt's events through senses, prepare knowledge changes, settle them and link every learned fact to
its witness. Apply the same path to one combat and one World event.

### Slice 7: typed Mercy lowering

Change one phrase family from text substitution to typed template expansion while retaining printed Kyr as an oracle.
Do not rewrite scenes wholesale. Count source mappings and generated-text reparses retired.

### Slice 8: remove the compatibility view family by family

Once a family has no semantic readers of its Operator fields and its production lifecycle is native, generate only
the Offer compatibility needed by unmigrated presentation. Eventually `Operator` becomes an input AST or disappears
from runtime APIs.

## 5. Decisions to make before extending the IR

1. **State ownership:** whether creature state becomes relational World data or remains a separate typed port. This
   review recommends a separate port first; forcing the combat model into generic relations would be a costly and
   unnecessary prerequisite.
2. **Prepared randomness:** whether all random decisions are made at preparation or a continuation may reserve stable
   semantic draws for later. This review recommends the latter for long-running actions, with draw ids fixed at
   preparation.
3. **Rule scheduling:** whether ordinary host rules remain per-watch by default. Whatever the answer, it must be an
   explicit module semantic, not a host divergence.
4. **Receipt boundary:** whether one player command has one receipt containing derived rule/perception transactions,
   or a root receipt with child receipts. This review recommends the tree: it preserves atomic command history while
   exposing causal stages.
5. **External effects:** persistence, audio and UI are projections after commit; they should never be capabilities
   that participate in world meaning. Any future network/external capability needs an explicit compensation policy.

## 6. What not to do

- Do not add a `Transition` variant for every current `resolve.name`; that merely moves the string dispatch into a
  larger union.
- Do not represent combat solely as `hp(member)` World measures until the combat domain's invariants and identity
  model demonstrably fit.
- Do not let capability preparation mutate live stores and rely on command rollback as normal control flow.
- Do not make narration the event. Events describe what happened; narration projects what a particular witness is
  told.
- Do not migrate all acts at once. The current oracle technique is strong precisely because each family can cross
  the boundary with observed equivalence.
- Do not widen Mercy syntax before deciding whether a form constructs typed silver or only more World text.

## 7. Acceptance criteria for “one algebra”

The claim is earned when all of the following are true:

1. Every offered consequential act names a declared transition and a typed binding.
2. Every transition is prepared without mutation, with stable random identities and read stamps.
3. All state ports commit together or not at all.
4. Fictional failure is a committed typed outcome, not transaction failure or an unstructured Boolean.
5. Long actions exist durably as continuations between their beginning and end.
6. Combat and field capabilities return typed patches and semantic events rather than mutating during planning.
7. Rules and perception produce causally linked child receipts.
8. Presentation, planning and Atlas derivation consume declarations and receipts, not resolver strings or scans of
   success changes.
9. Mercy navigation resolves to the same stable invocation for every client; typed authoring forms preserve source
   identity through lowering.
10. The reference interpreter and production host share the lifecycle where both speak, and every host-only domain
    publishes its capability contract and conformance cases.

## Closing view

The transition work already in the repository is directionally correct and more advanced than the phrase “several
semantic universes” might suggest. The important architecture is present in miniature: pure preparation, admission,
atomic World commit, capability-returned changes, one invocation form and a causal trace.

The remaining problem is authority. Today the transition is authoritative inside the reference interpreter and a few
production families, while the campaign's real semantics remain distributed among Operator fields, resolver-name
dispatch, mutable combat procedures, watch control flow and presentation inference.

The way forward is to make `Transition` the declaration of intent, `Prepared` the cross-domain transaction, and the
receipt the sole historical account of what happened. Combat, time and perception should keep their own vocabularies.
They become one language when they compose through that protocol, preserve their meaning into the receipt, and stop
requiring each consumer to infer the story again.
