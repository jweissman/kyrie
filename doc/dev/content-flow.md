# The content flow: from a catalog entry to a thing a life meets

For a builder adding or deepening rules content: things, spells and kinds of creature. The rulings are DR-022 (proof
slices, never a catalog import), DR-324 (content is measured by participation) and DR-395 (nothing counts as added
until a led life meets it), all in [DECISIONS.md](../DECISIONS.md). [authoring.md](authoring.md) covers the languages
and the files, and [workflow.md](workflow.md) the gates and the register. This page gives the order of the work.

## 1. The stages

Each catalog is read through six stages, with no world assembled. Each stage's count is a ratchet that only rises,
`<pipeline>.<stage>` in [ratchets.json](../../ratchets.json), held by `test/small/<pipeline>.test.ts`.

| | Things: `item-pipeline` | Spells: `spell-pipeline` | Creatures: `creature-pipeline` |
|---|---|---|---|
| 1 | **defined**: in `data/catalog/items/` | **defined**: a spell of the merged catalog | **defined**: in `animals.json` or `monsters.json` |
| 2 | **usable**: the rules read one of its fields, or a condition asks for it by name | **usable**: Kyr can play it: nothing recorded as unsupported, an effect that executes | **usable**: it can fight: statistics, weapons of the catalog, abilities Kyr can play, a measured challenge |
| 3 | **aligned**: the use its description promises has a mechanic or a condition behind it | **aligned**: its level, school and resolution do not differ from the SRD entry the concordance names for it | **distinct**: it tells no other kind's abilities and traits, and has an ability, a trait, a bearing or a defence |
| 4 | **placed**: a shop, a kit, a table or a story names it as code | **reachable**: a hand is offered it, or a calling, a placed thing, a teacher or a placed foe has it | **placed**: a deep site, a den or open ground fields it, or a story or a table names it as a species |
| 5 | **useful**: placed, and a fight, a check or the body reads it, or a condition asks for it | **useful**: reachable, and a placed kind is weak to its harm, or it is cast outside a fight, or the world's code asks for it | **shown**: a telegraph line beyond its natural weapon's, a portrait, its looks, a description of its own |
| 6 | **integrated**: useful, and three or more files name it | **integrated**: useful, and three or more files name it as an ability | **integrated**: placed, and three or more files name it as a species |

- A stage is read after the stage it depends on: useful after placed, aligned after usable. A kind is **stuck** before
  each stage it lacks once it has the stage before.
- A spell's reachable and useful readings each have a column (`first`, `learned`, `given`, `thing`, `taught`, `foe`;
  `weak`, `field`, `asked`), so a count is never a sum of unlike things.
- A spell with no SRD entry named cannot be read for aligned, and is never counted there. Every playable spell is
  reachable by `learned`, so the column to watch is `first`: the spells a new life can hold.
- **Met** is the stage after these, and it is not static. `bun scripts/census/met-night.ts`, the nightly's `met` job,
  leads sixteen lives by the page's own rows and holds the `met.*` ratchets within a tenth. It names the foes met, the
  placed things met by none and the count of spells known to none. `bun scripts/census/met.ts --moves=60
  --callings=mage s0` reads one life in minutes: run it once or twice a branch, through the heavy lock.

## 2. The command

```sh
scripts/support content [things] [spells] [creatures] [--tables] [--limit=10]
```

It prints, for each catalog, each stage's count, then for each stage the count of kinds stuck before it and the first
ten with the reason. It takes about three seconds. `--tables` adds the counts by file, by tradition and level, and by
kind of creature. Every row of one catalog: `bun scripts/census/item-pipeline.ts --items`, `bun
scripts/census/spell-pipeline.ts --spells`, `bun scripts/census/creature-pipeline.ts --kinds`; `--stuck <stage>` keeps
the rows stuck before one stage.

## 3. Picking a slice

1. Run the command. Take a few rows from one `not <stage>` list of one catalog that one mechanism or one table moves:
   a creature weak to cold makes every cold spell useful, and one rule that answers a lock serves every spell that
   opens one (DR-395: multiplied from tables, never written one by one).
2. Prefer the stage nearest play. The lists are ordered for it: spells by level, creatures by the count of stories that
   field them.
3. A new entry is taken to useful in the slice that defines it. An entry left at defined or placed only lengthens the
   lists.
4. Check that the list is not already another builder's (the register row it cites, the active queue in
   [planning.json](../architecture/mission-22/planning.json)).

## 4. The evidence of a slice

