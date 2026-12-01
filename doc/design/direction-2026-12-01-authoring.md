# Authoring: the scene script, specs that belong to their adventure, and a studio

**1 December, the owner's direction,** with the lead's sketch of it. It extends Mercy
(direction-2026-11-29-mercy.md), the scene language and stdio authoring of 29 November, and the compactification's
rule that an adventure's needs are met within its own place.

## The owner's words, in short

- Authorability and the integration motion both need improving. Make space for new adventures gladly.
- **Test segregation** is part of the value of extracting Kyr: the immovable wedge of tests should move into its
  adventures, under a test doctrine drawn from the best adventure tests, run by a Kyr dialect (ideally Ability Kyr or
  raw Deem).
- An adventure that isolates its tests and defines its own templates and tables reaches outside
  `data/adventures/<id>/` less. In this phase, adventures extend and combine existing ones and their people, and
  make things true in the world, not only in the fiction.
- A sketch of a studio. The ten-star version is a live, mono-derived place to write dialogue, gifts and active
  interstitials, then characters, events and quests. It is not a generic Kyr editor. Beside it, a pure script-space:
  words first, light weather, keen resting-scene and rail aesthetics.

## Where we stand

- **Mercy has macros** (`data/rules/voices.mercy`, `MercyMacros`): a repeated shape of World Kyr written once, used by
  name, expanded before compiling, each piece traced to its use. Kyr stays the one executable language.
- **Every interstitial the owner wrote already has a Kyr form:**

  | The script says | It lowers to |
  |---|---|
  | `SONYA. But those aren't yours.` | the line `Says`, by Sonya, in the scene's turn |
  | `PROTAGONIST. It's time to hand them over, Diego.` | a `Topic … with diego`: the player's choice |
  | `(+5 gold)` | `Increase quantity(party, gold) by 5.` |
  | `(Sonya liked that)` | `Increase standingWith(sonya, actor) by 1.` (bonds.kyr) |
  | `(+1 Clue [The Wayworn Cult])` | a fact asserted on the cult's thread: `Assert knows(actor, <clue>). Assert clueOn(<clue>, wayworn_cult).` |
  | `(You can recruit Sonya now.)` | `Assert willing(sonya, actor).`: the rules' own `recruit` act becomes legal |
  | `*DIEGO, the crime boss, lumbers down the street.*` | a stage direction: `Assert at(diego, street).` where it moves someone; otherwise told |
  | `{{Protagonist.nickname}}` | the text template `{party.nickname}` |

- **Tests.** There are 2,201 spec files. At least 181 are named for an adventure, 61 more read `data/adventures/`
  paths, and more hide under place names (theemptyseat-*, iscoed-*). The best of them are already declarative:
  `test/leaven.test.ts` starts the adventure's campaign on a seed, plays the labels a player sees, then checks a fact,
  a measure, or one line of the page.

## The scene script

A plain-text dialect, `.scene`, compiled through Mercy to World Kyr. A scene is a run of **beats**:

- **Who speaks.** `NAME.` or `NAME:` (either), then the words. Names are the cast's ids, by name or role
  (`SONYA`, `the crime boss`). `PROTAGONIST` is the player.
- **A protagonist's line is a choice.** It becomes an offered act with those words as its label. Two or more
  protagonist lines in a row, each marked `-`, are alternatives: the scene branches, each branch to its next blank
  line. `PROTAGONIST: ...` is a silence: the player waits, and the scene goes on.
- **Everyone else's lines** are said, in order, as the answer to the choice before them (at most three sentences a turn,
  as the authoring ruling of 29 November asks; the compiler cuts and warns).
