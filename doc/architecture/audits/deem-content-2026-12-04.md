# Deem content: a clearing-house and an audit (4 December)

The owner, 4 December: "Make sure Deem templates are each interesting enough to be worth pressing the 'generate'
button." Lists that no one rolls on are not procgen; a table worth rolling on carries more than a word. "`innStock`
… plainly should be a template." "All of this needs a clearing-house and an audit," and whether Deem or Kyr evaluation
is still a long pole of the start or the turn.

This audit covers Kyrie's use of Deem, not the Deem package. It reads every file of data/generation, deem.run.json,
and the src modules that import from `deem`. Callers are cited as file:line on main at a10993e5b. The fixes it names
as mechanical are on the branch deem-1204. The follow-ups are wanted scenarios OR-7430 to OR-7440.

## What there is

- **Deem's setting** (src/generation-setting.ts): tables in data/generation/tables (12 files, 63 tables after this
  branch) and templates in data/generation/templates (3 files, 13 templates). It is merged once and bootstrapped for
  each `Content` (src/content.ts:98-111).
- **Three Deem settings of their own,** each a file with tables and templates: scenes/antique-books.json,
  scenes/mathematical-traces.json and scenes/natures.json.
- **Templates built in code:** a kit's `<table>_choice` (src/world/compose/proposer.ts:60) and a scenario's
  `scenario_choice` (src/world/world-assembler.ts:341). The situations' own generation (25 modules under
  data/situations, each with templates.json and tables.json) is outside this audit's scope.
- **Deem-shaped JSON that Deem never draws:** many of the 63 tables are read by TypeScript and drawn by Kyrie's own
  keyed `Draw` (src/world/land/draw.ts), never by a Deem lookup. Deem's own lint says so: `deem lint` (run as
  `bun node_modules/deem/bin/deem.ts lint`) finds 40 definitions "not referenced" by any template.
- **Plain authored data:** 36 JSON files of scenes/, deep/, town/ and history/ that are not Deem at all, read by
  TypeScript and drawn by `Draw`.
- **Kyr templates (`.kyrt`):** 71 files of Kyr with holes, chosen by group and option (src/world/kyr-template.ts). They
  are not Deem. 33 of them draw at least one group among options; 38 are fixed Kyr fragments, only filled in.
- **Deem as a dice language:** src/rules/expressions.ts, amounts.ts and stat-expressions.ts evaluate and parse Deem
  expressions. src/presentation/mechanics-text.ts previews them; src/creature-variants.ts throws them.

## The criterion

A template earns its place when pressing "generate" makes something worth looking at: an object with parts that read
as one thing. The owner's additional criterion, 4 December: **a template makes the objects it names.** A field called
`things` that holds a number, which code later expands into things, is an impoverished template. A count belongs after
the fact (`count` of what was made), so that more or fewer things than planned can come out. A table earns its place
when rolling on it gives a choice worth having: several entries, weights where they matter, and something the engine
can attach (an aspect, a secondary meaning, a tag). A table of one entry per group is a lookup, and belongs in plain
data.

## Templates

