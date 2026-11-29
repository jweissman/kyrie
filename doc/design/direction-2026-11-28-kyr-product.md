# Kyr as a language in its own right

**28 November, the owner's direction,** with the lead's honest scoring of Kyr against the owner's rubric and the plan
that follows. It extends the separation plan's two language packages (platform-separation.md: "Kyr's interpreter, a
thin package in the runtime's kernel") and the three Kyrs (direction-2026-11-28-two-kyrs.md).

## The owner's words

> It is sort of interesting, and I suppose part of the point, would be to think about Kyr as a product *distinct* from
> Kyrie and arguably even from its interpreter, although presumably kind of intrinsically bound up with the
> interpreter in different ways. But the language package alone should be a viable tiny product, able to interact
> with your code via a toy intrinsic interpreter against a tiny static world. We should think about it (maybe for the
> first time) as a language in its own right.

The owner's rubric: expressiveness, type safety, performance, ecosystem and maintainability (each scored 1 to 4); then
correctness and specification, error handling, language features, code quality and architecture, and documentation
(each scored fail, pass or exemplary).

## Kyr today, scored (28 November, read from the code)

**What there is:**
- the grammar: src/lang/Kyr.ohm, 354 lines, with its fast twin KyrQuick.ohm (22 lines, held to parity) and the effect
  language, Abilities.ohm (31 lines);
- src/lang: 94 files and about 8,800 lines of parsing, compiling, lowering, the symbol table, semantic records, the World
  and its solving. It imports only ohm-js and deem;
- the dynamics (rules fired to rest, acts applied, effects interpreted) live in Kyrie's runtime (src/campaign,
  src/effects.ts);
- tools: `bin/kyrie lint`, `names`, `handbook`;
- docs: doc/authoring (guide, forms, checklist, prose);
- tests: about 19 small language specs, plus every fragment spec on a declared horizon (Tiny.start).

| Criterion | Score | Why |
|---|---|---|
| **Expressiveness** | 3 of 4 | Declarations read close to the fiction: `Rule x heard at place when … says "…"`, If in consequences, module verbs, Stage. Still latch-heavy (96 once-latches, 41 rule pairs that are one rule with If), and an act's effect was a string inside World Kyr (written in place since 29 November, OR-2231: unchanged at 3). |
| **Type safety** | 2.5 of 4 | A symbol table, a typed vocabulary, declared reads, and Stage's roles checked at their line. But effect strings are checked only when used, identity is carried in id strings (AR-11), and nothing is generic over kinds. |
| **Performance** | 2 of 4 | A PEG parser, about 170 µs for an effect sentence. A world's 1.4 MB of written Kyr needs a parse store and filled shapes to start in time. Evaluation is interpreted and kept incrementally (the keyed reads), with no compiled form yet. |
| **Ecosystem** | 2 of 4 | Rule packages (data/rules), a situations library and kits, authoring docs and lint. No package, no editor support, no user outside Kyrie. |
| **Maintainability** | 2.5 of 4 | A lint gate, diagnostics at file and line, modules with imports and roles. But one monolithic grammar, the setting's words built into it (`Kind … worth … using`), and a flat folder of 94 files. |
| Correctness and specification | pass | The grammar is the only specification; KyrQuick is held to it. No written semantics. |
| Error handling | exemplary for parsing and lint; pass at run time | Line and column, the author's usual mistake named (Grammars.why), lint's advice. A run-time failure is a thrown error from deep in the runtime. |
| Language features | pass, of its own kind | Relations, measures, queries, verbs, kinds, modules and imports, templates (.kyrt), If, Stage. No user-defined functions and no first-class values: by design a rules language, not a general one. |
| Code quality and architecture | pass | Grammar, parser, compiler, lowering, the symbol table and the World are apart, with semantic records. No package, and the dynamics are not Kyr's own. |
| Documentation | pass | An authoring guide and a forms cookbook. No language manual, no formal grammar document, no getting-started for Kyr alone. |

## Kyr 0.1, the product

