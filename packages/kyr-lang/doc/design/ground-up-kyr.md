# Kyr from the Ground Up

**Review date:** 1 December 2026  
**Status:** Design report and implementation plan; not a registered project decision  
**Scope:** Kyr's language levels, semantic representation, interpreter, host boundary, command model, ontology, reflection, tooling and migration strategy

## Executive Summary

Kyr has the right semantic instinct: an authored world is a set of facts, measures, guards, actions and consequences, rather than a collection of engine callbacks. Its reference interpreter also gives it something unusual and valuable: a small executable account of meaning.

Kyr's main architectural problem is not a lack of syntax. It is that the syntax it already accepts lowers into several semantic universes that do not share an execution model.

- World Kyr lowers actions, rules and specialized declarations into `Module`, `Change`, `Predicate`, `WorldRule` and related records.
- Effect Kyr lowers ability sentences into `ArenaAbility` and a combat-oriented `Effect` union.
- Mercy commands have their own command AST.
- Mercy macros remain a textual expansion mechanism.
- The reference interpreter executes only part of World Kyr.
- The production runtime supplies much of the omitted lifecycle through separate code paths.

The result is not two Kyrs so much as several adjacent representations connected by strings, adapters and convention. Grammar inheritance makes them look related; their runtime contracts keep them apart.

The proposed direction is:

1. Preserve small, specialized authoring surfaces.
2. Introduce one typed silver IR beneath them.
3. Make that IR's central unit a **transition**: an inspectable description of requirements, bindings, resolution, changes, emitted events and temporal continuations.
4. Make a world `Change`, an ability `Effect`, and a command invocation instances of, or references to, that transition model.
5. Keep the core interpreter small by representing domain-specific operations as typed capability requests rather than importing combat, economy or presentation semantics into Kyr.
6. Compile static transition graphs and command forms to fast plans or closures.
7. Reserve interpretation for dynamic grounding, quotation and reflection, where its cost buys actual expressive power.

This is not a request to make every Kyr syntax identical. World Kyr should remain declaration-oriented, Effect Kyr should remain compact and pure, and Command Kyr may be reflective and compositional. They should nevertheless mean the same kinds of things once conformed.

The decisive design rule is:

> Different syntax may construct different forms of a transition, but every form must enter one typed transition IR, one lifecycle, one trace model and one capability boundary.

## 1. What Kyr Already Gets Right

### 1.1 The world calculus is sound and small

The useful center of World Kyr is compact:

- entities and kinds;
- facts and measures;
- predicates and queries;
- bindings;
- atomic changes;
- actions guarded by state;
- rules fired until rest;
- source-aware lowering.

The examples demonstrate these properties without relying on a host runtime. An action's `If` is evaluated against the state at the beginning of the action. Rules fire for each valid binding. A firing says what changed and why. A goal is a predicate.

These are stronger foundations than a collection of narrative keywords. They should be preserved and made more general rather than replaced.

### 1.2 The reference interpreter is an architectural asset

`KyrInterpreter` is deliberately host-independent. It parses, validates, starts a module, offers bound actions, applies success changes, settles rules and emits a trace.

That gives Kyr:

- an executable specification;
- a small conformance target;
- a causal explanation model;
- a host-independent test fixture;
- a place to define language semantics before optimizing them.

The interpreter should become the semantic oracle, not another optional runtime path. Production may compile and optimize the same meaning, but it should not own a different one.

### 1.3 Lowering already preserves author-level intent

Specialized declarations such as promises, occasions and routes lower into ordinary facts, rules, pursuits and objectives while retaining semantic records. This is the right pattern: authors get a useful named concept, while the runtime consumes a simpler model.

The semantic record currently remains tooling-only. It is still important because it records the relation between the authored concept and the generated machinery. That relation should become general provenance in the silver IR, rather than an exception maintained beside several lowered forms.

### 1.4 Facts and measures are a strong state representation

The `World` is immutable and copy-on-write. Relations are sets of typed facts. Measures are keyed numeric values. Queries can solve bindings. `admit` can reject a transition that would make a quantity invalid before it is committed.

This is a useful base for planning, replay, diffing and caching. The mistake would be to discard it in favor of an imperative object model. The unified transition layer should still compile ordinary operations into this efficient state representation.

## 2. The Actual Problem

### 2.1 There are multiple semantic roots

The repository has several roots of meaning:

1. `Change` in World Kyr represents direct writes to relations and measures.
2. `Effect` in Effect Kyr represents combat-oriented operations such as damage, healing, application, revival, summon and travel.
3. `Operator` combines action requirements, effects, costs, duration, resolution, failure, presentation and lifecycle controls.
4. `WorldRule` combines a predicate, changes, anchoring, narration and teaching.
5. `Pursuit` describes behavior to a host rather than a world transition.
6. `Observation` describes perceptual output rather than world state.
7. `Mercy` command nodes describe invocation syntax but are not executable silver nodes.
8. High-level semantic records describe some lowered declarations but are not part of runtime semantics.

These structures overlap without belonging to a common algebra.

### 2.2 An embedded effect returns to text

