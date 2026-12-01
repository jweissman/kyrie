# The little language

**Review date:** 29 November 2026  
**Subject:** Kyr as presented by its package, examples, grammar, documented semantics and reference interpreter

## Judgment

Kyr has crossed the important line from configuration syntax into a language with an idea.

Its idea is that an authored world is made from facts and measures, actions guarded by what is true, and rules that
make consequences true. Prose accompanies those consequences but does not have to impersonate them. This is the
right grain for Kyrie: an author says what exists, what can happen and what follows, rather than coordinating engine
callbacks.

The semantic heart is small and good. The main danger is that the surface language is no longer small. Kyr should
protect its world calculus from the understandable temptation to make every useful game concept a new grammar
primitive.

## What is already strong

### Dramatic causality is ordinary syntax

`src/examples/cell.kyr` is a persuasive small program. Opening the dry door increases the cell's noise; `heard`
names the relevant condition; the gaoler arrives because it holds. Oiling the hinges changes the outcome through
the world rather than through a branch in a scene script.

That example demonstrates several valuable properties together:

- the available acts arise from state;
- a choice has a later, legible consequence;
- a query gives a domain name to a condition;
- narration reports a consequence that also exists as world state;
- the losing course is not a special ending wired outside the model.

### The general core can be explained

The essential vocabulary is compact: kinds and entities, relations and measures, predicates and queries, changes,
actions and rules. A reader can form a working mental model of it from the door, cell and lamps examples.

“Rules fire to rest” is particularly important. It gives rules a semantic contract rather than merely an execution
hook. Reading an action's guarded changes against the state at the beginning of the action likewise makes a subtle
choice explicit and testable.

### The reference interpreter makes the language real

`src/kyr-interpreter.ts` is more consequential than its size suggests. Kyr has an implementation that knows nothing
of the game host, returns offered acts, advances a world and explains the result. The larger runtime is compared
with it.

This supplies three things that DSLs often lack:

1. an executable account of meaning;
2. a small oracle against which an optimized host can be tested;
3. traces that expose causality to tools and eventually to authors.

The interpreter should remain plain enough to audit. Its purpose is semantic authority, not competitive execution.

### The layers point in the right direction

The base-first division into KyrCore, Effect Kyr, World Kyr and Mercy is conceptually promising. Effect describes a
consequence, World describes what is and when things happen, and Mercy aims to describe commands and procedures.
The medallion distinction—authored bronze, conformed silver and executable or observed gold—could keep authored
syntax out of runtime machinery while preserving source identity and causal traces.

Most importantly, the layers offer a route by which richer concepts can be composed without all becoming World Kyr
syntax.

### It has a voice

Names such as `Promise`, `Occasion`, `Discovery`, `Situation` and `Ending` are not cosmetic. A language teaches its
authors what to notice. Kyr's vocabulary asks them to think about obligations, knowledge, dramatic circumstances
and closure, not only triggers and flags.

That voice is worth keeping even where particular concepts later move from grammar into libraries.

## Where the design is under strain

### The grammar contains both a calculus and a catalog

The `Declaration` production in `src/Kyr.ohm` admits a wide collection of forms. Some belong unmistakably to the
general world model. Others encode increasingly particular pieces of Kyrie's present design: kinds of person
speech, shops, marvels, pursuits, routes and specialized object behavior.

This creates two overlapping languages:

1. a general relational language for changing worlds;
2. a catalog of convenient authoring forms for this game.

Convenience is not itself a problem. The cost appears when adding a game concept requires changing the grammar,
parser shapes, compiler and every downstream consumer. A primitive also becomes something the language must define
and support indefinitely.

The strongest test for the next phase is:

> Can an author introduce a new kind of situation without asking the grammar maintainer for a keyword?

Macros, staging, typed silver nodes and Mercy may make the answer yes. If they do, they are not auxiliary tooling;
they are how Kyr stays a little language.

### Authors need a canonical path

Kyr contains neighboring levels of expression: a generic `Entity`, an `Item`, a `Thing`, specialized person parts,
and arbitrary relations. These can reflect legitimate semantic distinctions, but an author needs to know which form
is canonical and why.

A generated grammar reference will say what parses. It will not by itself say which construction an author should
prefer. The manual should eventually distinguish:

- the small set one learns first;
- convenient derived authoring forms;
- host-facing or advanced forms;
- compatibility forms that should not be copied into new work.

### The pleasant ceremony may become weight

Capitalized declaration words, quoted display names and sentence-ending periods give small Kyr programs a bookish,
deliberate character. In a large module the same ceremony may obscure the causal structure beneath repeated prose
and punctuation.

This is not yet an argument for changing the syntax. It is a reason to judge the language using representative
large authored files as well as tutorial fragments, and to invest in formatting and structural views before adding
shorthand.

### Rule explanations will matter as much as rule execution

Settling rules to rest is elegant, but interacting rules can create order dependence, repeated firings or cycles.
Rejecting a world that does not settle is necessary. For authors, it will not be sufficient.

The causal trace should grow toward answers such as:

- which fact made this rule newly eligible;
- which earlier firing supplied that fact;
- why another apparently eligible rule did not fire;
- which rules comprise a non-settling cycle;
- whether the result depends on declaration order.

Kyr already preserves enough semantic identity to pursue this without turning diagnostics into an unrelated system.

### The host boundary is still part of the semantics

The reference interpreter intentionally leaves time, dice, checks, perception and combat to a host. That is a
reasonable boundary. Each host-only construct, however, is also a place where “what Kyr means” may differ from what
the reference can say.

The priority should be to make those boundaries explicit in silver and test them with narrow conformance examples.
Expanding syntax faster than the executable semantics would weaken Kyr's strongest property.

## Calls

These are recommendations from this review, not registered project decisions.

1. **Protect the small semantic core.** Require a new primitive to add irreducible meaning, not merely a useful
   authored shape.
2. **Make derived forms visibly derived.** A specialized form should lower to canonical silver whose meaning can be
   inspected without knowing its source syntax.
3. **Use the reference interpreter as the language court.** Keep it independent, readable and deliberately smaller
   than the production runtime.
4. **Put effort into explanations before expressiveness.** Causal traces, source spans and settling diagnostics will
   buy authors more power than another family of declarations.
5. **Teach one path through the language.** Continue growing the cell tutorial into choices, bindings, modularity and
   composition before making the reference manual the primary introduction.
6. **Measure whether Mercy earns its place by subtraction.** Its success is not only what it can express, but which
   hard-coded World forms and engine command paths it lets Kyr retire.

## Questions for later reviews

- Which World Kyr declarations are semantic primitives, and which are authoring expansions?
- Can a macro or situation definition introduce a useful concept while preserving types, spans and trace identity?
- What is the smallest silver representation shared by Effect, World and Mercy?
- Can rule dependency analysis explain settling and detect order-sensitive programs before play?
- How does a large real scenario read after formatting: as a world, or as records?
- What must the reference interpreter learn next to reduce the host-only semantic frontier?

## Closing view

Kyr is already unusually well matched to its game. It describes consequences in the same terms that the design asks
the world to keep, and it gives those consequences inspectable causes. That is a substantial achievement.

Its risk comes from success: every newly understood feature of the game will look worthy of a keyword. The language
will become more powerful if many of those discoveries instead become things that can be said *in* Kyr. If its
layering and reflective work achieve that, Kyr can remain little without remaining limited.
