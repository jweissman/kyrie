# Kyr language research cycle

> **Historical research pass.** This report is consolidated, reconciled with the project's existing decisions, and
> superseded as a path forward by [Kyr: consolidated language audit and path forward](kyr-lang-consolidated-audit-and-resolutions-2026-12-02.md).

**Date:** 2 December 2026  
**Scope:** implementation, tests, corpus samples, and comparative language research

## Executive view

Kyr has a mature *semantic nucleus* and an immature-to-adolescent *language system* around it.

The nucleus—typed relations, measures, predicates, changes, immutable worlds, queries, transitions, deterministic
draws, and semantic traces—is unusually good. It is clearer and more principled than the runtime core of many
interactive-fiction tools. It is already capable of supporting large worlds in ways that flow-first languages such as
Ink, Yarn, and Twine are not designed to do.

The language system is less settled. World Kyr, Effect Kyr, Mercy, Scene, perks, macros, phrases, host capabilities,
and generated modules overlap without yet sharing one bound, typed intermediate representation. Several layers
interoperate by printing source and parsing it again. The package exposes almost everything. Source modules, imports,
versions, compiler phases, editor services, and artifact formats are not yet one obvious language platform.

My main recommendation is therefore not “make one syntax.” It is:

> Make every syntax elaborate into one typed, source-mapped semantic IR, and make that IR the stable language.

Raw World Kyr can remain the precise systems language. Scene can become the literary surface. Effect Kyr can remain a
compact effect notation. Mercy can supply patterns and vocabularies. Their interoperability should come from common
meaning, identity, types, and provenance—not inheritance between grammars or source-to-source string substitution.

## 1. Why does `KyrQuick` exist?

### What it is

`KyrQuick` inherits World Kyr and overrides five things:

1. `string`, using broad character ranges rather than repeated negative lookahead;
2. `comment`, likewise;
3. `identPart`, trying common ASCII ranges before Ohm's general Unicode `letter` rule;
4. `ident`, inlining that optimized identifier shape;
5. `Declaration`, ordering alternatives by observed frequency.

The normal parser uses `Grammars.quick`. If it fails, `Grammars.why` reparses with the readable World Kyr grammar to
produce the diagnostic. The equivalence test compares success/failure and concrete parse-tree shapes across shared
rules and adversarial Unicode/string cases. A historical whole-corpus check covered 1,178 texts and 19 MB. The cold
start test says the quick grammar removed roughly 2.5 seconds from parsing a generated country.