`EffectWritten` recognizes an Effect Kyr program in place, but the parser stores the program's source string in the enclosing World node. `ModuleReads` later parses the stored text again when processing hazards. This preserves the symptom of text mediation even where grammar inheritance is correct.

Parsing embedded effect syntax in World Kyr is not enough. The enclosing declaration should hold a typed child node, not a string to be parsed by a later subsystem.

### 2.3 Effect operations do not mean World changes

For example, healing is not just a numeric decrement or increment. It may involve:

- target selection;
- a resolved amount;
- an owner or author;
- resistance or immunity;
- a save;
- death or revival semantics;
- a domain-specific resource;
- emitted action events;
- narration and attribution;
- state changes in several subsystems;
- continuation or duration.

Forcing all of that into raw relation mutation would either leak combat rules into World Kyr or hide important meaning in a host callback.

Conversely, World changes are genuinely more general than direct combat effects. They can change any declared relation or measure, compose atomically and trigger arbitrary rules.

The answer is not to define “heal” as a hard-coded special case inside `World`. It is to make both raw writes and domain operations variants of a common transition node.

### 2.4 `Operator` is carrying too many concerns

An `Operator` currently carries, directly or indirectly:

- identity and display name;
- action parameters;
- actor and schema metadata;
- requirements;
- success and failure changes;
- costs and durations;
- check resolution;
- interrupt conditions;
- temporal `meanwhile` facts;
- report and conditional narration;
- speaker and conversation metadata;
- topic behavior;
- movement and search behavior;
- watchfulness and interruption policy.

These concerns are real, but they should not be inseparable. A transition can refer to a lifecycle specification, narrative policy and presentation metadata without storing every possible action mode on one object.

### 2.5 Valid syntax can be silent at runtime

The reference interpreter offers only actions without a `resolve`, checks only `requires`, admits only success changes, applies only success changes, then settles rules. It ignores timing, failure, interruption, costs, objectives, observations, pursuits and anchored perception.

This is acceptable if the boundary is explicit and conformance-tested. It is not acceptable when a module checks successfully and silently acquires a different meaning in a reference run.

The production host does implement many of these fields elsewhere. The present architecture therefore has a wider syntax than its reference semantics and no machine-readable coverage contract.

### 2.6 Time is metadata, not a common language construct

World actions carry `time`, `duration`, `minutes`, `until`, `interrupt` and `watchful`. Effect conditions carry turn or world-time duration. Rules may be settled immediately in the reference interpreter and once per watch in the host.

These are different temporal systems connected by field names and host convention. They need one continuation and scheduling model, even if runtime implementations optimize each clock differently.

### 2.7 Values are too narrow for a command and ontology language

Kyr's `Value` currently represents numbers, numeric expressions, measure reads and counts. Calls return truth in predicate position and strings such as `"target"` are not general expression values. There is no first-class collection, transition, quoted declaration, typed record, optional value, event or capability handle.

A general command layer cannot be sound if every interesting object is represented as an identifier string with meaning inferred by call position. Reflection particularly requires typed references to silver objects.

### 2.8 Modules are composed by installation metadata

The symbol table can resolve own, shared, catalog and imported declarations, but installation data is outside ordinary World text. That separation may be sound at first. It means, however, that Kyr does not yet define a complete language-level module interface.

A command layer should not become the hidden composition language of the engine. It should either expose an explicit package/module contract or clearly define the external installer as the owner of those declarations.

## 3. The Language Model Kyr Needs

Kyr needs three source-level surfaces over one conformed semantic model.

### 3.1 Core Kyr

Core Kyr owns syntax and values that every layer shares:

- identifiers and namespaces;
- typed parameters;
- values and literals;
- calls;
- variables and bindings;
- predicates;
- arithmetic and Deem expressions;
- comments and source intervals;
- source identity;
- quoted references.

Core Kyr should have no World-specific runtime mutation or combat vocabulary.

### 3.2 Effect Kyr

Effect Kyr is a compact, pure request language. It describes desired transitions without reading or mutating a particular world during parsing or compilation.

It may provide readable constructions for:

- apply or remove a state;
- heal or harm a target;
- summon, travel, revive or defend;
- invoke another transition;
- save and resistance modifiers;
- target selection;
- conditional operation;
- amount and duration descriptions.

Its output must be a typed transition expression. “Pure” means that constructing the expression is pure; executing it is not.

### 3.3 World Kyr

World Kyr declares the world and its processes:

- kinds and forms;
- entities;
- relations and measures;
- actions;
- events;
- rules;
- places and passages;
- observations and knowledge;
- processes and schedules;
- specialized derived forms.

World Kyr should evaluate transition expressions against a world, but it should not need a different version of the `Change` concept from Effect Kyr.

### 3.4 Command Kyr

Command Kyr is a superset for naming, constructing, grounding and invoking transitions. It has at least four roles:

1. **Player commands**: grounded invocations accepted from clients.
2. **Internal commands**: runtime procedures expressed in the same language.
3. **Ontology declarations**: form, field and capability signatures.
4. **Reflection**: typed quotation and inspection of lower-level nodes.

