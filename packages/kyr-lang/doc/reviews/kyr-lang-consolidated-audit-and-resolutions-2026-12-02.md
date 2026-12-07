# Kyr: consolidated language audit and path forward

**Date:** 2 December 2026  
**Status:** consolidated audit and proposed resolutions  
**Supersedes as an assessment:** `kyr-lang-initial-code-impressions-2026-12-02.md` and
`kyr-lang-language-research-cycle-2026-12-02.md`  
**Does not supersede:** the mission brief, doctrine, register, feature files, or owner directions

## BLUF

### The judgment

Kyr is not an immature toy language. Its relational world, query solver, immutable state, atomic changes,
transitions, deterministic identity-keyed variation, reference interpreter, and semantic tracing form a serious and
distinctive language core. The language already has a viable identity: it declares consequential, inspectable
fictional processes in a persistent world.

Kyr is also not yet a mature large-production authoring platform. The remaining weakness is no longer primarily
execution semantics. It is the coherence of the compiler and authoring experience around those semantics:

- not every declaration and reference has one resolved identity and exact provenance;
- several authoring surfaces still meet through generated source or textual substitution;
- high-level semantic retention exists, but not for every high-level form;
- `Module` remains both a source/lowering product and the executable package without an explicit versioned boundary;
- Scene is proven useful, but its vocabulary and guards still expose too much raw machinery;
- production tooling—formatting, editor services, semantic diff, safe refactoring, package interfaces, and
  localization—is behind the runtime's maturity;
- the package's public TypeScript surface is much broader than a stable language product should ultimately expose.

The correct next move is **not** a new parser, a wholesale IR rewrite, another scene runtime, or immediate physical
package reorganization. The project has already chosen and partly built the right architecture:

> Bronze sources compile to one conformed silver form; gold execution and projection read silver, never source text.
> High-level authorial meaning survives lowering as semantic records. All clients and hosts share one authoritative
> transition meaning.

The work now is to finish that architecture through small, measured vertical slices.

### The resolutions

1. **Keep `KyrQuick` for now, but classify it as generated/compiler machinery, not a language level.** It is a
   measured lexical optimization held equivalent to readable Kyr. It is not the current performance problem. Do not
   spend the active mission replacing the parser. When grammar infrastructure is next touched, generate the quick
   lexical productions or move the readable twin to a test-only specification without changing diagnostics.

2. **Finish the compiler's binding authority before broadening syntax.** Close the existing P1 work: every authored
   declaration and reference receives a stable identity, namespace, type, declaring unit, exact span, and explicit
   external/generated provenance. Integrate this into the existing parse/lowering pass; do not add a parallel parse.

3. **Treat today's `Module` + `Transition` + `SemanticRecord` as the emerging silver form.** Do not start a competing
   HIR project. Add explicit phase/version contracts and typed constructors incrementally. The first test is whether a
   source-to-source path can be replaced for one feature while producing the same module, transitions, semantic
   records, diagnostics, and play.

4. **Lift the corpus's most common hidden machines in the measured order already established:**
   `Action once/done`, `Action with <person>`, shared phases, then prices/consumption and `Topic teaches`. Each lift
   must remove existing private relations or repeated clauses, retain semantic identity, preserve compiled behavior,
   and improve Scene lowering. Do not add general syntax absent corpus pressure.

5. **Evolve Scene by reducing its raw Kyr pressure, not by turning it into Ink.** The whole-adventure experiment has
   already validated the cut: talk, choices, events, people, endings, and chapters belong in Scene; ontology,
   recurrent systems, and advanced conditions may remain Kyr. The next gains are reusable predicates, typed Mercy
   phrases, the measured language lifts, a SET page, and better compiler queries. General local weave, threads, or a
   second flow runtime are deferred until real scripts demonstrate the need.

6. **Unify effects and commands around transitions, not around one giant syntax.** Effect Kyr, World changes, Mercy
   phrases, perks, and host capabilities may retain distinct surface forms, but each must lower through typed silver
   nodes to authoritative transitions/effects with provenance. No new feature should introduce another executable
   effect representation.

7. **Keep the runtime kernel small and move product vocabulary into declared, versioned preludes.** Identity, typed
   terms, predicates, atomic changes, transitions, deterministic selection, and provenance are intrinsic. Place,
   knowledge, economy, conversation, combat, and Westernesse are installed contracts. This migration follows the
   existing separation plan and must not become a wholesale package rewrite during beta.

8. **Build the next tooling in dependency order:** generated language reference, `kyr fmt`, semantic `explain`, then
   an incremental compiler service/LSP after binding spans and identities are complete. Formatting and reference are
   cheap product completions; rename/references/completion are unsound until the compiler is the binding authority.

9. **Judge maturity by authoring and change safety, not world size alone.** Kyr is already credible for large-scale
   world execution. It is not yet proven for a large multi-writer fiction production. The decisive proofs are safe
   refactoring, incremental feedback, semantic diffs, localization, module interfaces, and several independently
   authored Scene adventures—not another large generated country.

10. **Tie every language increment to the current product mission.** The mission explicitly forbids another broad
    investigation or wholesale package rewrite. A language slice lands only when it makes a real situation easier to
    author, more truthful to play, easier to explain, or cheaper to verify in the reference town/adventure corpus.

### The recommended sequence

| Order | Resolution | Concrete acceptance |
|---|---|---|
| 1 | Complete binding/provenance slices for OR-700, OR-1370, OR-1371 | Every authored reference in the proving corpus has one identity and exact token span; generated/external references have explicit provenance; lint parity; no parallel parse; no compile/start regression |
| 2 | Add `once` and `done(<act>)` to Action (OR-6500) | Codemod applicable corpus cases; remove private latches; identical lowered behavior/worlds; semantic trace names the act; re-raise Scene and reduce Kyr-in-place |
| 3 | Add `with <person>` to Action (OR-6503) | Replace the measured presence/speaker idiom; identical legal actions and prose; participant survives in semantic metadata; Scene phrase uses typed participant |
| 4 | Unify authored phases (OR-6501) on two real machines | Replace one ladder and one counter/state machine; branches/backtracking represented; exactly valid phases hold; same journeys/history; better `inspect --why process` |
| 5 | Re-measure Scene and phrase pressure | Mild Intention and corpus raiser report fences, raw acts, guard lines, seams, and equivalent compiled modules; decide the next form from those numbers |
| 6 | Make one direct silver construction path | A generated or Scene-authored construct bypasses regenerated World text, uses the same typed constructor as parsed Kyr, retains provenance, and compares structurally/behaviorally equal |
| 7 | Complete cheap language-product tools | Generated grammar reference held fresh; `kyr fmt` idempotent and parse/semantic preserving; `kyr explain` uses semantic records and transition traces |
| 8 | Incremental author service | One edit reparses/rebinds/rechecks affected declarations only; diagnostics, definition, references, hover, and rename use compiler identities; response budget stated and held |

The first four items are the path. Items five through eight follow only as their prerequisites and current mission
capacity permit.

## 1. Scope, evidence, and governing constraints

This report combines two earlier code-first reviews, then reconciles them with:

- the M22-beta mission brief;
- the current status and doctrine;
- the directions for Kyr as a product, the three Kyr layers, Mercy, and Scene authoring;
- the platform-separation plan;
- semantic tracing and semantic-boundary reviews;
- the symbol-table and typed-vocabulary designs;
- the generated-parse performance and language-evolution reviews;
- the corpus anatomy and current feature rows;
- the implementation, tests, examples, and available Scene corpus;
- primary documentation for Ink, Inform 7, Yarn Spinner, Twine, Ohm, Tree-sitter, Ceptre, Versu, and incremental
  relational systems.

The governing constraints materially change the recommendations:

1. M22-beta is an implementation/integration mission, not another broad architecture phase.
2. Language work must produce an authorial or player dividend in the same supported experience.
3. There is one relational transition engine; no second quest, plot, Scene, or scheduling runtime is acceptable.
4. High-level meaning must survive lowering.
5. Package extraction follows enforced logical boundaries; it does not lead them.
6. Performance work must address measured costs. The current product bottleneck is not Effect parsing or the existence
   of `KyrQuick`.
