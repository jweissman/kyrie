# kyr-lang

Kyr is a language for worlds. A module says what is (places, people, things, relations and measures) and what
happens when (rules, acts, occasions, promises, endings). This package holds the language's statics: its grammars,
its parser and compiler, and the World that a compiled module's facts live in and its queries are answered from.

It depends on [ohm-js](https://ohmjs.org) and [Deem](https://github.com/jweissman/deem) alone, and on nothing of
Kyrie. Running a world (rules fired to rest, acts applied, a fight) is the host's work: today Kyrie's runtime. A small
reference interpreter of the package's own is to come (doc/design/direction-2026-11-28-kyr-product.md).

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

Four Ohm grammars, each standing on the one below it and never naming one above it (OR-2156):

| Grammar | File | What it reads |
|---|---|---|
| `KyrCore` | `src/KyrCore.ohm` | names, literals, the Deem slot `(1d6 + 2)`, a typed parameter `who: person`, comments |
| `KyrEffect` | `src/KyrEffect.ohm` | what an ability or an item's use does: `Heal (2d4) health to ally.` |
| `Kyr` | `src/Kyr.ohm` | World Kyr: modules and their declarations |
| `KyrQuick` | `src/KyrQuick.ohm` | Kyr read faster, matching exactly where Kyr does; what the parser reads with |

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

## More

- How to write Kyr: [doc/authoring](../../doc/authoring).
- The three levels (Effect, World, and Mercy to come): [doc/design/direction-2026-11-28-two-kyrs.md](../../doc/design/direction-2026-11-28-two-kyrs.md).
- The package's place among Kyrie's: [platform-separation.md](../../doc/architecture/mission-22-beta/platform-separation.md).

The full manual (a reference generated from the grammars, a tutorial and the semantics written down) comes later.