Command Kyr should not imply that all commands are interpreted as text at runtime. A command form should compile to an invocation plan or closure, just as an expression in a conventional compiler does.

## 4. The Silver IR

The silver IR is the point at which syntax becomes ordinary. Text, parser-specific nodes and host records should not cross this boundary.

### 4.1 Required IR concepts

A useful initial IR needs:

- `Module`: declarations, imports and exports;
- `Declaration`: kind, relation, measure, form, transition or capability;
- `Type`: nominal form, relation signature, primitive, optional, collection and transition reference;
- `Term`: entity reference, literal, record, collection, event or quoted declaration;
- `Predicate`: typed, world-readable boolean expression;
- `Selection`: how values or entities are bound to parameters;
- `Requirement`: a condition that must hold before continuation;
- `Change`: a pure description of one requested state or domain operation;
- `Transition`: a parameterized plan of changes and continuations;
- `Capability`: a typed operation supplied by a host or rules domain;
- `Event`: typed record emitted as a committed transition occurs;
- `Continuation`: work scheduled at a time, until a condition, or after a result;
- `Provenance`: authored, generated, lowered or external origin with spans;
- `Diagnostic`: source-oriented failure at a conformed node.

### 4.2 A change algebra

`Change` should become the common unit beneath Effect and World syntax. A first version could be deliberately small:

```text
Change
  WriteFact { relation, arguments, mode: assert | retract }
  WriteMeasure { measure, arguments, mode: set | increase | decrease, value }
  Invoke { capability, arguments }
  Emit { event, fields }
  Schedule { when, transition }
  Sequence { changes }
  Choice { alternatives }
```

Guards and bindings may be common node metadata or explicit control nodes. Their execution mode must be specified in either case.

This model already subsumes ordinary World changes. An Effect can compile `heal`, `damage`, `apply`, `summon` and `travel` into typed `Invoke` requests rather than a parallel runtime union.

### 4.3 Pure requests and host capabilities

An `Invoke` request names a capability, not an arbitrary callback:

```text
Capability Heal {
  target: Creature
  amount: Amount
  actor: Actor?
}
```

The capability declaration states its inputs, possible results and transition properties. A fantasy-rules domain can implement it. Another domain can omit it, replace it or provide a different implementation under a namespaced name.

The core knows how to:

- check the capability's signature;
- bind its arguments;
- invoke it through an installed context;
- apply returned world changes;
- emit its typed events;
- trace it;
- suspend or resume around it.

The core does not need to know what healing means biologically or mechanically.

### 4.4 The capability result contract

A capability is not free to mutate the host invisibly. Its result should be a transaction value such as:

```text
CapabilityResult
  outcome: Value
  changes: Change[]
  events: Event[]
  continuations: Continuation[]
  requests: CapabilityRequest[]
  trace: TraceNode
```

A simple capability can return direct changes. A more complex one can return a suspension requiring another resolution. The interpreter remains responsible for committing the returned state operations according to one lifecycle.

This is the key constraint preventing `Invoke` from becoming “call arbitrary TypeScript here.”

### 4.5 A transition

A transition is a compiled, named action plan. It should contain enough information to answer:

- What values does it require?
- Which relations and measures does it read?
- What can it write?
- Which capabilities can it invoke?
- Which events can it emit?
- What author and actor roles does it distinguish?
- Which target selectors can it use?
- Is it pure, world-reading, resolving or effectful?
- Can it be previewed without changing state?
- Can it be retried or resumed?
- Which authored form produced it?

A transition reference must be a value. A command can pass it, inspect it, ground it or invoke it.

### 4.6 An event

Events are records of committed meaning, not strings and not inferred diffs alone.

An event should contain at least:

```text
id
kind
author
actor
transition
targets
inputs
outcome
changes
instrument or capability
source
```

Rules can react to event kinds and fields. A `Damage` effect and a world `Action` can therefore enter the same causal graph without the rule needing to know the syntax that produced either one.

Events also give Command Kyr a better reflection target than raw generated rule names.

### 4.7 Source provenance

Every conformed node should retain:

- installation identity;
- source file and span;
- authored or generated origin;
- lowering chain;
- macro or ontology form;
- semantic declaration identity;
- stable node identity.

Today semantic records, declaration sites and source spans do parts of this work independently. They should converge into one provenance representation. Long-lived saves need not persist all compiler metadata, but tools and receipts need a stable way to reconstruct it from source and node identities.

## 5. The Transition Lifecycle

A common lifecycle is more important than a common spelling.

### 5.1 Proposed phases

1. **Ground**: bind command arguments and select targets.
2. **Require**: evaluate legality and availability.
3. **Preview**: compute the prospective operations where possible.
4. **Resolve**: request dice, checks, choices or host facts.
5. **Plan**: produce concrete writes, events and continuations.
6. **Admit**: validate resource and transaction invariants.
7. **Commit**: atomically apply the planned state changes.
8. **Emit**: publish committed events.
9. **Settle**: fire relevant world rules in a specified order.
10. **Schedule**: register continuations or delayed transitions.
11. **Report**: project narration, outcomes and causal receipts.

Not every transition uses every phase. A direct fact assertion can compile down to require/admit/commit/settle. A save-driven spell may use all of them.