Five pieces for each entry (DR-022; the rules line's brief of 14 November):

1. **Provenance:** an honest `source` block. Kyr's own names `kyr`. An SRD entry names `srd35`, its `conversion` and
   `fidelity`, says in `notes` the parts kept, converted and omitted, and has its line in
   `data/sources/srd35/concordance.json`. A hand entry replaces a generated one by naming the same `source.orsino`.
2. **Executable semantics:** no defining behaviour left unsupported. An effectless spell fails at load.
3. **A focused spec** of the entry's distinctive promise. Take the behaviour out once and see the spec fail.
4. **Reachability:** the place it is learned, granted, sold, found, generated or placed, and the draws that moved.
5. **A register edit:** a met scenario (`Spec:`, `In:`, `Test:`) in the capability's feature file, or a row closed on
   the spec. No "partly": close on the proving spec and name the row that holds the rest.

## 5. The gates

- After an edit under `data/catalog` or `data/sources`: `bash scripts/bootstrap-artifacts.sh`, then `bin/kyrie
  handbook` (DR-024). Never edit `data/catalog/orsino/` or the SRD extracts: they are generated.
- The spec being written; `bun scripts/test-changed.ts --list` for the specs a change reaches.
- `bun run check:fast` and `bun run test:small`, each read by its exit status.
- The whole suite, the world gate, the experience gate, the canary and `met-night` are the nightly's, on main. Nothing
  waits on them to land (DR-521); one is asked for on a branch by `gh workflow run on-demand.yml --ref <branch> -f
  run="quantity met"`.
- **May rise:** `item-pipeline.*`, `spell-pipeline.*`, `creature-pipeline.*`, and the night's `met.*` counts of foes,
  things, sites and spells. Every landing writes the gains (`bun scripts/ratchets.ts update`).
- **Must not rise,** though content pushes them up: `book-repetition.*`, `book-links.*`, `book-sources.untraced`,
  `empty-words.*`, `corpus.read`, `quantity.words`, `sheet-census.hidden`. Write terse entries, and make room for new
  words in `.kyr`, `.kyrt`, `.scene` and `.persona` files.

## 6. Traps

- **Stale generated data.** A spec that reads an old table fails for no visible reason: run the bootstrap again.
- **A new spell moves hands.** Each caster's draw ranks a level's spells (`SpellSelection.ranked`), so a spell added at
  levels one to three changes the hand of every caster who now draws it, and the kept traces and pins that name those
  hands.
- **Near-duplicate spells clutter creation.** Every cantrip and every spell of levels one to three is a row of a new
  caster's choice in its tradition (the `first` column). A second naming of one spell carries `spell.like`.
- **A new thing enters loot.** Every kind in arms, armour, gear, consumables, wonders, valuables and gems is in the
  room loot table at the tier its `value` gives, unless it says `drops: false` (`src/canon/loot-tables.ts`). It moves
  every draw of that tier. The things' census counts those tiers under
  `loot`, with `only loot` for things no file places. Repeated draws add weight alone. A tier is evidence of a
  possible find. Look for the thing in a led life's `things` before claiming a meeting.
- **A first-dungeon table changes every country.** An edit under `data/generation/` moves each seed's world: the
  canary and the kept traces are CI's to run and yours to answer.
- **A kind alike to another lowers `creature-pipeline.distinct`:** both then tell one signature. Give a new kind an
  ability, a trait or a defence of its own.
- **A spell's id is often a common word** (ward, charm, sleep). The spells' census names a spell only by a list of
  abilities, a thing's `Cast … on`, or a relation whose argument is an ability (`SpellWays.teaching`,
  `SpellWays.asking`): add a new such relation there.
- **One behaviour change a commit,** each commit green alone, its fallout answered in the same commit. The wave of
  18 December landed many kinds at once and left 44 specs red over 13 suites.

## 7. From a find to a decision

The nightly records kinds seen on the page (`things`), held in the company inventory (`carried`), worn or in hand
(`equipped`) and activated in a fight (`usedInCombat`). These sets overlap. A ring works passively and a wand can
be used from the pack. The report excludes old logs from the new counts. Read the names alongside each life's
trail to find a tempting offer passed over, or a tool the player never had occasion to use.

For the dragon wardens, follow a life that reaches the old dark. Did the player notice the warning, take the
detour to the pool, and trade a ring already worn for the right protection? Ask which clue they followed and
whether they would take that route again. A combat spec can measure harm prevented. Only a player can say
whether the detour was worth it.

Edit `data/catalog/implements.json` for charged wands and rings of energy resistance. Bootstrap writes the ordinary
item records. Check the school and energy grid with `bun scripts/census/cycles.ts --grid`, then the choices in
`test/fight-carried.test.ts`, `test/item-gaps.test.ts` and the detour in the Big Dungeon pin.