7. The doctrine's tie-breaker remains whether the player forgets the interface and wants to know what happens next.

These constraints mean the path must be narrower than my second report proposed.

## 2. What the earlier reports got right

### 2.1 The semantic kernel is the language's strongest asset

That judgment survives intact. `Predicate`, `Value`, `Change`, `World`, `Transition`, and the reference interpreter
form a coherent relational transition calculus:

- typed signatures and entities;
- existential solving and named queries;
- immutable copy-on-write worlds;
- atomic guarded changes read against the pre-change world;
- exclusive relations and bounded measures;
- explicit transition phases and refusal points;
- deterministic keyed draws;
- read tracking, stamps, memoization, and order-independent state keys;
- host-independent execution and traces for the supported subset.

The existing product direction independently reaches the same conclusion: Kyr's distinctive value is one mechanical
truth, persistent history, typed fictional meaning, autonomous time, generated composition, and legal actions derived
from the world.

### 2.2 The central risk is semantic plurality

The concern also survives, but it is now more precisely bounded. There are neighboring representations of “what
happens”:

- World changes and consequences;
- transition steps and choices of means;
- Effect Kyr effects;
- Mercy phrase bodies;
- perk effects;
- runtime capabilities and domain resolvers.

The project has already selected `Transition` as the authority that the host should read for cost, time, speaker,
interruption, perception, and effects. Therefore the resolution is not a new universal effect AST. It is to make every
new representation demonstrate its typed lowering to transitions or explicitly declared host capabilities, and to
retire duplicated host interpretation family by family.

### 2.3 Provenance and retained semantics are essential

This is not merely a recommendation; it is established architecture. `SemanticRecord` already retains identity,
source, participants, phases, requirements/effects, lowered declarations, and read/write sets for several forms.
Scene has a source map. Mercy macros are traced. Generated declarations carry provenance in `ModuleSource` where that
path is used.

The unresolved problem is coverage and authority: not every high-level form emits a record, not every reference has
an exact span and resolved identity, and not every tool consumes these records rather than generated conventions.

### 2.4 Multiple authoring registers are legitimate

The earlier instinct to preserve World, Effect, Mercy, and Scene as different registers remains sound. The existing
direction says the same through medallion layers:

- Effect Kyr: one ability or item's effect;
- World Kyr: what exists and what happens when;
- Mercy: commands, ontologies, macros, phrases, and reflective act vocabulary;
- Scene: prose-first pages and beats compiled through Mercy to World semantics.

Different grains are appropriate. The invariant is shared types, identities, provenance, and executable meaning.

### 2.5 Production maturity is more than runtime scale

Kyr can execute a very large generated world, but large-fiction maturity requires safe navigation and change. The
earlier report correctly identified editor services, semantic diff, module interfaces, localization, reachability,
causality, and refactoring as production concerns. Existing documentation reinforces this with the Studio direction,
adventure-local specs, fast feedback, provenance, and semantic inspection.

## 3. What is resolved since the initial reports

The following items should no longer be presented as open deficiencies.

### 3.1 “Kyr has no independent package or reference semantics” — resolved

`kyr-lang` is a workspace package with a single public entry and only `ohm-js` and Deem as dependencies. It contains
the world and solver. `KyrInterpreter` checks and runs a one-file module without Kyrie, and the door/cell/lamp examples
are tested. The semantics of world, act, rule, query, observation, and objective are written in
`packages/kyr-lang/doc/reference/semantics.md`. Kyrie's runtime is differentially checked against the reference over the current
examples.

Remaining work is coverage, documentation completeness, and API discipline—not existence.

### 3.2 “Effect Kyr depends on World and authored effects are unchecked strings” — resolved for authored Kyr

The grammar order is now base-first: Core → Effect → World → Quick, with Mercy above World. Hazards and item uses in
authored `.kyr` parse Effect programs in place and are checked at their source line. Lint refuses string effects in
authored Kyr. Bronze catalogs and templates may still carry strings at ingestion, which is an intentional boundary
rather than the old language layering defect.

The broader shared-effect/transition architecture remains open, but the specific grammar dependency and authored
string problem are closed.

### 3.3 “High-level lowering erases authorial identity” — substantially resolved for the first forms

Routes, promises, occasions, situations, stagings, expansions, and riddles have semantic-record infrastructure in the
package. The Quittance proving slice and semantic ID snapshots demonstrate source identity, phases, participants, and
lowered machinery without changing runtime state or saves.

Remaining work is form coverage, complete generated provenance, semantic compatibility policy, and tool adoption.

### 3.4 “There is no common transition IR” — resolved as a direction and partly in execution

`Transition` exists, carries explicit lifecycle and effect steps, and is now the host's source for several action
properties. Performance measurements show no regression and a small reference-interpreter saving from committing a
prepared plan. Its main gain is authority, not speed.

Remaining work is to move more host semantics and effect families onto it, and to define the compiled artifact around
it. Starting a parallel IR would set the project backward.

### 3.5 “Scene's cut is unproven” — resolved for one substantial adventure

The Mild Intention was ported whole. The documented experiment found:

- 452 of 540 Kyr lines (84%) became Scene;
- every Topic, Action, Rule, Observe, Person, Ending, and Chapter but one Rule was raised;
- all adventure specs passed unchanged;
- the compiled module matched aside from bookkeeping IDs and conjunct order;
- consequence census stayed clean;
- 80% of parenthetical acts used Mercy phrases;
- remaining Kyr clustered in ontology, sets, things/states, discoveries, milestones, initial draws, and one teaching
  rule rather than appearing every few lines.

This validates Scene's basic boundary. It does not validate Scene as the sole authoring language or prove multi-writer
scale.

### 3.6 “The package lacks all author tools” — partially resolved

There is a checker, runner, tutorial, semantics page, Scene lower/play/watch direction, lint, symbol machinery,
corpus digests, and numerous generated instruments. The gap is no longer “tools do not exist”; it is that language
product tools are incomplete and fragmented. `fmt`, generated reference, editor protocol, semantic rename/diff, and
incremental diagnostics remain appropriate.

### 3.7 “KyrQuick may be an unexplained fork” — resolved as a measured optimization

The reason, equivalence contract, corpus evidence, and diagnostic fallback are explicit in code and tests. It is a
fast parser grammar, not a semantic dialect. The remaining design choice is maintenance: hand-kept twin versus
generated optimization. That is low urgency while parity holds.

## 4. What remains genuinely unresolved

### 4.1 One binding authority is not complete

The symbol table supports declarations, references, namespaces, imports, re-exports, ambiguity, and exact spans for
several important cases. But the current feature rows correctly remain open:

- exact reference spans are incomplete;
- not every name-bearing field is inventoried;
- generated and external bindings do not all have full provenance;
- compiler, composition, lint, and caches do not yet consume one complete identity graph;
- a prototype that reparsed sources was far too expensive, proving integration must occur in the existing pass.

This is foundational because formatter safety, rename, dependency keys, direct silver construction, and package
interfaces all rely on it.

### 4.2 Silver is an architecture, not yet one explicit artifact contract

The project has the pieces:

- `Module` for conformed declarations;
- `Transition` for action semantics;
- `SemanticRecord` for retained high-level meaning;
- source sites and Scene maps;
- symbol declarations/references;
- provenance-bearing `ModuleSource` values;
- compiled/cached module support.

What is missing is one versioned statement of what a compiled unit contains, which fields are guaranteed at each
phase, and which consumers may read raw source. Today phase validity is still partly conventional and `Module` has
many optional feature fields.

The resolution should be documentation and typed boundaries around existing structures first, not replacement:

```text
ParsedUnit      source-faithful declarations + sites
BoundUnit       symbols/references resolved under explicit context
ConformedModule current Module + semantic records + transitions/provenance
Instance        settled module + initial World
```

These may initially be branded TypeScript views over existing objects. The value is making illegal phase crossings
visible and creating a stable direct-construction target.

### 4.3 Source-to-source lowering remains useful but overused

