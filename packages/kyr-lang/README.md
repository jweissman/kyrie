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

## The contract

What the entry exports is kept in `exports.json`: each name, its kind and its public members, at the version
`package.json` says. It is in three sections: the world's (facts, measures, the predicates asked of them, changes,
deltas, stamps, slots), the language's (syntax, parsing, checking, lowering, declarations), and the few that are both,
each with why. `test/public-exports` fails when the two differ. To change the surface on purpose:

1. raise `version` in `package.json` (a minor where something was taken away or changed, a patch where it only grew);
2. say it in one line at the top of `CHANGELOG.md`'s list;
3. `bun packages/kyr-lang/scripts/public-exports.ts --write`, which refuses without the first two, and asks whose a
   new name is (`--world=Name` or `--language=Name`). Without `--write` it says what differs.

The types of a member's arguments are not kept: Kyrie's typecheck reads every use of them.

## Proving a change

| Run, at the root | What it proves |
|---|---|
| `bun run test:lang` | the package alone, in seconds: its types, and its specs from its own folder, where nothing of Kyrie is loaded |
| `bun scripts/kyr-corpus-digest.ts` | every module of `data/` makes what it made before (half a minute) |
| `bun run test:lang:corpus` | that, and the whole corpus linted (`bin/kyrie lint`, some three minutes): the contract Kyrie holds the language to |

CI's job "the language" runs the first and the last. A spec whose subject is the language belongs in `test/`,
importing nothing of Kyrie. Time it with `bun test <file>` in this folder, and write that into `test/timings.json` by
hand: `bun run timings` for one spec changes the kept times of others too.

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
again with `bun packages/kyr-lang/scripts/grammar-recipes.ts`; test/grammar-recipes fails while a recipe and its source differ.

## Parsing and compiling a module

```ts
import { ModuleParser, ModuleCompiler, World } from 'kyr-lang';

const module = ModuleParser.parse(`Module door "A door" {
  Place hall "the hall" is room indoors.
  Place yard "the yard" is room outdoors.
  Goal false.
}`);
module.entities.map(e => e.id);   // ['hall', 'yard']
```

- `ModuleParser.parse(text)` reads a module among no installed kinds.
- `ModuleParser.parseWithin(context, text)` reads it among a vocabulary's kinds (a `VocabularyContext`, which a setting
  installs).
- A text Kyr does not read is refused with its line and column, said as Kyr as written says it (`Grammars.why`).
- `new ModuleCompiler(signatures).validate(module)` checks a parsed module against the host's declared signatures.
- `World` holds its facts. It reads only a module's `WorldDefinition` (its entities, relations, measures, queries, and
  who is seen only by some), so a definition made of plain values, with no source and no parser, makes one too
  (test/world-alone). `World` unsaid is of a `Module`; what takes any world says `World<WorldDefinition>`.
- `world.introduce(entities, changes)` is the world with someone or something more in it: a room and the way to it, each
  an entity, and the facts of both. Its definition declares them; the world before, and its definition, stay as they
  were. `after.delta(before)` says them (`introduced`) beside its changes. `Make { … }` in what an act does is the
  author's form of it: applying the act's changes brings in what it declares.

`ModuleParser.predicate('at(?who, hall)')` reads one condition.

An effect sentence is read by `parseAbility(id, name, text, resolve)`. Its own forms are read whole, and a verb (`Heal`,
`Deal`) is resolved by the `resolve` the host gives.

## The reference interpreter

`KyrInterpreter` is a module, a World and an act to the next World and a trace of why, knowing nothing of any host.
`KyrInterpreter.check(text)` reads and checks a module; `KyrInterpreter.start(module)` begins it in the world its
Initially changes make, each rule read once and those that settle until none fires; `offered()` lists the acts the world
offers, and `take(act)` gives the next interpreter and what the act did. Its semantics are written down in
[packages/kyr-lang/doc/reference/semantics.md](doc/reference/semantics.md), and its examples are `src/examples/door.kyr` (a room,
a key and a door), `src/examples/lamps.kyr` and `src/examples/cell.kyr` (the door grown into a small story). From Kyrie's checkout: `bin/kyrie kyr check <file.kyr>` and
`bin/kyrie kyr run <file.kyr> [<act> ...]`. Kyrie's runtime is held to it: each example played on the runtime by the
same acts comes to the same facts (test/small/kyr-reference), and the fragment corpus is compared with it as an
oracle (scripts/kyr-oracle.ts).

## What is wanted next

Rows already filed, none begun by the contract's work; the register is where each stands.

- **Roles:** a role that binds a condition, has a default and can be spoken of (OR-10450); one cast by a calling
  (OR-8870).
- **Typed holes:** a template that declares its placeholders' kinds (OR-8707); a script's phrases read by the type of
  what fills them (OR-7450); generators handing over values, never text (OR-7970).
- **Threads and beats:** bound once and carried through a story, a beat checked by what it does (OR-2220, a direction
  to be proved on one story before it is designed). An exclusive status needs phases as one form (OR-6501), and a
  Thing's Change that serves an incident (OR-10363).
- **Effects that reach the world:** OR-1097. **One scenario authored whole:** OR-10218, which is Kyrie's to prove.

## More

- Kyr learnt by growing the door into a small story, the manual's first chapter:
  [packages/kyr-lang/doc/manual/tutorial.md](doc/manual/tutorial.md) (its example `src/examples/cell.kyr`).
- How to write Kyr: [doc/authoring](../../doc/authoring).
- The three levels (Effect, World and Mercy): packages/kyr-lang/doc/design/direction-2026-11-28-two-kyrs.md (archived: docs-prune-2026-12-28).
- The package's place among Kyrie's: [platform-separation.md](../../doc/architecture/mission-22/beta/platform-separation.md).

The rest of the manual (a reference generated from the grammars, and the tutorial's later chapters) comes later.
