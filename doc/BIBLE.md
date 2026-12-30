# Kyrie: the product bible

What we are building, why, and how its parts fit together. It is written to stay true: it names no mission, sprint,
count or date. What is true today, with its numbers, is [STATUS.md](STATUS.md); every ruling, numbered with its source,
is [DECISIONS.md](DECISIONS.md); how work is done is [AGENTS.md](../AGENTS.md); the engine's manual, file by file, is
[dev/architecture.md](dev/architecture.md). Where this page and the code disagree, the code is the truth and this page
is corrected. This page changes when what we are building changes, not when the work moves on.

## 1. The bottom line

- **Kyrie is an engine and a language for role-playing in a simulated world. Westernesse is its game.**
  - Authors, and the generator, write sources in Kyr. They are compiled once into a typed module.
  - One campaign keeps the world.
  - Every client acts through one command, and draws one projection of its result.
- **The promise to the player:** a mysterious, responsive world that repays attention, behind an interface they forget.
- **The promise to the author:** whatever a story needs can be said in Kyr, in readable text, without touching the
  engine. If it cannot, the language is what is missing, and it is the language that grows.
- **The promise that holds both up:** what the game says is what happened. A consequence told is a consequence in the
  world, a mark on a row is a promise the row keeps, and an act either happens whole or not at all.
- **The tone:** deep fantasy, high and purged of the gross. There is melancholy in it, and tragedy, dread and violence;
  there is no wallowing. Its majesty is in the long sight of the world, and most of all in small moments between people,
  which an old story behind them makes deep.
- **The question over all of it:** would a player willingly make a fifth expedition? No count, gate or score outranks
  the answer.

## 2. The map

```
                          ┌───────────────────────────── INSTRUMENTS (scripts/, test/) ────────────────────────────┐
                          │ registers · feature map · experience gate · world gate · ratchets · health · cold play │
                          └───────────────────────────────────────────┬────────────────────────────────────────────┘
                                                                      │ read everything below; hold it by numbers
 SOURCES (data/)                    LANGUAGE (packages/kyr-lang)      │      GENERATION (src/world, Deem)
 .kyr · .scene · .mercy · .kyrt     parse → bind → lower → compile    │      WorldAssembler · kits · the deep
 catalogs · canon · Deem tables ──► Module + SemanticRecords ◄────────┼───── Frontier · held placements
                                              │                       │
                                              ▼                       │
                         INSTALLATION (src/campaign): canon first, modules namespaced, one installation each
                                              │
                                              ▼
                RUNTIME: one Campaign = World (facts, stamped) + CreatureStore (bodies) + history; rules; fights
                                              ▲                    │
                        Given (key, act)      │                    │  Commanded (result: delta, consequences,
                                              │                    ▼             lineage, receipt)
                         SESSION (src/session): PlaySession.command, focus, transcript, said-record
                                              │
                                              ▼
           PROJECTION (src/presentation, ui, frame, narrative): PlayerFrame → Glance (the four, lenses, gold,
           colour) → ScreenModel → MenuTree + the question → Frame; Narrator (what is told); DangerSense
                                              │        ▲
                                              ▼        │ incremental: stamps, kept readings, presenter graph, oracles
           CLIENTS: web/engine (worker) ⇄ web/reader (page, Spectrum) · terminal · runner · autoplay · handbooks
                                              │
                                              ▼
                         PERSISTENCE: saves, checkpoints, transcripts with digests, replay, kept traces
```

**Read it top-down:** the language compiles sources into modules. Generation writes more sources for each world.
Installation joins them into one campaign, and the runtime keeps it. A client acts only through the session's one
command, and the projection turns the result into a frame it draws. Persistence keeps the game. The instruments read
every layer.

**The layers import only downward,** and a lint holds it:

| Layer | Where | What it may know |
|---|---|---|
| Kyr | packages/kyr-lang | nothing of the engine or the game |
| Runtime | src/campaign, rules, process, record, time, ports, kept | Kyr |
| Player | src/session, presentation, ui, frame, narrative, creation | the runtime's contract, and no setting |
| Setting | src/world, canon, paintings, registry; data/ | the lower layers, reached through ports |
| Clients | src/cli, autoplay, handbook, composition, boot; web/ | everything, and it decides nothing |

The setting sits beside the player, not under it. It fills the ports of the lower layers (src/ports) once, at boot.

## 3. The tour