| Template | What it makes | Drawn by | When | Richness | Makes its objects? | Verdict |
|---|---|---|---|---|---|---|
| `region` | A country: terrain, people, faith, deity, name, settlements, sites, a wonder | src/world/world-grid.ts:54 | Upfront, at world drawing; a country beyond on approach (`expand`) | 11 fields; `genList(settlement, 3)`, `genList(site, 3)`, `gen(wonder)` | Partly. Its `sites` are replaced by the history's works (src/world/world-assembler.ts:263), and its `wonder` is drawn and never read (only typed, src/world/region-writer.ts:91) | **KEEP.** Drop the dead draws (OR-7433). It is the natural middle of the template tree below |
| `settlement` | A settlement: name, size, trade, merchant, inn, and four townsfolk as names | src/world/livelihoods.ts:16 | Upfront | 14 fields, 9 tables | No. Its people are names; src/world/region-peoples.ts and settlement-writer.ts make each person. Its `size`, `trade` and `merchantType` are overridden by Livelihoods (src/world/livelihoods.ts:18, 41-44) | **KEEP,** and make it make its people (`gen(person)` for each role: OR-7430) |
| `site` | A site of a kind: name, kind, feature, hours | src/world/world-assembler.ts:360 | Upfront, for a scenario's site | 6 fields | Its contents (deep sites, works) are TS (src/world/deep/*, region-works.ts) | **KEEP**; the deep site's levels are the tree's next layer (OR-7431) |
| `wonder` | A wonder's kind and description | the `region` template only | Upfront | 2 lookups, 20 kinds, one description each | Drawn and never read; the real wonders are scenes/wonders.json and orsino-world.json (src/world/region-marvels.ts:42) | **DELETE** with wonderKind and wonderDescription. Deferred: removing it moves every later draw of the region (its name among them), so every world changes and the traces need re-pinning (OR-7433) |
| `population` | Who a creature is drawn as (a people or kind) | src/content.ts:200 | Per creature without a kind: campaign load and a fight's summons | 1 lookup, 10 entries | Yes (a key) | **KEEP** |
| `attributes` | Six 3d6 throws | src/content.ts:210, 299 | Per creature (444 at the golden walk's start) | 6 dice | Yes | **KEEP** (a rules roll, not content) |
| `creature_name` | A forename by name group | src/content.ts:211 | Per creature | forename: 43 names in 5 groups | Yes | **KEEP,** enrich: names by a Markov chain in the character template, as AGENTS.md asks (OR-7440) |
| `persona` | 26 graded attributes, their words, a temperament and a role | the `person` template only | Only by the Deem CLI and the workbench | 34 fields, 5 tables, 104 words | Yes | **KEEP;** merge with natures.json's `townsperson` into one person (OR-7437) |
| `person` | Who a person is: people, name, persona | deem.run.json's default target; test/deem-cli.test.ts | Never in play | 5 fields | Yes | **KEEP.** deem.run.json names it only as the CLI's default target (it was `creature` until 4 December); it is not a world root (see "The template tree") |
| `loot` | One of Orsino's things of a tier | src/world/deep/stones.ts:27; now also within `possessions` | Upfront, as deep sites are written | 1 roll, 149 entries in 6 tiers | Yes (a catalog key) | **KEEP** |
| `gemstone` | A stone: rank, type, quality, cut, size | src/world/deep/stones.ts:38 | Upfront | 5 fields, 4 tables | Partly: its name and worth are worked out in TS (src/world/deep/stones.ts:39-50) | **KEEP;** its name and worth could be derived fields (OR-7430) |
| `carried` → `possessions` | What a band of newcomers to a deep site brought down | src/world/deep/stones.ts:34 via src/world/deep/deep-carried.ts:22 | Upfront, as deep sites are written | 4 fields, 3 tables | Was not: `things` was a number, the things drawn one by one in TS (deep-carried.ts:31-32). Now it makes them | **RENAME (done)** and made whole (done): see "Changed on this branch" |
| `innStock` | What an inn can spare: the rations' price and how many | src/world/settlement-writer.ts:237; now Livelihoods.larder (src/world/livelihoods.ts), which SettlementWriter.stock asks | Upfront | Was a table of 3 fixed rows | Numbers by nature | **PROMOTE (done).** Enrich: a larder that varies by season, trade and the roads' tolls (OR-7436) |
| `antiqueBook` (scenes/antique-books.json) | An old book: title, cover, index, proof | src/world/region-books.ts:41 | Upfront | 5 fields, 5 volumes | Yes | **KEEP;** 5 volumes is few for a table rolled per country |
| `mathematicalTrace` (scenes/mathematical-traces.json) | A remainder of the makers' mathematics | src/world/mathematical-traces.ts:12 | Upfront | 5 fields, 5 remainders | Yes | **KEEP** |
| `townsperson` (scenes/natures.json) | A person's nature, role and graded features | src/world/town-natures.ts:15, from src/world/town-standing.ts:32 | Upfront, the first town's three | 7 fields, 4 tables | Yes | **KEEP;** a second person model beside `persona` (OR-7437) |
| `<table>_choice`, `scenario_choice` | A weighted draw over a kit's rows | src/world/compose/proposer.ts:64, src/world/world-assembler.ts:341 | Upfront | Built in code | Yes (a key) | **KEEP** |

## Tables of Deem's setting

Callers are where the table is read. "Deem" means a template looks it up. "TS" means TypeScript reads the table's
JSON and draws by Kyrie's `Draw`, which is not Deem.

| Table(s) | File | Read by | When | Richness | Verdict |
|---|---|---|---|---|---|
| creaturePopulation | creatures.json | Deem (`population`, `person`); src/content.ts:171 | Per creature | 10 in 3 groups | **KEEP** |
| denBeast, wildSign | ecology.json | TS: src/world/region-ecology.ts:17-18, 122 | Upfront | 34 rows (weight, count, label, nature, role); 50 signs in 14 habitats | **KEEP.** Rich and honest; a `den` template could make the beasts and their signs together |
| shrineForm, shrineLook, shrineSeat, shrinePractice, shrineHistory, localCult | faith.json | TS: src/world/region-faith.ts:37-55 | Upfront | 8 to 33 entries each; shrinePractice one per domain | **PROMOTE** the family to a `shrine` template: TS composes the five parts by hand (OR-7435) |
| musicMode … musicThird (12) | music.json | TS in the client: web/reader/spectrum/ay-composer.ts:26-93, ay-cells.ts, ay-desk.ts | Dynamic, in the page | 19 moods each; 8 of the 12 hold one entry per mood | **KEEP** as the composer's data. The 4 tables of one entry per mood (musicBassVoice, musicOctave, musicLevel, musicThird) are lookups: **DEMOTE** with OR-7438. The web has no Deem import: music is drawn in client TypeScript |
| forename | names.json | Deem (`creature_name`, `person`); src/cli/voice.ts:49 | Per creature | 43 in 5 groups | **KEEP,** enrich (OR-7440) |
| townsfolkName | names.json | Deem (`settlement`); TS: src/world/tongue-names.ts:84, region-peoples.ts:87 | Upfront | 467 in 13 peoples | **KEEP,** enrich: each name with its meaning or bearing (OR-7434) |
| deityName | names.json | Deem (`region`); src/registry/orsino-families.ts:78 | Upfront | 32 in 8 domains | **KEEP** |
| townsfolkSex | names.json | TS: src/world/region-peoples.ts:95-101 | Upfront | 19 endings | **KEEP** |
| draconicWords | names.json | nothing | — | 8 concepts | **DELETE (done).** tongue-names.json's Vyrmál modifiers and heads hold seven of the eight, and its names draw on them |
| regionPeoples, peopleCame | peoples.json | TS: src/world/region-peoples.ts:10, 105 | Upfront | 18 weighted mixes; 26 lines | **KEEP** |
| folkWord | peoples.json | TS: src/world/region-peoples.ts:59 | Upfront | one word per people | **DEMOTE** (OR-7438) |
| personaValue, personaWords, personaTemperament, personaRole | persona.json | Deem (`persona`) | Only by the CLI | 6 weighted values; 104 words; 4; 16 | **KEEP** (OR-7437) |
| personaTier | persona.json | Deem (`persona`) | Only by the CLI | one number per value | **DEMOTE** (OR-7438) |
| regionTerrain, regionAncestry, faithDomain, settlementSize | places.json | Deem (`region`, `settlement`) | Upfront | weighted, 3 to 11 | **KEEP** |
| placeFeature, placeAffix, regionAffix | places.json | Deem; TS: src/world/place-names.ts:50, tongue-names.ts:56-78 | Upfront | 58, 52 and 16 by terrain | **KEEP,** enrich: each part carrying a meaning and an aspect the engine can read (a ford, a burnt hill) (OR-7434) |
| innAdjective, innObject | places.json | Deem (`settlement`) | Upfront | 40 and 38 | **KEEP,** enrich: the sign's object something the inn has or is known for (OR-7434) |
| regionTrade | places.json | Deem (`settlement`) | Upfront | 15 by terrain | **KEEP,** but its draw is overridden by Livelihoods (src/world/livelihoods.ts:41): it is read only as a fallback (OR-7433) |
| travellerCalling | places.json | Deem (`settlement`); TS: src/world/region-recruits.ts:31 | Upfront | 30 by terrain | **KEEP** |
| siteKind, siteNoun | places.json | Deem (`site`); TS: src/world/world-assembler.ts:356; src/cli/site-kind-lint.ts | Upfront | 27 weighted; 27 | **KEEP** |
| wonderKind, wonderDescription | places.json | Deem (`wonder`) only | Upfront, never read | 20; one description per kind | **DELETE** with `wonder` (OR-7433) |
| gems, gemCut, gemSize, gemQuality | stones.generated.json | Deem (`gemstone`); TS: src/world/loot-tables.ts:22, region-shops.ts:10, region-works.ts:125 | Upfront | generated from data/catalog/items/gems.json | **KEEP** (generated) |
| tradeMerchant | trade.json | Deem (`settlement`); TS: src/world/livelihoods.ts:43-44, which takes the first entry | Upfront | 17 in 13 trades, mostly one each | **DEMOTE** to a lookup (OR-7438) |
| merchantType | trade.json | TS: src/world/outfitters.ts:23, settlement-writer.ts:204, cli/orsino-registry.ts:115 | Upfront | 6 shop kinds, each one object (role, stock, buys) | **DEMOTE:** a catalog of shops, never rolled (OR-7438) |
| innStock | trade.json | TS: src/world/settlement-writer.ts:237 | Upfront | 3 fixed rows | **PROMOTE (done)** to the `innStock` template |
| treasure | treasure.json (the tiers from LootTables) | Deem (`loot`); TS: src/world/loot-tables.ts | Upfront | 149 in 6 tiers | **KEEP** |
| treasureWorth | treasure.json | nothing | — | one number per tier | **DELETE (done):** the catalog's own worths replaced it |
| carriedThings, carriedPurse, carriedTier | treasure.json | Deem (`carried`); TS: src/world/deep/deep-carried.ts:19-21 | Upfront | 24, 22, 15 | **RENAME (done)** to possessionCount, possessionPurse, possessionTier |
| regionClimate, climateWeather, skyLine | weather.json | TS: src/world/region-weather.ts:43-60 | Upfront, written as Kyr rules the turn reads | 19; 50; 30 | **KEEP** |
| seasonLine, skyAt | weather.json | TS: src/world/region-weather.ts:94, 107 | Upfront | one per season; one object per weather | **DEMOTE** (OR-7438) |

## Plain data and Kyr templates (not Deem)

These are read by TypeScript and drawn by `Draw` or filled as Kyr. They are listed by family, because they are not
Deem and the "generate" button does not reach them. The workbench (`bin/kyrie deem browse`) samples the `.kyrt` ones.

| Family | Files | Read by | When | Verdict |
|---|---|---|---|---|
| Scene tables | scenes/*.json (23): roads, wilds, tracts, traffic, travellers, fellows, borders, foundings, general-stores, outfit, occupations, settlements, snares, wonders, naming, tongue-names, common-names … | src/world/region-*.ts (see the map in the commit), src/world/founding.ts, general-stores.ts, outfitters.ts, community/*.ts | Upfront | **KEEP** as authored data. **PROMOTE** candidates, where TS composes parts a template would: foundings.json (a settlement's founding, which belongs inside `settlement`) and general-stores.json (stock by size, the same shape innStock had) (OR-7436). orsino-world.json is generated (src/cli/orsino-registry.ts:116) |
| Deep sites | deep/*.json (8): deep, barrow, singing, waterworks (the purposes), below, hoards, powers, argument | src/world/deep/deep-purposes.ts, deep-below.ts, deep-rooms.ts, deep-rivals.ts, deep-argument.ts | Upfront, with the site | **KEEP.** They are the richest generation in the repository (each purpose 34 to 35 keys), and the deep is the template tree's third layer (OR-7431) |
| Town data | town/*.json (4): companions, letters, quarters, standing | src/world/region-bonds.ts, region-letters.ts, region-quarters.ts, town-standing.ts; src/ui/quarters.ts | Upfront; quarters also in the page | **KEEP** |
| History | history/arts.json | src/world/history/histories.ts, src/handbook/encyclopedia-lore.ts | Upfront | **KEEP** |
| Kyr templates | 71 `.kyrt`: deep 14, scenes 13, town 21, wild 7, works 16 | src/world/* through KyrTemplates (src/world/kyr-template.ts:41-82) | Upfront; works/renewal.kyrt and wild/march.kyrt as a country is renewed or reached | **KEEP.** 38 of them draw nothing (deep/argument, deep/rooms, town/notice …): they are authored Kyr filled with names, not procgen, and that is right for them. deep/carried.kyrt keeps its name: it sets down what a band carried, and its item ids (`<band>_carried<n>`) are world ids |

## Counts by verdict

Over the 15 templates of this morning (the setting's 12 and the 3 settings of their own, the built `_choice` ones
beside them) and the setting's 66 tables:

- **KEEP:** 13 templates (6 of them with an enrichment filed) and the built ones; 42 tables.
- **PROMOTE:** 1 table done (innStock); 6 faith tables to one `shrine` template (OR-7435); 2 scene files (OR-7436).
- **DEMOTE:** 11 tables of one entry a group, or never rolled (musicBassVoice, musicOctave, musicLevel, musicThird,
  folkWord, personaTier, tradeMerchant, merchantType, seasonLine, skyAt; wonderDescription goes with its template)
  (OR-7438).
- **RENAME:** 1 template and its 3 tables (done).
- **DELETE:** 2 tables done (treasureWorth, draconicWords); 1 template and 2 tables deferred because removing them
  changes every world (`wonder`, wonderKind, wonderDescription: OR-7433).
- **Do not make their objects:** `settlement` (its people), `gemstone` (its name and worth), `region` (its sites
  replaced, its wonder unread), and `carried` until this branch.

## Changed on this branch

1. **`carried` → `possessions`,** with its tables possessionCount, possessionPurse and possessionTier. "Carried" was
   already the weight a body carries (a Kyr measure, src/ui/carriers.ts:56; the fight's "What you carry"), and said
   nothing of what the template makes. It is drawn under the key it always was (`<band>:carried`).
2. **`possessions` makes its things.** It had `things` as a number, and src/world/deep/deep-carried.ts drew each thing
   with its own `loot` content in a loop. Now the template draws `things` with `genList(loot, #_count)`, each thing
   Orsino's loot of the band's tier, and `count` is `count(#things)`, after the fact. deep-carried.ts only names each
   thing and sets it down. This changes what each band carries (the things now come from the band's own stream, not
   one stream per thing). The tower-climb trace (wren-tower-climbed) was re-pinned: its world changed under it, and
   its play came where it came. The other kept traces held.
3. **`innStock` is a template** (data/generation/templates/places.json), drawn by each settlement's own key
   (`RandomStreams.key(<country>, 'innStock', <settlement>)`) in Livelihoods.larder, beside the settlement's other
   draws (settlement-writer.ts may not import Content: the folders' cycles). Its numbers are as the table's were, so no world
   changes; a dice expression put in it now varies per settlement without moving any other draw.
4. **Deleted:** treasureWorth and draconicWords (no reader, proved by grep across src, web, scripts, test and data,
   and by test:small).
5. **scripts/performance/deem-share.ts:** the probe that measured the next section.

The first three made no change to any kept trace. The second did, and is its own commit.

## Where Deem is drawn, and what it costs

### How it was measured

`scripts/machine/heavy.sh bun scripts/performance/deem-share.ts` starts a new life on the golden walk's world
(GoldenWalk.args(): Iscoed, a human warrior, the stock opening), then plays the walk's 58 lines through the runner.
Every Deem entry point is wrapped: `Generator.gen` (a template drawn), `Template.bootstrapDeem` (a runtime made for a
`Content`), `Deem.prototype.evaluate` and `Deem.parse`. Each counts its outermost call alone, so a draw's evaluations
are inside the draw. KyrTemplates' methods are timed beside them, and Costs' own stages (Kyr parsed, modules installed,
the world drawn, the screen) are read as they are. `--callers` tallies who called into Deem; `--reach` compares what
the start wrote into the world with what the walk showed. The machine is the lead's WSL, under heavy.sh, with other
builders running: absolute times vary by about a third between runs, shares less.

### The start (four runs: the store empty, warm twice, and with no parse store at all)

| | empty store | warm | warm | no store |
|---|---|---|---|---|
| The start, to the first frame told | 10.6 s | 5.8 s | 4.3 s | 8.6 s |
| **Deem templates drawn** (1,182 draws) | 175 ms | 202 ms | 150 ms | 174 ms |
| Deem expressions outside a draw (9,094) | 26 ms | 37 ms | 24 ms | 30 ms |
| Deem.parse (355, the catalog's amounts checked) | 48 ms | 50 ms | 45 ms | 51 ms |
| Deem runtimes made (2,735) | 6 ms | 6 ms | 4 ms | 5 ms |
| **Deem, all** | **255 ms (2%)** | **295 ms (5%)** | **223 ms (5%)** | **260 ms (3%)** |
| Kyr parsed (122 texts) | 2,666 ms | kept | kept | 2,165 ms |
| Modules installed (37, parses within) | 3,512 ms | 1,498 ms | 1,101 ms | 2,860 ms |
| The world drawn (`world`, Kyr templates filled within) | 4,181 ms | 1,650 ms | 1,053 ms | 3,038 ms |
| Kyr templates filled (3,281 `declared`, holes parsed) | 1,680 ms | 252 ms | 179 ms | 992 ms |
| Creatures made (444) | 119 ms | 113 ms | 82 ms | — |

Of the 1,182 template draws, about 1,100 are the three draws of each of the 444 creatures a campaign makes as it loads
(src/campaign/module-installations.ts:74 → src/content.ts:200-211). The rest are the countries, settlements, sites,
loot, stones and possessions.

### The turn

Over the walk's 58 turns (a median turn of 110 to 142 ms here, journeys included, under the probe):

- Deem template draws: 18 (the 9 creatures met), 1 ms in all.
- Deem expressions: 22,560 evaluated, 61 to 78 ms in all: **about 1.1 to 1.3 ms a turn on average,** nearly all of it
  in fights. By caller: 9,690 from Fighting's d20 (src/rules/fighting.ts:51) and 5,227 from its attack
  (fighting.ts:77), 2,748 from an ability's use (src/ability-use.ts:263), 2,486 numbers, 918 from the clock's dice
  each watch (src/campaign/campaign-tick.ts:82, 86).
- Deem runtimes made: 779, 2 ms (720 by a battle's summons `Content`, src/battle.ts:69, one a fight).
- Kyr templates: none. No new country was drawn on the walk.
- What a turn spends instead: the screen 38 to 49 ms a turn, within it the leaf 30 to 36 ms and the glance 23 to 29
  ms; observing 11 to 13 ms. Kyr rule evaluation within the act was not separated (see "Not measured").

### Music

web/ imports nothing from `deem`. The Spectrum's music (web/reader/spectrum/ay-composer.ts, ay-cells.ts, ay-desk.ts)
reads data/generation/tables/music.json as JSON and draws from it in client TypeScript, keyed by the seed and the
mood. Music procgen costs the engine nothing.

### What the start draws that the first hour does not read (the lazy case)

`--reach`: of the entities the start wrote into the world, how many the walk's frames ever named (an id in a frame the
runner said, or a leaf it led with). This is an upper bound on what was read: an id found inside another id counts.

| What the world holds | Written at the start | Named by the walk |
|---|---|---|
| Facts | 2,803 | 41 |
| Items | 1,949 | 59 |
| Passages | 1,126 | 73 |
| Places | 765 | 124 |
| People (`member`) | 453 | 5 |
| Scenery | 373 | 6 |
| Groups | 321 | 93 |
| Things | 300 | 40 |
| Hazards | 54 | 0 |
| **The world drawn, in all** | **8,144** | **441 (5%)** |

(The catalog's own entities, perks, abilities and kinds, are not counted here; they are not world drawing.)

The walk is one life's first 58 turns, not an hour, and what an hour could reach is wider than what one walk shows.
Still, about 95% of what the start draws, writes as Kyr, parses and installs is never named in it, and 448 of the 453
people are made as creatures without being met. Drawing a settlement's people, a deep site's levels below the first and
the country's far sites only when first read would save, by estimate:

- the creatures not met: about 80 to 110 ms of 444 creatures' 82 to 119 ms;
- the world drawn and its Kyr filled: a share of `world` (1.0 to 1.7 s warm, 3.0 to 4.2 s cold) in proportion to
  what is deferred. If the deferred share is the deep levels and the far sites, half of it is a fair guess: 0.5 to
  0.8 s warm, 1.5 to 2 s cold;
- installing it: a share of the install (1.1 to 1.5 s warm) by the same proportion: 0.5 to 0.7 s warm.

That is **about 1 to 1.6 s of a warm 4.3 to 5.8 s start,** and more cold, before any change to Kyr or Deem
themselves. This is the case SP-02 and OR-2402 name for countries beyond; OR-7432 files it for the first country's own
contents, through the template tree below, so that a lazy draw is a template drawn on first read.

### The verdict

- **The start:** Deem is not a long pole. All of Deem is 220 to 300 ms of the start, 2 to 5%. The long poles are Kyr:
  parsing (2.2 to 2.7 s with no store kept), installing the modules (1.1 to 3.5 s), and drawing the world as Kyr
  filled from templates (1.0 to 4.2 s), most of it things the first hour never reads. Against a first frame under 1 s,
  the work is to draw less (OR-7432) and to keep what is drawn (OR-137, OR-1960), not to speed up Deem.
- **The turn:** Deem is not a long pole. About 1 ms a turn on average, nearly all of it a fight's dice, against a
  15 ms decision and a 30 ms non-journey turn. The turn's long pole is the frame (the screen, its leaf and glance,
  about 40 ms a turn here), not evaluation.
- **Small Deem costs worth taking when near:** `Deem.parse` is uncached when the catalog's amounts are checked at
  load (355 parses, about 50 ms: src/rules/amounts.ts:17, 24 and src/rules/stat-expressions.ts:17 call it directly,
  where Amounts.parse caches); Kyr template holes parsed cold (about 1 s with no store) (OR-7439).

### Not measured

- Kyr rule evaluation within a turn's act, apart from the act as a whole (Costs' `rules` stage is timed only by
  scripts/performance/map.ts).
- The browser: everything here is headless, through the runner.
- What an hour of play reads, beyond one golden walk; and which of the unread entities a lazy world could defer
  without changing what is said (the estimate above assumes half of the world drawn).
- A CPU profile. The timings are wrappers, and a wrapper's own cost is in its figure (about 1 µs a call).

## The template tree

deem.run.json says `"type": "person"`: only the CLI's default target for a bare `deem g`. It was `creature` until
4 December, when the person drawn whole took that name. It is not a world root, and Kyrie has none: the world is drawn
by TypeScript (src/world/world-assembler.ts, world-grid.ts, strategic-atlas.ts, frontier.ts), calling `region`,
`settlement` and `site` for parts. The tree Kyrie should have:

```
world                 the world's shape, its countries' cells, its peoples and history (one reference hex for now)
└─ region             a country: terrain, peoples, faith, its settlements, sites and wonders
   ├─ settlement      a settlement: its founding, trade, inn, larder, and its people
   │  └─ person       who someone is: people, name, persona, role (persona + townsperson as one)
   ├─ site            a site of a kind: works above, the deep below
   │  └─ deep         a deep site's purpose, levels, rooms, dwellers, hoards
   │     └─ possessions / loot / gemstone    the things themselves
   └─ wonder          (the scenes' wonders, not the dead template)
```

What each level would absorb, from src/world:

- **person:** src/world/town-natures.ts (the `townsperson` setting), the people of src/world/region-peoples.ts
  (`settle`, names and pronouns), src/world/story-people.ts, and the persona tables. Each settlement's four townsfolk
  become `gen(person, {role})`.
- **settlement:** src/world/livelihoods.ts (trade and size, which today override the template), src/world/founding.ts
  (foundings.json), general-stores.ts and the innStock template; the Kyr stays in settlement.kyrt, chosen by the
  drawn founding (AB-12: a drawn fact selecting an authored section).
- **site and deep:** src/world/deep/deep-purposes.ts and its JSON, deep-pacing.ts, deep-rooms.ts, stones.ts and
  deep-carried.ts: a deep level as a template that makes its rooms, dwellers and hoards, and each room's things.
- **region:** src/world/region-books.ts (antiqueBook), region-faith.ts (the shrine tables), region-weather.ts,
  region-ecology.ts; and src/world/compose/* (the kits' `<table>_choice` draws) as the region's choices.
- **world:** src/world/world-grid.ts, world-shape.ts, strategic-atlas.ts and frontier.ts (a country on approach is a
  `region` drawn lazily under the world's key).

The order, cheapest and most valuable first:

1. **person** (OR-7437): two person models are one; every person met gets a persona; the workbench samples whole
   people. Cheap, since both templates exist.
2. **settlement makes its people and its larder** (OR-7430, OR-7436): the settlement template's names become people,
   Livelihoods' override becomes the template's own expression. It moves every world, so it lands with one re-pin.
3. **deep levels as templates** (OR-7431): possessions shows the shape. The deep is where the reference loop's
   expeditions go, so richer draws there are felt; and a level drawn on first descent is the largest lazy saving
   (OR-7432).
4. **region absorbs its tables** (OR-7435 and the dead draws of OR-7433).
5. **world** last: it needs the strategic atlas and the frontier to agree on keys first, and the reference loop is one
   hex.

## What to do first

For the World stream (value × ease):

1. OR-7437, one person: persona and townsperson merged, drawn for every person met (high value, easy).
2. OR-7434, names that carry meanings: placeFeature, placeAffix, innAdjective, innObject and townsfolkName rows given a
   meaning or an aspect the engine can read (high value, easy, no draw moves if rows keep their order and weights).
3. OR-7436, the larder and the general store rolled: scarcity by season, trade and tolls (medium value, easy now that
   innStock is a template).
4. OR-7430, templates that make their objects: settlement's people, gemstone's name and worth (high value, medium;
   one re-pin).
5. OR-7435, the shrine template (medium value, medium).
6. OR-7440, names by a Markov chain in the character template (medium value, medium).
7. OR-7438, the lookups demoted to plain data (low value, easy, housekeeping).

For the instruments slot: **no Deem performance item.** The start's items are Kyr's: OR-7432 (draw on first read,
through the template tree: the largest saving measured, about 1 to 1.6 s warm) beside SP-02, OR-2402 and OR-1960. One
small item, OR-7439 (Deem.parse cached where the catalog is checked; Kyr template holes kept), is worth taking only
when its files are open.