Scene currently lowers to visible World Kyr text, which is valuable for trust and diagnostics. Mercy phrases and
macros substitute into World source. Generators still write substantial Kyr text that is parsed again. The direction
says only authors and compilers should read/write Kyr text and generators should eventually emit silver.

The correct resolution is not to remove readable lowered Kyr. It is to demote it from interchange to explanation:

- direct constructors produce conformed nodes;
- `ModuleWriter` renders those nodes for inspection, diffs, and fixtures;
- equivalence tests compare direct and textual paths during migration;
- one producer family migrates at a time.

### 4.4 Scene's condition and act vocabulary remain the pressure points

The whole-adventure experiment found the largest remaining author burden was 101 condition-bearing lines, not local
branching. Thirty raw acts remained, mostly direct asserts/retracts of recurring lifecycle facts. The corpus anatomy
then identified high-volume idioms that would remove much of this pressure.

Therefore Scene should not immediately add Ink-like weave, functions, or threads. First:

- add Action `once/done`;
- add Action `with`;
- provide shared phases;
- expose prices/consumption and teaching as forms;
- allow named reusable queries/macros for guards;
- make phrase binding typed and ambiguity-aware;
- add SET/THING/FACT surfaces only where their current designs remain simple.

After these changes, remeasure fences, raw acts, guard clauses, and seams. Any general flow feature must be justified by
the new remainder.

### 4.5 Package/API maturity is incomplete

The package boundary is real, but the root entry exports almost every internal language module. Repository consumers
import hundreds of names, especially `ModuleWriter`, `ModuleParser`, `World`, module types, indexes, and observation
helpers. Abruptly narrowing exports would be disruptive and would confuse logical and physical separation.

The resolution is an API census and classification:

- **supported kernel:** parse/check, compiled module, world, predicate/change, transition, interpreter;
- **supported authoring:** Scene/Mercy compilation, source maps, semantic records;
- **supported tooling:** symbols, diagnostics, writer/formatter, dependency queries;
- **internal:** caches, specialized indexes, feature-specific lowerers.

Enforce new imports against the classification, introduce stable subpath surfaces only if the package policy permits,
then migrate existing consumers. Do not physically split packages merely to hide a broad entry.

### 4.6 Large-fiction production evidence remains thin

The raw Kyr corpus is large and varied; Scene has one meaningful port and a small number of files. This proves
simulation breadth and a promising migration surface, not a mature collaborative fiction workflow.

Missing evidence includes:

- a second adventure written natively in Scene by someone other than the language implementer;
- safe rename/move across Scene, Kyr, Mercy, specs, and manifests;
- a localization round trip;
- concurrent edits/merges on a large script;
- semantic change review;
- incremental feedback under ordinary editing;
- package/interface evolution across more than one rules version;
- a long-lived world under an explicit compatibility decision.

## 5. Detailed resolution: `KyrQuick`

### Finding

`KyrQuick` optimizes lexical hot spots and declaration dispatch. It is tested for shape equivalence and used only for
successful parsing; readable Kyr supplies failure diagnostics. Historical measurements justify it. It is not the
same issue as repeated generated text, world composition, action grounding, or frame rebuilding.

### Call

Keep it in the runtime path. Stop treating it as one of the conceptual Kyr layers. Record it as a generated parser
implementation of World Kyr.

### Work, when grammar infrastructure is next touched

1. Express optimized character classes and declaration ordering in a small generator or structured table.
2. Generate `KyrQuick.ohm` and its recipe.
3. Retain shape-equivalence tests over:
   - all shared rules;
   - the corpus sample/digest;
   - Unicode identifiers;
   - escaped strings and comments;
   - malformed boundaries;
   - declaration nodes and spans.
4. Compare diagnostics on a mutation corpus before changing the fallback.
5. Benchmark batch parse and incremental editor parse separately.

### Do not do now

- replace Ohm solely because a fast twin exists;
- add a lexer without a measured remaining parse cost;
- make Tree-sitter a second semantic parser;
- spend beta performance capacity on a path already below the dominant startup and turn costs.

### Acceptance

One maintained language grammar/specification, one generated optimized runtime grammar, identical accepted programs,
node shapes, spans, ASTs, and no worse diagnostics or performance.

## 6. Detailed resolution: one compiler spine

### The target

The existing medallion model should become mechanically checkable:

```text
Bronze
  World/Effect/Mercy/Scene source, catalog data, Deem templates
    ↓ parse / adapt
Bound source
  stable symbols, exact references, types, spans, expansion provenance
    ↓ lower / conform
Silver
  Module declarations, semantic records, transitions/effects, read/write sets
    ↓ settle / install
Gold
  World facts, measures, offered transitions, receipts, projections
```

### Resolution 6.1: finish symbols in the existing pass

Implement OR-700/1370/1371 as small grammar families:

1. Inventory every name-bearing grammar field and generated field.
2. Emit declarations/references during existing semantic lowering.
3. Resolve under a required explicit vocabulary/catalog/install context.
4. Preserve exact identifier spans, not only declaration spans.
5. Give generated references an expansion origin; give external catalog names a named external authority.
6. Make unresolved/ambiguous results explicit values until the compiler rejects them.
7. Convert one lint/dependency consumer at a time and compare full finding parity.
8. Measure cold/warm compile, cache hits, startup, and memory on each slice.

**Stop rule:** no slice lands if it reparses the file, adds ambient fallback, loses a legacy finding, or materially
regresses the measured compile/start path.

### Resolution 6.2: declare phase views without rewriting storage

Add narrow branded types or constructors that state what is valid:

- `ParsedModule`: syntax/lowering complete, sites present, unresolved references allowed only as diagnostics;
- `BoundModule`: every required reference resolved against its context;
- `ConformedModule`: high-level lowering complete, semantic records and transition forms sealed;
- `InstantiatedModule`: Deem values settled for a seed and initial world valid.

Initially these can share the physical `Module` representation. Functions should accept the narrowest phase they
need. This exposes illegal calls without a migration of every field.

### Resolution 6.3: make silver construction share typed constructors

Pick one declaration family—generated places remain a good candidate because a design already specifies the input
shape. Refactor authored parsing to call a constructor such as `Places.add(module, GeneratedPlaceInput, origin)`, then
call the same constructor from Deem generation. Render the result with `ModuleWriter` for explanation, but do not
parse that rendering to make it real.

**Acceptance:** direct and textual paths produce equivalent conformed declarations, references, semantic metadata,
and worlds across mutations; invalid generated values fail at their generator provenance.

## 7. Detailed resolution: evolve the language from corpus evidence

The corpus anatomy provides a better roadmap than speculative syntax. The next four lifts retire large repeated
obligations and improve Scene simultaneously.

### 7.1 `Action once` and `done(<act>)`

**Problem:** thousands of clauses and potentially thousands of private relations encode that one act happened.

**Semantics:** an action declared `once` is ineligible after its successful committed occurrence. `done(id)` reads its
durable action record. Interrupted/failed semantics must be explicit: “done” should mean committed success unless the
form names another terminal outcome.

**Representation:** the transition carries stable semantic action identity. The runtime writes a standard action
receipt relation/history entry; lowering may retain a compatibility latch during migration, but tools read the
receipt. Semantic tracing names the act, time, actor, author, outcome, and source.

**Migration:** mechanically convert only latches proved to be the action's own memory. Shared facts that mean more
than one act's occurrence remain facts.

**Proof:** corpus digest, module structural comparison with known compatibility fields set aside, seeded worlds,
existing journeys, action availability before/after, save/replay decision recorded, and decreased Scene raw acts.

### 7.2 `Action … with <person>`

**Problem:** presence and speaker are repeated by more than a thousand actions.

**Semantics:** the named participant must be present at the action site; they are the action's conversational or
transactional counterpart and default speaker where appropriate. This is not ownership of the action and does not
silently grant consent.

**Representation:** participant role is retained on the semantic action/transition, not recovered from `Speaker` or
an `at` predicate.

**Proof:** identical grounding, labels, speaker, portraits/projection, and outcomes on converted actions; absence
refusal points to the participant; Scene can bind the participant by identity.

### 7.3 Shared phases