Each stop is one component, in the order a game flows through them: what it is, the contract it keeps, and its
direction, which holds from one mission to the next. How far each has come is in
[STATUS.md](STATUS.md#how-mature-each-part-is).

### 3.1 Sources: the content (data/)

- **What:** everything a world is made of, written as data:
  - the shared rules: the Atlas's meanings, perks, the phrases scenes are written in;
  - the canon of Imbar, installed first in every Westernesse world;
  - the catalogs, generated from the SRD: an installed fantasy domain, not the kernel;
  - generation's tables and templates;
  - the library: situations, kits, goings-on, openings;
  - the adventures and campaigns.
- **Contract:** content is text a person can read and change. Nothing is checked in without a licence or an author. A
  painting, a table or a line reaches play, or it goes.
- **Direction:** literal adventures dissolve into a library the world rolls on (§6). Words fall while what a life can
  meet rises.

### 3.2 The language: Kyr (packages/kyr-lang)

- **What:** the extracted language package: grammars, parser, binder, compiler, the immutable World, and a reference
  interpreter the runtime is held to. It depends on a parser library and on Deem, and on nothing of Kyrie.
- **The pipeline:**
  1. **Parse** each unit into a Module: entities, relations, measures, actions, rules.
  2. **Bind** every declaration and reference to one identity, namespace and source span.
  3. **Lower** the high-level forms (scenes, situations, occasions, promises, routes, undertakings) into core rules and
     facts. Each leaves a **SemanticRecord** beside what it became: its id, its source position, its phases, and the
     relations it reads and writes.
  4. **Compile and check** against the host's declared signatures. Phases are distinct types.
- **What Kyr looks like:** a small story, a situation with roles to bind (abridged):

  ```kyr
  Module lentlamp "The lamp lent and lost" {
    Entity keeper: group "the keeper".
    Place home "the house" is room.  Place water "the water" is room.
    Relation lampFound(entity). Relation lampHung(entity).
    Observe ring at home as sign when not lampHung(keeper) "Over the door hangs an empty iron ring." teaches ring_seen.
    Topic ask_ring with keeper "Ask {keeper} about the empty ring" when knows(actor, ring_seen) once {
      Says "'My father's lamp,' says {keeper}. 'It is down off the point.'".
      On discuss { Assert knows(actor, lamp_lent). }
    }
    Action dive "Dive for the lamp off the point" at water {
      Requires knows(actor, lamp_lent) and not lampFound(keeper).
      Time 30 minutes.
      On success { Assert lampFound(keeper). }
    }
    Action hang "Hang the lamp in the ring over the door" at home before keeper {
      Requires lampFound(keeper) and not lampHung(keeper).
      On success { Assert lampHung(keeper). Increase quantity(actor, gold) by 3. }
    }
    Situation lent "The lamp lent and lost" at home {
      Incident lamp "the lamp under the water" of keeper resolved when lampFound(keeper).
      Core ring "the empty ring" of keeper after lamp resolved when lampHung(keeper).
      Done when lampHung(keeper).
    }
  }
  ```

  - **Knowledge is witnessed:** an observation teaches, a topic asks on what was taught, an act requires what was
    learned. Only the engine writes knowledge.
  - **Acts are guarded and consequential:** what each requires, how long it takes, what it changes, and before whom.
  - **A situation names its trouble's phases,** so the game can say what is left of it.
- **The families beside Kyr:**
  - **Scenes** (`.scene`): the authors' dialect: prose pages, conditions in words, sections for the cast, the places,
    the things, the stakes and the aims. It is where a person writes first.
  - **Mercy:** macros, perks, and a literary layer.
  - **Effects:** the ability language, from which the words of the rules are generated.
- **Contract:** fewer, stronger concepts. A change is admitted only if it does two of these: removes repeated
  machinery; improves a situation in play; strengthens tracing; ends the reading of meaning from words; makes a proof
  cheaper; retires a breach of a boundary.
- **Direction:** meaning that persists, transforms or is derived (§4); the scene dialect complete enough to write a
  whole story-shape in; the language proved on fragments, without the game.

### 3.3 Generation: the drawn world (src/world, Deem)

- **What:** the setting's machinery for a world no one wrote whole. Deem, a package of its own, draws from tables and
  templates.
  - **World assembly** draws the country, chooses scenarios by the contexts they declare, binds each to its places, and
    spreads word of it.
  - **The deeps** are drawn level by level, their treasure rolled by tier.
  - **The Frontier** draws the country beyond as the company crosses into it, inside a command, so that a replay draws
    the same.
  - **Held placements** wait until the company nears them.
- **Contract:** every draw is keyed by the identity of the thing drawn, so adding to a table moves nothing else. What
  is generated is Kyr like any other, its mistakes told at their own lines.
- **Direction:** one way for any generated thing to grow others and bring stories of its own, written as data: a lake,
  a hut on it, a fisherman in the hut, and his lent lamp.

    ```kyrt
    --- lake
      Place {e} "{name}" is room outdoors.
    >> spawns hut 70
    --- hut
      Place {e} "the fishing hut on {name}" is room.
    >> spawns fisherman 80
    --- fisherman widowed 2
      Person {e} "{name}" at {hut} { Role "a fisherman mending nets". Peaceable. }
    >> picayunes
    ```

### 3.4 Installation: one world from many modules (src/campaign)

- **What:** a campaign manifest lists modules in order. Installing them puts the canon first, namespaces each module's
  ids under its installation, holds back what is far, checks the joined whole, and begins it.
- **Contract:** each campaign owns its installation, its rules and its catalogs. Two campaigns of different settings can
  be live in one process and neither knows of the other.
- **Direction:** the compiler the one authority over what a module says; a story installed when it is neared, so that a
  larger library costs a new life nothing.

### 3.5 The runtime: one Campaign

- **What:** one omniscient state per campaign:
  - **the World:** immutable facts and measures; an act forks it, sharing everything it does not write;
  - **the CreatureStore:** bodies, with their health, conditions and possessions;
  - **the history:** one event for each part of a command;
  - **the rules and the fight.**
- **Contract:** randomness is keyed by identity, never one sequential stream. The runtime runs a world with no fantasy,
  no fight and no client in it.
- **Direction:** the fight one installable protocol among others; one transition by which anything changes; identity
  held apart from form.

### 3.6 The command: one way in (src/session, src/campaign, src/record)

- **What:** `PlaySession.command` is the only way any client acts. A coordinator carries the act out or undoes it whole:
  it grounds the act, runs what it sets off, lets time pass, and settles what came of it.
- **The result** says, for each part: the delta of the world and of bodies; typed consequences, each told or covered by
  what is told; which stories the act served; what was perceived; and the words. A **receipt** carries the act's
  identity, its outcome and its timings.
- **Contract:** one transaction, one result. Every consequence marked told is told by a line made from it, never matched
  by its words.
- **Direction:** an offer carries the identity of the act it grounds, from the row to the receipt. The result is
  written once, and the words come from it.

### 3.7 The projection: what the player sees (src/presentation, ui, frame, narrative)

- **What:** the player's side of the engine:
  - **the frame of what the player may know,** once for each revision, everything else derived from it;
  - **the glance:** ranks every choice, promotes four of four different intentions, and fills the lenses;
  - **the question:** what is asked now, held in the session and its save, never in a client;
  - **the telling:** what is said now, each line recording its witness, and never said again as if new;
  - **forecasts:** a fight played out a few times to say its odds in words, and real fights held to that promise.
- **Contract:**
  - One projection: every client draws the same marks from the same rows.
  - Gold means only "this goes on with the aim you follow", and it never vanishes without a word.
  - A colour is an aspect's, by the meaning the setting's Atlas declares.
  - Nothing is led to that the page would warn against; what could be lost is said on the row before it is pressed.
- **Direction:** the projection decides nothing. The lead is read from the world, no meaning is read from words, and
  each row carries its process, phase and role.

### 3.8 Incremental computation

- **What:** the performance strategy. Nothing is worked out again unless something it read has changed: relations are
  stamped when written, readings record what they read, acts are grounded again only where a delta touched them, and the
  presenter is a graph with early cutoff.
- **Contract:** every cache has a cold oracle, an equality held against a computation with nothing kept. Speed is
  measured by layer against a budget, and a budget unmet is said to be. It is never answered by a port to another
  language.
- **Direction:** a page that costs what changed on it, and a new life that begins at once because only what the first
  frame needs has been made.

### 3.9 The clients

- **What:** everything above the engine, each drawing the engine's frame: the page (its engine in a worker, so the page
  stays responsive), its second dress the Spectrum, the terminal, the runner for blind agents, the automated players,
  and the handbooks. The title and creation are engine pages like any other.