### 5.2 Transaction semantics

The interpreter needs explicit transaction properties:

- which guards are read from the pre-transition state;
- which writes are atomic;
- whether resources are reserved, paid, or refunded;
- whether partial success is legal;
- which capability results may suspend;
- how rollback works;
- which events survive success, failure or interruption.

These semantics should not be inferred from field names on `Operator`.

### 5.3 Rule settling

The current settle loop has useful semantics: declaration order, a full pass, no-op suppression and a maximum pass count. It also creates order sensitivity that is difficult to explain.

The conformed model should retain a simple reference order while adding static metadata:

- rules read and write sets;
- event dependencies;
- wake sets;
- monotonicity hints where provable;
- cycle candidates;
- declaration-order dependence;
- one-shot latches;
- phase and anchoring requirements.

The warm interpreter may index by dependencies, but cold execution remains simple enough to audit.

### 5.4 Time and continuations

Time should be expressed as a common continuation model, with clocks and schedulers supplied by the host:

```text
After { clock, duration, transition }
Until { predicate, transition }
While { predicate, transition }
InterruptWhen { predicate, transition }
Repeat { cadence, transition }
```

A turn, watch, minute and narrative beat may be different clocks. They can nevertheless share the same schedule, cancellation and trace semantics.

Sleeping, poison, cooldowns, ongoing speech, movement and status effects should all lower to this model.

### 5.5 Agency

Command and transition values must distinguish:

- **author**: who chose the action;
- **actor**: who or what performs it;
- **target**: what receives it;
- **source** or instrument: what enables or carries it;
- **observer**: who can perceive it.

Charm, compulsion, possession, confusion and persuasion otherwise become special runtime cases. They can instead alter how legal transitions are grounded, authorized or selected.

## 6. Command Kyr

### 6.1 A command is a value-level invocation

A command must be more than a parser for current client strings. It should conform to a typed invocation:

```text
Invoke
  transition reference
  actor binding
  author binding
  arguments
  origin
  requested mode
```

Surface strings can serialize this form, but runtime internals and generated tools should use typed nodes directly.

### 6.2 Example: cast

A command such as `cast _spell at _target` should not store `_spell` and `_target` as unexplained strings.

The command compiler should resolve:

- `_spell` to a transition declaration or transition-valued expression;
- `_target` to an entity or target set with a required kind;
- the actor and author from the command context;
- the transition's parameter schema;
- legal target and resource constraints.

A generalized invocation node might be:

```text
InvokeTransition
  transition: TransitionRef<Spell>
  actor: Entity<Member>
  author: Entity<Agent>
  arguments: { target: Entity | EntitySet }
```

At runtime this can use a compiled dispatch table. Only genuinely dynamic spell references require reflective lookup.

### 6.3 Quotation and reflection

Command Kyr needs quotation, but reflection should expose stable facts rather than interpreter internals.

A quoted transition may answer:

```text
parameters
requires
reads
writes
capabilities
events
target selectors
costs
continuations
provenance
```

It should not expose parser nodes, mutable tables, TypeScript class identity or host implementation details.

A useful reflective query model could be:

```text
transition(spell).targets
transition(spell).events
transition(spell).mayWrite(relation)
transition(spell).needs(capability)
```

These queries become tools for grounding, capability checks, tooling, wish-like behavior and player explanations.

### 6.4 Commands should be compiled at the boundary

No ordinary hot path should parse command text.

The pipeline should be:

```text
client serialization or authored syntax
  → parse once or receive structured command
  → resolve symbols
  → compile invocation plan
  → cache by stable command shape and installation
  → ground against current world
  → execute selected transition
```

The interpreter fallback is for dynamic commands, authoring tools or reflective cases, not every player action.

### 6.5 Limits on dynamic behavior

Command Kyr must not become ambient metaprogramming. It should prohibit:

- arbitrary code construction from strings;
- runtime grammar modification;
- undeclared relation or capability names;
- reflection over mutable internal state;
- bypasses around type or permission checks;
- host-specific object coercion.

Power comes from declared forms and finite typed dispatch, not unrestricted evaluation.

## 7. Ontology Language

### 7.1 Why ontology matters

Kyr's grammar currently knows a large number of setting concepts. Many are data shapes that the compiler and host happen to encode as syntax. An ontology layer can define these shapes without adding grammar productions for each one.

A form should declare:

- a name and namespace;
- typed fields;
- optional and repeated fields;
- references to other forms;
- display or ordering policies where relevant;
- lowering into core declarations or transitions;
- validation rules;
- semantic categories.

### 7.2 Ontology instances must be typed silver nodes

An ontology instance is not just a property bag. It is a typed declaration with a source span, references resolved through the symbol table and a lowering to core IR.

For example, a rules domain can define forms for `ItemKind`, `Condition`, `Aspect`, `Resource` and `Ability`. A setting can instantiate them. The core compiler knows how to validate the form system, but not the domain meaning of every form.

### 7.3 Derived forms must lower visibly

A specialized form can remain convenient only if tools can inspect:

- the authored instance;
- the form declaration;
- the resulting core transitions;
- the reads and writes of that lowering;
- the source span for each result.

