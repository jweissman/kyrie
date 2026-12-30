# The cartographer as a package, and the packages taken further (the owner, 30 December)

> Yes, you can copy the slices of [the other project] we need. Ideally we could bring it over in some isolated fashion
> though, `kyr-cartographer` so there's a boundary for typechecking. In general it would be nice to round the
> package-extraction flow out further (I just keep thinking `tsc` should take tens of seconds, not minutes)

## What stands apart already

Counted on 30 December: each part of `src`, and all it reaches by its imports, however far.

| Part | Its own files | With all it reaches | Lines | Reaches the campaign |
|---|---|---|---|---|
| `time` | 4 | 5 | 275 | no |
| `rules` | 83 | 138 | 12,194 | no |
| `record` | 12 | 133 | 11,777 | no |
| `topology` | 17 | 141 | 12,943 | no |
| `paintings` | 18 | 159 | 15,369 | no |
| `ports` | 25 | 349 | 32,873 | yes, 159 files of it |
| `registry`, with `rules` and `ports` | 128 | 609 | 59,657 | yes, and the world |

- **There is a floor under the game already, and nothing says so.** The rules, the record and the topology stand on nearly
  the same 130 files, and none of these looks back at the campaign or the world.
- **`ports` alone stands in the way of more:** a few of its files name the campaign's types, and through them it reaches
  half the runtime. The other 22 are in the floor.
- **The bulk is not in `src`.** The specs are 279,000 lines and the scripts 58,000, to `src`'s 163,000. A package helps them
  only where they read it as declarations (OR-13822).

## What a package is (the owner, the same evening, asking what the rules' package was to be)

> So the rules package -- do you envision this being `kyr-runtime` or `kyr-intepreter` I suppose? Remember each package
> should be an independently useful piece of software on its own and ideally extend `kyr-lang` more or less directly

It is neither. The interpreter is in `kyr-lang` already. What the count above had found is the d20 rules, with odd parts
beside them that only happen to stand low: `kyr-rules`, and those parts not in it. The runtime is `src/campaign`, and cannot
be taken out while a third of its files name those rules.