- **Contract:** a client decides nothing, invents no control, and never mends a divergence alone.
- **Direction:** a new client is a renderer and nothing more.

### 3.10 Persistence

- **What:** a save keeps the state, the creatures, the history and the session (transcript, focus, a talk under way,
  what has been said). Each step of a transcript carries a digest of the world. Replay plays each step again and stops at the
  first digest that differs; a generated world is drawn again from its seed.
- **Contract:** what is resumed is what was left. Kept traces of play are regression tests.
- **Direction:** saves of facts and records, not of compiled declarations. Compatibility between versions is promised
  only when the owner promises it.

### 3.11 The instruments (scripts/, test/)

- **What:** the system that measures the system:
  - the registers: features as files, each capability's scenarios met or wanted; the buglist; the record;
  - the gates: what a player feels (`quality`), what the world holds (`quantity`), and ratchets that only fall;
  - led lives, played by the page's own lead, read for what a life meets and where it ends;
  - cold play: agents who know nothing, given a page.
- **The acceptance ladder,** cheapest first: contracts; seeded journeys; automated players; blind cold play; people, at
  milestones only. A failure found high on it becomes the cheapest reliable test lower down.
- **Contract:** a number has a source and a date, or it is not said. An instrument that no decision reads is removed.
- **Direction:** specs that hold properties rather than transcripts, so that a change of content moves few of them.