Macros and specialized declarations should use the same expansion provenance model. A macro is one mechanism for producing declarations; ontology lowering is another. They should not create separate trace universes.

## 8. Type System Direction

### 8.1 Keep nominal domain kinds

Kyr benefits from named kinds such as `place`, `group`, `thing` and domain forms. Nominal identity helps diagnostics and prevents accidental arguments of the same JavaScript shape.

### 8.2 Add expression values

The value system needs enough structured values to support Command and ontology use:

- booleans;
- safe integers and numeric expressions;
- strings;
- entity references;
- form references;
- transition references;
- relation and event type references;
- optional values;
- finite records;
- finite collections;
- query results;
- typed command results.

This does not require a general-purpose recursive type system immediately. It requires enough structure that reflection need not hide behind strings.

### 8.3 Bindings should have lexical scope

A transition can use parameters and local bindings. Query variables should remain compatible with the existing existential solver, but local values should not be forced into global relations merely to name an intermediate result.

For example:

```text
let amount = min(roll(...), remaining(...))
```

should be a local value in a transition plan. A compiler can still lower it into a static expression or closure.

### 8.4 Effect and World calls need one symbol table

A transition invocation, effect verb and World predicate should resolve from typed declarations in the same installation context. The lexical syntax may differ, but the symbol identity must not.

A miss should name:

- the expected declaration namespace;
- the resolved source form;
- its signature;
- candidate overloads;
- the source span of the failing use.

## 9. Separation Of Concerns

### 9.1 Language package

`kyr-lang` should own:

- grammar and parsing;
- conformed silver AST and validation;
- source spans and provenance;
- symbol resolution;
- ontology validation;
- deterministic world querying;
- IR writing and reading;
- the statically independent core semantics.

It should not own campaign persistence, presentation, installation discovery or a setting catalog.

### 9.2 Interpreter package or module

The interpreter layer should own:

- command grounding;
- transition lifecycle;
- rule settling;
- event emission;
- capability invocation;
- continuation management;
- tracing and receipts.

It should depend on the language IR and on explicitly declared capability interfaces. It should not read an ambient setting object.

### 9.3 Runtime package

The runtime should own:

- campaigns and sessions;
- persistence;
- installed contexts;
- clocks and schedulers;
- orchestration across activities;
- performance indexes and warmed plans;
- composition with clients and hosts.

It may optimize the interpreter, but it should not redefine the language.

### 9.4 Rules domain

A rules domain supplies declared capabilities and forms such as combat, inventory, checks or fantasy conditions. Westernesse is a setting, not the implicit language runtime.

The domain implementation returns lawful transition results. It does not mutate arbitrary campaign state outside the transaction protocol.

### 9.5 Player and presentation

The player layer owns legal choices, epistemic projection and semantic frames. It should not reconstruct meaning from prose labels or invoke the parser to understand an action.

Presentation may localize and render a semantic frame, but the effect of an action is fixed before presentation sees it.

### 9.6 Setting

The setting owns content, names, catalog instances, domain installation and presentation resources. It does not own the common meaning of transitions, rules or commands.

## 10. Performance Strategy

### 10.1 Do not pay interpretation tax on the common path

The fast path must remain data and compiled plans:

- parse each source or distinct embedded effect once;
- produce immutable, versioned silver;
- compile direct writes to indexed operations;
- compile ordinary commands to transition references and argument layouts;
- precompute wake sets and read/write dependencies where safe;
- use existing copy-on-write world semantics;
- benchmark cold compilation separately from warm execution.

### 10.2 Make dynamic evaluation explicit

Dynamic behavior should be tagged on plans. A command may be:

- statically dispatched;
- locally dynamic by one parameter;
- reflective;
- capability-resolving;
- interpreter fallback.

The runtime can maintain separate counters and budgets for these categories. “Command Kyr adds interpretation weight” is then measurable rather than assumed.

### 10.3 Preserve the small Effect parser

Effect syntax should stay available as an entry point for one program. It should parse directly to IR, without constructing World module machinery. The fact that World also contains the Effect productions must not change the cold cost of the Effect-only path.

### 10.4 Establish a performance ratchet

Before migration, measure and retain:

- pure Effect parse time;
- cold and warm World parse time;
- embedded effect conformance time;
- transition compile time;
- command grounding time;
- direct action execution;
- host-capability invocation;
- rule settle cost per wake;
- trace creation cost;
- memory retained by a warmed module.

A migration is allowed to move cost from execution to installation only if the repository records that trade. Warm-path regressions should block replacement.

## 11. Compatibility Strategy

A ground-up improvement does not need a flag day rewrite.

The safe strategy is parallel conformance and deletion:

1. Keep existing source syntax accepted.
2. Generate the old AST and the new IR side by side where needed.
3. Run existing runtime and new interpreter transitions as an oracle pair.
4. Compare world state, emitted events, legal actions and traces.
5. Route one construct to the new path at a time.
6. Delete the old path for that construct when conformance and performance tests pass.

Compatibility should be measured by meaning, not by TypeScript object shape. The parser and host may retain temporary legacy adapters at package edges.

