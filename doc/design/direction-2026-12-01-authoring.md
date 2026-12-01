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
  | `(+1 Clue [The Wayworn Cult])` | a fact asserted on the cult's thread: `Assert knows(party, <clue>)`, counted by the thread |
  | `(You can recruit Sonya now.)` | `Assert willing(sonya, actor).`: the rules' own `recruit` act becomes legal |
  | `*DIEGO, the crime boss, lumbers down the street.*` | a stage direction: `Move diego to street.` where it moves someone; otherwise told |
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