## 4. The language's expressivity

**Bottom line: executable is not mature. A form is mature when its meaning survives being saved, seen, carried away and
built on.**

**Two standards:**
- **A conventional interactive-fiction system** clears a reasonable floor: rooms, inventory, flags, scripted
  transformations, recipes that replace one object with another, clues as global flags.
- **Kyr's threshold** asks for more:
  - stable typed identity across world, inventory, save and view;
  - witnessed knowledge, with its source, its correction and its staleness;
  - identity held apart from form;
  - collective acts with their participants bound;
  - one path of transition for time and consequence;
  - high-level forms that keep where they came from.

**The ripeness meter** scores probes, each a small thing an author might want to say, on five axes: declaration,
semantic fidelity, continuity of identity, causality and history, and generality. The lowest axis matters more than the total.
The probes and their scores are [gamma-expressive-capability.md](architecture/gamma-expressive-capability.md), read
nightly by `bun scripts/health/tracks.ts`.

**What the language grows toward,** in order of what it unlocks:
1. **Undertakings** with phases, and a history read from what was done.
2. **Generation called from Kyr,** typed, with buildings and kin drawn and added to in play.
3. **Story-shapes:** beats, stakes and scenarios as bricks with sockets, written as scenes (§6).
4. **Witnessed inference** that derives knowledge with its support, and revises it.
5. **Effects that write the world,** by the one transition.
6. **Identity apart from form:** a reversible overlay.
7. **Sets of participants,** and the lineage of what is made.
8. **Containment as a tree of places,** and several budgets declared at once.

## 5. The maturity path

**Bottom line: six properties say whether the platform is mature. Each component's direction above serves one of them.**

1. The language can be tested without Westernesse.
2. The runtime runs a minimal domain with no client and no setting.
3. The player has one authoritative contract by which it takes part.
4. Clients determine no meaning.
5. The setting's concepts do not become universal.
6. No installation leaks into another.

**The stages,** each proved by something played, not by files moved:

| Stage | What becomes true | Proved by |
|---|---|---|
| A. The spine complete | A result is whole before it is read; no meaning is read from words; the player stands behind a contract | contract suites with no Westernesse in them; one opening authored whole through the spine |
| B. Generation typed and keyed | Every choice keyed, every template typed, one way for a thing to grow others | a generative chain across seeds, and nothing else moving |
| C. The undertaking and the story layer | A story is one thing, written or drawn, that can be left, taken up, failed and finished; then shapes made of them | an opening as an undertaking, then a frame story of rolled parts |
| D. The kernel's expressivity | Transitions, overlays, inference, participants, lineage | the probes ripening |
| E. Streams that stand alone | The language, then the runtime and the player, as packages behind contracts | each released and tested by itself |

A file is moved into a package last, once its seam holds. An abstraction is made from two things that are already good,
never ahead of them.

## 6. Stories and generation: the content model

**Bottom line: the adventures dissolve into a library the world rolls on, and what is rolled must be worth meeting.**

**The four moves:**
- scenes become scenario tables;
- larger stories become frame stories with parts that can be rolled;
- episodes that need no mission become picayunes, attachable to any generated thing;
- the world grows organically: a lake, a fishing hut, a fisherman with hooks and a history.

**The story-shapes:**
- **thread:** what persists;
- **beat:** an act's dramatic function;
- **situation:** a staged trouble with roles;
- **shape:** a grammar of beats over threads, a brick with sockets that other bricks fill;
- **saga:** shapes bound to the world.