## 12. Plan Of Action

## Phase 0: Make Coverage Explicit

**Goal:** No accepted construct silently means “nothing” in the reference runtime.

Work:

- Inventory each declaration and operator field.
- Classify support as `reference`, `lowered`, `capability`, `projection`, `host-only` or `unimplemented`.
- Expose the classification from `check` and `run`.
- Reject unsupported execution when a construct requires it, unless the command is explicitly a syntax-only check.
- Print warnings for ignored metadata before `run`, not only from `check`.
- Add source locations to runtime and transition errors.

Proof:

- A fragment using time, failure, anchors or observations names what the reference interpreter did and did not execute.
- `check` and `run` agree about coverage.
- No silent no-op construct remains without an explanation and owner.

Deletion target:

- Ad hoc comments and scattered “host's” notes as the only description of support.

## Phase 1: Specify The Silver IR

**Goal:** Define one representation broad enough for one World action and one Effect program.

Work:

- Define versioned `Change`, `Transition`, `Event`, `Capability`, `Continuation` and `Provenance` node schemas.
- Keep raw relation and measure writes as the simplest changes.
- Add `Invoke` and `Emit` nodes.
- Define purity and read/write metadata.
- Define source and lowering identity.
- Define serialization and stable semantic hashes.
- Define validation rules independent of the parser.

Proof:

- The door action, a damage effect and a heal effect can all be represented without text fields or combat-specific types in the core.
- The IR can state reads, writes, calls and required capabilities.
- Round-tripping IR preserves stable identity and provenance.

Deletion target:

- Embedded effect text as the authoritative form after parsing.

## Phase 2: Compile Existing World Changes To The IR

**Goal:** Route the reference interpreter's existing semantics through the new transition representation without changing behavior.

Work:

- Lower `Initially`, action success changes and rule effects to IR transitions.
- Keep `Predicate`, relation and measure semantics unchanged at first.
- Emit events for action invocation, rule firing and committed writes.
- Adapt `World.apply`, `admit` and settle to consume compiled plans.
- Compare every bundled and corpus fragment with the legacy interpreter.

Proof:

- All current reference examples produce equal state, offered actions and trace meaning.
- Rule order and atomic guard behavior remain unchanged.
- Performance is within an explicit cold and warm budget.

Deletion target:

- The reference interpreter's direct knowledge of `Operator.success` as its only change plan.

## Phase 3: Compile Effect Kyr To The Same IR

**Goal:** Eliminate the semantic `Effect` island.

Work:

- Compile each Effect Kyr statement directly to `Change` nodes.
- Represent target selectors as typed expressions.
- Represent saves and outcomes as resolution and continuation plans.
- Represent damage, heal, summon and similar constructs as capability invocations with typed signatures.
- Preserve existing Effect AST adapters temporarily for the combat runtime.
- Move declared verbs from text matching into transition or change references.

Proof:

- The existing ability corpus compiles to equal semantic results through the old adapter and the IR adapter.
- A World action can invoke an ability transition without serializing it to a string.
- An item can contain the parsed transition directly.

Deletion target:

- Separate authoritative ability semantics in `Effect` after the adapter is retired.

## Phase 4: Introduce The Common Transition Lifecycle

**Goal:** One lifecycle for direct changes, action consequences and effect operations.

Work:

- Implement ground, require, resolve, plan, admit, commit, emit and settle stages.
- Add success, failure, cancellation and interruption as typed outcomes.
- Add transaction and rollback contracts.
- Introduce capability result values.
- Preserve deterministic, auditable cold execution.

Proof:

- Direct World actions, resolved checks and one combat effect execute through the same transition entry point.
- A capability cannot mutate world state outside a returned transaction.
- Traces share one event and provenance structure.

Deletion target:

- Separate action success paths, effect walkers and consequence walkers for migrated operations.

## Phase 5: Unify Time With Continuations

**Goal:** Bring duration, interruption, meanwhile and status expiry into the language model.

Work:

- Add clock, schedule and continuation IR.
- Compile action `Time`, `Interrupted`, `Watchful` and `Meanwhile` into continuations.
- Compile Effect durations and recurring saves into the same mechanism.
- Define cancellation and persistence of pending continuations.
- Keep clocks behind runtime capability interfaces.

Proof:

- Sleep, travel, poison and a cooldown share the scheduling model.
- Interruptions produce the same transition outcome in reference and runtime conformance tests.
- A pending transition can be saved, resumed and explained.

Deletion target:

- Host-specific time fields as the only authoritative meaning of duration.

## Phase 6: Land Command Kyr

**Goal:** Typed internal and external invocation over the same transition references.

Work:

- Define command syntax as a shallow expression language.
- Compile client commands to `InvokeTransition` IR.
- Preserve labels and focus as presentation metadata, not command meaning.
- Add author/actor distinction to invocation.
- Add target grounding and permission checks.
- Compile known forms to dispatch plans; reserve reflection for dynamic forms.
- Support structured commands for internal consumers so they do not round-trip through text.

Proof:

- A player command, a test command and an internal runtime command produce the same invocation identity.
- `cast _spell at _target` resolves types and targets at compile/ground time.
- The full command corpus parses and round-trips unchanged during migration.

