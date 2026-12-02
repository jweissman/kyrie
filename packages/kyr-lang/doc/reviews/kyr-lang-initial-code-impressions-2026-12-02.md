# Kyr language: initial impressions from the code

> **Historical first pass.** This code-only report is consolidated, corrected against the project documentation, and
> superseded as an assessment by [Kyr: consolidated language audit and path forward](kyr-lang-consolidated-audit-and-resolutions-2026-12-02.md).

**Date:** 2 December 2026  
**Scope:** first-pass code reading only

## Method and limits

This is an intentionally preliminary report. I read the implementation in `packages/kyr-lang/src`, several small
Kyr and Scene fixtures, and a few tests that directly exercise the language. I did not read the project's design,
architecture, status, or authoring documents. Comments embedded in the source inevitably reveal some design intent,
but the conclusions below are based on what the code does and how it is shaped, not on the project's written account
of itself.

The package contains about 14,100 lines across 135 TypeScript and Ohm source files. Its public entry point re-exports
91 modules and exposes roughly 326 exported declarations. The principal World Kyr grammar alone has more than forty
top-level declaration forms. Those counts are only orientation; they do not by themselves establish quality or
complexity.

As a small executable probe, I ran the world-state/planning and Mercy macro tests. Thirteen tests passed. Two other
selected suites could not initialize because this checkout makes the repository-level parse-cache directory
read-only. I therefore make no claim here about the complete test suite.

## My present model of the language

At its center, Kyr is a typed relational state-transition language:

- A module declares kinds, entities, relations, measures, derived queries, initial facts, actions, autonomous rules,
  and a goal.
- A world is a set of relational facts plus numeric measures.
- Predicates combine calls, comparisons, Boolean operators, and existential variables.
- Changes assert or retract facts, or set/increase/decrease measures. Guarded changes inspect the pre-transition
  world, so a list of effects behaves as one logical moment rather than an accidental imperative sequence.
- Actions are grounded over typed entities, checked for their requirements and admissibility, then planned and
  committed through an explicit transition lifecycle.
- Rules take the resulting world toward rest. The language also provides a small reference interpreter that makes a
  useful executable account of the host-independent semantics.

That core is surrounded by several authoring layers:

- **Effect Kyr** describes ability-sized effects in short imperative sentences.
- **World Kyr** includes both the relational core and a large vocabulary of game/narrative declarations: places,
  passages, people, observations, topics, routes, occasions, promises, riddles, situations, and more.
- **Mercy** currently contains command syntax and metalinguistic facilities such as macros, phrases, ontologies, and
  perks.
- **Scene** is screenplay-like source that lowers author-friendly lines and embedded Kyr into World Kyr.
- High-level World declarations lower to ordinary entities, rules, pursuits, objectives, and actions while retaining
  semantic records that connect the generated machinery back to the author's concept.

There are therefore two equally valid descriptions of Kyr. It is a small logic/state language, and it is a large
domain-specific authoring system for a role-playing world. Much of the code's interest—and most of its risk—lies in
how those two identities meet.

## What makes sense to me

### 1. The semantic kernel is unusually concrete

The best part of the design is the path from `Predicate` and `Change`, through `World`, to `Transition`. These are
plain data structures rather than opaque interpreter objects. The world can solve a predicate, test a closed one,
decide whether a batch of changes is admissible, apply it immutably, and describe what changed. The transition code
then names its phases—ground, require, resolve, plan, admit, commit, emit—instead of burying the lifecycle in a host
game loop.

That gives the system several strong properties visible directly in code:

- facts and measures have a single representation;
- exclusive relations make functional facts such as location explicit;
- snapshots cannot mutate their parent world;
- world keys are independent of fact insertion order;
- queries and open predicates share the same solver;
- guarded effects have deliberate snapshot semantics;
- the reference interpreter provides an independent, small execution path.

This feels like a sound foundation for simulation, planning, replay, and explanation.

### 2. Determinism and persistence are designed in, not added afterward

`World` uses copy-on-write maps, per-relation stamps, cached views, and order-independent hashes. Random readings are
derived from stable semantic keys rather than consumed from one mutable random stream. The compiler settles Deem
expressions into a new module at instantiation rather than mutating the definition. These choices support cheap world
forks and reproducible alternatives, which are exactly what a planner or narrative simulator needs.

This is also one of the clearest signs that the implementation has been exercised at meaningful scale. The caches
and indexes generally sit behind semantic APIs rather than leaking into authored code.

### 3. Lowering is treated as an accountable operation

High-level forms are not merely expanded and forgotten. `SemanticRecord` retains their kind, source span,
participants, phases, requirements, effects, generated declarations, and the facts they serve. Scene lowering retains
a source map. Macro expansion records its origin. This is the right instinct: once an author writes `Promise` or
`Route`, tools should not have to reverse-engineer generated rule names to explain it.