- **Stage directions** are `*…*`. One that names a known verb on a cast member (walks, leaves, hands, draws) lowers to
  its act. Any other is told as narration, framed so it claims no present state the world does not write ("What the
  world keeps").
- **Interstitials** are `(…)`, and **every one is an act**. The compiler knows a small vocabulary (gold, items, liking,
  clues, recruiting, an aim, a door, a fight), each a Mercy macro. One it cannot lower is an error with a suggestion,
  never flavour text: prose belongs in `*…*`.
- **A scene's head** says where and when it can happen, in Kyr: `Scene settle_debts at street when knows(party, diego_ledger).`

### Trees, ids and choices (the owner, 1 December, later)

A file is a tree of **pages**, separated by `---`. Its first block is **front matter** for the whole file: its id,
cast, place, when it can happen, tags. Every page begins with a header naming its kind and id. Every link is by id,
never by filename, so moving or renaming a file breaks nothing:

```
---
id: wayworn-cult.street-debts
cast: sonya (the fixer), diego (the crime boss)
where: street
when: after wayworn-cult.ledger-found
tags: crime, recruitment
---
SITUATION the-floral-choice
You are facing a grave dilemma.
> Give a flower: she will appreciate it. (Sonya likes you.)
> Eat the flower: you are hungry. (-1 flower) *You chew. It is bitter.* -> after-the-flower
> [when knows(party, ledger)] Show her the ledger -> wayworn-cult.ledger-shown
---
SCENE after-the-flower
SONYA. You are a strange one.
```

- **`>` is a choice.** Its label comes first: the words the player picks, never repeated after. After the `:` come the
  words told once it is taken. Then its interstitials (acts) and stage directions, and optionally `-> id` to go on to
  that page (in this file, or another by its full id). A choice without `->` ends the page.
- **`[when …]` guards a choice** with a Kyr predicate. A guard is how a choice is offered only on grounds the character
  has (AGENTS: composition by contrast).
- **An empty `()` is an error.** An author who meant an act and named none is told the act vocabulary.
- **Kyr in place.** A fenced block, ` ```kyr … ``` `, inside any page is World Kyr, compiled as written. That is the
  answer to "can people still naturally do Kyr where the script doesn't model it": in the same file, at the line where
  it's needed.
- **Headers** are `SCENE` (talk in turns), `SITUATION` (a predicament with choices), and later `EVENT` (something
  that happens when its head holds) and `QUEST` (an aim with its steps, each a page id).

### The idioms of script, and the seams (the owner, 1 December, later still)

The surface is required, not optional. It should feel like writing a script, so that authors can think
cinematographically. Where a script idiom asks for something the engine cannot yet hold, the format shows the seam
instead of hiding it. Each idiom:

| Idiom | Written | Becomes |
|---|---|---|
| **Slugline** (a setting indicator) | `INT. THE STONE HORN, TAPROOM — NIGHT` | the page's place and its when (time of day, weather, inside or out): a guard, and the resting scene's painting hint |
| **Narration** | a `*…*` paragraph, any length | told once, by its senses. Prose ratchets apply line by line, so a long block must earn its length (composition by contrast) |
| **Parenthetical** | `SONYA (grinning).` | how the line is said: the portrait's mood where one exists, else told |
| **Off-screen and voice-over** | `DIEGO (O.S.)`, `SONYA (V.O.)` | heard, not seen: the line's sense is sound (the narratology of 1 December) |
| **Transition** | `LATER.`, `CUT TO: <slugline>`, `-> id` | time passes (a wait), or the company is moved, or the scene goes on to a page |
| **Beat** | `PROTAGONIST: ...` | a silence: the player waits and the scene goes on |
| **Camera** | `CLOSE ON the ledger.` | a painting or focus hint where the engine has one. Otherwise a seam |
| **Montage, intercut** | `MONTAGE —` … | a seam today: several places and times at once |

**Seams, reported.** Compiling a script also yields its **seam report**: every line the engine can only fictionalise.
That covers a narration claiming a present change the world doesn't write, a camera move with no hint to carry it, a
montage, and an interstitial with no act. Each is listed with the engine capability it asks for. A seam is allowed
(told things may exceed the simulation when framed as told), but it is counted. The report files itself as the
adventure's friction, so the register learns from every script what authors reach for and the engine lacks.

**Prose first.** A scene file is almost all words, so the prose rules (the first-hour ratchets, at most three
sentences a turn, no compound clauses, a sense to every sentence) are checked on the line the author wrote, as they
write it. The format is a quality instrument as much as an authoring one.

**The rubric, measured on 1 December** over `data/adventures` (78,234 lines of Kyr in 740 files):
- Topics (22% of lines), Actions (26%) and Rules (16%) use only script-simple statements in 93%, 96% and 98% of
  their blocks. Those statements are say, assert, retract, increase, decrease, set, move and a check; guards stay Kyr,
  inline.
- People, places, passages and things (20%) are cast and sets.
- The ontology (relations, queries, kinds, measures: 8.5%) stays Kyr or Mercy.
- What needs Kyr: recurring time (`Every`, 271 blocks), nested conditions (80), dice and draws (53), counting (36).
- **First estimate:** 85–90% of adventure Kyr expressible as script. It is a heuristic over statements, and the port
  below confirms or refutes it.

### The real experiment

The owner's question: could 80% of the Kyr and TypeScript that adventures need become short scripts like these? That
is what the slices measure, not whether the script parses.

1. **Port one whole adventure** (a mid-sized one with talk, choices and a reward: leaven, or the drove of Iscoed) to
   `.scene` files.
2. **Measure:**
   - its lines of Kyr and of adventure-specific TypeScript, before and after;
   - the number of ` ```kyr ` fences it still needs, and why each;
   - whether its specs pass unchanged;
   - whether its consequence census stays clean.
3. **Decide by the numbers.**
   - If most of it becomes script, with Kyr only in the fences, the surface to maintain and guarantee really shrinks.
     Then port the goings-on and situations next.
   - If it needs a fence every few lines, the script is the wrong cut, and Mercy macros alone carry the gain.

The owner's example becomes one scene: two beats of talk, a direction that moves Diego, and Sonya's offer. It lowers
to five topics, two rules and the facts and effects in the table above, with no new semantics in the engine.

**Why a dialect and not a new language:** Kyr stays what runs, explains and is tested. The script is a front end,
like Mercy's macros, and every line of it maps to Kyr the author can see (`kyrie scene lower`). Over time the
interstitial vocabulary grows by adding macros, not grammar.

## What was built, and the experiment's numbers (1 December, scene-1201)

### The format and its compiler (slices 0 to 2)

- **The grammar** is `packages/kyr-lang/src/Scene.ohm`, beside Mercy.ohm. It is read line by line and names no Kyr rule.
  A file has front matter (`id`, `title`, `cast`, `where`, `when`, `heard`, `description`), then Kyr before any page
  (fences and `//` comments), then pages `---` apart, each headed `SCENE`, `SITUATION`, `EVENT`, `PERSON`, `ENDING` or
  `CHAPTER` and its id. A page holds sluglines, speaker lines (`NAME.` or `NAME:`, with parentheticals, O.S. and V.O.),
  `*narration*` of any length, `(acts)`, `>` choices (guards, a label or a "quoted label", `: told`, acts, directions,
  `-> id`, and `[id name]` where something outside names it), transitions (`LATER.`, `CUT TO:`, `OTHERWISE:`,
  `CLOSE ON`, `MONTAGE`), a person's sections (`AGAIN:`, `FAREWELL:`…) and fenced ```kyr blocks. QUEST waits.
- **The acts are Mercy phrases** (`data/rules/scene.mercy`, read by `MercyPhrases`). A phrase is a macro of statements
  called by its readings (`Phrase gold(who: group, n: integer) reads "+{n} gold" { Increase quantity(who, gold) by n. }`).
  Its `needs` is what the act requires, so a cost is never offered unaffordable. There are eighteen phrases: gold
  given and paid, a thing given and spent, liked and disliked, a clue on a thread, a recruit, a lesson, a check, time,
  a fight, a move and a leaving, a state, a measure raised, and a flag asserted or retracted. A line in parentheses
  that is World's own statement (`(Assert fateTold(ysmay).)`) is Kyr in place. An empty `()` is refused with the
  vocabulary; one no phrase reads fails the module.
- **The lowering** (`SceneLowering`, `ScenePages`): every `.scene` of a module is lowered at once, so its cast and sets
  are the module's. A module names `.scene` files in its manifest as it names `.kyr`. Every reader of a module's
  sources lowers them (`SceneSources`: loading, the people a country reserves, composition, the canon). The page
  bundle carries them.
- **`bin/kyrie scene lower <file|dir>…`** prints the Kyr, then the seam report: a slugline time it cannot hold, a line
  only heard, a camera, a montage, a direction moving someone to no place it knows, a name the engine does not hold,
  an act no phrase reads, and each act whose words claim a change it writes nowhere (the consequence census's claims,
  `ConsequenceCensus.unwritten`).
- **The owner's example** (`test/fixtures/scene/street-debts.scene`) plays in a Tiny world
  (`test/small/scene-script-plays`). Diego is moved by `*DIEGO, the crime boss, lumbers down the street.*`. The
  company gets +5 gold. Sonya's standing rises by one. The clue is known, and `clueOn` puts it on its thread.
  "Ask Sonya to join the company" is offered after her line and not before. The flower's three choices are offered,
  and the one that goes on opens its page. The seam report finds a seam in the owner's own example: "Give a flower"
  claims a gift and spends no flower.

### Design calls, each a trade-off

- **Choices stand while their guards hold; `once` makes a predicament end at its first choice.** The sketch said a
  choice without `->` ends its page. Kyr's acts stand while their conditions hold, and the port needed that (Ysmay's
  berth, the ear, the toll sit in one predicament). So the default stands, and `SITUATION … once` gives the sketch's
  behaviour.