Deletion target:

- Client-specific or regex-derived action reconstruction where a typed command exists.

## Phase 7: Add Typed Ontology And Form Lowering

**Goal:** Stop growing the World grammar for every useful domain shape.

Work:

- Define form declarations, typed fields, references, optional and repeated values.
- Register form instances in the same symbol system.
- Give each form a lowering contract into core declarations and transitions.
- Preserve form provenance in diagnostics and traces.
- Migrate one existing setting concept as the proving case.

Good first candidates are relatively data-like, setting-owned forms, not a construct with deeply coupled runtime semantics. Atlas aspects, a resource form or a condition form are better first cases than combat as a whole.

Proof:

- A new setting concept can be authored, validated and installed without a Kyr grammar change.
- A form instance can be inspected, referenced and reflected over.
- Existing behavior is byte- or receipt-equivalent.

Deletion target:

- The migrated hard-coded TypeScript or grammar vocabulary for that concept.

## Phase 8: Add Reflection Deliberately

**Goal:** Make compiled meaning inspectable without exposing implementation internals.

Work:

- Add quoted transition, event and form references.
- Expose stable metadata queries: parameters, reads, writes, capabilities, events, costs and provenance.
- Add finite transformation operations only where needed, beginning with rebinding targets or replacing a permitted precondition.
- Keep reflection values immutable.

Proof:

- A command can select transitions by type and declared capability.
- Wish-like or polymorphic behavior can derive a bounded set of invocations from the same transition catalog.
- Reflection returns no parser, runtime or mutable host objects.

Deletion target:

- Hand-maintained TypeScript lists duplicating what transitions declare.

## Phase 9: Define Module Interfaces

**Goal:** Make large Kyr programs composable without ambient installation meaning.

Work:

- Define module exports and imports for declarations, forms, transitions and capabilities.
- Namespace semantic and transition identities.
- Version capability contracts and transition signatures.
- Define what is private, public and re-exported.
- Keep scenario installation as the composition root, not as the language's only name-resolution mechanism.

Proof:

- Two installations with overlapping symbols coexist in one process.
- A module can import a transition contract without importing its implementation.
- A setting can replace one rules-domain capability without changing authored World modules.

Deletion target:

- Implicit ambient symbol availability where an explicit dependency is practical.

## Phase 10: Optimize From Measured Use

**Goal:** Keep reflective expressiveness without burdening ordinary play.

Work:

- Compile static invocations to direct dispatch plans.
- Build rule wake indexes from IR reads and writes.
- Cache grounded command schemas by installation identity.
- Keep immutable silver separate from warmed runtime plans.
- Add fast and traceful execution modes with equivalent semantics.
- Profile before introducing speculative optimization.

Proof:

- A static action pays no generic reflection cost.
- Cold and warm interpreters produce equal world states and equivalent traces.
- Interpretation is present only in measured dynamic categories.
- Existing performance does not regress at installation or turn boundaries.

Deletion target:

- Runtime rescanning or text inference replaced by compiled indexes.

## 13. Conformance Tests

### 13.1 Differential semantics

For each migrated construct, compare legacy and new paths on:

- final facts and measures;
- offered commands;
- selected transition bindings;
- emitted events;
- scheduled continuations;
- resource results;
- narration inputs;
- causal trace structure;
- stable replay seed and identity.

Presentation text may be compared after semantic inputs are equal. It should not be the only oracle.

### 13.2 Property tests

Core properties include:

- direct changes are atomic;
- guards read the declared pre-state;
- idempotent writes create no spurious wake;
- settling terminates or reports a cycle;
- a warmed plan equals cold interpretation;
- serialization round-trips preserve semantic identity;
- a capability failure cannot partially commit;
- quoting and invocation select the same transition;
- independent installations do not affect each other.

### 13.3 Cross-language examples

At least one proving example should pass through all layers:

```text
an item has a named transition
Command Kyr invokes it
Effect Kyr describes one branch
World Kyr reacts to its event
a rule schedules a continuation
the domain supplies one capability
the trace links all of them to source
```

A good extension of the current cell example would be an item whose use invokes an authored transition that emits an event, schedules time, and causes a rule to react to the event. The scenario must remain runnable with a fake rules domain.

## 14. Tooling Kyr Should Gain

The representation should make the following tools possible:

- explain why an action is or is not offered;
- explain why a rule fired or remained inactive;
- show the read/write graph;
- report order-sensitive rule chains;
- preview a transition without committing it;
- show the lowering of an Effect or ontology form;
- show every domain capability a module requires;
- list commands derived from transition schemas;
- identify inert transitions and unread writes;
- validate a setting/domain combination at install time;
- diff silver IR by semantic identity;
- reconstruct provenance for a failure or receipt.

These tools are not afterthoughts. If Kyr cannot explain a transition, its expressive power is difficult to trust.

## 15. Risks

### 15.1 A universal IR becomes universal baggage

Every future construct could be forced into an oversized generic node. Mitigate this with a small effect-free structural core and typed domain extensions. Add a node only when at least two real consumers need its semantics.