The approach is not yet visibly uniform across every feature, but its existence changes the character of the system.
The surface language can grow without necessarily making diagnostics and tooling blind.

### 4. Composition is being taken seriously

The code distinguishes parsing, vocabulary context, symbol binding, validation, joining, and instantiation. The symbol
table models namespaces, lexical bindings, imports, re-exports, ambiguity, and origin. The tests probe subtle
properties such as whether a declaration valid in one module remains valid when composed with a non-colliding module.
That is deeper than checking a collection of happy-path examples.

I also like that the parser takes an explicit `VocabularyContext`, and that most process/file-system concerns are
outside the package boundary. This makes the language substantially more testable and reusable.

### 5. Author experience has received real engineering effort

The fast grammar is checked against the readable grammar; recipes avoid recompiling Ohm grammars at startup; parse
results are cached; positions survive whole, chunked, and cached parses; diagnostics attempt to relocate lowered
errors to Scene source and turn generic parser expectations into advice about the declaration being written.

These are not glamorous features, but they determine whether a language is tolerable to use. The implementation
shows repeated attention to them.

## What does not yet make sense to me

### 1. The language boundary is hard to state

The inheritance chain suggests a clean progression—core, effect, world, quick—but Mercy inherits all of World Kyr
while also acting as a command language, macro language, ontology experiment, phrase language, and perk language.
Scene is a separate grammar that embeds World Kyr and lowers through Mercy phrases. Meanwhile World Kyr itself
contains adventure specs and many narrative constructs alongside the relational kernel.

I cannot yet give a simple rule for why a concept belongs in World Kyr, Mercy, Scene, or host TypeScript. For example,
an action and a transition are central language concepts, but the richer effect model in `parse.ts` is a separate AST
whose forms are not the same as World `Change`; Mercy perks have yet another effect vocabulary; Scene acts lower via
phrases. These may be appropriate domain boundaries, but the code alone does not make the partition inevitable.

My preliminary concern is not that there are several syntaxes. It is that they appear to overlap semantically while
using different representations and validation paths.

### 2. The surface area may be outrunning the conceptual core

World Kyr's declaration list is very large. Some forms are plainly primitives (`Relation`, `Query`, `Action`); others
look like libraries or elaborations (`Promise`, `Occasion`, `Route`, `Riddle`, `Situation`); still others are highly
specific authoring records (`Person` parts, shops, observations, adventure specs). All enter through one grammar and
one broad `Module` shape.

The resulting implementation is admirably split into small files, but that can hide rather than remove complexity.
`module.ts` remains the gravitational center (imported by 86 source modules), `ModuleParser` is a large dispatch hub,
and `ModuleCompiler` validates both the kernel and many domain-specific contracts. A new declaration can require
coordinated changes to grammar, parsing actions, module types, lowering, source positions, symbol references,
validation, writing, and coverage.

The question for a later audit is whether the high-level declarations form a disciplined elaboration layer or a
growing collection of special cases attached to the compiler.

### 3. `Module` is both source IR and executable IR

One `Module` object carries executable entities, signatures, queries, actions, and initial state, but also source
sites, semantic records, staged situations, adventure specs, openings, charts, catalog fragments, visibility
conditions, and partially optional feature collections. It is copied and extended at several phases.

This is convenient, and structural sharing makes it efficient, but phase validity is mostly conventional. Types do
not make it obvious whether a given module is merely parsed, macro-expanded, lowered, joined, validated, instantiated,
or executable. Optional fields and out-of-band context bear much of that distinction.

This may be a productive simplicity, but I would investigate bugs caused by passing a module to a later phase too
early, and measure how often code must defensively default optional collections or preserve metadata during copies.

### 4. Static meaning and runtime meaning are not fully unified

There are several related but distinct accounts of names and types:

- the compiler's entity/signature lookup;
- `VocabularyContext`;
- the installation `SymbolTable`;
- engine-owned and computed relations;
- Mercy macro hole types;
- Scene-generated names;
- Effect Kyr targets and host-supplied capabilities.

The symbol-table implementation looks capable, yet `ModuleCompiler` still performs its own resolution and type
checking against the assembled module. Diagnostics sometimes recover locations by regular-expression searches over
source text. This suggests the semantic front end is not yet one pipeline with one canonical bound tree.

I would expect edge cases where the editor/tooling account, compiler account, and runtime account disagree. The
composition tests already reveal at least one context in which validity is not monotone because an added entity can
shadow a parameter. That test is a strength, but the behavior is also evidence of the underlying tension.

### 5. The public package surface is too broad to communicate a stable abstraction

The package entry point exports almost every internal module. This creates a useful migration seam, but it makes it
difficult to tell which concepts are intended as durable language API and which are implementation helpers. A host
can depend directly on parsing caches, lowering details, indexes, and specialized feature utilities.