- **A linear SCENE is the script's own turns.** Each PROTAGONIST line is a Topic offered after the turn before it, in
  order, counted by a measure of the page (`<page>_beat()`). Its opening is a Rule, told when the company is at its
  place, so it waits for the world's next turn (a fresh life plays one act first).
- **Speech keeps the corpus's own convention** (OR-5634, scene2-1201: `SceneVoice`). A line is tagged at the end of
  its first sentence, or at a `(beat)` written in it (`YSMAY. Passengers, (beat) pay.` is `'Passengers,' she says,
  'pay.'`). Its tag is the speaker's pronoun where the narration just before named them first (`*Ysmay weighs the
  coin.*` then her line is "she says"), their name elsewhere (`says Ysmay`). It goes untagged where its speaker was the
  last to speak in the passage, a direction or not between, and where the narration leads in with a comma
  (`*Then he says,*`). Two overrides, both a parenthetical: `(CONT'D)`, the screenplay's word for talk that goes on,
  and a tag written out (`(says the man on the bollard)`). Each default is the commonest in the corpus's own passages
  (measured on the Mild Intention: at a passage's start a name 34 times in 38; after the speaker's own line and a
  direction, untagged 20 in 24; after narration naming them, a pronoun 19 in 30). The lowering is deterministic, and a
  port is checked word for word.
- **Links and waits are flags.** `-> id` opens a page (`<id>_open`); `after <id>` waits on one played (`<id>_done`).
- **Module ids drop hyphens** (`wayworn-cult` is the installation `wayworncult`), because an installation's id is
  letters and figures.
- **Clues need one shared relation,** `clueOn(fact, fact)` in data/rules/discovery.kyr. A thread is a fact of the
  module. Its clue is a Discovery whose words are what was told where it was found.

### The experiment: the Mild Intention, ported whole

`scripts/scene-raise.ts` raised the module mechanically. Each declaration a page writes was raised to its page's
lines. A prose passage was raised to speakers' lines only where they lower to it again word for word. Every other
declaration was kept as Kyr in a fence.

| | Before | After |
|---|---|---|
| Kyr lines (6 files) | 540 | 88 in 12 fences, 30 acts in place (on 28 lines), 12 person-part lines: **130** |
| Scene lines | 0 | 628, of which 171 prose (119 narration, 52 speaker lines), 49 choices, 72 page heads, 82 act lines |
| Lines carrying a Kyr condition | (all of the above) | 101 (41 heads, 37 choice guards, 23 narration guards) |
| Adventure-specific TypeScript | 0 | 0 (its two specs, 299 lines of test, unchanged) |
| Declarations | 181 | 120 raised to pages (72 pages), 61 kept in fences |
| Acts | — | 147, of which 117 phrases (80%) and 30 Kyr in place |
| Prose passages | 130 | 37 raised to speakers' lines; 93 kept whole as narration, its sayings inside |

- **Its specs pass unchanged:** test/leaven (23 of 23, its lint among them) and test/leaven-placed (2 of 2). One spec
  outside it changed: test/small/succession-witnesses. It reads every province's .kyr text for the Empty Seat's
  witness, and now reads a province's scripts lowered. The witness's topic keeps its id
  (`[id seat_reflection]`), because the raiser keeps every act id named outside the module (four here).
- **The compiled module is the same.** It has the same 66 acts, 53 rules, 39 observations, 199 entities and the
  endings, compared field by field with ids set aside. The differences are the topics' bookkeeping names, made from
  the new ids (`said_ysmay_pan_1` for `said_ysmay_pan`), and one condition's conjuncts in another order (a cost's need
  written last).