A tiny language product that stands without Kyrie:
1. **`kyr` as a workspace package:** kyr-lang (the statics) and a reference interpreter, depending on nothing of Kyrie.
   - The reference interpreter is intrinsic and small: given a module, a World and an act, it returns the next World
     and a trace of what fired and why (the keyed reads' `why`).
   - It covers rules fired to rest, acts offered by their guards and applied by their changes, queries answered, and
     no dice or fighters beyond what a module declares.
   - Kyrie's runtime is one host of it. The reference interpreter is the oracle the runtime is differential-tested
     against, over the fragment corpus.
2. **A tiny static world as its hello-world.** A room, a key and a door, in one `.kyr` file:
   - `kyr check door.kyr` compiles it and reports what is wrong, at its line;
   - `kyr run door.kyr` lists the legal acts, takes one, and shows what changed and why.

   Its examples are tested.
3. **The setting's words out of the grammar.** Kinds, callings and effects are named by installed vocabulary, not by
   keywords. This is the three Kyrs' base-first inversion (OR-2156): KyrCore, then Effect, then World, then Mercy.
4. **A manual:**
   - a language reference generated from the grammar (EBNF from the Ohm source);
   - a tutorial that grows the door into a small story;
   - the semantics of a rule, an act and a query written down, each with its example tested.
5. **Tools of its own:** check, run, fmt (module-writer exists), explain, and a language server later.
6. **The rubric as a ratchet:** re-scored at each milestone, with the evidence beside each score.

**What it gives Kyrie:**
- the interpreter's dynamics move out of the runtime's setting edges, which is the separation plan's root blocker
  seen from the language's side;
- the fragment harness gets cheaper, since a fragment runs on the reference interpreter with no world;
- authors get a language they can learn on its own.

## Re-scored, 29 November (the language lane)

The scores below count the lane's branches as landed: If in every kind of consequence (OR-1841), the corpus's pairs of
rules (OR-1842), the claim lints (OR-2351), the command census (OR-2157), the writers' census (OR-2155), the package and
its grammars base first (OR-2230, OR-2156), Effect parsed in World's act slots (OR-2231), and Mercy's ontology prototyped
(OR-2461; doc/design/direction-2026-11-29-mercy.md). Where a branch is still queued, its score moves when it lands.

| Criterion | Was | Now | Why |
|---|---|---|---|
| **Expressiveness** | 3 | 3.5 | If written in a rule's, an event's, a promise's and a topic's changes. The census's 42 pairs of rules are 3, each left with why, and an item's effect is written in place, not as a string. Still by hand: 103 latches the engine or a spec names, and act pairs (OR-2460). |
| **Type safety** | 2.5 | 3 | An effect in a module is checked as the module compiles, at its line. An act's claim is read against its writes, and a guard's reads count as reads. Identity is still carried in id strings (AR-11). The ontology's typed forms are read in play by one setting vocabulary, the Atlas (lang-30-1129), so an aspect is an id the ontology checks, not a TypeScript union: no score moves. |
| **Performance** | 2 | 2 | Unchanged where it is measured: a PEG parser, the parse store, no compiled form. The four recipes declared to tsc cut the check's memory (2.37 → 1.99 GB), not Kyr's running time. |
| **Ecosystem** | 2 | 2.5 | kyr-lang is a workspace package with one entry, one port (ParseStorage) and a first page whose example runs. Still no editor support and no user outside Kyrie. |
| **Maintainability** | 2.5 | 3 | Four grammars stand base first, each naming none above it, with the corpus held to its digest across the change. Mercy is its own grammar. The setting's words are still the grammar's (`worth`, `using`), and the ontology is the way out. |
| Correctness and specification | pass | pass | The grammars are the specification. The corpus digest (945 texts) holds a change that should change nothing, and there are still no written semantics. |
| Error handling | exemplary / pass | exemplary / pass | An effect's mistake is now said at the hazard's or the kind's line, and an ontology's at its instance's. |
| Language features | pass | pass | A block of changes under one guard, and a condition with its not as one choice. Forms of declaration are prototyped in Mercy. No user functions, and no macros yet. |
| Code quality and architecture | pass | pass | A package with an entry ratchet at 0 deep imports, and layered grammars. The dynamics are still the runtime's (the reference interpreter, OR-2221, is next). |
| Documentation | pass | pass | The package's first page, the three Kyrs and Mercy's design. No manual yet. |

## Rows

OR-2221 holds this direction, in the lead's block. Its first slice is the language's house: the kyr-lang package
(src/lang has no outward imports; 276 files import deep into it) and the grammars base first (OR-2156). The reference
interpreter, the door and the manual follow.

## Re-scored, 29 November: the reference interpreter

Kyr 0.1's first two items stand (OR-2221). The reference interpreter (src/lang/kyr-interpreter.ts, kyr-rest.ts and
kyr-bound.ts) knows nothing of Kyrie. Given a module, a World and an act, it gives the next World and a trace of why:
what each act changed, and each rule that fired after it, with its binding, its words, its changes and each test of
its condition as it held. Its hello-world is a room, a key and a door (src/lang/examples/door.kyr). `bin/kyrie kyr check`
reads it and says what is wrong at its line; `bin/kyrie kyr run` lists the legal acts, takes those given, and shows what
changed and why. Its semantics are written down (doc/authoring/semantics.md), each example a file that
test/small/kyr-reference runs. Kyrie's runtime is held to it act by act over both examples, the module's own facts and
measures alike after every act.

These scores count the lane's earlier branches as landed, as the scores above do. Only the scores this slice moves are
shown.

| Criterion | Was | Now | Why |
|---|---|---|---|
| **Ecosystem** | 2.5 | 3 | Kyr stands without Kyrie: a module checked and run by its own command line, on its own interpreter, from a one-file hello-world whose run is tested. Still no editor support, no formatter of its own, and no user outside Kyrie. |
| Correctness and specification | pass | pass | The semantics of an act, a rule and a query are written down and tested, and the runtime is differential-tested against the reference. It is exemplary once the oracle covers the fragment corpus (OR-2561), not two examples. |
| Code quality and architecture | pass | pass | The dynamics now have a reference of the language's own, in three small files, apart from any host. The runtime's own dynamics are still not Kyr's, and they move toward the reference as the oracle widens. |
| Documentation | pass | pass | The semantics page, and the door to begin from. Still no generated reference or tutorial. |