They are written as scenes a person can read. A beat's function is a request the compiler checks against what an act
changes, never a tag trusted or shown to the player.

**The cost of a story is in its binding,** the facts it shares with its siblings, not in its words. Making a binding
cheap is most of the programme.

**The pipeline is judged at its end.** Content counts when a led life meets it, understands it and can use it. A spell
nobody can cast anywhere useful, or an adventure no life enters, is not content yet, and more of it is not the answer.

**Perfect one before abstracting from it.** The opening, the first town and the first deep are made excellent by hand.
Their shapes are lifted from there.

## 7. The product

**Bottom line: proved first on one town, one wood and one deep, then widened.**

- **The doctrine** ([DOCTRINE.md](design/DOCTRINE.md)): invitation, not inventory; attention rewarded with discovery; a
  quiet, stable interface; a world that answers, and consequences that persist; continuity of place and intention;
  dramatic density; complete experiences judged. Its tie-breaker: does this help the player forget the interface and
  become interested in what happens next?
- **The vision** ([VISION.md](design/VISION.md)): a world wider than any adventure; emprise, undertakings that grow
  beyond their first meaning; the old-school art of adventuring; a material world that resists and yields; deep time;
  civilisations as living accomplishments. "One expedition should create the desire and means for another."
- **The flagship is the reference game:** one small town whose jobs are uncovered by asking, the old woods beside it,
  and one deep below. Unity of place, composition by contrast: sparse, terse and poor at first.
- **A life:** one person, drawn or made, with a calling, a standing and an origin of their own. They find work, company
  and trouble; go down, come back changed, and are known for it.
- **Danger is real and fair.** Fights come often enough to matter, can be lost, and say so first. What a company does to
  be ready changes how they go.
- **People are people.** Whoever is met is drawn and named as who they are, wants something, and remembers.
- **The page** ([menu-items.md](design/menu-items.md)):
  - the painting dominates, and is never replaced by text;
  - one menu, of four intentions; everything done to what is at hand is done on the one screen;
  - the Atlas's colours mean an opportunity in the present scene and nothing else;
  - nothing floats over text; dark glass throughout, the books parchment.
- **Held, not cancelled:** the civilizational atlas, the infinite hexcrawl, the sea and its episodes, and the vision's
  longer programmes.

## 8. Where we are

Not here. [STATUS.md](STATUS.md) says it, its head written each night from the instruments:
- would a player make a fifth expedition, is play trustworthy, is delivery healthy;
- the mission in hand and what closes it;
- how mature each part of the tour is.

The mission's own brief and its present revision are linked from there, as is the news of the work.

## 9. Open decisions

One thing waits on the owner: whether the table is hosted, for it needs accounts of the owner's and money
([DR-474](DECISIONS.md)). Design calls are the lead's to make and write down, each with its trade-off, and any can be
taken back ([DR-359](DECISIONS.md)). A decision that is truly the owner's is written here until it is taken: something
that cannot be undone, or that goes outward.

## 10. Where to read more

1. [AGENTS.md](../AGENTS.md): how work is done, and the rulings every contributor must know;
   [DECISIONS.md](DECISIONS.md): every standing ruling, by area.
2. **The developer guides:** [architecture.md](dev/architecture.md), every component at file level;
   [workflow.md](dev/workflow.md), lanes, gates, landing and the registers; [authoring.md](dev/authoring.md), making
   content.
3. **Kyr:** its [README](../packages/kyr-lang/README.md) and its
   [manual](../packages/kyr-lang/doc/manual/index.md).
4. **The present:** [STATUS.md](STATUS.md) and [NEWS.md](NEWS.md).
5. **The direction:** [DOCTRINE.md](design/DOCTRINE.md), [VISION.md](design/VISION.md) and
   [menu-items.md](design/menu-items.md).
6. **In depth:** [the expressivity probes](architecture/gamma-expressive-capability.md),
   [the story-shapes' findings](architecture/mission-22/beta/story-shapes-findings.md),
   [the decomposition](architecture/mission-22/beta/decomposition-strategy.md) and
   [gamma's commission](architecture/mission-22/gamma/COMMISSION.md).
7. **The owner's words, verbatim:** [asks/](architecture/mission-22/beta/asks/), each distilled into DECISIONS.md.

Everything older is kept at the archive tags and listed, with where its content now lives, in
[ARCHIVE.md](ARCHIVE.md).