- **Its consequence census is unchanged and clean:** 2 shared, 5 local, 0 private, 0 opaque, 0 absent, before and
  after. The seam report adds five narration seams, all the census's own readings (three are "Take the sloop …",
  read as custody by the census's naming pattern).

**What still needs the fences, and why:**
- The ontology, 21 lines: four Relations, a Measure line, four Queries, five Kinds, a Hazard and two Entities. They
  stay Kyr or Mercy by design.
- The sets, 16 lines: ten Places, five Passages and the Company. A SET page would carry them.
- The things with states, about 35 lines: the Mother, the stove, the hull, the gangways and the song. A THING page
  would carry them, with each state a line of prose.
- Eleven Discoveries: facts, one sentence each, of prose. A FACT line or front matter would carry them.
- Six Milestones and four Initially lines (three of them Deem rolls).
- One Rule that `teaches`.

The 30 acts in place are 22 Asserts (`fateTold(x)` of someone other than whoever acts, `strikes`, `assails`),
6 Retracts (a place named, `crackedNow`), one `Set fedAt(mother) to watch(clock)` and one `… or to nothing`.

**Judgement.** The cut is right for what scripts are for: talk, choices, events, endings and people.
- Every Topic, Action, Rule, Observe, Person, Ending and Chapter of the module was raised but one Rule. 80% of
  the acts are phrases.
