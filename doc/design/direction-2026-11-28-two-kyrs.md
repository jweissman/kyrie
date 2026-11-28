# Two Kyrs, in medallion layers

**28 November, the owner's direction,** with what the code holds today and the first steps. It sits under the
platform separation (doc/architecture/mission-22-beta/platform-separation.md) and beside the sagas
(doc/design/direction-2026-11-28-sagas.md).

## The owner's words

> I guess one thought I'm having is about "two Kyrs". So we have the ability language -- ideally we should be able to
> use just *that superset* to parse abilities, and be able to compile those abilities to closures -- we could look at
> how Deem just did something similar at your request yesterday. We also have the scenario language -- which needs to
> be deepened, to have more powerful semantic and organizational capabilities, to understand ambiently more of what's
> happening at runtime and be able to articulate rules around it; and maybe most important to be compiled to some
> intermediate form. We could think in terms of medallions here. Most things should not be reading or writing scenario
> Kyr code as a general matter; that's special-casing and building in a way only the engine permits. Part of the goal
> of separation is to provide a strong incentive to build things in a different way.

## What the code holds today (origin/main, 28 November)

| | Now |
|---|---|
| **The ability language** | `KyrAbilities <: Kyr` (src/lang/Abilities.ohm, 39 lines): "Deal … damage to", "Heal … health to", "Apply … unless … save against", "Travel to plane". AbilityParser (src/lang/parse.ts) makes Effect records, which the fight interprets at each use (src/ability-use.ts). Its amounts are Deem expressions, which Deem now compiles once into reusable evaluators (jweissman/deem#1). The grammar inherits the whole of scenario Kyr's. |
| **The scenario language** | Kyr.ohm and KyrQuick.ohm; modules compiled and kept by their texts' hashes (CompiledModules). The semantic records the rulings ask for (Occasion, Promise, Route as first-class objects, MT-30) are partly kept. |
| **Kyr written by the engine** | 60 files of src emit scenario Kyr as text: 55 in src/world, 14 of them in src/world/deep. There are 37 `.kyrt` templates. A new world on s0 writes and parses about 970 KB of Kyr at its start, 0.57 s of it, after the templates were filled as values (AX-04, OR-1900). |

## The two languages

1. **The action language (abilities, and in time every act).** Small and closed. It says what an act does: deal,
   heal, apply, grant, travel, summon, a save and its verdict.
   - **One superset, its own.** It does not inherit scenario Kyr's whole grammar: only the expressions and the
     vocabulary it reads.
   - **Compiled once to closures.** A parsed ability becomes a function of its context, as Deem's expressions became
     evaluators. The interpreter stays as the oracle, differential-tested over every catalog ability on sampled fights
     (the ReadsOracle pattern), and the fight round is benchmarked before and after.
   - **Module verbs** (OR-1332, verbs-1128: Deal, Heal, Apply and Grant declared by rule modules) are this language's
     vocabulary. Mercy, the command language (the owner's idea of 28 November), is this language grown to every act a
     client may send.
2. **The scenario language (what is, and what happens when).** Deepened in meaning, not in syntax.
   - **Semantic constructs** that survive compilation: Occasion, Promise, Route, a situation staged by its roles
     (OR-2152), a saga's need.
   - **Ambient reads** of the runtime, so a rule can be said about them: the company's focus and engagement, what it
     knows, the clock and the season, what an episode is.
   - **Compiled to an intermediate form,** the silver layer below.

## The medallion layers

| Layer | What | Who writes it |
|---|---|---|
| **Bronze** | Sources: authored `.kyr`, the catalog's effect sentences, Deem tables and templates | authors only |
| **Silver** | One conformed, typed, versioned intermediate form of a module: its declarations as values, each with its source span and its semantic record | the compiler from bronze; **generators directly** |
| **Gold** | What runs and what is read: rules and abilities compiled to closures, facts, and the views the projection reads | the runtime from silver |

**The rule:** nothing but an author and the compiler reads or writes scenario Kyr text. A generator emits silver, never
Kyr text. A tool reads silver or gold, never re-parses bronze. Writing Kyr text from TypeScript is building in a way
only the engine permits, and separation removes the permission. It also removes the start's re-parse.

## First steps, each measured

1. **The writers' census, as a ratchet.** The 60 files of src that emit Kyr text, counted by a script and held so the
   count only falls. The deep's 14 move first, to silver values through ModuleSource's door (src/world/kyr-values.ts).
   The start's parsed bytes on s0 (970 KB) are read beside it. This is AX-04's own wording ("generate to the AST")
   and horizons stage 4's (per-hex modules as values).
2. **Abilities compiled to closures.** After verbs-1128 lands, every catalog ability becomes a closure, with the
   interpreter as the oracle and a fight round's time read before and after. The ability grammar is narrowed to its
   own superset.
3. **The silver form named.** A short design note: what a module's intermediate form holds, its version, its spans
   and semantic records, and the contract between bronze and silver, and between silver and gold (OR-408's medallion
   boundaries, made the language's).
4. **The scenario language's next constructs,** taken one at a time, each with a proving case: situation staging
   (OR-2152) first, then the ambient reads a saga needs.
