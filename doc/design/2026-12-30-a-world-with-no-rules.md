# A world with no fantasy rules, on the runtime as it is

A reading of 30 December, for OR-13893 (DR-636): what the runtime's knot with the creature is, what of it a world with no
hit points still needs, and the smallest cut. The cut was then built the same day (DR-642): the last part says how it
came out, and the rest stands as it was read.

**In short.** A world of two rooms, a lane and a lamp, on a kernel of 22 lines with no hit point, class or spell in it, is
begun, walked, saved, restored and replayed the same by today's `src/campaign`. No file of it was changed for the trial:
three functions were replaced from outside, and each port was given an answer of "none". The knot is in what is imported
far more than in what is run. The cut proposed is one port, for what the runtime asks of a body, with a plain somebody
as its default.

## The trial

A script outside the tree, run with no Kyrie booted and no file of `data/` read. One person goes down the lane, takes the
lamp and goes back. Three acts, three watches passed; the save restored is the save, and the same acts from the same seed
give it again.

| Put in place | Why the runtime stopped without it |
|---|---|
| `CompanyChoices.apply`, passed over | A companion must have a playable ancestry and a class |
| `ModuleInstallations.creature`, giving a plain record | A creature is made from the class's and people's tables |
| `CreatureSchema.validate`, passed over | "A person has an ancestry and a class" |
| An entity `gold` in the kernel | "Campaign rules require shared gold and clock entities" |
| The name of the condition `slain` | Whether anyone is alive is asked by it (`JoinedLives.alive`) |
| A sky with no signs | Every creature taken in is given its sign's gifts (`CreatureStore.insert`) |
| Five ports answering "none" | Vocabulary, catalog, callings, generation, rule constants |

The other ports were never asked. The body's six scores were nought and nobody looked.

**What ran.** 337 files of `src` are loaded to begin that world. 112 of the campaign ran, and 34 outside it, nine of them
in `src/rules`, a line or a few of each: an empty company's spells, an empty sky, no levels drained.

**What it does not show.** The kernel was mine. On the game's own four kernel files the same body is stopped at its
first act of being described, because `core.kyr` declares capabilities, callings, ancestries, crafts and persona words,
and the runtime works each out for whoever is there. I tried nobody talked to, no second module taken in during play,
no rest, and no fight.

## What the knot is

43 of the campaign's 178 files use the rules' set by value, and 25 more name its types.

| What they use it for | Files | Whose it is |
|---|---|---|
| Plain helpers: keyed draws, expressions, the cost tally, the configuration, the installation | 12 | The runtime's. They stand in the set only because the rules use them too |
| Making somebody: tables, classes, peoples, kinds of thing | 14 | The domain's |
| What the world is told of a body: capable, awake, fallen, learned, 40 relations | 4 | The domain's, but for *able*, *dead*, *company* and *memberOf* |
| What an act does to a body: checks, spells in the field, items used, the laws of a plane | 11 | The domain's |
| Keeping the records: the store, its versions, its leases | 2 | The runtime's, but for what a record may become |

- **`model.ts`** is named 26 times and always as a type: a fight's fighter and a fight's events. The campaign's own record of
  a command is a list of those events.
- **`creature-store.ts`** is a good store of records by id, with a version each, and inside it two rules of the d20 game:
  what a level may change, and the sky's gifts.
- **`creature.ts`** is the record. The runtime reads its id, its name and whether it stands.
- **`content.ts`** makes one, and is the largest way in: 15 files by value.

## What a runtime with no hit points needs of somebody

- **An id and a name.**
- **Whether they are alive, and whether they can act.** Where nobody says otherwise, both.
- **A record of their own that the domain reads and the runtime keeps:** saved, restored, versioned, undone with a command
  that throws, and never opened.
- **Where they are and what they hold.** These are facts of the world already (`at`, and whatever relation the world has for
  holding). The runtime needs no inventory.

## The smallest cut

1. **A port for lives** (`src/ports`). It is asked four things: make somebody from what a module or a player says of them; is
   this record sound; what is the world told of these people; does this one live, and can they act. With none installed, a
   plain somebody. The d20 answers are `Content`, `CreatureSchema` and `CreatureFacts` as they stand.
2. **The two refusals and the sky go behind it:** the gold, the ancestry and class, the sign's gifts.
3. **The trial becomes a spec:** that world, booted with nothing, in the ordinary specs. It keeps the rest honest, since
   whatever new thing the runtime asks of a body turns it red.
4. **The plain helpers are counted as the runtime's,** which is a line in the ratchet's list and no file moved.

That proves OR-13893's sentence and moves nothing. After it the count by value would be about 31, less whatever of the
fourteen makers go behind the port, which I have not worked out file by file.

**Not in it, and needed before a package:**

- **A fight as a thing a domain resolves.** The campaign begins one, hands it out and settles it by name.
- **A command's events not being a fight's.** This is `model.ts`, and it reaches the narrator.
- **`core.kyr` in two:** places, ways, time and people; and the words of the d20 game.

**What it will not do.** It takes no time or memory from the type check. A campaign that names no rules is worth having for
what can be built on it, and the check is mended by other means (OR-13822).

## As built

- **The port is `src/ports/lives.ts`.** It names no type of the campaign's (OR-13892). Each root's
  boot gives it the d20 game's answers (`src/campaign/fantasy-lives.ts`); with none given, somebody is plain
  (`src/ports/plain-lives.ts`).
- **It is not asked whether one lives.** Nothing but the d20 facts asked that apart from what the world is told, so the
  world is told, and that is all.
- **The tiny world needs less than the trial did.** Nothing is replaced, and no gold, sky or `slain` is declared. Two ports
  answer it, for the vocabulary and an empty catalog of things; the callings, the rule constants and the tables a person is
  made by are not asked.
- **It still reads four words its kernel has not:** `following`, `strikes`, `terrain`, `unlit`. The spec keeps the list.
- **The counts:** 55 files of the campaign name the rules, for 68, and 31 by value, for 43. Twelve of each were the plain
  helpers', now counted as the runtime's. The rules reach seven files fewer, the creature store among them: one type in
  one port had brought them in.
- **The record still has the d20 game's shape.** A plain somebody has six scores of nought, because the runtime's types
  know no other record.