For an early system this can be reasonable. For a package boundary, however, 91 wildcard exports and hundreds of
public declarations mean refactoring costs will be set by accidental consumers. A later audit should classify actual
imports from outside the package before recommending any narrowing.

### 6. Some performance optimizations increase semantic duplication

`KyrQuick` duplicates selected grammar productions for speed; grammar recipes duplicate generated representations;
cached parsing has whole and chunked routes; checked actions cache validation answers; the world maintains multiple
indexes and hashes. The code generally pairs these with equivalence tests or careful invalidation, which is good.

Still, every optimized twin is another account that must remain identical. I would want property-based or corpus-wide
equivalence evidence for:

- Kyr versus KyrQuick acceptance and produced ASTs;
- whole, chunked, cold, and cached parses, including spans;
- transition/operator round trips;
- indexed versus exhaustive query solving;
- incremental validation versus validation from scratch;
- forked worlds versus worlds reconstructed from snapshots.

Some of these tests already exist. The next phase should inventory their coverage rather than assume it.

## Preliminary intuitions

These are hypotheses, not findings:

1. **The relational world is the true language kernel.** `Predicate`, `Value`, `Change`, `World`, and `Transition`
   appear more stable and general than any particular authoring form.
2. **The project is converging on elaboration rather than interpretation.** Promises, routes, scenes, macros, and
   phrases become a smaller executable vocabulary, with semantic records preserving their identity. That seems the
   most promising architectural direction visible in the code.
3. **The largest risk is semantic plurality, not parser complexity.** Ohm handles the syntax adequately. The harder
   problem is that actions, abilities, perks, phrases, changes, transitions, and host capabilities are several
   neighboring notions of “what happens.”
4. **The implementation has grown through real failures.** Numerous narrow helpers, caches, source maps, and
   validation rules look like responses to observed cases rather than speculative framework-building. That gives the
   code practical depth, but also leaves local solutions whose common abstraction may not yet be visible.
5. **A smaller user-facing language may be hiding inside a large internal one.** The Scene fixture is much easier to
   read than equivalent raw rules, while raw Kyr examples explain the semantics very well. It may be useful to think
   of raw World Kyr increasingly as a precise intermediate/advanced language and Scene plus well-chosen declarations
   as the ordinary authoring surface. This needs author/corpus evidence before becoming a recommendation.

## Investigations I would do next

In roughly this order:

1. **Trace three features end to end.** Choose one primitive action, one high-level declaration such as `Promise`,
   and one Scene choice. Follow source text through parse nodes, symbols, lowering, validation, execution, trace, and
   diagnostics. Record every representation and lost/preserved source fact.
2. **Map the semantic representations.** Make a table of `Change`, `Effect`, `PerkEffect`, Mercy phrase statements,
   `Step`, `Transition`, `Operator`, and `Capability`, including which conversions are total, partial, or duplicated.
3. **Measure external coupling.** Search the rest of the repository for imports from `kyr-lang` and group the 326-ish
   exports into kernel API, authoring API, tooling API, and accidental internals.
4. **Audit phase invariants of `Module`.** Identify which fields exist after each phase and which functions mutate,
   copy, or preserve them. Look specifically for metadata lost during spreads and joins.
5. **Exercise diagnostics adversarially.** Introduce syntax, binding, type, expansion, and lowering errors in raw Kyr,
   macro uses, and Scene. Check whether each points to the authored token and uses the same resolution rules as the
   compiler.
6. **Inventory equivalence tests for optimized twins.** Establish what is already proved for quick parsing, parse
   caching, incremental checking, world forks, and indexed reads, then add only the missing properties.
7. **Study the corpus without reading design documents.** Count which grammar forms are actually used, co-occur,
   or have only one specialized use. This would distinguish essential breadth from historical surface area.
8. **Then compare with the written intent.** Only after the code-first model is explicit should a later phase read
   the architecture and doctrine, noting where the implementation confirms, exceeds, or contradicts them.

## Provisional assessment

Kyr's core is more convincing than the phrase “little language” initially suggests. It has a well-chosen relational
model, explicit transitions, immutable and efficiently forked worlds, deterministic evaluation, serious composition
machinery, and an unusual commitment to retaining semantic provenance after lowering. It looks capable of supporting
both execution and explanation.

The uncertainty is whether the surrounding authoring system still has one language architecture. Its many forms are
individually intelligible, but their placement across World Kyr, Effect Kyr, Mercy, Scene, and host capabilities is
not yet self-evident from code. The next audit phase should therefore resist both easy conclusions: neither reduce the
system to its elegant kernel nor dismiss its broad surface as mere accumulation. The important work is to establish
whether all of that surface elaborates into one semantic model, and where it presently does not.