**Problem:** ladders, counters, Thing states, Occasion matters, and Riddle phases express related lifecycle structure
through different private mechanisms.

**Semantics:** a phase object has stable identity, allowed transitions, authored wording, entry/exit effects, and a
predicate for its current state. It may be a chain, branch, or explicitly reversible graph. Do not assume all phases
are linearly ordered.

**First proof:** one branchless ladder and one branching/reversible real process. Lower to current facts/rules first.
Exactly one phase holds where the protocol is exclusive; partial/concurrent phases must say so explicitly.

**Tool dividend:** `inspect --why process` reports current phase, transition cause, available interventions, and
history without naming private flags.

### 7.4 Price/consumption and `Topic teaches`

These are lower risk and should follow when their priority fits the queue:

- a price form owns affordability, transfer destination, and gold continuity;
- consumption owns requirement and removal;
- `Topic teaches fact` writes knowledge through the same authoritative teaching contract as Rule/Observe.

Each removes paired guard/effect obligations and supplies semantics to projection and lint without scanning changes.

## 8. Detailed resolution: Scene

### What Scene is for

Scene is the prose-first authoring register for talk, choices, events, people, things, endings, chapters, and bounded
situations. It is not a second execution language. It compiles to the same world and its seams are evidence about
missing engine capability.

### What not to add yet

The comparison with Ink identifies attractive features—gathers, local flow, variable text, tunnels, threads—but the
current evidence does not make them the next bottleneck. Kyr's world state already replaces much of Ink's local flow
state, and the mission forbids a parallel plot runtime.

Defer:

- arbitrary local variables;
- call stacks/tunnels;
- threads that clone narrative flow;
- a Scene-only scheduler;
- passage visit state separate from world/action history;
- general-purpose functions in Scene.

### What to add next

1. **Typed phrase patterns.** Parse patterns once; bind holes to symbol identities; reject or report ambiguity rather
   than silently choosing the first viable phrase; type-check bodies at definition time against bound declarations.
2. **Reusable guard vocabulary.** Mercy/query forms for frequent conditions, with completion and explanation. Keep raw
   Kyr predicates as the precise escape hatch.
3. **Language lifts reflected automatically.** `once`, `with`, phases, prices, consumption, and teaching should make
   raised pages simpler without Scene-specific semantics.
4. **SET page.** Carry the simple cluster of places, passages, and company declarations left by the Mild Intention
   experiment, provided it lowers without new engine concepts.
5. **THING/FACT refinements.** Use existing Thing and Discovery semantics; do not create parallel Scene state.
6. **Compiler queries.** At a page/choice: who is in scope, what phrase readings are available, what the guard means,
   which declaration a name binds, what changes the act makes, and why it is offered/refused.
7. **Native adventure experiment.** Have an independent author write or materially revise a bounded adventure in
   Scene, rather than mechanically raise one. Record friction and promote only recurring seams.

### Scene acceptance dashboard

After each language slice, generate for the same corpus:

- Scene lines and pages by kind;
- World Kyr fence lines by semantic family;
- raw Kyr parenthetical acts by form;
- phrase acts and ambiguous/unmatched phrases;
- lines carrying raw guards;
- seams by requested capability;
- lowered declaration counts and semantic IDs;
- compiled-module differences;
- unchanged adventure specs and consequence census;
- author edit-to-feedback time.

This makes Scene evolution empirical rather than aesthetic guesswork.

## 9. Detailed resolution: intrinsics, preludes, and packages

### True language intrinsics

Keep intrinsic only what all hosts need to execute silver safely:

- stable declaration/entity identity;
- typed parameters, terms, and values;
- predicates, Boolean composition, comparison, and bounded query solving;
- relations and measures;
- atomic assert/retract/set/increase/decrease semantics;
- transition sequencing, conditional means, refusal, and commitment;
- deterministic keyed choice/value settlement contract;
- source/expansion provenance and semantic identity;
- read/write/dependency accounting;
- an emission/perception port, not a setting-specific theory of sight or prose.

Whether time itself is intrinsic should be decided by the transition/watch contract: ordering and interruption may
need kernel support, while calendars, watches, days, weather, and schedules belong to installed libraries.

### Standard preludes/packages

Declare and version, rather than magic-name:

- spatial presence, containment, passage, and movement;
- person/company membership and agency;
- knowledge, perception, testimony, and memory;
- time/calendar/schedule;
- inventory, custody, price, and consumption;
- conversation, topics, promises, occasions, and undertakings;
- combat and Orsino rules;
- Westernesse canon and Atlas semantics.

This agrees with the separation doctrine: Kyr is not Westernesse. It should proceed one installed domain at a time,
with the allotment/non-Westernesse scenario as a boundary proof.

### Package work now

- keep the existing `kyr-lang` physical package;
- maintain the no-deep-import ratchet;
- classify the public API and prevent new internal dependencies;
- keep the parse-store port explicit;
- document the compiled-unit and reference-interpreter contracts;
- do not split interpreter/runtime/player packages ahead of logical boundary completion.

### Package work later

- explicit module interfaces and dependency manifests;
- versioned compiled silver artifacts;
- standard-prelude versions and compatibility IDs;
- deterministic generated host bindings from resolved symbols;
- subpath APIs or smaller packages only after consumer migration proves the boundary.

## 10. Detailed resolution: tooling roadmap

### 10.1 Generated reference

Generate an EBNF/reference page from the canonical grammar sources, grouped by Core, Effect, World, Mercy document
types, and Scene. Each form links to a tested example and its semantic/lowering owner. A freshness test fails on
grammar drift.

This is already named as the cheapest next Kyr-product step and should not wait on the IR program.

### 10.2 Formatter

Build `kyr fmt` on the writer only after defining preservation:

- parse → format → parse yields the same bound/conformed module and semantic IDs;
- a second format is byte-identical;
- comments and intentional prose strings remain stable;
- malformed input is not overwritten;
- Scene formatting preserves screenplay readability and source identity.

`ModuleWriter` currently prints semantic structures, not necessarily a source-preserving formatter. The first slice
may format generated/canonical modules and refuse files whose comments/trivia it cannot preserve.

### 10.3 Explain and semantic diff

Unify existing traces and instruments behind stable questions:

- why does this predicate hold/not hold?
- why is this action offered/refused?
- what will/possibly may it read, write, perceive, cost, and support?
- what high-level process does it serve?
- why did a process change phase?
- what changed between two compiled units semantically?

The diff classifies changes as source-only, additive, world-moving, replay-breaking, or interface-breaking. It should
use identities and semantic records, never generated name heuristics.

### 10.4 Incremental compiler service and LSP

Only after binding authority is complete:

- use Ohm's incremental matcher before considering another parser;
- cache semantic attributes/constructors per unaffected declaration;
- rebind and revalidate the affected dependency closure;
- publish diagnostics, symbols, completion, hover, definition, references, rename, semantic tokens, and code actions
  through LSP;
- measure edit-to-diagnostic p50/p95 on representative Kyr and Scene files;
- keep CLI and editor diagnostics from the same compiler service.

Tree-sitter remains an optional editor parser only if Ohm cannot provide robust recovery and interaction latency. It
must never become a second binding/type authority.

### 10.5 Large-production tools

After the compiler service:

- localization extraction keyed by stable text identity and substitution signature;
- semantic merge/diff for declarations and pages;
- reachability/dead-state analysis over declared horizons;
- dependency/affected-test selection;
- trace viewer joining source, symbols, semantic records, transitions, receipts, and prose;
- invariant declarations and property-based fragment generation;
- content coverage by reachable realization and semantic phase.

## 11. Maturity assessment

### World management

**Assessment: strong, approaching mature for its intended host.**

Evidence:

- large relational state with indexed queries;
- cheap immutable forks;
- deterministic replay-oriented identity;
- modular compilation and installation machinery;
- strict checks for kinds, signatures, spatial structure, and changes;
- runtime/reference differential testing;
- explicit transitions, reads, stamps, and memoization;
- provenance and semantic records beginning to connect generated/authored material.

Remaining risks are incremental dependency completeness, package context isolation, compatibility/versioning, and the
fact that some standard vocabulary remains ambient or string-identified.