The underlying cause is ordinary PEG/packrat cost. A rule such as `~("\"" | "\n" | "\r") any` performs lookahead and
rule applications per character. Identifiers repeatedly invoke a general Unicode category rule. A declaration choice
tries alternatives in order. Packrat parsing prevents exponential rework, but it does not make each attempted rule
free. Ohm's own account of packrat parsing describes memoized rule applications as the route to linearity, not to a
small constant factor ([Ohm's incremental packrat paper](https://ohmjs.org/pubs/sle2017/incremental-packrat-parsing.pdf)).

### Why can't Kyr simply be quick?

It mostly can.

There is no semantic reason for the slow lexical definitions to remain the canonical grammar. The quick forms still
fall back to `letter`, retain Unicode behavior, and are already tested as equivalent. Reordering declaration choices
also changes no accepted program because declarations have distinct leading keywords.

The real reason for two grammars is that the slower one is serving as an executable specification and diagnostic
oracle. It is easier to read, easier to trust, and less likely to contain a subtle range error. That is useful, but it
is an expensive way to retain a specification.

I see four possible futures, in descending order of preference:

1. **One canonical optimized grammar, with generated lexical rules.** Express excluded character sets and keyword
   dispatch declaratively in a small generator; generate the fast Ohm productions and tests. The source of truth is
   readable data, while the only runtime grammar is quick.
2. **One canonical optimized grammar, with a reference recognizer only in tests.** Move the readable lexical grammar
   into test support as an oracle. Runtime errors come from the actual grammar, improved with named expectations and
   targeted hints.
3. **A real tokenization layer.** Lex strings, comments, identifiers, keywords, numbers, and punctuation once, then
   parse declarations. This is the conventional solution if batch parsing remains materially expensive. It is a
   larger change because Ohm currently provides source intervals and lexical/syntactic composition conveniently.
4. **Keep the pair, but generate `KyrQuick`.** This is the least disruptive. It removes hand-maintained equivalence
   risk while preserving the current diagnostic oracle.

Simply deleting the readable grammar would be premature until malformed-input diagnostics are measured. But
`KyrQuick` should be understood as compiler engineering, not as a language layer. It should disappear from the
language's conceptual model and ideally from hand-authored source.

### A related missed opportunity: incremental parsing

Ohm already supports incremental `Matcher` objects and memoized semantic attributes; small edits can reuse unaffected
parse results ([Ohm incremental semantics](https://ohmjs.org/docs/incremental-semantics)). Kyr's current cache and
declaration-chunking optimize repeated batch parses, but they are not yet an editor-grade incremental front end.

For authoring, the important target is not only “parse a country faster.” It is “change one line and receive syntax,
binding, type, lowering, and reachability feedback within an interaction frame.” Kyr can probably get much of that
without changing parser technology. Tree-sitter would become interesting only if robust error recovery and parsing on
every keystroke remain unsatisfactory; those are its explicit design goals
([Tree-sitter introduction](https://tree-sitter.github.io/tree-sitter/)). Maintaining a second grammar solely for
editors would repeat the present twin problem, so Ohm's incremental path should be tried first.

## 2. How the fragments interoperate now

The current flow is approximately:

```text
World Kyr text ───────> Ohm CST ───────> Module objects ───────> World / Transition
       ▲                                      ▲
       │ generated text                       │ host conversion
Scene AST ──> World Kyr text        Effect AST / perks / capabilities
    ▲                  ▲
    │                  │ string substitution
Scene text       Mercy phrase or macro body
```

This succeeds because World Kyr is both a language and a serialization format for its own intermediate form. It also
creates several costs:

- generated identifiers are conventions rather than first-class identities;
- a lowerer must quote and print syntactically valid World Kyr;
- typed values become strings and are re-resolved later;
- diagnostics need line maps and regex relocation to recover the original source;
- each fragment may invent another notion of an effect;
- compiler phases are encoded by which optional fields happen to exist on `Module`;
- transformations tend to copy a large structural object and must remember every metadata field.

The source maps and semantic records are good repairs. They should become the foundation rather than remain repairs.

## 3. A more effective common architecture

### 3.1 Use three explicit representations

I would introduce three compiler representations and name the boundaries:

1. **Surface trees (CST/AST):** faithful to World, Effect, Mercy, or Scene syntax. They retain comments, source spans,
   original wording, and recoverable errors.
2. **Bound high-level IR (HIR):** every declaration and reference has a stable symbol identity; types are resolved;
   syntactic sugar remains recognizable; `Promise`, `Route`, Scene page, phrase invocation, and ability effect are
   first-class nodes. No generated source text is required.
3. **Executable semantic IR (SIR):** relations, queries, transitions, observations, temporal/event rules, text
   emissions, and provenance. This is small, host-independent, serializable, and versioned. `World` executes it.

The existing `SemanticRecord` is close to part of HIR, and `Transition` plus `Predicate`/`Change` are close to SIR.
The missing work is to make those paths universal and typed.

### 3.2 Give every node identity and provenance

Every source or generated declaration should carry:

- a semantic ID independent of its display name;
- its source unit and span;
- its originating construct and expansion stack;
- its declared type and namespace;
- its generated children;
- its reads, writes, and emitted text channels.

Then a Scene choice can compile directly to a `Topic`-like HIR node, which lowers to a transition, without printing a
`Topic` declaration. A diagnostic can walk provenance back to the choice label. A rename can update references rather
than guess with regular expressions. A trace can say “this transition came from the second choice in this scene,
through phrase `pay`,” not merely name a generated rule.

### 3.3 Define one effect algebra

Today the neighborhood includes:

- World `Change` and guarded `Consequence`;
- transition `Step` and capability events;
- Effect Kyr's `Effect` union;
- Mercy phrase bodies containing World statements;
- Mercy perk effects;
- host-side capabilities.

They need not collapse to one flat union, but their relationship should be algebraic and explicit. A useful shape is:

```text
Effect
  = world write
  | resource transaction
  | check with outcomes
  | temporal effect
  | perception/text emission
  | domain capability invocation
  | sequence / conditional / choice
```

World writes are the kernel. A perk can grant or modify capabilities. Effect Kyr can invoke capabilities and produce
world effects. A Mercy phrase expands into typed effects. A transition carries effects. Each lowering should either
be total or return a typed “requires host capability X” result. `Transitions.operator` currently has a partial inverse
and throws when a transition has a richer shape; that is precisely the kind of boundary the IR should make explicit.

### 3.4 Prefer preludes over magic intrinsics

Relations such as location, ownership, knowledge, time, company membership, and perception feel universal in this
product, but hard-coding all of them into the language would make the kernel less reusable and harder to evolve.

The language should have a very small intrinsic set:

- stable identity and typed terms;
- relations, measures, queries, and variables;
- atomic state changes and transition choice/sequence;
- deterministic keyed choice;
- time/event ordering primitives if they cannot be expressed safely as ordinary relations;
- source provenance and observation/emission channels.

The game should ship versioned standard preludes for spatial, social, temporal, economic, and narrative vocabulary.
`at` may be intrinsic to the reference interpreter while still being a declared prelude relation for full worlds.
“Engine-owned” should mean “owned by a standard module with a protected contract,” not “a string the compiler happens
to recognize,” wherever that is feasible.

## 4. How Scene could become more expressive

### What Scene already does well

Scene's best decision is that prose looks like prose. It recognizes speech, narration, stage directions, choices,
links, cast, pages, and small parenthetical acts. It can embed raw World Kyr, and its line map relocates errors. It is
far closer to how fiction is drafted than raw relational declarations are.

The available corpus is still small: seven `.scene` files, about 729 lines, and 94 pages (32 events, 18 situations,
10 scenes, 9 people, 6 things, 5 endings, and 4 chapters). The shared phrase library has 18 definitions. Roughly 31
of 552 parenthetical acts use raw World statements. These figures are not quality measures, but they show that Scene
is early enough to reshape without a huge migration burden.

### Expressive gaps visible from code and corpus

#### 1. Choices are structural, but flow is shallow

Scene has links and guarded choices, yet lacks a general, readable model for branching and rejoining within a page.
Ink's core strength is “weave”: branches can gather without every branch becoming a named global destination; knots,
stitches, tunnels, functions, and threads provide graduated flow structure
([Ink writing guide](https://github.com/inkle/ink/blob/master/Documentation/WritingWithInk.md)). Scene should borrow
the lesson, not necessarily the punctuation.

Useful additions:

- indented choice bodies;
- a local gather/rejoin marker;
- local labels scoped to a page;
- reusable page fragments with typed parameters;
- explicit fallthrough, return, and terminal outcomes;
- choice policies: once, sticky, fallback, shuffle, cooldown, repeat with alternate wording;
- visit/read counts exposed as ordinary predicates, not hidden runtime state.

#### 2. Conditional prose is less expressive than conditional action

Guards exist on choices/narration, but the language needs concise inline alternatives and variation:

- conditional clauses inside a spoken line;
- first-time / again / nth-time variants;
- cycling and shuffled variants;
- agreement, pronoun, number, tense, and perspective transformations;
- substitutions that are typed entities or values rather than textual placeholders;
- author-controlled salience when several eligible lines compete.

Ink demonstrates how much variation can fit into readable prose, while Inform demonstrates a richer text substitution
and response system. Kyr need not reproduce either wholesale, but large-scale fiction cannot require a new rule for
every small textual variation.

#### 3. Parenthetical acts are a weakly typed mini-language

Mercy phrases currently match regex-like readings, select the first match whose holes can be resolved, substitute
strings into a body, split sentences, and ask World Kyr to validate the result. This is charming for a small
vocabulary, but it will become fragile as vocabularies overlap.

Needed evolution:

- parse phrase readings into patterns once;
- rank ambiguity explicitly and diagnose all viable candidates;
- bind holes to symbol IDs, not strings;
- type-check bodies as HIR at definition time;
- support namespaced phrase libraries and imports;
- allow phrase composition rather than only statement templates;
- provide hover/completion showing available acts in the current context;
- offer a safe typed escape expression instead of raw World source in parentheses.

The raw escape hatch should remain. Escape hatches reveal missing abstractions. The tooling should count and classify
them so recurring raw forms can graduate into vocabulary.

#### 4. Dramatic structure is not first-class enough

Scene pages lower to rules, topics, measures, and flags, but large fiction needs author-visible concepts such as:

- scene entry, suspension, resumption, completion, abortion, and supersession;
- beats with prerequisites, deadlines, and dramatic purpose;
- obligations/promises established or discharged by a beat;
- cast roles rather than only named cast members;
- blocking and staging: who is present, enters, exits, sees, hears, or addresses whom;
- concurrent scenes and interruptions;
- ownership of narrative focus when several situations are active;
- pacing budgets and escalation/de-escalation;
- alternative realizations of the same semantic beat;
- continuity constraints across realizations.

Versu's “social practices” are relevant: recurring social situations are reactive joint plans that offer affordances
without directly controlling autonomous agents
([Versu paper](https://ieeexplore.ieee.org/document/6648395/)). Kyr's `Situation`, `Stage`, pursuits, and transitions
already point in this direction. Scene should be able to author against roles and practice phases without spelling
their generated facts.

#### 5. Scene needs a queryable view of the world while authoring

A writer should be able to ask, at a cursor position:

- Who can be present here?
- What facts are definitely, possibly, or never true?
- What can open this choice?
- Which earlier beats establish that condition?
- Can this page be reached? Can it be repeated?
- What state changes here but is never observed later?
- Which choice labels collide or become indistinguishable?
- What does this character know, believe, remember, or falsely believe?
- What prose can be emitted in this state, and why?

Those are compiler queries, not separate documentation features. They require the bound HIR and provenance proposed
above.

## 5. Can the elements be combined more effectively?

Yes, but combining grammars is less important than combining semantics.

I would aim for this arrangement:

```text
                         ┌──────── World Kyr surface ────────┐
Scene surface ───────────┤                                   ├──> bound HIR
Effect surface ──────────┤   shared names, types, provenance ├──> semantic IR
Mercy vocabulary ────────┤                                   ├──> World + transitions
Generated/data adapters ─└───────────────────────────────────┘
```

Specific consolidations:

- `KyrCore` should define lexical and term syntax used by fragments, but grammar inheritance should not imply that a
  Mercy document accepts every World declaration.
- Mercy should be a family of declared vocabularies—commands, phrase patterns, macro declarations, perks—not one
  grammar that inherits all of World Kyr.
- Scene should embed *typed expression islands* (predicate, effect, reference), not arbitrary World-source islands by
  default. Fenced World modules remain the advanced escape hatch.
- Effect Kyr and Mercy effects should lower through the same effect compiler.
- High-level World forms and Scene pages should both enter HIR directly and both produce semantic records
  automatically.
- `ModuleWriter` should be a formatter/serializer for inspection and artifacts, not a mandatory compiler stage.

This preserves different authoring registers. A fiction language benefits from more than one register: prose-first,
systems-first, and data-generated sources have genuinely different needs. The mistake would be giving each register
its own ontology of actions and state.

## 6. Packaging and tooling baseline

### Baseline language packaging

For a language managing a large fiction corpus, I would consider these table stakes:

1. **A source-unit model:** package/module name, version, dependencies, exports, imports, and visibility.
2. **Namespaced symbols:** stable IDs separate from local spelling; explicit aliases; no reliance on global naming
   convention for generated declarations.
3. **A versioned compiled artifact:** HIR/SIR schema version, compiler version, source hashes, dependency hashes, and
   provenance. Loading a world should not require reparsing every unchanged dependency.
4. **Separate interfaces:** a module can publish types, relations, queries, transitions, phrases, and narrative roles
   without publishing implementation declarations.
5. **Reproducible builds:** keyed randomness and immutable captures are already strong; package resolution and
   compiler artifacts should complete that story.
6. **Migration policy:** source-language versions, artifact migrations, and explicit save/world-state compatibility
   decisions.
7. **Standard libraries/preludes:** versioned spatial, temporal, character, conversation, economy, and conflict
   contracts rather than ambient engine strings.

Kyr has pieces of imports, symbol installations, vocabulary contexts, cached parses, and compiled modules, but they do
not yet read as one package system from the language user's point of view.

### Baseline tooling

- formatter for World, Effect, Mercy, and Scene;
- language server: diagnostics, completion, hover, definition, references, rename, symbols, semantic tokens, and code
  actions—the Language Server Protocol exists precisely so this work serves multiple editors
  ([LSP overview](https://microsoft.github.io/language-server-protocol/));
- incremental parse, bind, type-check, lower, and reachability analysis;
- dependency graph and affected-build calculation;
- compiler `explain`: why a predicate holds, why an action is offered/refused, why text was selected;
- semantic diff: changes to declarations, effects, reachability, and save shape, not just text;
- dead/unreachable content and unwitnessed-state analysis;
- trace viewer joining source, HIR, generated transitions, and runtime events;
- refactoring support for rename, extract phrase, extract query, promote raw Scene act, and move declaration;
- corpus index/search by symbol, read/write relation, character, place, role, and dramatic phase;
- property/scenario test runner with shrinking and deterministic replay;
- debugger with breakpoints on facts, transitions, semantic phases, and emitted prose;
- localization extraction with stable text IDs, context, variables, and reintegration checks;
- coverage by semantic construct and reachable realization, not merely executed lines.

### What should be intrinsic to tooling, not to the runtime language

Source spans, diagnostic codes, symbol identities, expansion provenance, dependency edges, read/write sets, semantic
records, and text identities should be emitted by every compiler path automatically. Authors should not opt into them
and feature implementations should not remember to add them manually. They are compiler invariants.

## 7. Maturity for large-scale fiction and world management

### Strong already

- relational modeling and existential queries;
- immutable, forkable world state;
- deterministic identity-keyed variation;
- atomic and guarded changes;
- explicit action/transition lifecycle;
- semantic tracing for several high-level forms;
- typed validation and nontrivial symbol work;
- performance awareness and indexed reads;
- host-independent reference semantics;
- source-oriented diagnostics and tests of compositional properties.

These are stronger foundations for a persistent simulated world than Ink, Twine, ChoiceScript, or Yarn provide out of
the box. Those systems primarily organize authored flow. Kyr organizes state and possible action.

### Not mature enough yet

I would not yet call the language mature for a large multi-writer fiction production. The runtime may handle a large
world, but production maturity also means that writers can change, navigate, refactor, review, localize, merge, and
debug a large corpus without understanding compiler internals.

The chief deficits are:

- no single canonical typed IR across fragments;
- too much source-to-source lowering;
- broad and unstable package API;
- unclear package/module surface for authors;
- incomplete editor/refactoring story;
- limited Scene flow and prose variation;
- no evident first-class localization model;
- weakly typed phrase matching and ambiguity handling;
- phase validity of `Module` encoded by convention;
- no obvious semantic compatibility/versioning contract;
- limited static analyses of reachability, causality, continuity, and dead state;
- a small Scene corpus, so its ergonomics are not yet proven at scale.

My maturity estimate by layer:

| Layer | Assessment |
|---|---|
| World-state kernel | mature design, still deserving formal/property verification |
| Transition semantics | strong and approaching a stable IR |
| World Kyr systems syntax | capable but over-broad |
| High-level lowering | promising, unevenly unified |
| Effect/Mercy interoperability | experimental |
| Scene authoring | early but directionally strong |
| Package/module system | internal machinery exists; author-facing model immature |
| Editor and production tooling | below large-team baseline |
| Large-scale fiction proof | not yet demonstrated by the available Scene corpus |

## 8. What seems missing semantically

Beyond tooling, several language concepts deserve investigation.

### Knowledge is not enough; perspective needs a model

Large fiction distinguishes truth, perception, belief, hearsay, memory, deception, uncertainty, and common knowledge.
Kyr has knowledge and observational machinery, but the long-term model should answer:

- Can two characters hold contradictory beliefs?
- Can a character remember a superseded belief and explain why it changed?
- Is a fact known directly, inferred, told by someone, or merely suspected?
- Can narration be focalized through a character without turning their belief into world truth?

### Time needs intervals and obligations, not only a clock

Stories need “while,” “until,” “before,” “overdue,” “for three days unless,” concurrent activities, interruption,
resumption, and causal ordering. Some exist in individual forms, but a unified temporal semantics is not yet obvious.

### Intent and causality should be first-class

World changes say what happened. Fiction also needs who intended it, what they believed it would do, what goal it
served, what prevented it, and who attributes responsibility. `Pursuit`, objectives, promises, and semantic records
are beginnings. A causal graph should be a runtime product, not reconstructed from prose.

### Social practices need roles, norms, and sanctions

Versu demonstrates the value of reusable social situations with roles and affordances. Kyr's situations/stagings can
grow toward role constraints, norms, permissions, expectations, face, obligation, and repair—not only affinity
measures and available actions.

### Content realization needs an explicit selection semantics

When several lines, observations, events, or variants could be told, what chooses among them? Priority alone is often
not enough. Large corpora need salience, novelty, recency, thematic fit, repetition control, pacing, and diversity,
all deterministic and inspectable.

### Invariants should be authored and checked

Ceptre's use of linear logic makes resource change part of the formal model and supports reasoning about invariants
([Ceptre paper](https://www.cs.cmu.edu/~cmartens/ceptre.pdf)). Kyr does not need to adopt linear logic, but it should
let modules state invariants such as uniqueness, conservation, containment, reachability, or “every promise closes
exactly once,” then check them statically where possible and dynamically otherwise.

## 9. Questions the project should ask more often

### About language identity

- What is the smallest complete semantic core?
- Which constructs are syntax, which are libraries, and which are host services?
- Can every high-level construct explain its lowering without naming generated declarations?
- Is raw World Kyr a user language, an advanced language, an IR syntax, or all three? Which audience governs changes?
- What compatibility promise exists for source, compiled artifacts, saves, and traces?

### About authorship

- Can a writer discover what can be said here without reading the grammar or standard library?
- Can a writer refactor a character/place/thread name safely across all fragments?
- How many raw escapes does a Scene need, and what patterns do they reveal?
- Can two writers merge changes to one scene semantically rather than line-by-line?
- What is the smallest edit-feedback loop, and is it reliably under 100 ms?
- Can prose be localized without exposing generated IDs or changing logic?

### About fiction

- What changes in the simulated world, and what changes only in discourse?
- Who knows, believes, remembers, wants, promises, permits, or fears each proposition?
- Why is this line told now rather than another eligible line?
- What makes a fifth encounter with the same situation meaningfully different?
- How is dramatic focus allocated among concurrent valid events?
- Can the system recognize that a mechanically valid sequence is narratively incoherent?

### About scale

- Which costs grow with total world size, active horizon, changed relations, or eligible prose?
- Can a module be compiled, tested, and understood without loading the universe?
- What are the semantic blast radius and rebuild set of one declaration change?
- How are schema migrations and long-lived world states handled?
- Which analyses remain exact at scale, and which become bounded approximations?

### About correctness

- Are lowering passes semantics-preserving, and what is the executable statement of that equivalence?
- Is validity monotone under all supported forms of composition?
- Do optimized and incremental paths produce identical symbols, spans, IR, and diagnostics?
- Can every emitted sentence be traced to its eligibility, selection, substitutions, and witnesses?
- Can every consequential sentence be checked against an actual world change or an explicitly framed belief/report?

## 10. Comparison with adjacent languages

### Ink

Ink is optimized for textual flow, frequent branching, recombination, variation, and redrafting. Its high-level
structures compile into smaller runtime containers; the runtime no longer knows about knots, stitches, or weave
([Ink architecture](https://github.com/inkle/ink/blob/master/Documentation/ArchitectureAndDevOverview.md)). This is a
useful precedent for Kyr's HIR-to-SIR boundary.

Ink is substantially more expressive and proven than Scene for local narrative flow and conditional prose. Kyr is
substantially stronger for typed world state, relational queries, autonomous rules, spatial structure, planning,
causal traces, and persistent simulation. The ideal is not to embed Ink, but to give Scene Ink-like local composition
while retaining Kyr's world semantics.

### Inform 7

Inform is Kyr's closest broad comparison: kinds, relations, assertions, actions, rules/rulebooks, activities, scenes,
text generation, a world model, and author-facing debugging. Its documentation contains nearly 500 examples, and its
recipe book spans simulation domains from money to conversation
([Inform documentation](https://ganelson.github.io/inform-website/doc/)). Its high-level debugging commands expose
actions, scenes, relations, and rules with source links
([Inform debugging](https://ganelson.github.io/inform-website/book/WI_24_3.html)).

Kyr's advantages are a smaller relational kernel, explicit immutable worlds, deterministic forks, cleaner data
representations, stronger separation from a parser-command UI, and modern opportunities for incremental tooling.
Inform's advantages are language completeness, a vast standard world model, mature action processing, natural
language/text machinery, extension culture, documentation, IDE integration, and decades of author experience.

Inform is also a warning: a language that absorbs every domain can become difficult to reason about. Kyr should learn
from its author affordances without inheriting its entire linguistic ambition.

### Yarn Spinner and ChoiceScript

Yarn's model—nodes containing lines, commands, and options—is intentionally narrow. It integrates with a host through
functions and commands; custom commands are the normal escape route
([Yarn commands](https://docs.yarnspinner.dev/2.4/getting-started/writing-in-yarn/commands)). It is easier to embed and
easier for dialogue writers, but it delegates world truth and most effects to game code. ChoiceScript similarly makes
branching choice narrative and stats easy, at the expense of a general simulated world.

Scene should be as approachable as these systems for ordinary dialogue. Kyr should not copy their host dependence.
Typed Mercy phrases can occupy the command niche while remaining inspectable world semantics.

### Twine

Twine supplies passage structure and delegates language semantics to story formats. Linking is exceptionally
approachable, and the visual passage graph is a powerful authoring view
([Twine linking](https://twinery.org/reference/en/editing-stories/linking-passages.html)). Its state and programming
model vary by format and often become global-variable scripting.

Kyr's opportunity is to offer graph views as projections of semantic pages, objectives, transitions, and causal
dependencies rather than making the graph the program. Scene would still benefit from a live passage/beat graph.

### Ceptre

Ceptre models generative interactive systems through typed predicates and linear-logic state transitions. It treats
execution as proof search and supports stages and multi-agent rule schemas. This is philosophically close to Kyr's
relational core. Ceptre has the stronger formal account of resource consumption and invariant reasoning; Kyr has a
richer fiction-facing surface, explicit world persistence, observations, prose, and production-oriented lowering.

The comparison suggests that Kyr should formalize its transition algebra and invariant language rather than continue
adding special declarations without a proof obligation.

### Versu

Versu's autonomous characters choose actions by utility while social practices coordinate recurring situations by
offering suggestions, not commands. Kyr has relevant ingredients—pursuits, situations, stages, roles, objectives—but
not yet an equally legible social-practice model. For character-rich fiction, this is a more important comparison than
branching dialogue alone.

### Datalog and incremental databases

Kyr's query core resembles a small typed Datalog with state updates. Modern incremental query work demonstrates that
rich relational computations can be transformed into incremental programs systematically; DBSP explicitly targets
incremental view maintenance for SQL- and Datalog-like languages
([DBSP paper](https://arxiv.org/abs/2203.16684)). Kyr's hand-built stamps, read sets, memoization, and relation indexes
are sensible now. At larger scale, a relational IR could support automatic dependency analysis and incremental view
maintenance rather than feature-specific caches.

## 11. A staged evolution plan

### Stage A: clarify and measure

- Make `KyrQuick` generated or move its readable twin to test-only oracle status.
- Benchmark lexical, syntactic, AST, binding, validation, lowering, and instantiation phases separately.
- Inventory every source-to-source lowering and every effect representation.
- Count raw Scene escapes and classify the semantic forms they express.
- Classify external package imports into supported API versus internal dependency.

### Stage B: establish the semantic spine

- Define stable symbol IDs and a bound HIR.
- Make provenance/expansion stacks mandatory.
- Define the executable SIR around predicates, transitions, effects, emissions, and time.
- Compile one vertical slice—preferably a Scene choice with a check and consequence—without generating World source.
- Prove output equivalence against the existing path on corpus fixtures.

### Stage C: make fragments genuine front ends

- Lower raw World declarations, Scene pages, Mercy phrases, Effect Kyr, and perks into HIR.
- Replace phrase string substitution with typed pattern binding.
- Turn `ModuleWriter` into a formatter/debug serializer.
- Split Mercy's unrelated document types into distinct entry grammars sharing core lexical/type facilities.

### Stage D: production language tooling

- Incremental compiler service and LSP.
- formatter, rename, references, completion, code actions;
- semantic dependency graph, reachability, dead-state, and invariant checks;
- source/HIR/SIR/runtime trace viewer;
- compiled package artifacts and explicit interfaces;
- localization and semantic diff.

### Stage E: deepen Scene from actual writing pressure

- local branching/gather and reusable parameterized fragments;
- conditional/variant prose;
- roles, staging, interruption, and scene lifecycle;
- ambiguity-aware phrase vocabulary;
- author queries and live graph views;
- only promote constructs observed repeatedly in raw escapes and real authored work.

## Conclusion

Kyr should not aspire merely to be a faster or more elaborate IF scripting language. Its distinctive asset is that
fictional consequences live in a queryable, persistent, forkable world, while author-level concepts can survive
lowering as semantic objects. That combination is rare.

The next maturity step is architectural compression: fewer meanings, not necessarily fewer syntaxes. `KyrQuick`
should become an invisible implementation optimization. Scene, Effect, Mercy, and World should become cooperating
front ends. Packaging, identity, provenance, incremental compilation, and editor services should become language
infrastructure. Scene should gain local flow and prose power without becoming the owner of world truth.

If that happens, Kyr could occupy a useful space between Inform's comprehensive simulated world, Ink's fluid authored
flow, and Ceptre/Versu's generative systems research. At present it has the kernel to do so, but not yet the unified
compiler and authoring environment that would make the claim credible at large-fiction scale.
