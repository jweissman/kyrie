# kyr-lang

Kyr is a language for worlds. A module says what is (places, people, things, relations and measures) and what
happens when (rules, acts, occasions, promises, endings). This package holds the language's statics: its grammars,
its parser and compiler, and the World that a compiled module's facts live in and its queries are answered from.

It depends on [ohm-js](https://ohmjs.org) and [Deem](https://github.com/jweissman/deem) alone, and on nothing of
Kyrie. Running a world in full (time, dice, a fight, perception) is the host's work: today Kyrie's runtime. The
package's own reference interpreter (`KyrInterpreter`) runs a module on the language alone, and a host is held to it
(see below).

## The entry

The package exports one entry, `kyr-lang` (`src/index.ts`). Code outside the package imports it by that name, never a
file within it by a path (test/small/lang-entry holds this).

```ts
import { ModuleParser, ModuleCompiler, World, Grammars } from 'kyr-lang';
```

The one port a process fills is where parses are kept between runs, `ParseCache.store` (a `ParseStorage`). Left empty,
parses are kept in memory only. Kyrie's node processes give it a directory of parses (src/campaign/parse-store.ts),
and the browser gives it IndexedDB (web/engine/parse-keep.ts). The package itself touches no file system.

## The grammars, base first

Five Ohm grammars, each standing on the one below it and never naming one above it (OR-2156):

| Grammar | File | What it reads |
|---|---|---|
| `KyrCore` | `src/KyrCore.ohm` | names, literals, the Deem slot `(1d6 + 2)`, a typed parameter `who: person`, comments |
| `KyrEffect` | `src/KyrEffect.ohm` | what an ability or an item's use does: `Heal (2d4) health to ally.` |
| `Kyr` | `src/Kyr.ohm` | World Kyr: modules and their declarations |
| `KyrQuick` | `src/KyrQuick.ohm` | Kyr read faster, matching exactly where Kyr does; what the parser reads with |
| `Mercy` | `src/Mercy.ohm` | on World: the commands a client sends, an ontology's forms, macros |

The parser loads each grammar from its recipe (`src/*.recipe.json`). After editing a `.ohm` file, write the recipes
again with `bun scripts/grammar-recipes.ts`; test/small/grammar-recipes fails while a recipe and its source differ.

## Parsing and compiling a module

```ts
import { ModuleParser, ModuleCompiler, World } from 'kyr-lang';

const module = ModuleParser.parse(`Module door "A door" {
  Place hall "the hall" is room at 0, 0 indoors.
  Place yard "the yard" is room at 1, 0 outdoors.
  Goal false.
}`);
module.entities.map(e => e.id);   // ['hall', 'yard']
```

- `ModuleParser.parse(text)` reads a module among no installed kinds.
- `ModuleParser.parseWithin(context, text)` reads it among a vocabulary's kinds (a `VocabularyContext`, which a setting
  installs).
- A text Kyr does not read is refused with its line and column, said as Kyr as written says it (`Grammars.why`).
- `new ModuleCompiler(signatures).validate(module)` checks a parsed module against the host's declared signatures.
- `World` holds its facts.

`ModuleParser.predicate('at(?who, hall)')` reads one condition.

An effect sentence is read by `parseAbility(id, name, text, resolve)`. Its own forms are read whole, and a verb (`Heal`,
`Deal`) is resolved by the `resolve` the host gives.

## The reference interpreter

`KyrInterpreter` is a module, a World and an act to the next World and a trace of why, knowing nothing of any host.
`KyrInterpreter.check(text)` reads and checks a module; `KyrInterpreter.start(module)` begins it in the world its
Initially changes make, its rules fired to rest; `offered()` lists the acts the world offers, and `take(act)` gives
the next interpreter and what the act did. Its semantics are written down in
[doc/authoring/semantics.md](../../doc/authoring/semantics.md), and its examples are `src/examples/door.kyr` (a room,
a key and a door), `src/examples/lamps.kyr` and `src/examples/cell.kyr` (the door grown into a small story). From Kyrie's checkout: `bin/kyrie kyr check <file.kyr>` and
`bin/kyrie kyr run <file.kyr> [<act> ...]`. Kyrie's runtime is held to it: each example played on the runtime by the
same acts comes to the same facts (test/small/kyr-reference), and the fragment corpus is compared with it as an
oracle (scripts/kyr-oracle.ts).

## More

- Kyr learnt by growing the door into a small story, the manual's first chapter:
  [doc/authoring/kyr-tutorial.md](../../doc/authoring/kyr-tutorial.md) (its example `src/examples/cell.kyr`).
- Every form of declaration, its rules as the grammar writes them, its words and an example: the reference,
  [doc/authoring/kyr-grammar.md](../../doc/authoring/kyr-grammar.md), written from the grammars and
  `src/examples/forms.kyr` by `bin/kyrie kyr grammar --write` (`GrammarPage`; test/small/kyr-grammar holds it fresh).
- Kyr's one layout: `KyrFormat.text(text)`, from Kyrie's checkout `bin/kyrie kyr fmt <file.kyr>` (or `--write`,
  `--check` over files). It moves only where lines stand, so the module it writes is the same module, and it is its
  own format (test/small/kyr-format; `bun scripts/kyr-format.ts` proves it over the whole corpus).
- How to write Kyr: [doc/authoring](../../doc/authoring).
- The three levels (Effect, World and Mercy): [doc/design/direction-2026-11-28-two-kyrs.md](../../doc/design/direction-2026-11-28-two-kyrs.md).
- The package's place among Kyrie's: [platform-separation.md](../../doc/architecture/mission-22-beta/platform-separation.md).

The rest of the manual (the tutorial's later chapters) comes later.