### Fictional process modeling

**Assessment: capable but uneven.**

Promises, occasions, routes, riddles, situations, stages, objectives, observations, pursuits, and conversation show
considerable expressiveness. The corpus proves real use. Yet authors still encode many lifecycles through private
latches, phase counters, schedules, presence checks, and paired economy changes. The language is strong at executing
these machines and weaker at letting authors name them once.

The corpus lifts are therefore more important than new breadth.

### Prose-first authoring

**Assessment: promising early product.**

Scene has a thoughtful screenplay surface, source maps, seam reporting, real lowering, a whole-adventure port, and
working Mercy acts. It is not yet proven under diverse native authorship, localization, refactoring, or large-team
editing. Its phrase system is still text-pattern substitution rather than a fully bound typed vocabulary.

### Language product/ecosystem

**Assessment: early but real.**

Package, examples, interpreter, checker, runner, semantics, tutorial, and corpus tests exist. A generated reference,
formatter, stable public API, compiled artifact, editor service, external adopters, and versioning policy do not.

### Overall

Kyr is mature enough to justify continued investment as a language, and mature enough to be the authoritative world
language of Kyrie. It is not mature enough to promise frictionless large-team fiction production or a stable external
ecosystem. Its next maturity gain comes from compression and tooling, not more runtime features.

## 12. Comparison, corrected by the repository's direction

### Ink