### 15.2 Dynamic reflection harms the hot path

Mitigate through explicit static and dynamic dispatch categories, compilation, warmed plans and benchmark ratchets. Reflection is not a reason to interpret ordinary direct actions.

### 15.3 Capability interfaces become an ambient service locator

Keep capabilities scoped to an immutable installed context and declared by transition dependencies. Never let the interpreter discover the current global domain at call time.

### 15.4 Ontology becomes a second compiler

Define ontology lowering as ordinary conformance from form instances to the same silver IR. Do not create independent runtime semantics for form instances.

### 15.5 Transactions become too abstract for existing hosts

Start with direct world writes and capability result plans. Migrate only operations that can honor the returned-change contract. Keep explicit adapters until their last consumer is deleted.

### 15.6 Traces become too expensive

Store compact node and event identities by default. Construct full explanatory traces on demand or in designated trace modes. Reference and production traces must share semantics even if their materialization differs.

### 15.7 Language growth outruns execution semantics

No source form should be called supported merely because it parses. Support tiers and conformance tests should be machine-visible. A form without an execution or projection contract remains an experiment, not ordinary World Kyr.

## 16. Decisions To Make Early

These decisions shape everything that follows:

1. Is the core state model entirely facts and measures, with domain capabilities returning changes?
2. Are emitted events derived from transitions, or must every transition explicitly emit its event?
3. What transaction outcomes are legal: commit, failure, cancel, suspend, partial commit?
4. Is a check a capability, an explicit transition stage, or a continuation protocol?
5. Which metadata belongs in a transition and which belongs in a player-facing action declaration?
6. What clocks are primitive to the interpreter, and which are installed schedulers?
7. Is Command Kyr allowed to construct transitions, or only to select and invoke declared ones?
8. Which reflective transformations are permitted, as opposed to inspection only?
9. Which provenance is persisted, and which is reconstructible from source and installation identity?
10. What is the first migrated gameplay path that requires both a World transition and an Effect operation?

## 17. Non-Goals

The proposed work should not:

- turn Kyr into a general-purpose programming language;
- put arbitrary JavaScript inside authored transitions;
- make parser text the runtime protocol;
- make the command layer perform every action through a dynamic interpreter;
- move every domain concept into one universal core grammar;
- replace stable relation/measure state with mutable objects;
- require the reference interpreter to implement a full fantasy game;
- make ontology syntax the only extensibility mechanism;
- expose host internals through reflection;
- optimize warm execution by creating incompatible semantics.

## 18. Success Criteria

The redesign is successful when all of these are true:

1. World actions and Effect operations compile to typed nodes in one transition IR.
2. Neither embedded World syntax nor effects depend on source strings after compilation.
3. The same symbol table resolves World predicates, transition references and capability invocations.
4. The reference interpreter can state exactly which parts of a module it executes.
5. A domain-specific operation cannot bypass the common transaction and event boundary.
6. A player command, internal command and authored action invocation share an invocation identity.
7. A command can reflect over permitted transition metadata without inspecting host classes.
8. The runtime hot path uses compiled plans and does not parse Kyr text.
9. A static World action remains inexpensive even when dynamic Command Kyr exists.
10. Adding one domain form no longer requires adding grammar productions, TypeScript records and runtime switches across the stack.
11. Causal traces connect authored constructs, compiled nodes, events, rules and final changes.
12. A cold interpreter and a warmed runtime agree on representative modules, capabilities and schedules.

## 19. Immediate Recommendation

Do not begin with Command Kyr syntax or a grand ontology grammar.

Begin with a narrow proving case:

1. Take one ordinary World action change.
2. Take one `Heal`-style Effect operation.
3. Take one simple internal command such as `invoke(target)`.
4. Define the smallest IR that represents all three.
5. Define one transition lifecycle and one trace format.
6. Implement the IR adapter beside the current systems.
7. Compare behavior with the existing paths.
8. Delete one old adapter only after the new path is demonstrably equivalent and no slower in the measured hot path.

That experiment is discriminating. If it cannot represent the three cases cleanly, the proposed IR is wrong before the architecture becomes expensive. If it succeeds, Command Kyr, ontology instances, transition invocation and reflection have a real semantic foundation rather than another layer of text over existing structures.

## Closing View

Kyr does not need to become more permissive to become more powerful. It needs to become more explicit about meaning.

Its best qualities are already visible: a small state calculus, typed bindings, immutable worlds, guarded transitions, lowering with provenance, a reference interpreter and executable traces. The present difficulty is that adjacent features enter through structures whose semantics bypass or extend that core in incomparable ways.

The ground-up improvement is therefore to make “change” the common semantic subject of the language:

- Effect Kyr constructs changes without executing them.
- World Kyr interprets and composes changes over state.
- Command Kyr names, grounds, quotes and invokes changes.
- Rules observe events caused by committed changes.
- Domain capabilities contribute typed changes through explicit ports.
- Runtime and player layers schedule, persist and project those meanings without redefining them.

That is how Kyr can become broader and more expressive while remaining inspectable, testable and fast. Command Kyr is valuable, but only after the world has a semantic form worth commanding.
