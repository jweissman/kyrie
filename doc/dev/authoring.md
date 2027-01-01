# Making content in Kyrie

This guide is for an author or engineer, human or AI, who wants to add a situation, a person, an adventure or a rule
to the reference game, see it work, and keep it tested. It covers the whole path once, at working depth, and links to
the deeper pages for each part. Where a page and the code disagree, the code wins and the page is corrected.

The tie-breaker for every choice is the doctrine ([DOCTRINE.md](../design/DOCTRINE.md)): does this help the player
forget the interface and become interested in what happens next? For the current priorities, see
[STATUS.md](../STATUS.md). For how a change is tested, gated and landed, see [workflow.md](workflow.md). For how the
engine is built, see [architecture.md](architecture.md).

**Read this first: a sentence is held, the whole is not.** The count of all the words (`bun scripts/corpus-words.ts
[--areas]`) is reported and holds nothing for now (DR-551). What holds is how a line reads: its length, its sound, empty
words, a phrase said again (the ratchets of test/small). The cheapest good line is still one written once for each of
several places: a relation says which they are, and one line tells it of any (`Observe camp_view at ?p as feature when
walkCamp(?p) "…"`, data/situations/walk/towns.kyr).

**And this second: content counts when a life meets it** (DR-395). What is placed and never met is not yet in the game.
[§10](#10-testing-content-cheaply) names the readings of led lives that show it.

## 1. Which language for which part

Kyrie has several languages. Each one has a job. The full table is
[languages.md](../../packages/kyr-lang/doc/reference/languages.md); in short:

| You are writing | Use | Lives in |
|---|---|---|
| A story: scenes, what people say, what a place shows, choices and what comes of them | **Scene** (`.scene`), or `.persona` for one person with much to say | `data/adventures/<id>/`, `data/openings/<id>/`, beside a module's Kyr |
| A mechanism: entities, relations, rules, acts, situations, endings | **Kyr** (`.kyr`) | any module folder; `data/rules/*.kyr` for the shared rules |
| Something that should vary: names, people, rooms, treasure, meetings | **Deem** tables (`.json`) and Kyr templates (`.kyrt`) | `data/generation/`, a module's own `tables.json` / `templates.json` |
| A phrase or macro many authors would otherwise write again | **Mercy** (`.mercy`) | `data/rules/*.mercy` |
| Reference records: items, plants, creatures | **Catalog JSON** | `data/catalog/` |

TypeScript holds no content, and content holds no TypeScript. If what you want cannot be said in these languages, see
[§ When the language is not enough](#when-the-language-is-not-enough).

## 2. Where content lives

[data/README.md](../../data/README.md) describes each folder. What is in `data/` today:

| Folder | Holds |
|---|---|
| `catalog/` | The canonical fantasy domain: ancestries, classes, items, plants, animals, monsters. `catalog/orsino/` is generated (`bin/kyrie orsino catalog`): never hand-edit it. A hand entry may replace a generated one only by naming the same `source.orsino`. |
| `rules/` | The shared Kyr rule modules every world is written against (`core`, `passages`, `people`, `discovery` are the kernel), `packages.json` (what each reads), and the Mercy files (`scene.mercy`, `voices.mercy`, `atlas.mercy`, `perks.mercy`). |
| `imbar/` | The canon: the world Imbar, its planes and shared places, and `shape.json`. Installed first in every world. |
| `campaigns/` | `*.campaign.json`: which modules are installed, in what order, how their imports are bound. Composition only. |
| `adventures/` | The authored adventures. Each is installed as a province of the generated world (`adventures/countries.json`), and each also has a standalone campaign for testing. |
| `openings/` | Contested openings (`oubliette`, `hole`, `ravine`, `undercroft`, `adit`). A new life begins at its origin, on the road into its town (DR-376). It begins in an opening only by a perk (`library.json`'s `perks`: the condemned's oubliette), where its country keeps one (Iscoed's adit), or when asked for by name (`StockOpenings.chosen`). |
| `origins/` | A life's reason for being there (debt, the order's letter, a lost sister…) and `reference.kyrt`, what each reason opens in the reference country. |
| `situations/` | The generator's library of reusable problems with roles (`den`, `brood-hollow`, `caught-below`…). A situation should install in at least two settings. |
| `goings-on/` | What is happening in a settlement (`fever`, `quarrel`, `drover`, `theemptyseat`…). |
| `sites/`, `kits/`, `frameworks/` | Sites some situations need; kits the assembler fits to a region by slots (`toll-road`, `bounty`); frameworks. |
| `scenarios/` | **Placement records**, not stories: one `*.scenario.json` per situation or going-on, saying where it fits, what it binds and how word of it travels; `library.json` lists those a generated region draws from, `standing.json` those every first country holds, `recurrent.json` those later countries hold too, `cities.json` a city's. |
| `generation/`, `assembly/` | Deem tables and Kyr templates by domain (`tables/`, `town/`, `wild/`, `deep/`, `works/`, `scenes/`), and the assembler's vocabulary. |
| `voice/` | Voice tables: lines said of anyone at a happening (greet, join, part, thank, journey, combat…). |
| `career/`, `standing/` | The hunter's career and the first aims a new life may take up; the standings a life may begin in (`standings.json`, a module each). |
| `arcana/`, `serial/`, `editorial/` | The faces of the arcana; the serial's episodes (made by `scripts/tv-episode.ts`); the prose lint's lists and the writing's offices. |
| `paintings/` | The painting registry and the tables that fit paintings to places, people and things. |
| `sources/orsino/` | Provenance only. Nothing at runtime reads it. |

**The direction.** Two top-level parts an author can latch onto are planned and not yet made: `settings/` (a setting's
metadata and tables) and `scenarios/` (one folder per story, beside its placement record)
([data-layout.md](../architecture/mission-22/beta/data-layout.md)). Until then `data/scenarios/` holds placement
records, not stories.

### A module

Every situation, site, going-on, opening and adventure is a folder with a `module.json` and its sources:

```json
{
  "version": 1,
  "source": ["situation.kyr", "carter.scene"],
  "rules": ["world"],
  "globals": ["party"],
  "imports": ["party", "road"],
  "roles": { "party": { "type": "group" }, "road": { "type": "place" } },
  "exports": { "cart": "cart" }
}
```

- `source` may mix `.kyr`, `.scene` and `.persona` files; they are one module (`data/goings-on/factors/module.json`
  mixes all three kinds). Their order is the order their rules and endings are asked in: what follows on from an
  event in the same breath stands after it. A name may be used before the file that declares it.
- `rules` are the packages of `data/rules` it reads (packages.json). `core` gives coin and `rations`; to `Give` any
  other kind (`lamp_oil`) name `belongings` too, and in its Tiny spec's `horizon`; for somebody's regard (`(Nell likes
  you)`), `bonds`. Coin is a measure, paid by `(pay Nell 15 gold)` or `Decrease quantity(actor, gold) by 15.`; `Spend`
  is for things.
- `unclocked` says why nothing of it goes by the clock, where nothing does (test/goings-on-clocks asks one or the
  other).
- `imports` are placeholders the module declares (`Place road "the road" is room.`) and a campaign or scenario binds to
  another module's export. `roles` gives each import's type.
- `exports` name what later modules may bind to.
- `canon` names the ids of `data/imbar` the module uses; the loader supplies them, and the module declares none of them.
- `generation` (optional) names the module's own Deem `tables.json` and `templates.json`, used to cast and label its
  people and things per setting (`data/situations/den/module.json`).

### Installing in order, and namespacing

A campaign installs modules in the order it lists them, each binding its imports to earlier exports:

```json
"modules": [
  { "id": "country", "bundle": "country/module.json" },
  { "id": "ditch", "bundle": "../../../data/situations/ditch/module.json",
    "imports": { "party": "country.party", "road": "country.road" } }
]
```

Ids are namespaced by installation: a thing `cart` in the module installed as `ditch` is `ditch__cart` in the world.
Ask for the full id in probes and specs (`state ditch__cart ditch__out`). Catalog-backed entities (abilities, item
kinds, goods) keep their ids everywhere. In a generated world the assembler installs modules and binds them from a
scenario (`@party`, `@road`, `@town.taproom`); see [§7](#7-generation-and-placement).

## 3. Kyr essentials for authors

Kyr is a declarative language of places, people, things, facts and the acts that change them. Depth:
[the user guide](../../packages/kyr-lang/doc/user-guide/index.md) (read in order),
[the manual](../../packages/kyr-lang/doc/manual/authoring-a-world.md) (every construct, with the friction that
shaped it), [forms the engine already has](../../packages/kyr-lang/doc/reference/forms.md) (check before inventing a
flag), and [semantics](../../packages/kyr-lang/doc/reference/semantics.md). The grammar itself is
`packages/kyr-lang/src/Kyr.ohm`, and its comments are the most current reference.

**Places and passages.** Places form one containment tree (region, settlement, site, level, room); passages join
them. From `bin/kyrie new site`'s scaffold (`src/cli/new-site.ts`):

```kyr
Place march "the country it is in" is region.
Place hollow "Hollow Hill" is site within march.
Place mouth "the mouth of Hollow Hill" is room within hollow.
Place below "Hollow Hill below" is level within hollow.
Place hall "the hall below" is room within below.
Passage track "the track to Hollow Hill" is path between approach and mouth taking 30 minutes.
Passage steps "the steps down" is stair between mouth and hall.
```

A rule that every way in a kind of place keeps (a climb that needs a rope, a drop nobody climbs back up) is said once,
in a Passage's own words: `Entity sheer: law "the hanging links" needing rope.`, `Initially Assert law(ledge, sheer).`

A thing that moves and is climbed (a hill, a ship, a house on a cart) wants one way up and one fact of where it stands:
`Relation standsBy(thing, place) exclusive.`, an event that says it, and a rule that takes the way's foot after it by
its `connects(<way>, ?from, ?to)` facts (`slope_moves`, `data/adventures/soulby/hill.kyr`). A gated way for each place it
comes to has to be shut everywhere it is not.

Say what each place is within, which ways join them, and how deep it lies; never where it is on the map. The map is
worked out from those (`src/topology/plan-layout.ts`; DR-426), and `at x, y` is refused. An adventure written
with them is put right by `bun scripts/coordinates-out.ts --write data/adventures/<it>`.

Name a place as what it is ("the taproom", "the crypt"): its painting is chosen from those words (§9).

**What an act asks.** An act that asks a skill (`Change pick "Pick the lock" from locked to open needing lockwork.`, or
`Requires capable(actor, lore)`) is offered to a company that has it, and stands shut, saying what it wants, to one that
has not. Write nothing for a spell: where one of the company has ready a spell that answers it, the act stands live with
the cast beside it, and one press does both (OR-11101, `src/campaign/spell-answers.ts`). What a spell answers is read
from its effects: a condition that grants the skill, or a verb it tries that needs it (`needs(opening, lockwork)` in
data/rules/probing.kyr). A lock a spell opened is told by the state it is left in, not by the act's `Result`, which
tells of a hand at it: so say what was found in the state's words.
Say whose a lock is, `Initially Assert keyholder(clerk, muniment_press).`: opened by force within their hearing, or picked
under their eyes, it is answered by them, or by somebody who goes and tells them (`data/rules/roles.kyr`, OR-12574).
Write no rule for it. With no keyholder it is nobody's, and nobody answers.
How each answers is their disposition, which is read from the `Manner` and the `Calling` you give them and is never
written (`leans` in `data/rules/people.kyr`, DR-504): proud or grim, stern; cheerful or jovial, easy; compassionate,
timid; one who knows lore, locks or a stage, curious; anybody else, greedy. Ask it where a rule of yours should turn on
it, `leans(clerk, lean_stern)`. A topic that has somebody agree to come along asks `not shuns(ros, actor)`.
A fight seen is answered the same way (OR-12681). Say whom somebody answers to, `serves(doorward, castellan)`, and that a
band lives off whoever comes by, `robs(chief)`, and write no rule for whoever was there. A company that was set upon
(`assails`) is not held to have attacked.
A thing that changes hands is written by moving who `keeps` it, both writes in the one rule, or by a shared act (`give`,
`sell`). Each hand is then the world's to remember (DR-509): `handedOn(?had, ?took, book, ?h)`, and `heardOf(ffion, ?h)`
of whoever was by. Never write either. Say what it was for beside the move, `Assert handedFor(book, reeve, short_count).`,
a fact worded so that anybody could repeat it. Another story asks who has it, as far as somebody has heard, with
`saidToHave(ffion, ?now, book)`. To have word come to somebody who was not by, say who of your own people passes it on
(`passesTo(gwen, keeper)`) or hears whatever is said beside them (`overhears(gwen)`); they do it once they stand together.
A `Give` out of a talk, of a thing nobody was said to keep, leaves no record.
Someone hurt whom the company may tend says so, `Initially Assert suits(brother, treating).`, taken back once they are
tended: any cure then answers the act that changes them, and its `Result` is told. A catch made not to look like one asks
`capable(actor, lockwork) or capable(actor, catches)`, which Detect Secret Doors answers (OR-11120).

One hurt past mending, whom the company can still speak with, is `Initially Assert dying(boy, lies).`, where `Entity lies:
fact "under a stone of the broken wall".` says how. The page then says so wherever they are seen ("… lies here under a stone
of the broken wall, and has not long."), gives every answer to them a row, and has nobody jest with them. Retract them from
the place as they die. `data/situations/came-after` is the example.

**Persons, things and facts.**

```kyr
Person carter "the carter" at road { Role "a carter". Peaceable. }
Thing cart "the cart" at road {
  State stuck "A cart leans in the ditch, one wheel sunk to the hub.".
  State out "The cart stands on the road again.".
}
Relation calm(entity).
Measure hoard(entity).
Entity rumour: fact "Something has made its den at {den}.".
Initially Assert established(rumour).
```

A thing is in one state at a time, and the state's text is what the player sees. A `Change` inside a thing (`Change lift
"Lift the lid" from shut to open.`) is the simplest act on it. A state may name the kind of thing it is while in it
(`State keen "The edge is bright." is longsword/fine.`), and an item a kind by its path. A `Discovery` is something that
can be known, with optional sources to read (manual §5).

**Actions.** An act has a label, conditions, time, a check, and what comes of it:

```kyr
Action heave "Put your shoulder to the wheel" at road before cart {
  Requires state(cart, stuck).
  Time 10 minutes.
  On success { Retract state(cart, stuck). Assert state(cart, out). Increase quantity(actor, gold) by 2. }
  Result "The wheel comes up out of the mud. The carter presses two coins on you.".
}
```

- `at road` makes it the company's act where it stands, at that place: `able(actor)`, `at(actor, road)` and the
  `(actor: group, site: place)` parameters are supplied for you.
- `with carter` means the person must be there and is who the act is spoken with (its `Speaker`). `before cart` means
  they or it must be there, but nobody speaks. An act is `with` one or `before` one, never both.
  Nobody asleep is spoken with, so an act `with` them is not offered while they sleep, as talk is not; what is done to
  a sleeper (a pocket picked, a watch kept, a shaking awake) is done `before` them.
- `once` offers it until it succeeds; `done(heave)` reads that receipt anywhere. It is written straight after the label
  (`Action lift "Lift the trap" once at weir`); a Topic's comes last, after its `when`. A question that only teaches may
  be put again whatever its words: write `once only` where its subject can go.
- `for 12 gold` sets a price, paid to the one it is `with`, or spent.
- `Resolve check(actor, persuasion, dc_fair).` makes it a check; `On failure { … }` and `Otherwise "…"` say what a
  failure does and tells. One an aim turns on is led twice, and then again once the company has slept or its chance is
  better (somebody who does it better, a tool, a difficulty eased); until then the page says that it failed, and leads
  to other work. So a check needs no second way written only against a stop.
- `Speaker nell.` names who answers, for an act that is a word said to someone.
- `Make { Place shelter "a lean-to" is room within site. … }` in `On success`, `On failure` or `On discuss` puts a
  place, a way or a thing in the world that was not there (manual, "`Make { … }`"). People are not made: `Bring` someone
  who is `nowhere`. No place is called nowhere: to send somebody away in a scene, `(Aled is taken from the cellar)`.
- A person or a company is in one place, by the fact `at`. `Assert at(nell, barn)` moves Nell to the barn, and she is
  no longer in the place she was: no `Retract` is needed. `Assert at(actor, barn)` moves the company the same way, and
  the page is the barn's. `Retract at(nell, ?p)` takes her out of the world, from wherever the condition finds her: a
  `Rule`'s `when … and at(nell, ?p)`, or an act's `Requires at(nell, ?p).`. A `Rule` fires for every answer its
  condition has. An act is done once: one whose `Requires` finds two answers for a `?variable` its changes are written
  by is not offered, and `bin/kyrie inspect` says which variable and which answers. Each is held by
  `test/small/at-moves`.
- Whoever plays is always "you" in what is told outside speech (DR-383). Where a line is about whoever acts, name them
  by the act's variable (`{who}`), never by a name: the engine says "you" of the one who plays, and the verb with it.

**Rules, observations, aims, queries.**

```kyr
Rule word_old when dead(beasts) and not stale(rumour) { Assert stale(rumour). }
Observe cleared at den when dead(beasts) "{den} is quiet now. Flies settle on what is left.".
Observe service_plan at serviceway as feature when capable(party, lore) "On the wall beside the door, …" teaches slab_known_plan.
Objective heard when knows(party, rumour) and not been(party, den) "Something has made its den at {den}.".
Query ms_open() means state(ms_house, ms_whole) or state(ms_house, ms_alight).
Milestone vigil_milestone "sat up with Hesper through the dark" worth 60 when keptVigil(party).
```

- A `Rule` fires when its condition holds. `Rule … once says "…" teaches fact { }` tells a line once and teaches.
  Anchor any telling rule (`at`, `near`, `within`), or it is heard wherever the company is. What it says is told as its
  condition comes to hold, and not again while it holds and changes nothing; one that changes something each time is
  told each time, or in the words it has for `again`.
  A watch asks the rules in the order they stand, a manifest's files in its order, and events with them: what follows
  on from another is written after it, and is told in the same breath. Written before it, it waits ten minutes.
- **The clock.** A story begins at eight in the morning of its day 1: `hour(clock)` is 8, `watch(clock)` 0, and there
  are six watches to the hour. In a world, a country's days are counted from the first morning after it is reached, and
  its hour is the world's. An ending waits for the company to have come there, without being told to. People who keep
  hours, one or a procession, are a `Route` (`Route walk for rector, mabyn priority 5 { ford "…" at ford from hour 13. }`).
  A leg `from watch 0` is from the first, on the night a company comes as well; `watch(clock) >= 0` is not so until that
  first morning.
- `Observe` is what a place shows while its condition holds; `teaches` makes seeing it knowing it. A sign is told
  each time it holds; ambience is told the first time.
- `Objective` is an aim the company is told it might pursue (`toward <place or person>` gives it a lead). For someone
  not yet found, say by where they are gone in after (`toward garret by well_head`): the page leads there, then through
  the rooms not yet seen, to where they are. A long errand is several aims, each with its own place. One that
  only waits, on a day or on the company's own nights, is `toward party`: it leads nowhere till there is somewhere, and
  the page says that it waits, and until when where the clock or the story's own count of days gives it. Condition
  aims on what the company *knows*, never on what happened out of its sight.
  What stands beside a `not` is taken for the aim's guard, and only the `not` for its end: `drained() and not
  lifted(grate)` is for lifting the grate, and is said to be met as an act of the company's lifts it (never as the
  hour does). Where that is the wrong way round, or there is no `not` or more than one, say the end; without it the
  page can say only "Your aim is over", and test/small/aims-ended-told refuses it. `when knows(party, grant) and not
  tollDeaf(party) until not state(chain, up)` is held while the one holds and the other does not, and the page leads
  to what brings the end about and to nothing else. A script says it the same way (`; after …; when …; until …; toward …`).
  Give the steps of one errand one end: as the first is done and the next comes to be held, the page follows on into it,
  and nothing is said to be lost: `ask_her when agreed(party) and not knows(party, cores) until kept(dova)`, and then
  `tell_him when agreed(party) and knows(party, cores) until kept(dova)`. Steps with ends of their own go on from one to
  the next where the next is the one aim that the same act brings to be held. Where it brings several, say which is next:
  `Objective child_carry after child_hear when …`. What two aims are called ties nothing.
  `bin/kyrie inspect --why process <campaign> <aim> [step …]` says which was followed and why, and where none was,
  what to write. An end that is someone's being in a place (`until at(dova, dock)`) is led to by the acts that take
  them there.
  An aim toward somebody who moves on is led by what the company has been told of them: a fact that says where they
  are, `Initially Assert tellsWhere(seen_at_ford, rector, ford).`, taught by whoever saw them go; once they are gone
  from there too, a `Rule` asserts `stale(seen_at_ford)`. With none, the page has no way to lead to them.
  On a row an aim is its first clause: begin with what to do, in forty letters or fewer (`Ask the Rector of Fendley
  why she sent for a stranger` is `Ask the Rector of Fendley`). One that ends in having a thing says so: `until
  holding(party, wand)` leads to whoever hands it over.
  An aim that waits on `not knows(party, x)` is said to be met when x is learned where the aim leads. Where learning
  it puts the aim aside instead (a bounty on one who turns out to guard the valley), name that by a `Query` of its own.
- `Query` names a condition for reuse. `Milestone` gives a peaceful solution its experience; lint advises one when a
  module rewards only fighting.
- Endings (`Ending id "Title" when … "…"`), chapters, `Promise`, `Occasion`, `Route` and the rest are in the manual's
  §10.

The world must keep what the prose claims: a present-tense consequence of the player's act is written to the world,
never only told ([review-2026-11-29-fiction.md](../architecture/mission-22/beta/review-2026-11-29-fiction.md)). Facets
and Atlas colours are inferred from what an act does (teaches, gives, opens a way); authors never declare indicators.

Nor do they report the mechanics. The engine tells an act's outcome from the facts it changed, in one line apart from
the story: `−5 coin · Samwise thinks better of you`. So write no "You are paid ten coin", and no line whose only news is
that someone is grateful. A person's regard for the company is `standingWith(person, actor)` or `grateful(person,
actor)` (`data/rules/bonds.kyr`, `people.kyr`): written there, it is told, shown on the character's page and read by
prices and greetings. A measure of your own is told by nobody. It is told only of someone the company could see think
it. Where they are elsewhere, have them say it when next they meet.

## 4. The scene script dialect

A scene script (`.scene`) is written to be read aloud like a screenplay and lowers to ordinary Kyr, one line to one
declaration. The grammar is `packages/kyr-lang/src/Scene.ohm`, and the head comment of each `scene-*.ts` beside it says
one part's forms; `data/openings/oubliette/opening.scene` is the fullest example. Its parts, in order:

1. **Front matter** between `---` lines: `id`, `title`, `description`, `cast: id (Name), …`, `things: id (name), …`,
   `facts: id (text), …` (things that can be known), `flags: name, …` (relations of the company, such as
   `ivorDeaf` in `data/openings/adit/opening.scene`), `bound: id (name)` (someone the opening binds from the world),
   `carries: 3 matches` (a count a choice spends), `claims:` (what its people hold true, and who holds it; a fact may
   refute one or bear it out), an opening's `gear:`, `harms: the falling weight (1d4 unless a dexterity save against
   12)` (the harm a thing of the script's does, said as a choice's risk is), and `start:` (glossary phrases that hold
   before the first page). A long one goes over more lines, each set in below it: after words of its own it goes on;
   after none it is a list, a line to an item, `home: the house, a place` being `home (the house, a place)`
   (packages/kyr-lang/test/front-matter).
2. **`## Glossary`**: `<words>: <condition>`. `you` is the company, or whoever acts. Pages then use the words: `[when
   the pit is lit]`. A phrase is worth its line where it is said more than once or reads better than its Kyr; a
   condition used once may be said straight, `[when unlit(pit) and you have a match left]`, one with an `or` in it in
   brackets. Naming it, or taking its name away, changes nothing. A phrase of facts alone, or of a measure said to be
   so much (`arrivedAt(captain) == watch(clock)`), is also an act: `(Aled is free)`. A phrase is said once: the same
   words again, whatever their capitals, are refused at the second line.
3. **`## Stakes`**: the situation, written in words (see §5). From the oubliette:

   ```
   MILL HELD: The mill at the ford (at the pit)
       grate: the pit grate; of Kell; resolved when the grate is forced or you have seen the wheel-pit
       water: the race; of the sluice; resolved when the race is dry or the bar is off the shaft
       core captain: Captain Morrow; of Morrow; resolved when Morrow is gone
       turn: Morrow is gone; when Morrow is gone
       done when you slipped out or you were thrown out or Morrow is gone and you are in the yard
   ```

   Each line is an incident: its words; `of` whom; `after` which other incidents; `resolved when`. `core` marks the
   incident that must be resolved; `turn:` and `done when` close it; `left:` says what stands where it is given up. A
   core `resolved when` one thing `or` another, each of them some act's doing, is a choice of ends: the page has a row
   for each, and none of them in the aim's gold (OR-11112). In Kyr it is a `Situation` with such a `Core`. Where the
   ends are to be had with different people, the aim is `toward` all of them (`toward superior, copyist`), and the page
   leads to each, and gilds none, wherever the company stands (OR-13863; `data/situations/great-abbey/lock.kyr`).
4. **`## Aims`**: `id: what the company is told; when <words>; until <words>; toward <whom, or a place or thing>`. Each
   lowers to an `Objective`. For someone not yet found, say by where they are gone in after (`toward Mara Venn by the
   square`). The page finds the way to an act by what the act is asked for, so a story led from its road to its ending is
   a chain of small aims, each `until` one thing that one act does, and a wait for an hour is an aim of its own (`toward
   party`). What would spoil the aim goes in its `when … not …`, never in its `until … or …`, where the page would lead
   to it (OR-13200).
5. **`## Places`, `## Ways`, `## Things`, `## Cast`**: the sets and the people. A way is `<its words>: a stair from the
   pit to the cellar, 20 minutes, open when <words>`, with a `shut:` line. A thing lists its states and its changes
   (`* Cut the bell-rope [taut to cut; when …; refused: …]`). A cast head is `NAME: Their Name, what they are (in the
   cellar)`, with their people, calling, level, pronouns, temper and lines below; one who begins as someone's captive
   says whose (`held by Morrow`).
6. **Pages**: `SCENE THE PIT, LIT at pit when the pit is lit`: the page stands while that is so. `SCENE THE ANSWER with
   hob`, at no place, stands where Hob is, or wherever he goes with the company. On a page: `*told lines*`,
   `NAME. speech`, `[teaches fact]`, and conditions: `[when …]`, `[if …]` and `[unless …]` each take a phrase (`you know
   ledger`) or a condition of the world's (`at(party, green)`).
   An event of its own is `EVENT seen once when …`; it teaches one fact, by an act after its line (`*The stone is
   gone.* (learn stone_gone)`), and never by a bracket. What a place's `.kyr` observes is told before a page's own
   lines: write it on the page, `[teaches fact]` before it, for it to fall in order.
   An ending is a page, `ENDING sat_on: The Hill Sits Down when …`, and says more where more holds: its guarded lines
   (`[when barnPaid(party)] *…*`) stand after the rest and are told with it (`data/adventures/soulby/endings.scene`).
   A told line may set words between asterisks of its own (`*He hums *that* one.*`).
7. **Choices**: `* Strike a match [woodcraft against the draught 25; 1 minute; a match spent either way]`, with
   `success:` / `failure:` and a link (`-> the pit, lit`, `-> back`, `-> next`, `-> again`). A link changes nothing a
   page asks: that the pit is lit is said by the choice that lights it, `(the pit is lit) -> the pit, lit`, and the
   lint names a page a choice may leave shut and the fact it lacks. A link to a page with no `when` opens it. A bracket
   may put someone in harm's way, the player choosing whom: `whoever goes first risks a knock in the dark: 1d4 unless a dexterity save
   against 11`. Acts in parentheses are glossary phrases or Mercy phrases from `data/rules/scene.mercy`: `(Wenna joins
   you)`, `(+30 gold)`, `(pay Widow Arkle 6 gold)`. A choice is named by its label, so other words make it another act:
   one that something reads (`done(<act>)`) says its own name, `[id slip_out; once; …]`, and is refused until it does.
   A check asks one of these: astronomy, brawn, climbing, concentration, deception, digging, insight, intimidation,
   jumping, lockwork, lore, mathematics, mending, perception, performance, persuasion, rites, stealth, trapwork, tumbling,
   wayfinding, woodcraft (or a capability of your module's own).
   A difficulty has one number in all the module's pages: `against his pride 14` in one choice and `against his pride 15`
   in another is refused, and the second wants words of its own (`against his temper 15`).
   A page writes its choices all with `*` or all with `>`, never both: a talk with topics and one check in it is two
   pages with the same person. In a `*` bracket, `when`, `if` and `unless` take what they take on a `>` line, a phrase
   (`if you know nose_clue`) or a condition of the world's (`when knows(party, nose_clue)`).
   On a `>` line a bare label ends at its colon, and what follows is told as it is taken; a colon of the label's own
   wants quotes, `> "Proclaim: the masks are off"`. What cannot be taken back is asked first, `[grave: That is one of
   your three.]`. A few of something to spend, three decrees or three matches, is a kind the company holds, `(-1
   decree)` by each act: it shows among their things, and an act it cannot pay for is not offered. Whether they have
   one of a kind is `holding(party, decree)`; `carries(party, long_key)` asks for one thing declared by itself (`Item
   long_key …`). Each is refused where the other is meant.
8. **Beats**: `* when <words>:` lines the page plays itself when they come to hold.
9. **Talk pages**: `SCENE cavel-rubbing with cavel`, then topics as `> [once] Ask Brother Cavel what the rubbing came
   off`, speech below, and `(learn bell_borrowing)` to teach (`data/goings-on/factors/cavel.scene`). A question that is
   theirs to put, and not the company's, is `> [id captain_who] [asks] Who you are`, put as they are spoken with; what
   may be said to it is `> [answers captain_who] Say nothing`, one answer and no more. A choice that takes time, or
   whose `OTHERWISE:` does something, is an act with them, offered in the same talk. How long is `(an hour)`, `(2 hours)`
   or `(30 minutes)`, with `time` before it if you like.
10. **Thing pages**: `THING egg: the egg, at loft`, then what is seen of it in each state, the first how it begins:
   `HALF FULL. …` is `(egg is half_full)` in an act and `[if egg is half_full]` in a guard. A state is a name of the
   module, so no person or place may have it too. A thing is moved as a person is, `(Assert at(egg, barn).)`, and is
   seen where it is: it needs no state for each place (`data/adventures/crowle/egg.scene`).

A spoken line is tagged by the prose's convention (`says Ysmay`), at the end of its first sentence or where you write
`(beat)`; a parenthetical before it says how it is said (`MARA (to Aled). …`), and one among its words is refused. What
a speaker quotes takes single marks as you write it (`MARA. 'Bump him,' he told me.`) and is told in double. On a page shown only in the dark, a line is told only where it is said to
be heard (`WENNA (through the grille). …`): the lint warns of one that is not.

No Kyr is written on a page. A ```` ```kyr ```` fence is an error in `data/` unless
[scene-fences.json](../architecture/scene-fences.json) names it with the gap it stands in for.

Tools: `bin/kyrie scene lint <file|dir>` (each fault at the script's line; a brick is then put in a small world, and what
stops it is said), `bin/kyrie scene lower <file>` (the Kyr it
becomes: read this when a script plays otherwise than you meant), and `bin/kyrie scene play <file> [--watch] [step …]`
(played from its head, again on each save). A brick is played by itself too, in a hut with a road past it and a
neighbour at each: the first line says what fills each of its sockets, one for another brick drawn from the table by
`--seed`.

## 5. Situations and incidents

**Staging one from Kyr.** A module stages a situation of the library by its name, and binds each of its roles: to a
person, a place, a relation or a measure of its own, or, where the role is a `query`, to a condition or a Query's name.

```kyr
Stage call "a caller at the house" of caller at hall {
  guest bound to hobb.
  due bound to sentFor(hobb) and hour(clock) >= 17.
}
```

- **A condition's role** has `"type": "query"` in the situation's manifest, and the situation declares it as a Query
  asked of nothing (`Query due() means at(party, door).`) and reads it as `due()`.
- **A default** is the situation's own declaration of the role. List the role in the manifest's `optional`, and a
  staging may leave it unbound.
- **When it begins.** `Stage bucket "the bucket" of well at green when been(party, green) { … }` is no part of the world
  until that holds: the command that makes it so brings it in, and its result says so. Without `when` it is there from
  the start, and every start pays for it, so a story the world draws says when. Kept, taken up again and undone, it
  waits as it did (test/small/awaited-stagings).
- **A role found as it begins.** `Stage lost "the lost purse" of purse at inn when lit(party) and at(?who, inn) { loser
  bound to ?who. }` is about whoever is at the inn then: all the condition finds, one of them chosen by the staging's
  identity, and it waits until somebody fits. The company is never chosen, nor anyone who has another part in it; one
  who has joined it only where the condition asks for one (`travelsWith(?who, party)`). Say whatever else matters in the
  condition (`able(?who)`, or it may be the dead). Its `when` must find the variable, by a relation or a query and on
  both sides of an `or`. Its place may be found so too: `at ?here when at(party, ?here) and …` (test/small/found-roles).
- **A brick** (DR-396) is a situation of the library in one file, `data/situations/<id>/situation.scene`, with no
  `module.json`: its front matter says its `order:` (a complication, a situation or a frame), its `stakes:`, and its
  sockets under `bound:`, a line each: `keeper: the keeper` a person, `home: the house, a place`, `…, a way`, `…, a
  thing`, `…, an item` one that can be carried, `…, a mark` a relation it makes so, `near: somebody in the town, or
  nobody` one that may be left empty, and `snag: a complication of belonging` a lesser brick.
  `data/situations/false-tokens` holds `own-kin`; read the two.
- **A beat is heard where the company is:** say so in its scene (`SCENE THE GATE at home when you are at the gate`), or
  it is told to nobody. Its line may name who speaks (`KEEPER (says {keeper}). Shut it.`), and at an arrival put what
  matters in its first paragraph: `data/situations/missing-bell` and `data/situations/open-lock`.
- **Any that fits:** `Stage trouble "a trouble" of any situation about livelihood on river at hut { keeper bound to nell.
  }` draws one from `data/situations/bricks.json`, whose rows are ids by order and by stake (or `{ "brick": id, "on":
  ["lake"] }`), of those whose every role it can fill, keyed by the staging: a row added moves only the draws it wins.
  A socket for a brick is filled by the same rule. A brick holds only bricks of a lower order (test/small/bricks).
- **Any that fits, when it comes** (OR-13789, OR-13790): `Stage under "what waits" of any situation at vault when
  homes(party) >= 1 { leader bound to keeper. }` is drawn as its `when` comes true, by the world as it stands. Until
  then each row is a value, and nothing of it is in the world. The ground is the staging's `on`, or the place's own
  word (`Initially Assert ground(vault, ground_grave).`). A role the staging leaves unbound is found by the
  situation's own `conditions` (module.json), all of them together; a row with a role nobody answers is left out, and
  so is one drawn before. A row whose manifest says `"carries": "word"`, a role that is a fact, goes before the rest
  where the company knows that fact, and is left out where it does not (DR-650). `bin/kyrie inspect --why draw --world
  <seed> -` prints each row's value, or which was drawn and why no other. Read `data/situations/name-asked`; the
  proving specs are test/table-draws, test/name-asked and test/village-under.
- **A favour** (OR-11135) is a complication with an `asker: somebody who goes with you`, in the table with the ground it
  is asked on (`town`, `road`, `indoors`). Whoever asks says by when and who is the worse if it is not done; its first
  event tells the engine so (`({asker} wants it within 3 hours)`), and what comes of it, done or left, waits on
  `favourDue(asker)`, never on a clock read in the brick, whose days begin when it is staged. An answer that is theirs
  says `({asker} is obliged to you)`, and what comes of it is then no sooner than three hours on. Read
  `data/situations/dark-lamp`; the proving spec is test/favours.
- **What a script claims of somebody** its socket says: `asker: somebody who goes with you, never literate` ("I never
  learned to read") keeps out whoever the rules call `literate`, a query of data/rules/bonds.kyr, or `vowed`, in a
  wedding. test/small/claims-agree holds every favour's words to it (OR-13152).
- **Speaking of a role:** `{guest}` is their name, `{they guest}`, `{them guest}` and `{their guest}` their pronoun,
  and `{calling guest}` what their Role says they are ("a carter"). A capital is kept (`{Their guest}`).
- **A role needs a name of its own.** A relation, measure or query named as one of the shared rules' (`settled`) is
  refused where the situation declares it.

A `Situation` says what a bounded scene *is*: the incidents to deal with, which one is the core, where it turns and when
it is done. It lowers to a semantic record, not to rules, so declaring one changes no play (but for `Left`, below); it
gives the tools, the aims and the gold lead something to read. The proving spec is `test/small/situations.test.ts`; the
compiler is `packages/kyr-lang/src/situations.ts` and `situation-order.ts`.

```kyr
Situation ditched "A cart in the ditch" at road {
  Incident horse "the horse, pulling at the traces" of horse resolved when calm(horse).
  Core cart "the cart, sunk to the hub" of cart after horse resolved when state(cart, out).
  Turn "the wheel comes up out of the mud" when state(cart, out).
  Done when state(cart, out) or gone(party, road).
  Left "The cart is still in the ditch." toward cart.
}
```

- **Phases.** The situation is in the first phase whose facts hold: left, done, turned, each incident open (the core
  first), then before.
- **`Left`.** Where the situation can be done with its core unresolved (the company gives it up, or is driven off), say
  what stands: it becomes an aim, held while that is so, with the situation's own history. In a script's Stakes:
  `left: Captain Morrow still holds the mill at the ford.; toward the yard`.
  `Done when` is asked now, not remembered, so "walked away" is a fact a Rule asserts once, never `not at(party, home)`
  alone, which would lapse as they came back. The lent lamp (data/situations/lent-lamp) is the pattern.
- **`after`.** `Core cart … after horse` opens the cart only once the horse is resolved. Write the order here, never in
  the acts' own `Requires`. The compiler finds each act that *serves* an incident (its success writes a fact the
  incident's `resolved when` reads) and makes it wait as if it had said so. Waits on an unknown incident, on itself, or
  in a ring are refused at load.
- **The lint** (`Situations.lint`, run by `bin/kyrie lint`) asks for a `Turn`, a `Core`, and incidents something can
  resolve. It warns when an `after` has no act to hold: only an `Action` counts as serving, so a `Change` declared
  inside a `Thing` does not (write the step as an `Action` when it must wait).

**What the tools show.** `bin/kyrie inspect --why process <campaign> <situation> [step …]` tells its record: where it
is written, who takes part, its phases, `cart waits on horse`, `cart served by heave`, the phase now, and each step
that advanced it. Of an `Objective`, by its id, it tells what ended it, which aims could have followed and which did.
`bin/kyrie inspect --why command <campaign> [step …]` tells each command played:
the act and the line it is written at, who it bound, the incidents it served and resolved, the phases it moved, every
fact it changed, and what was told. From the walk-through in §11:

```text
command 1: ditch__heave(party,country__lane) (success)
  act: ditch/heave, written at data/situations/ditch/situation.kyr:17
  served: ditched's cart (core: the cart, sunk to the hub), written at data/situations/ditch/situation.kyr:23
  resolved: ditched's cart (core: the cart, sunk to the hub), …
  advanced: ditched cart -> done, …
  changed: + state(ditch__cart, ditch__out)
  told: The wheel comes up out of the mud. The carter presses two coins on you.
```

`--why fact <campaign> "<fact>"` says why a fact holds or not, and `--why placement --world <seed> <id>` why a
placement won.

**Shape a situation as a knot.** The owner's direction for openings and situations (OR-8733): at least three things
to do to resolve it; a way to talk, a way to fight, a way to trick or pay; each a change the world keeps. The
oubliette, the hole (`data/situations/hole/situation.kyr`), the ravine and the undercroft are worked examples. Avoid the
stale forms: a hearing as the default crux, a payer-and-payout ending, an aftermath only told, a problem that waits
politely forever.

## 6. Talk

Conversation as it stands: a person has topics; the company opens a talk with them; the page draws that person's
topics alone, and beside them the way out of the talk. A talk is over with the last thing there is to say, or with
anything done that is not theirs (`src/campaign/talk-over.ts`), so a rule that waits for `not addressed(them, party)` goes
off then; a line of theirs for it is a `Farewell`. Long answers are said three things a turn, the rest asked for
(`doc/features/I-play/talk-focus.feature`). It is moving toward one scrolling page and then an engine-owned dialectic
(OR-149, OR-165); write topics and acts, not page layout.

- **A topic** is declared at module level, not inside the `Person`, and must have a `when`:

  ```kyr
  Topic thanks with carter "Ask the carter where he was going" when state(cart, out) once {
    Says "'To the mill, before the rain.'".
  }
  ```

  In a scene: `> [once] Ask the carter where he was going`, then the speech.
- **What teaches.** `On discuss { Assert knows(actor, fact). }` in Kyr, `(learn fact)` in a scene. Teaching is not
  payoff by itself: give the fact a reader (another question, a route, an inference, an act it opens). The consequence
  census counts what a topic opens, not its own recall ([data/README.md](../../data/README.md), "Conversations that
  move something").
- **What is put together.** `Inference meant from tea, trunk and hands "Put the tea, the trunk and the hands together"
  says "…".` gives the player the act of drawing a conclusion: offered once every fact it rests on is known, wherever
  they are, and never again (`when …` asks more; `{ … }` in place of the full stop does more). What it comes to is
  learned, so declare it beside it: `Discovery meant "…"`, its words as the notes keep them. Use it where drawing it
  is a pleasure; a thing plain the moment it is seen stays a rule that `teaches`. `quittance/q_wake.kyr` has one.
- **What differs from world to world.** A die drawn as the world is made picks a row of a table: `Initially Set
  wrongStone() to (1d4).`, each row's number and facts beside it, and one Query that finds the row (`drumble/site.kyr`).
  What is seen, a rule and an ending can say which it was (`{?s}`); an act's words and a talk's cannot.
- **Questions.** A topic put `once` is a question; topics `answering` it are its answers, offered under "Your answer".
  A question whose condition is `addressed(nell, actor)` is put by the person when greeted. An action with their
  `Speaker` that `Requires asks(nell, actor)` is an answer that may not come off (manual §5).
- **Trials.** A `Riddle` is a question put by someone with its answers, one said `rightly`. An answer may be tried
  instead: `Answer lift "Lift it" by check(actor, brawn, dc_fair) "It comes up." otherwise "It stays.".` Each is a
  row with its odds; the trial is met once, solved where the check is made and answered wrong where not; `Again`
  gives a second try on new grounds. Three ways at most, by three faculties (test/trial.test.ts).
  One to read: Honoria's arm-wrestling (data/goings-on/circus/art.kyr). Keep a way's label short, so that its odds
  fit beside it on a phone.
- **Promises.** `Promise id "…" to person kept when … broken when …`, made by an act or topic asserting
  `promiseMade(id)`; it stands as an aim until kept or broken (manual, "A promise made").
- **A person with much to say** goes in a `.persona` file: front matter (person, name, at, role, people, pronouns,
  manner, persona words), greetings, a farewell, and a `SCENE … ` of topics (`data/adventures/latethunder/` has
  examples).
- **Experience.** A skill check in conversation earns experience (compactification).

The dialogue should be drama, not an information desk: start in the middle, in speech ("What people say" in
[plain-prose.md](../authoring/plain-prose.md)).

## 7. Generation and placement

**Deem tables** are weighted, conditional choices: `data/generation/tables/*.json` (names, peoples, trade, treasure,
wealth, creatures, weather…) and a module's own `tables.json`. A table names a `discriminator` and groups of options,
each a value or `{ "__weight": 3, "__value": "wolf" }` (`data/situations/den/tables.json`). A module's
`templates.json` composes them with expressions (`=lookup(denFamily, #terrain)`, `gen(den_hoard)`).

**Kyr templates** (`.kyrt`) are ordinary Kyr in groups: `--- <group> <option> <weight>`, holes in braces
(`{town}`, `{m}`), drawn per place (`data/generation/town/`, `wild/meetings.kyrt`, `deep/`, `works/`). Each group draws
by its own key (`src/world/kyr-template.ts`, held by `test/small/keyed-draws`), so:

- a new group anywhere changes nothing else drawn;
- a new option, or a changed weight, changes that group's draw and only that group's.

That makes a new template group the cheapest way to add variation to every world. The loop is in
[variations-with-deem.md](../../packages/kyr-lang/doc/user-guide/introduction/variations-with-deem.md): change the table
or template, `bin/kyrie lint <file>.kyrt` (it tells a line that is not Kyr where it stands), `bin/kyrie world <seed>`
(it compiles every template; a mistake fails here), then `bin/kyrie play --world <seed> --as human/thief/Wat "<label>"
zzqqxx` to see it offered (an unmatched label lists every choice). `bin/kyrie deem browse|sample|compare` is the Deem
workbench. **The shape of a place** is a template too, in the words of
[Graphs from children](../design/2026-12-30-graphs-from-children.md); `bin/kyrie deem place <file.json>` prints one.

**A great place** (a castle, an abbey, a town, a deep) is patterns joined to one another, each a template of its own
([A pattern language](../design/2026-12-30-a-pattern-language-for-architecture.md)). `data/generation/great-places.json`
holds one of each kind: `bin/kyrie deem place data/generation/great-places.json castle --keys a,b`. Its words, beside
those of one floor (`src/topology/place-forms.ts` and `place-words.ts` list them all):

- `realm('keep', 'guarded', …)`: these places are one, and for these people (public, guest, household, guarded,
  secret). A place in no realm is for anyone. The draw is refused where somebody must go through a realm more shut than
  the one they go to, so a bridge between two realms is in one of them, and a room behind a hidden door is `secret`.
- `port('serve', 'buttery', …)` in a part, and `join('walk', 'hall.serve', 'kitchen.dish', …)` where the parts are put
  together. A name that is not one is refused with the names there are.
- `up('stairs', …)`: floor over floor, rising, as `down` sinks.
- `built('old_rite', …, 'shrine')`: refused where a room goes without what the tradition says it must have. The table is
  `data/generation/traditions.json`, which a file of templates names under `traditions`: what each role `gives`, and what
  each `wants`, by tradition (`all` for what holds in every one). A want is a number, the most ways off it may be; or how
  it lies: `within`, `lies` (below, level, above), `past`, where whoever comes must pass it first, and `round`, where it is
  on a way round (or, false, on none). Give the tradition its ground plan, which is what anybody sees first. The last word of
  `built` is the place's heart, the room the rest is for, and the tradition's `heart` wants are held of it whatever it is.
  So a shrine and a hall of one people are put together alike, and a new tradition is a line of the table that asks
  something of the heart that no other does. `doc/authoring/examples/two-traditions.json` builds one set of rooms in two.
- `after('fallen', …, {at: 'founder'})`: the same place when this has befallen it (abandoned, burned, drowned, fallen,
  turned, held, added, parted, dug, overgrown; `src/topology/place-events.ts` says what each does). Rooms keep their
  names, and one that is lost is there still, behind ways that must be made.

A kind wants several ground plans, and slots that may be left empty: one plan with other rooms in it is the same castle
again.

**Who can be hired in a first town** (DR-487). `data/generation/scenes/travellers.kyrt` holds somebody of each calling,
written only where the town has nobody of it. A person of the town who would come along says so in their own section
(`>> comes ranger`), and is counted first.

**Somebody sent to find the company** (`data/rules/messengers.kyr`; its head says how to write one). The shared rules
bring them by the road, in to the company as it wakes in a bed, and home again with its answer. A messenger is then a
`Person` who is nowhere, three facts (`speaksFor`, `comesBy`, `rides`), a rule of when the company has been heard of
that asserts `sentTo(them, party)`, and a question with its answers. `data/goings-on/college/rider.kyr` is the first;
`test/small/messengers.test.ts` has the smallest, a boy with a bill.

**A building kept as a record** (DR-665). `data/structures/<id>.json` has a building's rooms, its ways, and what lies and
stands in it (its type is `Structure`, packages/kyr-cartographer/src/structure-types.ts). A situation that names the file
among its `source`, after its own, has every room as a place and every way as a passage, by the record's ids. The
situation declares `house`, what they are within, and `outside`, where a way with one room goes, and then writes its
people, things and scenes in the rooms. In open country `house` is a `site`, not a `building`: the page would take the way
in for a journey, and raise the country's map over the first room. Neither a room nor a way is written twice.

- A way that is `locked`, `barred` or `fallen` has a thing on it, `<way>_shut`, whose other state is `open`: an act that
  opens it asserts that. A lock can be picked or forced without a word from you.
- A way that is `hidden` is found by searching the first of its rooms, and shows the record's `seen`. A Topic may teach
  it: `Assert knows(actor, <way>_found).`
- Its mouth is a list of stretches: one for a door, one for each leg of a way with a bend, one on each floor for a stair
  between two. The first touches the first room, and the last the second.
- Add the record to the setting's `structures` (src/canon/setting-install.ts), and the map inside the building is its plan.
  test/stately-home.test.ts says where a record cannot be walked, or has a thing standing in a doorway.
- Which land has which is the table `landStructure` in data/generation/tables/places.json, a row for each land and story: a
  country with that land has one of its row's stories, on a site of its own. A shore is read before the terrain. The site's
  kind goes in the group `structure` of `siteKind`, with a noun, and in data/generation/scenes/sites.json; its ground is in
  src/world/land/atlas.ts. test/small/land-structures.test.ts says what a row lacks.
  Each of its endings is noised from `outside`, to be heard of in the next town (`noised`, data/rules/discovery.kyr).
- `data/situations/stately-home` is the example, and `tide-bell` and `smiths-beat` those whose ways open and shut.

**A building that a country lays for itself** (OR-13879). A situation may name a file of `data/structures/laid` in its
`source` instead of a record. The file says how one of a kind is laid: the patterns, the place among them, and `called`,
the word the situation has for the first room of each role (or of the first of several roles, where a draw may have one
or another). `ways` has its word for the first way of a kind, as a castle's `crawl`: then `crawl_found` is the fact that
finds it. `open` names what stands open here though it was drawn shut, as a bridge that is let down by day. The rooms and
ways so called are the only ones the situation may speak of; the rest are there under the names they were drawn by. Each
installation has one of its own by its key, which a game kept has too.

- A country should not pay for a building nobody has come to. Write its road as a situation of its own, and let that
  one `Stage` the building `when at(party, outside)`. `data/situations/abbey-road` and `great-abbey` are the example,
  `academy-road` and `great-academy` the next, and `castle-road` and `great-castle` the one with two ways in.
- A room that the country is seen from says so: `Initially Assert lookoutOver(top, outside).` What is seen is the
  country's to write, for a kind of site that has a lookout (`RegionSights.kept`).
- The rules for a building kept as a record hold here too: `house` is a `site`, and `outside` is where its gate opens.
- A row of `landStructure` with no story to it needs no endings.
- A story told by its rooms sends the company to one that it has not seen, by ways that differ every time. Let somebody
  tell the ways, or the page leads through every barn: a rule asserts `leadsVia(fact, ?w)` of each way within the
  house, as `ways_told` does in `data/situations/great-abbey/lock.kyr`.

**Story-shapes** (DR-396). The choice an adventure turned on, taken out of it as a library situation whose people and
places are roles, can be met anywhere. A first town may draw one (the `shape` group of
`data/generation/town/uneasy.kyrt`), and the land grows them:

**The land's chains** (`data/generation/wild/chains.kyrt`; its head says every word it takes) grow a place on a ground
of the country, somebody there, and a story of the library as theirs. To add one: the situation, its roles in
`picayunes.json`, and the chain, written after the rest. `bin/kyrie lint data/generation/wild/chains.kyrt` says what is
wrong at its line.

- A root that says `>> home <Name>` may be the one drawn for the first town's own hex; with `always` after the name, one
  stands there in every country with the village, beside the one drawn. `>> glimpsed <words>` is what of it is seen after
  dark from the edge of that town's wild by a company that has been below, which tells them of it as the town would.
- A story is heard of in the nearest town, beside its `Stage`: the fact as they tell it, `Initially Assert leadsTo(…)`,
  a Topic with one of the town's people (`{innkeeper}`, `{merchant}`, `{priest}`; `{town}` its name; never its
  traveller, who may go along with the company) and an Objective. Say what they would know, never what only going there
  shows. Bind the situation's optional role `near` to the same person, and give it a Topic with `near` for each way it
  ends (see the next: `and not toldBy(near, actor, <fact>)`). Where no town is within eight hexes none of it is written;
  the first town hears of none.
- What was done is heard of in the next towns, wherever it was done (a story, a bounty, a town's trouble). For each way
  it ends write the fact, as people there would tell it, and a rule: `Rule rim_off_out when rimCut(keeper) { Assert
  noised(rim_off, home, shop_talk). }`: the fact, the place it was done in (a town, an old place, a place the land
  grew), and whose talk it is (`inn_talk`, `shop_talk`, `shrine_talk`). A day later that person in each of the two towns
  nearest has heard of it (`heardOf(who, rim_off)`, which any rule, topic or greeting may read) and can be asked what is
  said of the place. One with words of their own for it has a Topic of yours: add `Assert ownWords(near, rim_off).`
- A promise or a loan between two of the town is an act the world keeps: a fact with `doneBy`, `doneTo` and `doneAgo`,
  `witnessed` by whoever saw it, and `owedFor` until it is made good or let go: `letGo(word)`, of that one and no other.
  A story that has a quarrel made up, and need not know what was owed, asserts `letsOff(to, by)`: all that is owed that
  day is let go, and what comes to be owed after is owed. A story that has
  either of them reads `owesWord(who, to)` or `standsOwing(who)`, and never the story the promise was of (DR-616;
  `data/situations/unkept-word`, test/one-cast).
- A line that says where somebody is teaches it as well: `Assert toldWhere(party, giver, home)` (services.kyr). An aim
  toward somebody the company has not seen, nor been told a place of, leads nowhere, whatever the words said (OR-13721).
- In a scene, that is the mark of how it ended, and needs no other: the glossary says `the fine is paid: noised(fine_paid,
  home, inn_talk)`, the act `(the fine is paid)` makes it so, and every page reads it. Who has been told is `[if you have
  yet to tell near of heifer out]`, never a flag (data/situations/pound-heifer).
- What somebody believes, and is wrong in, is a claim they hold (`claims:`), and what tells against it a fact that
  `refutes` it: `(you tell keeper of short)` shakes them a degree, a second fact has them let it go, and `(the farmer
  carries word to {keeper})` has one person take what they hear to another (data/situations/founders-bushel).
- An element's own Kyr is a few plain shapes (a Person has no hours, a place no things). What changes, or goes by the
  clock, belongs in the situation it stages, which is a scene or ordinary Kyr (data/situations/pound-heifer,
  data/situations/peat-man).
- Its specs: the story in a Tiny world (test/picayunes), its line in `Wild.plays` (test/wild-meetings), and
  test/lake-elements, which holds every chain to the same.
- It moves nothing drawn before it, but a country that has it is another world: a kept trace there is re-pinned (§10).

**Names** are drawn, not invented: `bin/kyrie suggest names [--kind given|family|place] [--people p] [--like
<adventure>]` draws free names in a people's manner, and `bin/kyrie names <Surname> <Place> …` says whether each is
free (one world holds every adventure, so a surname or place-name belongs to one).

**Treasure** is rolled on Deem tables, never placed (compactification): a find's worth comes from a table
(`data/generation/tables/treasure.json`, a module's `hoard` from its own tables), not a literal in the Kyr. A person
paying for a service (the carter's two coins) is not treasure.

**Mercy** holds the setting's macros and phrases. `data/rules/scene.mercy` defines the parenthesised acts a scene may
use (`Phrase gold(who, n) reads "+{n} gold"`); `voices.mercy` defines `Macro voice(…)`, used as `Use voice(…) as id.`;
`perks.mercy` says what each perk does (`Grant second_wind.` lets its holder do an act of the fight's, `Reroll ones.`
throws their 1s again). Add a phrase when many scripts would otherwise write the same Kyr.

**Placing a situation in a world.** A scenario record in `data/scenarios/` says what a situation needs and binds it:

```json
{ "version": 1, "id": "ditch", "name": "A cart in the ditch", "instances": 1, "weight": 1,
  "places": { "town": { "settlement": "any" }, "road": { "way": "near:town" } },
  "modules": [{ "id": "ditch", "bundle": "../situations/ditch/module.json",
    "imports": { "party": "@party", "road": "@road" } }] }
```

`places` asks for slots (`{ "site": ["cave", "barrow"] }` for a wild site, `{ "way": "near:town" }` for a road,
`{ "settlement": "any" }`); `hooks` say how word travels (`"channels": ["road", "tavern"]`); `"lazy": true` realises
it only when reached. Listing the file in `data/scenarios/library.json` makes the assembler consider it for every
generated region (`src/world/world-assembler.ts`). `bin/kyrie world <seed>` then shows `fits ditch` and, where it was
chosen, `ditch <- ditch: town=s4, road=s1_s4_way`.

**The cost of a library entry.** The assembler chooses among the scenarios that fit, so a new entry changes which
scenarios other worlds get and where, and may renumber their sites. Every kept trace, golden walk and world canary that
plays a world where the new entry lands can move. Prefer, in order of cost: a module played in a probe campaign; a new
group in a `.kyrt` template (moves nothing else); a `when` on an existing option; a library entry, landed with its
re-pinned traces.

**Kits** (`data/kits/<id>/kit.json`) fit to a region by slots with `is`, `requires`, `prefers`, draw from `proposals`
tables, and state what they `provides` and `claims`. A slot's three are asked together: a name that is no slot's
(`?home`) is one thing throughout them, and nothing to the next slot, so what a later slot needs is bound by a slot of
its own; a slot may name only those before it (OR-10485).
**Adventures** are installed as provinces of the first country
(`data/adventures/countries.json`; `bin/kyrie countries --diff` shows what a change moves). What is told of one at home
once it is over stands there too, as its `after`: `talk`, `told`, and under `by` each way it may go with the `endings`
that are that way; an ending no way names falls to the first two. The adventure's own files say nothing of it
(OR-13245). The reference game itself
(the first town, its woods and the first deep) is mostly generated: `src/world/reference-settlement.ts`,
`data/generation/town/` and `deep/`, and `data/origins/reference.kyrt` for what each reason opens there.

## 8. Voice and prose

Place and thing text stands in Kyr beside what it describes; what anyone might say at a happening in
`data/voice/*.json`, chosen by the most specific `when` (bond, manner, species, time, land…) and a hash of the moment,
so the same moment always reads the same.

The rules, in short ([plain-prose.md](../authoring/plain-prose.md)):

- Ordinary events (an act's result, a journey, a generated description, a greeting) get plain, exact, literal English:
  who acts, on whom or on which thing, and the result. No simile or wry aside on an ordinary event; no invented detail
  to sound particular; a plain line met twice is not a fault.
- Remarkable moments keep remarkable sentences: a wonder, a climax, a named character's own speech.
- High, purged of the gross (DR-589). Make a horror dreadful by what it was, wants or has silenced, never by rot, slime,
  insides or stink. A wound is said once. Dung on a drove road is the world's own, and stays. Let small kindnesses have
  something old behind them, and do not explain it.
- Empty words are an obstacle. Avoid "X, and Y, and Z" chains, "someone/something", and the "as if" tic.
- A turn says at most three things: an act, a speech, one sensed event.
- Read it aloud. `bun scripts/teleplay.ts` and `bun scripts/radio.ts` turn a play into a script and audio.

What holds it, in `test/small/`:

- `prose-lint` holds the banned expressions out of ordinary prose, and the first hour's recorded pages free of unfilled
  slots and doubled words.
- `clause-load` and `empty-words` ratchet the first hour's prose (origins, the town, generated places, voice tables):
  it may grow lighter, never heavier.
- `heard-lint` counts the tellings a listener cannot follow, a person spoken of before anybody has said them (DR-407),
  and holds every opening at none; `bun scripts/heard-lint.ts --life 30 --world s0 --as human/warrior/Oswin` plays a
  life and lists its own, with everybody first said by a bare name.
- `corpus-words` holds the whole corpus's words under the budget (the top of this guide).
- `colour-grammar` keeps words out of hues.
- `bin/kyrie scene lint` gives prose advice at the line (`script speech cluster`, `script turn`), and
  `bin/kyrie voice repeats <module dir>` finds your own phrases said again and again.

An authored adventure is its author's: the ordinary-prose lint reads shared rules, voice tables, generation and
origins, not adventures.

## 9. Paintings, the encyclopedia and handbooks

**Paintings.** A place is painted by what kind of place it is, read from the words of its name and id
(`data/paintings/scenery.json`, read by `src/ui/scene-kinds.ts` and `src/ui/scenery.ts`). Name places as what they are.
An author's own choice goes under `places` in `scenery.json`. Indoors and underground places are painted from within. A
person's portrait is chosen by calling (`Role`), not by name: portraits show callings. A child's Role says the years
("a girl of nine"), or a grown sitter is painted. Commission a painting only for a calling the corpus lacks. The
owner's sitters (`assets/sittings`) are chosen before the old masters for whoever they fit. A new one is brought in so:

1. Record in `data/paintings/seen.json` what it shows, how far down the face is, the callings it sits for, where it
   looks (`gaze`: left, viewer or right, as whoever looks at the picture sees it), and a child's years, the fewest and
   the most (a child sits only for somebody whose words say a number between them). One painted from further off than
   the rest has `near`, the part of the picture that brings it to their distance.
2. `bun scripts/bg-import.ts`, then `bun scripts/paintings.ts assets/portraits`.
3. Cut it out with `python3 scripts/sitters-cut.py`, which measures where its paint is too (`data/paintings/paint.json`:
   a page sets a figure by that), and look at the copy whole, over light and dark. One on a lit ground
   wants a matte in `assets/mattes`: the script's header says how those were made.
4. Where it could be of a company, write its callings in `data/paintings/company.json` and make its figure with
   `python3 scripts/sitters-figures.py`, which sets every head level and of one size. Name it there under `heroes` if it
   could be the hero of a life, and under `standing` as low, middling or high: whoever is played is painted by these.
   The script measures the figure as it makes it (`data/paintings/figures.json`: how far it reaches, where the painting's
   edge cuts it, what colour it wears), by which a company is composed; name it under a theme or more in
   `data/paintings/themes.json` (divinity, virtue, fiction, archetype), and look at it in the lookbook's title spreads.
   Where they look well beside somebody, name the two in `data/paintings/pairs.json`, and who stands before.
5. Count what goes against people's words with `bun scripts/likeness-census.ts`.

`bin/kyrie suggest paintings [--terrain t]` lists painted places no place uses yet.
The images live in `assets/` (not in sparse worktrees); [the registry](../paintings/registry.md) is generated.

**The books' opening plates.** A picture in `assets/illustrations` opens one chapter of the encyclopedia: name it in
`data/paintings/openings.json` with what it shows, then print it in the books' ink with
`python3 scripts/book-openings.py`.

**The encyclopedia** is built from the catalog, the canon and the corpus (`src/handbook/encyclopedia*.ts`):
creatures, peoples, callings, perks, wonders (`data/generation/scenes/wonders.json`), and how things are filed
(`data/rules/encyclopedia-kinds.json`). A scene's `[[wikilinks]]` are resolved to entries. `bun run author` (the
rope-works, `scripts/author-serve.ts`) serves the page on this machine, rebuilds the books whenever a `.json`, `.kyr`,
`.mercy`, `.scene` or `.kyrt` under `data/` changes, and lets each entry open the line it was read from. An engine
change needs a restart.

**Handbooks.** `bin/kyrie handbook` regenerates the PHB, DMG and MM audit (`doc/handbook/`): every rules entry and the
status the game gives it (faithful, adapted, Kyr, not playable, unreachable). Run it after a catalog or rule edit.
SRD-accurate changes land without a per-case ruling; rules work goes by proof slices, never a catalog import.

## 10. Testing content cheaply

Climb the ladder from the cheapest rung, and stop when the question is answered. A failure higher up becomes the
cheapest reliable test lower down.

**A Tiny fragment** (`test/support/tiny.ts`) proves a mechanism in a world of one module, in about a second: no
country is drawn. Ids are the module's own under `t__`; the company must be `party`.

```ts
const t = await Tiny.start(kyr, { horizon: ['probing'] });
await t.play("Hold the horse's head");
expect(t.journey.offers('Put your shoulder to the wheel')).toBe(true);
```

`horizon` names the shared-rule packages beyond the kernel the fragment reads; a read beyond it fails and names the
package (a `Thing` needs `probing`). Omit it to load every shared rule (slower).

**Lint and compile.** `bin/kyrie compile <module.kyr>` prints the lowered module or the error at its line.
`bin/kyrie lint <campaign.json>` loads and lints a campaign in some four seconds, and `bin/kyrie lint <file.kyrt>` one
template by its grammar in one or two, which is enough for a line added to it; `--world <seed>` lints a whole generated
world (about 20 s). `bin/kyrie scene lint <dir>` lints a module's scripts, all of them at once: one named alone takes
what its neighbours declare for unknown (OR-12944).

**Play by the labels a player sees.**

- `bin/kyrie play <campaign.json> [step …] --choices` plays, then lists every choice.
- `--probe "state ditch__cart ditch__out"` asks a fact after the steps, and `--probe "hour clock"` a measure.
- `bin/kyrie play --world <seed> ">region__s1_s4_way" …` travels straight to a place in a generated world (`>` means
  go there).
- `bin/kyrie reach <campaign>` plays a curious player and lists what it never reached.
- `bin/kyrie forecast <campaign> [--callings warrior,mage]` says how each band would go against novices of each calling.
- `bin/kyrie inspect --why …` explains (§5).

**Revise a line where it was met.** `bin/kyrie revise keep <name> --world <seed> "<label>" …` (or a campaign, or a kept
play) plays to a moment and names the file and line of all it told; `revise where <name> "words"` names those of any
line on the way. Edit it there, then `bin/kyrie revise again <name>` plays the same choices and sets what is said now
beside what was said, with whatever else changed on the way. Where the edit changes the way itself it says PARTED, at
which step and why, and plays no further. What does not compile is said at its line in your own file.

**A probe campaign.** A situation or site has no campaign of its own. Install it in a small country of its own under
`test/fixtures/<id>/`, as `bin/kyrie new site <id>` writes for a site. Then a spec walks it with
`Journey.start('test/fixtures/<id>/probe.campaign.json', '<id>')`, `j.play(...labels)`, `j.page` and
`j.campaign.world.one('state', 'ditch__cart')`, in about a second.

**Adventures** have their own scaffold and checklist: `bin/kyrie new <id> "Title"` (refuses a taken id), `bin/kyrie new
scene|item|chapter|character <id> --in <adventure>`, and `bin/kyrie verify <id>`, which runs compile, lint, names,
repeats, tests, traces and reach, and keeps each kind of evidence apart ([checklist.md](../authoring/checklist.md)).
`verify` takes an adventure id only, not a situation.

**What an adventure's spec can say** (`data/adventures/<id>/specs/*.kyr`, run by `bin/kyrie test <id>`). A `Spec` begins
a life on its seed and says one thing of it, names as the module writes them:

```kyr
Spec paid "the way down is shut until Malvane is paid" seed "halcyon-paid" {
  Expect no choice "To the landing pad on Tethys IV".
  Coin 12.
  Play "Pay Malvane's berth fees".
  Expect state(shuttle, free).
}
```

| Step | Does |
|---|---|
| `Play "…", "…".` | takes each choice by its label, or a walk of `specs/walks.json` by its name (`Play arrive.`); `">green"` goes to a place by its id, however the page words the way there |
| `Fight "…".` | takes a choice that begins a fight, and fights it out |
| `Roll pass.` / `fail.` / `free.` | how every check comes out from here on; `free` gives the die back |
| `Coin 12.`, `Give lamp to party.` | the company's coin, or a thing, without the steps that would |
| `Put party at cellar.` | someone set down somewhere |
| `Given state(shuttle, free).` | a fact made so. A way or a rule that waits on it answers with the next press, not at once |
| `Given measure wrongStone() = 3.` | a figure set, as a die drawn when the world was made |
| `Mark page.`, `Mark hour(clock).` | keeps where the page, or a measure, stands for a claim after |

| Claim | Holds when |
|---|---|
| `Expect choice "…".`, `Expect no choice "…".`, `Expect 2 choices "…".` | the page offers it, or not, or so many of it |
| `Expect state(shuttle, free) and not at(party, dock).` | any condition of Kyr's |
| `Expect measure hour(clock) = 8.`, `… >= 2 more.`, `… = 5 less.` | a figure, a bound, or a change since its mark |
| `Expect asked "…".` | the last step asked first, in these words (a `Grave`) |
| `Expect told "…".`, `not told`, `told once`, `told since`, `not told since` | the page said it, or did not, once, or since `Mark page` |

One claim of the page's words to a spec: what a line says is the author's to change, and the lint holds it. `Opening
<name> with bard, warrior { … }` declares a beginning that specs share (`from <name>`).

**What a content change moves, and how to keep its cost low.**

- `bun scripts/test-changed.ts --list` says which specs a change reaches. Data is read at run time, so a change to one
  situation reaches a large part of the suite, and most of it is CI's. A change in a path of its `moving` pattern
  (`data/generation/`, `data/kits/`, `data/rules/`, `data/origins/`, `data/scenarios/` and others) runs the world canary
  (`test/canary.json`) too. Use `--list` here and leave the walks to CI.
- **Kept traces** (`test/fixtures/traces/`) replay a recorded game step by step, held to where it came: a change that
  alters the world underneath without changing where play goes leaves them as they are.
- **Led lives** ([workflow.md](workflow.md#led-lives)): `bun scripts/census/met.ts [--moves=n] [seed…]` plays lives led
  by the page alone and lists the foes, things, sites and spells they came upon; the nightly holds it.
- **The content flow** ([content-flow.md](content-flow.md)): `scripts/support content` reads the things, spells and
  kinds of creature through their stages (defined, usable, aligned, placed, useful, integrated) and lists the kinds
  stuck before each. Pick a slice from those lists, and read that page before adding to a catalog. `bun
  scripts/census/weakness.ts --kinds --spells` says, for each kind of harm, the placed kinds the worse for it, and for
  each offensive spell the placed kind it out-damages its caster's plain weapon against. `bun scripts/census/cycles.ts`
  prints each cycle of `data/catalog/cycles.json` with its holes, and the grid of kind by axis (staff, ring, blade,
  wand, creature, spell against school and energy): its gaps are the queue for content made as a cycle.
- **The world gate** (`bun run quantity`) and **the experience gate** (`bun run quality`, from one replay of the golden
  walk) read the world's numbers; never widen a band to pass.
- **Write properties, not transcripts.** Assert the phase, the fact, that an act is offered or not, that a line
  `toContain` its key words; not a page's whole text or an exact transcript. A property survives the next author's
  change elsewhere; a transcript breaks on it.
- Pay only for the semantics under test: a Tiny fragment for a rule, a probe campaign for a module, a generated world
  only for placement.
- Every new spec lands with its kept time in `test/timings.json` in the same commit, and no push-lane spec may take
  over ten seconds. See [workflow.md](workflow.md).

## 11. A worked walk-through: a cart in the ditch

This adds one small situation, a carter's cart stuck in the ditch beside a road, and takes it from file to a generated
world. It is an example: the content is not in the repository.

**1. Prove the mechanism in a Tiny fragment.** Write the module body into a spec under `test/small/` and assert the
phases (as `test/small/situations.test.ts` does): the cart is not offered until the horse is held, then `cart`, then
`turned`, then `done`. Two things to know: a `Thing` needs `horizon: ['probing']`, and a `Change` inside the `Thing`
does not count as serving the cart (the lint warns "waits on horse, but no act serves it"), so the heave is an `Action`.

**2. Write the module.** `data/situations/ditch/module.json` (as in §2, with `"source": ["situation.kyr"]`) and
`data/situations/ditch/situation.kyr`:

```kyr
Module ditch "A cart in the ditch" {
  Description "A carter's cart has slid into the ditch beside the road, its horse still in the traces.".
  Entity party: group "Your company".
  Place road "the road" is room.
  Relation calm(entity).
  Person carter "the carter" at road { Role "a carter". Peaceable. }
  Thing cart "the cart" at road {
    State stuck "A cart leans in the ditch, one wheel sunk to the hub.".
    State out "The cart stands on the road again.".
  }
  Entity horse: entity "the carter's horse".
  Action soothe "Hold the horse's head" at road {
    Requires not calm(horse).
    On success { Assert calm(horse). }
    Result "You hold the bridle and talk to the horse until it stops pulling.".
  }
  Action heave "Put your shoulder to the wheel" at road before cart {
    Requires state(cart, stuck).
    Time 10 minutes.
    On success { Retract state(cart, stuck). Assert state(cart, out). Increase quantity(actor, gold) by 2. }
    Result "The wheel comes up out of the mud. The carter presses two coins on you.".
  }
  Situation ditched "A cart in the ditch" at road {
    Incident horse "the horse, pulling at the traces" of horse resolved when calm(horse).
    Core cart "the cart, sunk to the hub" of cart after horse resolved when state(cart, out).
    Turn "the wheel comes up out of the mud" when state(cart, out).
    Done when state(cart, out).
  }
  Goal false.
}
```

**3. A probe campaign.** `test/fixtures/ditch/country/` holds a country module (a region within `imbar`, a
settlement, a room `lane`, `Company party "Your company" of 1 at lane.`, exporting `party`, `region` and
`road: "lane"`), and `test/fixtures/ditch/probe.campaign.json` installs it, then the ditch with `party` and `road`
bound to its exports (the `modules` list in §2), with a test company of one. Copy the shape `bin/kyrie new site`
writes.

**4. Lint, play, probe, explain.**

```sh
bin/kyrie lint test/fixtures/ditch/probe.campaign.json
#   test/fixtures/ditch/probe.campaign.json [legacy]: 0 errors, 0 warnings
bin/kyrie play test/fixtures/ditch/probe.campaign.json --choices
#   … The company: Hold the horse's head   (the wheel is not offered yet)
bin/kyrie play test/fixtures/ditch/probe.campaign.json "Hold the horse's head" "Put your shoulder to the wheel" \
  --probe "state ditch__cart ditch__out"
#   [Put your shoulder to the wheel] The wheel comes up out of the mud. … You gain 2 coin. The cart stands on the road again.
#   state ditch__cart ditch__out: yes
bin/kyrie inspect --why process test/fixtures/ditch/probe.campaign.json ditched "Hold the horse's head"
#   cart waits on horse / cart served by heave / horse served by soothe
#   advanced: "Hold the horse's head" (watch 1): horse -> cart
bin/kyrie inspect --why command test/fixtures/ditch/probe.campaign.json "Hold the horse's head" "Put your shoulder to the wheel"
```

**5. Give the carter words, in a scene.** Add `carter.scene` to the module's `source`:

```
---
id: ditch-carter
title: A cart in the ditch
cast: carter (the carter)
---
SCENE carter-talk with carter
> [once] Ask the carter where he was going
CARTER. To the mill, before the rain.
```

`bin/kyrie scene lint data/situations/ditch` lints it, and `bin/kyrie play … "Talk to the carter" "Ask the carter
where he was going"` plays it.

**6. A spec of the installed module**, `test/ditch.test.ts`:

```ts
const j = await Journey.start('test/fixtures/ditch/probe.campaign.json', 'ditch');
expect(j.offers('Put your shoulder to the wheel')).toBe(false);
await j.play("Hold the horse's head", 'Put your shoulder to the wheel');
expect(j.page).toContain('The cart stands on the road again');
expect(j.campaign.world.one('state', 'ditch__cart')).toBe('ditch__out');
```

Record its time in `test/timings.json`.

**7. Place it in the generated world.** Write `data/scenarios/ditch.scenario.json` (§7) and add it to
`data/scenarios/library.json`. Then:

```sh
bin/kyrie world <seed> | grep ditch             #   fits  ditch / ditch <- ditch: town=s4, road=s1_s4_way
bin/kyrie inspect --why placement --world <seed> ditch
bin/kyrie play --world <seed> ">region__s1_s4_way" "Hold the horse's head" "Put your shoulder to the wheel"
#   … A cart leans in the ditch, one wheel sunk to the hub. The carter is here.
#   [Put your shoulder to the wheel] … The cart stands on the road again.
```

A world where it fits may still draw another in its place, and then only `fits ditch` is said: try the next seed. A
world takes about a minute to draw here; run it under heavy.sh.

**8. What it costs.** `test/corpus-words` fails until room is made for its words. The library entry moves other
placements in the worlds it lands in (§7).

Land the module and its probe spec first, and the library entry separately, with its re-pinned traces. If the
situation should appear only in the reference town, a template group in `data/generation/` moves less.

## When the language is not enough

Look here first. Each of these was asked for by an author, and was there:

| Wanted | Is |
|---|---|
| People who go from place to place by the hour | `Route` (§3, "The clock") |
| Three clues that make a fourth thing known | `Inference` (§6, "What is put together") |
| A detail that differs from world to world | a die drawn as the world is made (§6, "What differs from world to world") |
| The names a `Profession`, `Background`, `Calling` or `Ancestry` may have | `bin/kyrie list professions`, `callings`, `ancestries`; the refusal says the nearest |
| Whether a surname is free | `bin/kyrie names … --in <adventure>`, and `bin/kyrie suggest names` for free ones |
| An adventure's own specs, by the module's short names | `data/adventures/<id>/specs/*.kyr`, run by `bin/kyrie test <id>` |

If a story needs something Kyr cannot say, do not write a hand-made flag. Look in
[forms.md](../../packages/kyr-lang/doc/reference/forms.md) first. Then write it as a wanted scenario in the feature file
of the capability it needs (`doc/features/<aspect>/<capability>.feature`; [registers.md](../architecture/registers.md)).
An adventure branch writes what its author needed and the engine lacked in `doc/adventures/<id>/friction.md`
([extending.md](../../packages/kyr-lang/doc/user-guide/introduction/extending.md)), which integration carries into the
registers ([doc/adventures/README.md](../adventures/README.md)).

### Joining groups of rooms

A bookseller wants a garden. Is it for the customers or for the people at the press? In
`scripts/arenas/booksellers-row.ts` the shop and bindery stand together. Join the whole pair to the street
by the shop front. The pair offers two side doors. Choose one and the garden follows it.

```ts
const home = shop.join('rear', bindery, 'delivery', { id: 'work', name: 'to the bindery', gap: 2 });
const row = street.join('shopfront', home, 'front', { id: 'sale', name: 'to the bookseller', gap: 2 });
const plan = row.join('staff', court, 'garden', { id: 'gate', name: 'to the garden', gap: 2 }).done();
```

Give each `ArenaSpace.of` a drawing and its named sockets. For example, the bindery offers
`staff: { room: 'bindery', at: [11, 5], side: 0, wide: 2, seat: 0.5 }` on its east wall.
Measure from the drawing's own corner. Sides run east, south, west, north from 0 to 3. The openings must face
each other and agree in width. Each join spends two names in a new group. Its other names must be distinct,
as must room ids and way ids. The original group can be used again. Finish once, after joining, to get the
ordinary arena. The hall of the tree uses this for the chapel, arcade, library and kitchens.

The author still chooses the site, direction and gap. Check that the openings are on the walls, the parts
clear each other and a body can reach the far rooms. Use `PlanChecks` and `Reach` as in
`test/kings-library.test.ts`. A named opening alone confers no way through a barred gate.

### Fitting a piece between two others

`Sockets.join` moves a part to fit. `Sockets.between` measures a span when both ends already stand.
The gap is the distance in the clear. Each end adds its own `seat` to the length, so a passage cuts into
both walls. Use the same units throughout one joint.

- On a room floor the last tread and the foot of the room receive the runner. Neither end overlaps.
- In a bookcase the shelf enters each upright by three hundredths of a square. Measure the space for books
  between the inner faces. The extra length hidden in the uprights belongs to the board alone.
- Under a parlour table the rails meet the turned legs. Where two bays meet they share a cross rail.

### Giving a room a form

Decide where people walk and where they stop. On a rectangular room in `data/generation/stands.json`, give
`forms` alongside `pieces`. A speaker at the head of a hall needs a place to stand and a way to reach it.

```json
{
  "name": "the hearing room", "was": "hall", "size": [13, 7], "finish": "boards",
  "forms": ["aisle", "dais"],
  "pieces": [{"kind": "lectern", "how": "head"}, {"kind": "bench", "how": "ranks", "across": 2}]
}
```

| Form | Use it to | Room needed, across and down from the head |
| --- | --- | --- |
| `aisle` | Lead a procession between columns. On a rough floor porters have flagstones in place of a runner. | 5 by 7 |
| `dais` | Draw attention to a speaker or a high seat with a tiled landing, steps and two lights. | 5 by 6, with no entrance in the middle of the head |
| `peristyle` | Walk in the shade around a garden. Leave a square clear between the columns and the walls. | 7 by 7 |
| `roundel` | Mark a meeting place with an eight-point wind rose. Leave the middle free of furniture. | A clear diameter of three squares inside the borders and beyond any steps |

Order and repetition make no difference. An aisle through a peristyle borrows its columns and opens both ends.
Try `["peristyle", "roundel"]` on the roof of a keep. A rose too small to read drops out. For a clear walk use
`rows` to tuck flowers or braziers between the columns. Pieces against the walls have nowhere to stand there.
A pair that would block a door, stair or passage drops out together. Round rooms and rooms with a cut or a hole
keep their own floor treatments.

### Setting out open ground

Use `"lies": "ground"` for the local surface, including shingle by the sea and gravel under the hill.
Use `"grass"` for a kept lawn. The same room can stand in different lands.

```json
{
  "name": "the crossing", "was": "garden", "open": true, "size": [13, 17],
  "lies": "ground", "forms": ["pass", "grove", "brook"], "pieces": []
}
```

- A `pass` sets outcrops on opposite sides at different distances down the room.
- A `grove` puts trees in the other corners. Below ground, calcite grows in their place.
  Both need seven squares across and eight down. A plant can grow in the lee of a larger one only if that one fits.
- A `bank` plants irises and bulrushes at the edges of a pond. Give the pond `"laid": ["pool"]`.
- A `brook` needs seven squares across and ten down. It seeks a clear strip across the room and leaves
  the approach to its bridge free. It yields to an architectural floor treatment or a stair in the way.
  The stream stops feet. Planks carry them over and the two handrails stop a step off either edge.

| Land | Outcrop | Low planting |
| --- | --- | --- |
| Forest | `tor` | `bracken` |
| Desert | `hoodoo` | `pricklypear` |
| Snow | `serac` | `heather` |
| Ash | `basalt` | `fireweed` |
| Shore | `tidepool` | `bulrush` |
| Under | `flowstone` | `glowcaps` |

For a single specimen, search the inventory for `landforms` or `wild plants` and the land.
An outcrop takes two squares each way, a tuft one. The high rocks give cover. A tide pool,
prickly pear and bamboo stop feet but let shots through. The other plants in the table let both through.

### Furnishing a town court

Search the prop inventory for `town` or one of the quarter names below. Use the sample filter
to find the other pieces beside them. `bun scripts/props.ts courts` gives five complete structure
records. Each can be drawn with `StructurePlan.of` and turned with `PlanTurn.of`.

| Quarter | Court | Ground in squares | Keep clear |
| --- | --- | --- | --- |
| `market` | Morning market | 23 × 13 | The crossing between the counting board and scales |
| `gardens` | Rose walk | 19 × 14 | The approach to the arbour between the two clipped bays |
| `schools` | College quadrangle | 20 × 15 | The view from the benches to the slate |
| `poor` | Pump yard | 14 × 12 | The wet side of the pump and the way to the clothesline |
| `forges` | Bell and wheel yard | 18 × 13 | The cart route between the two shops |

For a room already built, `TownCourts.fixtures('poor', [4, 6], 'lane')` returns the fittings alone.
The point is the upper left of the court floor. The full record has an extra square on each side
for the walls. Allow for the recesses and the street in `src/topology/city/town-courts.ts`.
A court is a group of pieces for a designer to place. The market basin also uses all eight dry
stalls in its own layout. Smaller rooms can ask for one piece through `stands.json`.

### Furnishing a quay

Search the inventory for `harbour`. Each quay card gives a fixture to place in a structure.
Replace the first two numbers of `at` with the corner of its box and give it the id of the room
on that floor. The last two numbers are the width and depth. Facing 1 looks south. Swap the two
dimensions when turning east or west. In a city ward, `BasinGoods` takes care of the turn.

| Group | Pieces | Placement |
| --- | --- | --- |
| Fish market | `fishstall`, `fishbasket`, `balance` | Leave the counter side open. Leave space for the buyers. |
| Barges | `emptybarge`, `ladenbarge` | Lay six by two squares on water. The bow points east at facing 1. |
| Quayside | `mooringpost`, `capstan`, `waterbutt` | Put the post beside the bow on timber or stone. Keep the winding bars clear. |
| Shopfronts | `bracketlamp`, `fishsign`, `innsign`, `anchorsign` | Put the back of the box against a wall. A lamp also lights the street. |
| Drying lines | `netrack`, `washingline` | Leave four squares along the line. Feet can pass between the two posts. |

For a pair, try an empty barge at `[22, 31, 2, 6]` facing 0 and a post at `[24, 31, 1, 1]` facing 1.
The painter joins the bow to the nearest post within 1¾ squares on the same floor.
The mooring is a detail of the drawing. A barge has no sailing action.

### Choosing a map prop

Run `bun scripts/props.ts mechanical forge` to see fittings with both terms, or search for `forest`,
`seating`, `library`, `profession/smith` or a drawing such as `hammer`. Use `json` for the whole inventory
and `report` for a comparison of [places and courts](../design/2027-01-01-prop-inventory.md).

For a visual picker, run `scripts/machine/heavy.sh bun scripts/props.ts html > /tmp/kyrie-prop-inventory.html`.
Open the file locally. Choose a card to copy its JSON or keep several on a shortlist until the page closes.
Each snippet names its destination. Adjust position and footprint to fit. A room request includes possible
choices of a cycle, even ones that might be crowded out. The sample filter counts actual floor fixtures.
For a named pattern use the room list in `prop-patterns.json`. A small drawing or a pattern part is a layer
inside a recipe. A cut comes on a gem at the origin. Move it into the room and set its facing.
A hanging needs a clear wall. Place koi and lilies on a water mark. See the carp pool at `#pool`.

Try `bun scripts/props.ts focus metal fixture` or `bun scripts/props.ts embroidery`. In the picker, choose
a **Room study** to see the pieces in place. Choose **Copy room JSON** for the complete structure,
including the floor, opening and repeated pieces. **Shortlist room** keeps one of each design. Open a card
for links back to its studies. Append `#studies` or a study id such as `#silk` to open a room directly.
Bookmark a filtered view to repeat a search. The shortlist stays in the tab. **Copy selection** keeps the
collection in `group` alongside the id so a letter on a table stays distinct from a drawing of a letter.

A visual role suggests a first use in a composition. A focus draws the eye, support explains the activity,
rhythm invites repetition, an accent breaks it and ground softens an edge. Components belong inside a
recipe. Surface names the characteristic visible material. A search includes the vocabulary of the studies
using a piece. The room request filter continues to read the generation tables.

For new kinds, give the fitting a subject in `scripts/props/tags.ts` and a role and surface in
`scripts/props/composition.ts`. These are search aids for builders.
The world determines the actions available to the player.

To choose a whole fitting, use a list in `fixtureCycles` in `prop-patterns.json`. The list gives
the kinds and their common footprint. For example, add `{"pick":"stalls","how":"walls","after":1,"clear":true}`
to a court in `rooms`. This tries a stall after the first piece. At a wall, `clear` keeps the strip in front
free for customers. Use `machines`, `seats` or `baths` the same way. To specify the exact model, copy
its `stands.json` entry from the inventory. A fixed structure takes the kind, position, size and facing directly.

### Leaving a trace

Choose **Traces of life** in the picker or run `bun scripts/props.ts trace`. Copy a mark to the end of
`Structure.marks`, translating all four corners together. In code, `Traces.at('inkpaws', 5, 3)` starts a
four by two trail at that corner. A fourth argument of 1 turns the trail clockwise in a two by four box
at the same corner. Keep the corners in order when moving the mark. Use `floor` for an upper storey.

Start near a cause. Let the petals drift away from the flower seller or the broken thread end at the rug.
Leave most of the floor bare. These traces have no action, inventory, light, collision or effect on the footing.
A usable or collectible object needs its own record.

### Composing a map prop

Write a named pattern in `data/generation/prop-patterns.json`. A part is a motif from
`packages/kyr-cartographer/src/relief/motifs.ts` or another named pattern. Lay down the base first,
then the forms that cover it. For example, a small shrine can be made from a tripod and a furnace.

```json
"votive-brazier": [["feet"], ["furnace"]]
```

A name alone fills the parent. The next four numbers are left, back, width and depth in hundredths of the
parent, seen facing the piece. The last two, both optional, lift it in hundredths of a floor square and turn it
clockwise by quarter turns. The lift adds to the parent's. A child can carry its own children. The moon wheel of
the great orrery is also the observatory's smaller instrument. One footprint keeps the whole clear of stairs and doors.

Give a room a `pick` by pattern name or by the name of a list in `cycles`. The building key and room choose
one entry. Set `after` to the number of ordinary pieces in `stands.json` to try first. For the two collections
of pairs, `profession/smith` selects the smith's tools, `ancestry/elf` the panel with the moon and leaves.
An author can also ask for the full `professions` or `ancestries` cycle.

For a tree in a court, give a `canopy` two or three squares each way and pick from `trees`. A `bank-willow`
belongs at the edge of a pond, with `how` set to `walls`. The trunk stands in the middle of the footprint.
In `Trees`, a tip gives the end of a branch in three dimensions and the radius of its leaves. The branch
and the sprays have separate draws so changing the scale leaves each fork in place.

Loose finds have a different source. A treasure or document needs a visible thing in the room. Give it a
drawing in `FloorFinds` by its catalog kind or its declared form. The floor takes it off again when the
company carries it away. Never put a find in a furnishing list.

For a solid fitting, use `Solid` with the origin at the centre of its footprint on the floor, x to the
right, y towards the viewer and z up. Dimensions are in hundredths of one floor square. For example, a
writing table stands 48 high, a book is 33 by 43 and a courtyard fountain spans 282. Leave the object
at its own size if the room grants it an extra square for centring. A monument may scale with its plinth.

Use `block` for boards, `rod` between two points for a beam or axle, `orb` for rounded volumes and
`turn` for a section revolved about a vertical axis. Give the section pairs of height and radius, returning
down the inside for a hollow vessel. `Surface` projects the faces and supplies the heights for shadows.
Inspect the silhouette at room scale before adding detail. The shallow relief of a carved panel or an
inlaid table uses the strokes in `motifs.ts` and the thickness in `Fittings.depths`.

The moving parts of a great instrument can share one surface. In the great orrery the little moon wheel
sits on the end of a brass arm. A part can pass before another at one end and behind it at the other.

A chapel with the `fair` finish has stained glass on walls open to the air. A straight length of eight
squares or more can take a rose and pointed lights. Doors, breaches and tall furniture still need clearance.
The pattern of the lead and glass lives in `Tracery`, along with the light it casts in that room.