- The Kyr an author must write falls from 540 lines to 130, and those 130 sit in clusters (ontology and sets at a
  file's head), not every few lines.
- The rubric's ~80% holds by declarations' lines: 452 of 540 (84%) became script.
- The total does not shrink: 628 lines against 540. A script is one line a beat, where Kyr ran a passage into one
  string.
- The largest Kyr surface left is the conditions: 101 lines carry a guard. The next gain is Mercy queries and macros
  over them (`yours()`, `wrongNow()` already show the way), not more script grammar.
- The prose convention covers only 37 of 130 passages: the corpus tags speech with pronouns ("she says") and
  mid-sentence, which the script's one convention does not lower to. That is a choice of style. Either the
  convention grows (OR-5634) or ported passages stay narration.
- Next, as the direction says: port the goings-on and situations (Iscoed's drove first), and give SET and THING pages
  (OR-5633).

**The seams the experiment filed** (doc/features/V-language/forms.feature):
- OR-5633: SET and THING pages.
- OR-5634: a convention for pronoun-tagged speech.
- OR-5635: the prose ratchets and lint read on the script's own lines, and a diagnostic said at the script's line, not
  the lowered one.
- OR-5636: `kyrie scene play --watch`.
- OR-5637: the corpus tools that read .kyr text directly (stats, prose, author lint) read scenes lowered.

### The seams closed, re-measured (scene2-1201)

The Mild Intention re-raised from its Kyr by the same raiser, after each slice; its specs pass unchanged throughout
(test/leaven 23 of 23, test/leaven-placed 2 of 2) and its compiled module has the same acts, rules and entities.

| | scene-1201 | scene2-1201 |
|---|---|---|
| Passages as speakers' lines (OR-5634) | 37 of 130 | 64 of 130; 7 of the 71 with sayings left whole (a saying inside a sentence) |
| Speakers' lines needing a mark | — | 12 of 100: 4 `(CONT'D)`, 8 a tag written out; 5 with a `(beat)` |
| Fences | 12, of 88 lines | 8, of 56 lines (its six things are THING pages, 19 states as prose: OR-5633) |
| Lines of Kyr in place | 42 (30 acts, 12 person parts) | 47 (and 5 thing parts: its changes and wonder) |
| Script lines | 628 | 682 |

Over the whole corpus (46 adventures, `bun scripts/scene-raise.ts <dir> --speech`, nothing written), the convention
raises 4,371 of 12,861 passages to speakers' lines, and 6,697 of its 8,917 lines need no mark.

- **Diagnostics at the script's line** (OR-5635): `SceneMap` keeps each lowered module with the script line of each
  of its lines. A parse that fails, a name the compiler does not know (found at the guard or act that wrote it) and
  the lowering's own refusals are said `folk.scene:42:7:` with the line beneath. `bin/kyrie scene lint` advises a
  turn past three things or five lines, a sentence of chained clauses, a sentence of two senses and the rules on
  dialogue, each at its line and column; `bin/kyrie lint` reads scripts (`scripts`, and the vocabulary and coverage
  parse them lowered). The speech, clause and prose censuses read a script's lines.
- **`bin/kyrie scene play <file> [--watch]`** (OR-5636): the studio's first tier. The folder's scripts played in the
  campaign that installs them, else on their own; the company put at the script's place; played again from its head
  on every save.
- **Left:** the SET page (OR-5840: the 16 lines of places, ways and the company); the corpus tools that read .kyr text
  (OR-5637); the guards (101 lines), whose gain is Mercy queries and macros.

### Guards as conditions, sets as pages, and a second adventure (scene3-1201)

- **Conditions** (OR-5980). A guard is Mercy's, not more script grammar: `Condition known(who: group, fact: fact)
  reads "{fact} is known" means knows(who, fact).` (data/rules/scene.mercy, 25 of them; `bin/kyrie scene conditions`
  lists each reading and what it means). A guard or a page's `when` is read within its own `or`s, `not`s and
  parentheses. Each part is read by the first condition whose holes its words fill; a part no condition reads stays
  Kyr, as written. Nothing is guessed: a name is the module's own (a flag, a query, a measure or a Discovery, by its id
  or its words: `holinAboard` is "holin aboard", `ear_known` is "the ear"), a thing's own state, the cast, or "she" for
  whom the talk is with. `[always]` is a line told on its own whenever its page holds (it was `[when true]`).
  - **Written:** `[when berthed and mile under 30 and not wrong now and not yours]`, `[when Holin is here and the
    ear is known]`, `EVENT … when arrived and the Mother is lively and not fate told for the Mother`.
  - **Lowered:** `berthed(actor) and mile() < 30 and not wrongNow() and not yours()`, shown by `scene lower`.
- **Sets** (OR-5840). `SET quay: the sloop-quay, room within maing at 1, 0 outdoors` is the Place. Each way out is a
  line, `EXIT west_plank: the gangway, steps to deck`: a Passage between the set and where it goes, Kyr's own words
  after. What is seen there is its prose, guarded line by line, each the place's sight (`<place>_scene`). The Company
  stays Kyr: a placed campaign's company is another file's.
- **The corpus tools** (OR-5637). `kyrie stats` counts a work's scripts (its Kyr lines are what its author writes,
  fences and Kyr in place among them; its script lines a column of their own). `voice repeats` reads a script's words
  at its own lines. The names lint, `kyrie names` and `verify` read scripts lowered: the Mild Intention's names had been
  missed since its port.

**The Mild Intention, re-measured after each slice** (its lowered module the same, but for its deck's sights' ids,
deck_scene_1 to 7, after the sets; test/leaven 23, leaven-placed 2 and succession-witnesses pass unchanged throughout):

| | scene2-1201 | conditions | sets |
|---|---|---|---|
| Fences | 8, of 56 lines | 8, of 56 | 7, of 41 |
| Lines of Kyr in place | 47 | 47 | 47 |
| Lines carrying a condition still writing Kyr | 101 | 6 | 6 |
| Lines carrying a condition in Mercy's conditions alone | 0 | 88 (and 7 `[always]`) | 88 (and 7 `[always]`) |
| Script lines | 682 | 682 | 677 |

The six lines still writing Kyr are five a feeding's hours (`watch(clock) - fedAt(mother) >= 72`) and one talk guarded
for the actor where its page reads for the company. The Kyr an author writes falls from 540 lines to 88 (41 fenced, 47
in place).

**The rubric's second data point: A Voice for Hexworth** (OR-5981). A town where the company gathers metal for a bell
by talk (Gundred's fourteen topics, and six others'), then a pour: another shape from the Mild Intention's crossing.
Raised by the same raiser, which learned the shapes it met: the act at a place (`Action … at weir`, 1,223 of the
corpus's acts), an act written unsited (`(actor: group)` requiring `at(actor, <place>)`, 177 of the corpus's), time in
minutes and hours, a measure set (`(heat = 0)`), an event befalling (`(ash_broken befalls)`).

| | Before | After |
|---|---|---|
| Kyr lines (8 files) | 781 | 102 fenced in 19 fences, 58 in place: **160** |
| Script lines | 0 | 929 (105 pages) |
| Declarations | 247 | 181 raised, 66 fenced |
| Lines raised to script | — | 679 of 781 (87%) |
| Acts | — | 202, of which 162 phrases (80%) |
| Lines carrying a condition | — | 109: 77 in conditions alone, 32 still writing Kyr |
| Its specs | 4 files | pass unchanged (hexworth, library-placed, succession-witnesses, reach-world) |

- **Its compiled module** has the same rules, observations, entities, relations, measures and queries, ids aside.
  65 of its 93 acts are the same. Its 28 unsited acts became acts at their place, gaining `site`, `company(actor)` and
  `at(actor, site)`, which hold wherever the company acts there; three of them list a cost's need last.
- **What stays Kyr:** the ontology (13 Kinds, 10 lines of Relations, 8 Queries, 6 Measures, 8 Discoveries); 5
  Milestones and 5 Initially; 4 acts with a Result for each condition (`Result "…" when heat() < 3.`); 3 Observes
  `near` a thing; 2 Items, 2 Entities, a Rule `at` a place, the Company. Its 32 condition lines still in Kyr are sums
  and comparisons of its measures (`copperIn() + whiteIn() > 0`, `potAtLeast(1)`), the clock (`day(clock) >= 2`), and
  talk guarded for the actor.

**Judgement.** The second data point agrees with the first: about 85% of an adventure's lines become script (84% and
87%), and the Kyr an author writes falls to a fifth or less (540 to 88; 781 to 160), in clusters (the ontology at a
file's head), not every few lines. The conditions took the largest Kyr surface left, as the experiment judged, without
new grammar: 88 of 101 lines in the Mild Intention, 77 of 109 in Hexworth. What a guard still needs Kyr for is
arithmetic and the clock, which is Kyr's to say. The next gains are a Result for each condition (a guarded line of a
choice's told words), an Observe near a thing, and a page for the ontology's facts (Discoveries as lines of prose).

## Specs that belong to their adventure

**The doctrine,** drawn from the best adventure tests (leaven, the theemptyseat set, town-standing):

1. A spec plays the adventure as a player does: its own campaign, a named seed, labels a player sees.
2. It asserts what the world holds (a fact, a measure, who has what, where someone is). At most one check of the
   page's words, for what the player must be told.
3. One property to a spec, named in the words of the fiction.
4. Proved both ways where it matters: the property broken by an edit to the adventure's own lines fails the spec
   (town-standing's discipline).
5. Its walk fixtures live in the adventure's folder, and it reads nothing outside it but the shared rules it declares.
6. Lint clean, reach proved (a life led from the first town to its way in), and no consequence written only in prose.

**The dialect.** A spec written in Kyr, in the adventure's folder (`data/adventures/<id>/specs/*.kyr`):

```kyr
Spec unvouched "Ysmay will not carry anyone the baker has not vouched for" seed journey from arrive {
  Play "To the deck of the Mild Intention".
  Expect no choice "Sail on".
  Play "Ask Ysmay for a berth".
  Expect not berthed(party).
  Expect told "Ask him".
}
```

`Play`, `Expect`, `from` (a named walk of the adventure's fixtures) and `seed` are all it needs for most adventure
specs. The predicates are Kyr's own, so the reference interpreter can check them too. A Deem table can draw the seeds.
**One generic runner** (`test/adventures.test.ts`) finds every adventure's specs and runs them by adventure, each in its
own shard. The wedge then shrinks by moving a file per spec into its adventure, and an author never edits `test/`.

## The integration motion

- **A self-contained adventure folder:** its Kyr, templates and tables (`.kyrt`, Deem), specs, walk fixtures, docs and
  friction. Everything outside it is the shared rules it declares.
- **One command,** `kyrie adventure integrate <branch>`. It brings the folder in, lints it, places it (a province with
  its town lead, or situations within the first hex), runs its specs and its reach, and files its friction as register
  rows to triage. What is left to a person is reading it whole and mending its dead ends.
- **Extend and combine.** A cast registry names people across adventures by id, so a new adventure can bring Sonya
  back, change what the world holds about her, and be checked against the adventures she came from.

## The studio, in three tiers

1. **stdio,** first: `kyrie scene lower|play|watch <file>`. Write a `.scene`, see its Kyr, and play it at once in the
   terminal renderer, the file watched and replayed from its start on every save.
2. **The script-space:** a minimal client of the same engine rows (one projection). The words large and plain, the
   resting scene's painting soft behind them, light weather, the rails quiet. It is where a scene is read as a player
   will read it. It invents no controls (AGENTS).
3. **The ten-star studio,** in mono: a scene played live, any line editable in place, an interstitial palette (gold, a
   liking, a clue, a recruit) dropped onto a line, then people, events and quests added the same way. It writes
   `.scene` files, never Kyr text directly: the engine writes no Kyr (the ruling of 28 November). Saves are guarded,
   and each one is linted and its specs run before it is kept.

## First slices

0. **The format settled** as above: pages, front matter, ids, `>` choices, guards, fences. Its grammar is an Ohm
   file beside Mercy.ohm.
1. **The scene compiler on the owner's example.** `.scene` → Mercy macros → World Kyr. A Tiny spec plays it and proves
   each interstitial acts: 5 gold more, Sonya's standing up by one, the clue known, `Ask Sonya to join the company`
   offered after and not before, Diego moved.
2. **The experiment:** one whole adventure ported to scene files, measured as above.
3. **The adventure spec dialect and runner.** Port leaven's spec as the exemplar and two older adventures' specs, and
   count the files moved out of `test/`.
4. **`kyrie scene play --watch`** in the terminal.
5. **The script-space renderer,** from the typewriter renderer's ground (29 November).
6. **The studio in mono,** once the rest hold.