Ink remains the benchmark for local textual flow, recombination, variable prose, and redrafting. Its parsed
structures compile into simpler runtime containers; the runtime does not retain knots or stitches as execution
objects ([Ink architecture](https://github.com/inkle/ink/blob/master/Documentation/ArchitectureAndDevOverview.md)).

Kyr should adopt the compiler lesson—rich source, small runtime, retained debug provenance—but not Ink's flow as a
second truth. Scene should gain local conveniences only where they lower to world actions/processes without parallel
state.

### Inform 7

Inform remains the closest complete language comparison: kinds, relations, actions, rulebooks, activities, scenes,
world model, text generation, extension ecosystem, and rich debugging. Its documentation and examples show the
production advantage of a coherent author environment
([Inform documentation](https://ganelson.github.io/inform-website/doc/)).

Kyr's core is smaller, its worlds are explicitly immutable/forkable, its action identity and deterministic generation
are better suited to planning and replay, and it avoids commitment to a parser-command interface. Inform demonstrates
the value of mature tooling and also the risk of allowing the language to absorb every domain. Kyr's measured corpus
lifts are the safer path.

### Yarn Spinner, ChoiceScript, and Twine

These are more approachable for their core tasks because their boundaries are narrower. Yarn's host commands and
functions are explicit integration points ([Yarn commands](https://docs.yarnspinner.dev/2.4/getting-started/writing-in-yarn/commands));
Twine's passage linking and visual graph are easy to grasp
([Twine linking](https://twinery.org/reference/en/editing-stories/linking-passages.html)).

Scene should match their immediacy for ordinary dialogue and choice authoring. Typed Mercy phrases can provide the
command ergonomics without delegating truth to opaque host callbacks. A graph view should project Kyr's semantic
pages/processes rather than become the program.

### Ceptre and Versu

Ceptre validates Kyr's relational-transition direction and suggests stronger invariant reasoning: state change and
resource use have a formal logical account ([Ceptre paper](https://www.cs.cmu.edu/~cmartens/ceptre.pdf)). Versu's
social practices show the value of role-based recurring situations that offer actions to autonomous characters rather
than directly scripting them ([Versu paper](https://ieeexplore.ieee.org/document/6648395/)).

Kyr already has transition rules, situations, stages, roles, pursuits, and semantic phases. It should deepen those
few concepts and their inspection rather than add isolated social flags or a separate drama manager.

### Datalog and incremental systems

Kyr's query core and read tracking invite relational dependency and incremental-view techniques. Modern systems such
as DBSP show that rich relational computations can be systematically incrementalized
([DBSP paper](https://arxiv.org/abs/2203.16684)). This is a future implementation resource, not a reason to replace
the current solver. First complete identity-aware read/write dependencies and measure the active workload.

## 13. Questions the project should keep asking

### Language boundary

- Does this proposal add a new meaning, or only a better surface for an existing transition?
- Can it be a declared prelude/library construct rather than compiler syntax?
- Does it lower to the authoritative transition/world model without another scheduler or state store?
- Does its semantic identity survive lowering, generation, namespacing, and replay?
- Can a non-Westernesse domain use it without importing fantasy assumptions?

### Authoring leverage

- How many existing clauses, private relations, fences, or raw Scene acts does it retire?
- In how many independent owners does the idiom occur?
- Does an author understand the fiction without mentally executing flags and counters?
- Does the new form improve diagnostics, inspection, and tests as well as shorten source?
- What real adventure proves the form, and what contrasting case could falsify it?

### Fictional truth

- What changed in the world, what was merely told, and who perceived it?
- Who knows, believes, remembers, inferred, or was told each proposition?
- What intention did the action serve, who authored it, and who physically acted?
- Why is this prose eligible and selected now?
- What remains true if the player leaves, returns, interrupts, or ignores the situation?

### Compiler correctness

- Does every reference bind to one declaration identity or fail explicitly?
- Does direct silver construction produce the same result as authored parsing?
- Do quick/cached/chunked/incremental paths produce identical spans, bindings, modules, and diagnostics?
- Is validity monotone under supported composition?
- Is the affected dependency set complete, including negative reads and generated definitions?

### Production scale

- Can a one-line edit be checked without loading or recompiling the universe?
- Can a symbol be renamed across all source registers safely?
- Can a semantic reviewer see world-moving changes apart from prose rewording?
- Can text be localized with stable identity, context, variables, and length/grammar constraints?
- Can two rules editions or campaigns coexist without ambient vocabulary leakage?
- What is the explicit compatibility decision for sources, silver artifacts, saves, and replays?

### Player doctrine

- Does the language feature let the engine answer an action more truthfully or interestingly?
- Does it improve the four promoted choices rather than enlarge an inventory?
- Does it preserve continuity of place and intention?
- Does attention reveal something the world actually keeps?
- Does it help the player forget the interface and care what happens next?

## 14. Delivery discipline and stop rules

### Every language slice must include

1. A representative authored source before and after.
2. The exact repeated obligation it removes.
3. A setting-independent semantic spec.
4. A seeded journey or existing adventure spec where behavior matters.
5. Lowered/conformed equivalence or an explicit declared world movement.
6. Semantic/provenance inspection.
7. Performance measurement proportional to the path changed.
8. Corpus census/digest impact.
9. Scene raiser impact where applicable.
10. Documentation/reference update.

### Stop or revise when

- a proposal requires a second runtime authority;
- its implementation depends on labels or generated ID patterns;
- it adds syntax used by only one case without retiring a repeated obligation;
- it needs a parallel parser/binder/index rather than extending the existing pass;
- it makes diagnostics point at generated text rather than authored source;
- it increases compile/start cost without measured product value;
- Scene needs frequent fences after the relevant shared-language lifts;
- a direct-silver path cannot be shown equivalent to the existing path;
- an abstraction obscures present world consequences behind prose;
- it interrupts the active beta experience stream without retiring a blocker or delivering an author dividend.

## 15. Concrete queue

This is a language queue, subordinate to the repository's active queue and ten-row limit. It does not authorize
displacing current P0/P1 game work.

### Queue item 1: binding completeness

**Rows:** OR-700, OR-1370, OR-1371.  
**Deliverable:** one emitted symbol/reference graph from the existing compile pass for a bounded grammar family, then
the remaining families.  
**Acceptance:** identity, namespace, kind, declaring unit, exact span or explicit provenance; import/re-export
identity; lint parity; no ambient fallback; no regression.  
**Dividend:** correct diagnostics, dependencies, and future refactoring.

### Queue item 2: action memory

**Row:** OR-6500.  
**Deliverable:** `once`/`done` semantics, semantic record/receipt, safe codemod for own-memory latches.  
**Acceptance:** same worlds and legal acts on converted fixtures, fewer relations/clauses, trace in author terms,
Scene raw-act reduction.  
**Dividend:** authors stop naming private completion flags; causal history becomes inspectable.

### Queue item 3: action participant

**Row:** OR-6503.  
**Deliverable:** `with <person>` and retained participant role.  
**Acceptance:** same grounding/prose, refusal names absent participant, client/trace reads participant field.  
**Dividend:** simpler conversation/social actions and reliable portraits/speakers.

### Queue item 4: phases

**Row:** OR-6501.  
**Deliverable:** one shared lifecycle representation proven on two unlike processes.  
**Acceptance:** branches/reversal explicit, no impossible/no-phase state, same journeys, better inspect output.  
**Dividend:** removes counters/ladders and makes situation progress legible.

### Queue item 5: remeasurement and next call

**Deliverable:** re-run corpus anatomy and Scene raising after items 2–4.  
**Acceptance:** publish actual reductions in latches, condition lines, raw acts, fences, and seams; choose the next lift
from evidence.  
**Likely candidates:** person schedule, price/consumption, or Topic teaching—not a general Scene flow feature.

### Queue item 6: direct silver proof

**Deliverable:** one shared typed constructor used by authored parsing and generation/Scene lowering.  
**Acceptance:** same conformed module/world, better provenance, no generated-text parse on that path.  
**Dividend:** demonstrates the medallion architecture without a wholesale rewrite.

### Queue item 7: language-product completion

**Deliverable:** generated reference, then formatter, then consolidated explain.  
**Acceptance:** freshness, idempotence/semantic preservation, and author-facing traces.  
**Dividend:** Kyr becomes learnable and usable as the small independent product already intended.

## 16. Code evidence dossier

This section grounds the proposed evolution directly in the implementation and tests. “Direct” means the behavior or
shape is present in code. “Corpus” means repository measurement demonstrates repeated author pressure. “Inference” is
a design conclusion drawn from those facts. An absence is stated narrowly: no field or construct is present in the
examined representation, not that no code anywhere could approximate it.

### 16.1 One semantic spine

#### Direct evidence: the spine already exists

The core representations are explicit and small:

- [`module.ts`](../../src/module.ts) defines `Call`, `Value`, `Predicate`, `Change`, `Operator`, `Module`, and
  `Instance`. `Predicate` is a closed union of calls, Booleans, conjunction/disjunction, negation, and comparison;
  `Change` is a closed union over relational and measured writes.
- [`world.ts`](../../src/world.ts) owns immutable world state. `World.apply` forks state, `solve` binds existential
  variables, `test` handles closed and open predicates, `admits` checks changes, and `key` gives order-independent
  state identity. Relations and measures are indexed by name and argument, rather than scanned as one fact list.
- [`transition.ts`](../../src/transition.ts) defines `Transition`, `Step`, `Plan`, `TransitionEvent`, and
  `TransitionTrace`. Its lifecycle is named in code as `ground`, `require`, `resolve`, `plan`, `admit`, `commit`, and
  `emit`. `Transitions.plan` and `commit` separate prospective work from mutation.
- [`semantic-record.ts`](../../src/semantic-record.ts) retains a high-level declaration's kind, identity, source,
  participants, phases, requirements, effects, lowered machinery, and read/write sets.
- [`symbol-table.ts`](../../src/symbol-table.ts) already represents declarations, references, namespaces, origins,
  imports, and binding states.

This is why the report recommends completing rather than replacing the IR. A new generic HIR would initially
duplicate these types and require two authorities for changes and transitions.

#### Direct evidence: phase boundaries are currently implicit

`Module` combines executable declarations with optional `semantic`, `stagings`, `specs`, `openings`, `sites`, charts,
catalog data, and visibility metadata. `ModuleCompiler.instantiate` copies the same structure while settling Deem
values and conditions. There are no distinct `ParsedModule`, `BoundModule`, or `ConformedModule` types.

That supports the narrow proposal for branded phase views: it makes an existing lifecycle explicit without replacing
physical storage.

#### Direct evidence: direct silver values are already contemplated

[`module-source.ts`](../../src/module-source.ts) distinguishes declarations carried as values from the Kyr written
for inspection; its comments explicitly say those values are “never parsed.” `SemanticRecord` likewise lives beside
lowered runtime machinery rather than in saved truth. The codebase therefore already contains the direct-value model
that the proposed typed constructors would generalize.

#### Proving tests

- [`world.test.ts`](../../../../test/world.test.ts) checks immutable forks, exclusive relations, order-independent
  state keys, sequential admissibility, stamps, and demand grounding against exhaustive grounding.
- [`transition-proving.test.ts`](../../../../test/small/transition-proving.test.ts) exercises transition phases and
  refusal.
- [`riddle-lowered.test.ts`](../../../../test/small/riddle-lowered.test.ts) checks a high-level form through semantic
  lowering and transition traces.
- [`compiled-files.test.ts`](../../../../test/small/compiled-files.test.ts) checks compiled semantic metadata.

### 16.2 Stable identity, binding, and provenance first

#### Direct evidence: much of the model is built

`SymbolDeclaration` includes namespace, name, unit, file/span, signature, and origin. `SymbolReference` includes its
sought namespace/role, containing declaration, span, and `bound`/`ambiguous`/`unresolved` result. The table resolves
imports through re-exports and compares declaration identities rather than spellings in the implemented cases.

[`kyr-symbol-table.test.ts`](../../../../test/small/kyr-symbol-table.test.ts) proves:

- binding across modules;
- local declarations shadowing shared ones with a reported collision;
- unresolved references at their identifier;
- exact spans through whole, chunked, and cached parses;
- lexical binding of verb parameters;
- imports, re-exports, incompatible signatures, cycles, and distinct same-spelled kinds;
- installation isolation.

#### Direct evidence: coverage remains incomplete

The symbol table's language set contains computed and engine-owned names; some external names remain status-based.
Several source-location utilities still supplement semantic binding:

- [`diagnostics.ts`](../../src/diagnostics.ts) locates some declarations and collisions by regular expressions over
  source lines.
- [`reference-spans.ts`](../../src/reference-spans.ts) attaches exact spans to selected calls as parser actions run,
  demonstrating that coverage is family-by-family rather than universal.
- `Module.sites` is explicitly absent once modules are joined/installed, while semantic records have their own
  source path.

The open OR-1370/1371 rows accurately describe the remaining gap. This is evidence for finishing one emitted graph,
not evidence that the existing table should be discarded.

#### Direct evidence against a parallel binder

The documented symbol-table prototype reparsed sources and measured roughly four times the parse/lowering cost on its
small sample. The production parser already visits the nodes at the moment exact spans and vocabulary context are
available. Consequently the acceptance requirement “emit during the existing pass” is grounded in both code shape
and measured failure.

#### What this unlocks

The dependency is concrete:

- rename requires every reference identity and span;
- direct silver constructors require the same binder as parsed declarations;
- incremental invalidation requires complete read/reference dependencies;
- phrase ambiguity needs candidate identities and types;
- semantic diff requires stable identity independent of generated spelling.

### 16.3 Semantic compression rather than syntax accumulation

#### Direct evidence: Action lacks concepts that neighboring forms possess

In [`Kyr.ohm`](../../src/Kyr.ohm):

- `Rule` has `RuleOnce` and `RuleTeaches`;
- `Topic` has `with`, `once`, and an answer relationship;
- `Action` has an optional place, but its parts are requirements, outcomes, cost/time, resolution, text, speaker,
  interruption, watchfulness, and perception. It has no `once`, participant clause, or teaching clause.

This syntactic asymmetry corresponds to repeated authored obligations rather than being merely aesthetic.

#### Corpus evidence: action memory

The corpus anatomy finds private once-latches and own-action memory across thousands of units and estimates roughly
9,400 removable clauses. The runtime already creates latch relations for `Rule once` and `Topic once`, and
[`transition.ts`](../../src/transition.ts) has `latched`/`latches` helpers that add and identify `said_`/`answered_`
relations. This establishes both demand and an existing execution mechanism.

The additional requirement is not another Boolean convenience. It is a stable action occurrence record. Current
`TransitionEvent` already records transition ID, binding, changes, and selected means on commit. That is the direct
foundation for `done(action)` and author-facing history.

#### Corpus evidence: participant presence

The corpus anatomy counts 1,185 actions in 69 owners that combine presence of a person with `Speaker`. `Topic`
already encodes its interlocutor in its head. `Operator` currently stores `speaker` but not a typed participant role;
`SemanticRecord.participants` already represents roles for high-level processes. Thus `with <person>` would unify
existing concepts rather than introduce a new subsystem.

#### Corpus and code evidence: phases

The corpus contains flag ladders, numeric phase counters, and hand-stepped `state` relations. Meanwhile:

- `Promise`, `Occasion`, and `Route` emit phase conditions in
  [`semantic-lowering.ts`](../../src/semantic-lowering.ts);
- [`situations.ts`](../../src/situations.ts) emits phases for before/core incidents/turn/done and lints for missing or
  unresolvable parts;
- `Thing` has authored states and changes;
- `Riddle` has a separate lifecycle.

The repeated abstraction is therefore already present in four lowerers, but there is no shared authored phase
protocol. The recommendation to prove both a chain and a branching/reversible process follows from the corpus's
mixture: assuming a linear enum would fail real examples.

#### Direct evidence: economic and teaching obligations are paired manually

World changes include `Give` and `Spend`, and `World.admits` prevents measures going below zero. Mercy's `pay` phrase
manually pairs an affordability predicate with a decrement; `spent` pairs holding with removal. The corpus anatomy
finds hundreds of guarded payments and purse-to-purse transfers. A price form would let the compiler enforce the
existing gold-continuity contract rather than infer it later.

Similarly, Rule and Observation have `teaches`, while Topic teaches through an `Assert knows(...)` effect. The parser
and compiler already validate teaching on the former forms. `Topic teaches` would reuse an existing semantic
contract and eliminate effect scanning.

### 16.4 Scene as a literary front end, not another runtime

#### Direct evidence: Scene is source-shaped

[`Scene.ohm`](../../src/Scene.ohm) recognizes front matter, pages, speech, narration, directions, choices, guards,
links, and fenced Kyr. [`scene-types.ts`](../../src/scene-types.ts) retains a source-faithful `SceneFile`/`ScenePage`/
`Beat` AST before lowering. This is a genuine front end, not a formatting convention over World declarations.

#### Direct evidence: execution remains World Kyr

[`scene-pages.ts`](../../src/scene-pages.ts) emits World declarations as strings:

- choices become `Action` or `Topic`;
- linear talk uses a generated beat measure;
- events become Rules;
- narration becomes Observations;
- endings/chapters become their World forms;
- things and people become World declarations.

[`scene-lowering.ts`](../../src/scene-lowering.ts) retains a line map with `SceneMap.keep`, and reports `Seam` values
for capabilities it cannot faithfully lower. There is no Scene runtime state class. That directly supports keeping
one execution model.

#### Direct evidence: phrase matching is not yet a bound typed front end

[`mercy-phrases.ts`](../../src/mercy-phrases.ts):

- turns phrase readings into regular expressions on every `matches` call;
- returns candidates in library order;
- substitutes hole text into a World body outside strings;
- splits the resulting text into sentences;
- validates a sample expansion by matching a synthetic World module.

[`scene-acts.ts`](../../src/scene-acts.ts) accepts the first candidate whose textual holes can be resolved. It has
special switches for `person`, `place`, `thing`, `integer`, `string`, difficulty, thread, and clue; other types accept
identifier-shaped text.

This is concrete evidence for typed, ambiguity-aware phrase compilation. It is not evidence that phrases are a bad
surface: the whole-adventure port found 80% of acts used them successfully.

#### Direct evidence: raw Kyr is both escape hatch and measurement instrument

`SceneActs` accepts raw World change statements in parentheses; fenced blocks pass through verbatim; unmatched acts
produce error seams rather than becoming flavor. This makes escape use enumerable. The recommendation to promote only
recurring raw forms follows from a mechanism the code already exposes.

#### Evidence against prioritizing an Ink-like flow runtime

Current Scene lowering uses World predicates, action legality, page open/done flags, and semantic pages. The measured
Mild Intention remainder was dominated by conditions, ontology/sets, and raw lifecycle effects. Neither the code nor
the port identifies call stacks, local variables, or concurrent flow threads as the leading limitation. Those remain
useful comparisons, not grounded next tasks.

#### Proving tests

- [`scene-script.test.ts`](../../../../test/small/scene-script.test.ts) checks parsing and lowering forms.
- [`scene-script-plays.test.ts`](../../../../test/small/scene-script-plays.test.ts) plays the owner's example and proves
  material consequences.
- [`scene-diagnostics.test.ts`](../../../../test/small/scene-diagnostics.test.ts) checks errors at script locations.
- [`succession-witnesses.test.ts`](../../../../test/small/succession-witnesses.test.ts) proves a downstream corpus
  consumer reads lowered Scene sources.

### 16.5 Explanation as part of the language

#### Direct evidence: multiple explanation primitives already exist

- `TransitionTrace` records the phases passed, refusal/commit outcome, means, changes, and events.
- [`kyr-rest.ts`](../../src/kyr-rest.ts) records every fired rule, its variable binding, tested grounds, words, and
  changes.
- `KyrTrace` combines the chosen act, report, changed facts, rules fired, and whether the goal was reached.
- `SemanticRecord` connects runtime-supporting rules/actions back to the author's process and phases.
- Keyed reads and rule wakes record which relation keys woke or justified work.
- The host has command receipts and fault-boundary tests outside this package.

This means `explain` need not be invented as a speculative debugger. It should compose existing trace products.

#### Proving tests

- [`kyr-reference.test.ts`](../../../../test/small/kyr-reference.test.ts) asserts the door run's changes and rule
  grounds.
- [`state-changes.test.ts`](../../../../test/small/state-changes.test.ts) proves inspection names the failed condition
  for a refused action.
- [`why.test.ts`](../../../../test/small/why.test.ts), [`dependents.test.ts`](../../../../test/small/dependents.test.ts),
  and [`situations.test.ts`](../../../../test/small/situations.test.ts) exercise fact, dependency, placement, writer,
  and process explanations in the host.
- [`fault-boundary.test.ts`](../../../../test/small/fault-boundary.test.ts) checks that a failed command leaves world,
  history, receipts, and view coherent.

#### Evidence for consolidation

These explanation paths live across package and host utilities, and their records are not one versioned schema.
The recommendation is therefore a consolidated question API over present evidence, not a new speculative execution
engine. Prospective claims must remain bounded because checks, combat, and host capabilities are not all settled by the
reference interpreter.

### 16.6 Kyr as a complete small product

#### Direct evidence: product foundations are present

- [`package.json`](../../package.json) exposes the package entry and only depends on Ohm and Deem.
- [`index.ts`](../../src/index.ts) is the enforced entry point.
- [`kyr-interpreter.ts`](../../src/kyr-interpreter.ts) supplies a host-independent checker/runner.
- [`examples/door.kyr`](../../src/examples/door.kyr), [`cell.kyr`](../../src/examples/cell.kyr), and
  [`lamps.kyr`](../../src/examples/lamps.kyr) are executable teaching programs.
- `packages/kyr-lang/doc/reference/semantics.md` and the tutorial state and test reference behavior.

The language is therefore already a product in embryo, not merely an internal parser.

#### Direct evidence: the API is not yet a curated product surface

`index.ts` wildcard-exports roughly ninety internal modules, including caches, indexes, feature lowerers, and source
utilities. Repository consumers import hundreds of names. This supports API classification and gradual migration; it
does not support an abrupt export reduction.

#### Direct evidence: formatter work is not merely calling `ModuleWriter`

[`module-writer.ts`](../../src/module-writer.ts) serializes semantic module values, while comments and exact source
trivia live on Ohm nodes/source text rather than in `Module`. An idempotent source formatter must define comment and
layout preservation or initially limit itself to canonical/generated sources. This is why the report gives formatter
acceptance rather than declaring the existing writer sufficient.

#### Direct evidence for incremental tooling order

Ohm supports incremental matchers, but the current package APIs call grammar `match` for complete strings and use
parse caches/chunked declarations for repeated batch work. Safe definition/references/rename additionally depend on
the still-incomplete symbol graph. Therefore incremental compiler/LSP work correctly follows binding completion.

### 16.7 Kernel versus prelude

#### Direct evidence: engine vocabulary is centralized but still magical

[`engine-owned.ts`](../../src/engine-owned.ts) hard-codes arrays for clock, records, projected creature state,
ownership/membership, and knowledge, then uses sets to prevent Rules, Actions, or Initially from forging them.
[`computed-relations.ts`](../../src/computed-relations.ts) hard-codes `distinct` and spatial `within`.

This is good centralization and a real trust boundary. It is also direct evidence that parts of the standard world
model are recognized by spelling rather than resolved installed identity. The recommendation to migrate them toward
declared versioned preludes is grounded here.

#### Direct evidence: a small intrinsic reference world is viable

`KyrInterpreter` declares only `at` plus the `place` and `group` kinds intrinsically; everything else comes from the
module. The door and lamps examples run on that basis. This demonstrates that the execution kernel does not need the
full Westernesse vocabulary.

#### Boundary proof already present

[`boundary-allotment.test.ts`](../../../../test/small/boundary-allotment.test.ts) runs a civic/non-Westernesse scenario
through talk, vote, receipts, save, and resume. It is concrete evidence that domain separation is both desired and
testable.

#### Resolution grounded in risk

Engine-owned names should not simply become writable ordinary relations. Their protection is necessary. Migration
means installed declarations with protected capabilities/authority and identity-checked access, proved one family at
a time. The current arrays remain the oracle until the prelude contract enforces the same invariants.

### 16.8 Longer-term epistemic fiction

#### Direct evidence: current knowledge is primarily fact acquisition

The current model contains:

- `Discovery` definitions with `knownBy`, `deniedBy`, sources, and found-by conditions;
- `Observation.teaches` and Rule teaching;
- engine-owned `knows`/`established`;
- `KyrObservations.learned`, which applies learned facts to an actor;
- perception axes such as sense, aspect, capability, difficulty, anchoring, and supersession.

This is a substantial perception/knowledge system.

#### Narrow evidence of absence

The core module types have no first-class proposition object carrying believer, confidence, provenance chain, or
memory revision. Searches for belief/agency vocabulary find authored relations and documentation rather than a shared
kernel representation. `knows(actor, fact)` is the principal durable epistemic write.

That grounds the longer-term question about belief, testimony, suspicion, and memory. It does **not** justify adding a
large epistemic ontology now. The next valid slice would reuse an actual fiction problem—contradictory testimony or a
belief corrected by evidence—and retain acquisition provenance through existing Discovery/Observation paths.

### 16.9 Agency and responsibility

#### Direct evidence: actor binding exists; author identity does not

`Operator` may carry an `actor` and bindings; `Transition` carries parameter bindings; `KyrAct` exposes the grounded
binding. `TransitionEvent` records transition, binding, means, and changes. None of these core types has a distinct
field for the party who selected/authored the act versus the body that performed it.

This makes the proposed `author`/`actor` distinction a genuine semantic gap, especially for compulsion, domination,
confusion, possession, NPC planning, and attribution. It is not the next corpus lift because no census yet establishes
its breadth. The correct next step is a proving case and a transition-field experiment, not grammar proliferation.

### 16.10 Social practices

#### Direct evidence: roles and reusable situations are present

[`stagings.ts`](../../src/stagings.ts) defines a library situation staged at a place with typed role bindings and
given generator values. It retains those roles as semantic participants and delegates installation to the bundle.
[`situations.ts`](../../src/situations.ts) defines incidents, core incidents, a significant turn, completion, semantic
phases, and lints for missing turns/cores or unresolvable incidents.

These are meaningful foundations for role-based social practices.

#### Narrow evidence of the gap

The current `SituationSpec` describes incident resolution and lifecycle, not norms, permissions, sanctions,
expectations, role-specific affordances, or utility/action selection. Staging binds roles but lowers to no runtime
procedure of its own.

This grounds a future direction toward practices without implying Versu should be copied. A valid extension must first
show one recurring social situation where roles and norms eliminate repeated rules across multiple stagings.

### 16.11 Temporal processes

#### Direct evidence: time semantics are distributed

Time appears in several places:

- Action has fixed watches, minutes, measured duration, or an absolute hour/day target;
- Transition carries `Takes` and a `Watching` condition with interruption, watchfulness, and `meanwhile` facts;
- Occasion converts matter durations to watches;
- Route builds time windows from `watch(clock)` predicates;
- `During` conjoins a guard into nested declarations and detects simple contradictions;
- EngineOwned hard-codes watch/hour/day/darkness and related clock readings;
- many authored schedules remain clock-gated rules, according to the corpus anatomy.

This is enough to execute important temporal behavior, but not one author-visible temporal protocol.

#### Resolution

Do not invent a universal temporal algebra immediately. First land shared phases and then prove a person's schedule or
interruptible vigil using existing `Takes`/`Watching` semantics. The result should make interruption, resumption, and
current phase inspectable without introducing a second scheduler.

### 16.12 Authored invariants

#### Direct evidence: compiler and runtime already enforce many invariants

`ModuleCompiler` checks unique names, kinds, signatures, query cycles, parameter binding, action/rule/observation
types, text variables, anchors, teaching, guarded writes, and engine-owned writes. `Spatial.validate` checks topology.
`World.admits` protects nonnegative measures and declared writes. `Situations.lint` checks resolvability. Tests such as
[`kyr-monotone.test.ts`](../../../../test/small/kyr-monotone.test.ts) investigate compositional validity as a property,
not only by examples.

#### Narrow evidence of the gap

Invariants are compiler-owned checks and external tests; Kyr has no general authored declaration such as “always
exactly one phase” or “this quantity is conserved.” The grammar's `Goal` describes a desired terminal condition, not
an invariant over all transitions.

That grounds a future invariant facility, but the first version should not be arbitrary theorem syntax. It should
promote existing trust contracts—exclusive location, payment continuity, mutually exclusive phases, promise closure—
only when the compiler can check or instrument them reliably.

### 16.13 Why the implementation order follows from the evidence

The dependency chain is not preference alone:

```text
complete symbols/spans
  ├── safe refactoring and LSP
  ├── exact dependency invalidation
  ├── typed phrase ambiguity
  └── direct silver construction

corpus lifts (once, with, phases)
  ├── fewer private facts and clauses
  ├── richer semantic records/transitions
  ├── simpler Scene lowering
  └── better explain/projection

remeasure Scene
  └── evidence for the next language form

direct silver slice
  └── proves medallion architecture before broader producer migration
```

Starting with a language server would build navigation on incomplete bindings. Starting with Scene weave would solve
a less-measured problem than raw guards/lifecycle machinery. Starting with a new IR would duplicate landed types.
Starting with a parser replacement would ignore measured product bottlenecks. The proposed order follows directly
from these dependencies.

## Final assessment

Kyr's architecture is less confused than the initial code-only pass suggested. The repository has already made most
of the important direction calls: one relational engine, base-first language layers, semantic tracing, transition
authority, medallion compilation, a prose-first Scene surface, explicit seams, a reference interpreter, and package
separation by enforced boundaries.

The danger now is not lack of vision. It is leaving several of those ideas half-real while adding more surface.

The specific path forward is therefore conservative and ambitious at once:

- finish identity and provenance;
- compress the corpus's real repeated machines;
- make Scene simpler by improving shared semantics;
- move one producer at a time from generated text to typed silver;
- complete the small language product's reference, formatter, and explain path;
- build editor services only when their semantic foundation is sound;
- keep every increment tied to a real adventure and the player's experience of a responsive world.

If followed, this path does not merely make Kyr cleaner. It makes the next consequential situation cheaper to write,
safer to change, easier to inspect, and more likely to repay the player's attention. That is the right maturity test
for this language.
