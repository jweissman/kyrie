# Kyrie: the product bible

A top-down map of the whole system, then a tour through each of its components: what it is, where it lives, how it
connects, how mature it is, and what comes next. After the tour, the maturity path that runs through all of them, the
product they serve, where we are, and what is waiting to be decided. Standing rules live in [AGENTS.md](../AGENTS.md) and, each numbered with its source, [DECISIONS.md](DECISIONS.md).
The engine's manual is [doc/dev/architecture.md](dev/architecture.md), with file-level detail this page leaves out.
Tonight's readings are [STATUS.md](STATUS.md). Where this page and the code disagree, the code is the truth and this
page is corrected. Written 28 December 2026, at the close of M22-beta's fourth revision.

## 1. The bottom line

- **Kyrie is an engine and a language for role-playing in a simulated world; Westernesse is its game.**
  - Authored and generated sources are compiled once by Kyr into a typed module.
  - One Campaign keeps the world.
  - Every client acts through one command and draws one projection of the result.
- **The spine is built:**
  - one command lifecycle;
  - one structured result;
  - one frame per revision;
  - declaration identity from source to receipt;
  - no import going the wrong way.

  What remains of it: make the result complete before anything reads it, read no meaning from words, and put the
  player behind a contract instead of the campaign's internals.
- **The frontier is the story layer and typed generation.** Kyr says a self-contained scene well. It cannot yet say a
  story that persists across scenes, a body that changes form, an inference drawn from evidence, or a generated
  element that grows stories of its own.
  - The next leap is one runtime object, an undertaking: thread, commitment and a situation's scope in one, lifted
    from semantic records Kyr already keeps.
  - Beside it, generation must become typed and keyed by identity.
- **The content waits on that.** 84% of 1.58M words of content are 24 hand-written adventures. Gamma dissolves them
  into a library the world rolls on.
- **The product's question stands over it all:** would a player willingly make a fifth expedition? Not yet (cold play's
  median 39 of 100; the start 5 s against a 1 s direction).
- **Next:** r5, about a week, lays gamma's ground. Then gamma builds with Kyrie, not Kyrie.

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

**Read it top-down:**
- **Sources** are compiled by the language into modules.
- **Generation** writes more sources for each world: a drawn country, its sites, its stories.
- **Installation** joins them into one Campaign.
- **The runtime** keeps the world.
- **A client** acts only through the session's one command.
- **The projection** turns the result into a frame the client draws.
- **Persistence** keeps the game.
- **The instruments** read every layer and hold each by numbers that only fall.

The layers (scripts/layers.ts holds them at zero wrong-way imports, zero folder cycles):

| Layer | Where | Size (lines of TypeScript) |
|---|---|---|
| Kyr | packages/kyr-lang/src | 18,000 in 176 files |
| Runtime | src/campaign, rules, ports, kept, src's root files | about 23,000 |
| Player | src/session, presentation, ui, frame, narrative, creation | about 43,000 (presentation alone 28,000) |
| Setting | src/world, canon, paintings, registry; data/ | about 24,000, and the content |
| Clients | src/cli, autoplay, handbook, composition, boot; web/; src/Kyrie.ts | about 48,000 (web/ 26,000) |

The setting sits beside the player, not under it. It reaches the lower layers through ports (src/ports, 24 of them),
filled once at boot by the composition root, `Kyrie.boot()`.

## 3. The tour

Each stop is one component, in the order a game flows through them. Each ends with its maturity and what comes next.

### 3.1 Sources: the content (data/)

- **What:** everything a world is made of, written as data.
- **The shared rules** (data/rules: the Atlas's meanings, perks in Mercy, the scene dialect's phrases).
- **The canon of Imbar,** installed first in every Westernesse world (data/imbar).
- **The catalogs,** generated from the SRD as the Orsino catalog (data/catalog), and an installed fantasy domain, not
  the kernel.
- **Generation's tables and templates** (data/generation: the deep, the town, the wild, history; 78 `.kyrt`
  templates).
- **The library:** 20 situations, the kits, the goings-on, the openings.
- **The adventures and campaigns.**
- **The corpus:** 1.58M words: 1,064 `.kyr` files, 687 `.scene` scripts. 84% of the words are 24 adventures,
  installed whole, talk-led, with hundreds of topics each.
- **Connects:** read by the language (3.2) and by generation (3.3); a campaign manifest says what installs (3.4).
- **Maturity:** rich and over budget: 1.58M words against a 500k budget. Only 1.6% of the adventures' prose repeats
  verbatim: structure repeats, words do not.
- **Next:** decomposition. Literal adventures dissolve into scenario tables, frame stories, picayunes and organic
  assembly (§5). The direction of the layout is `settings/` and `scenarios/` (OR-8329).

### 3.2 The language: Kyr (packages/kyr-lang)

- **What:** the one extracted package. It imports only ohm-js and Deem. It holds:
  - five Ohm grammars (Kyr's core, effects, Kyr, quick Kyr, Mercy) and the scene grammar;
  - the parser, the binder and the compiler;
  - the immutable World;
  - a reference interpreter that the runtime is held to (test/small/kyr-reference).
- **The pipeline:**
  1. **Parse** each unit into a Module: entities, relations, measures, actions, rules. Parses are cached on disk, and
     in IndexedDB in the browser.
  2. **Bind** every declaration and reference in the installation's symbol table: one identity, namespace and source
     span each.
  3. **Lower** the high-level forms into core rules and facts. Scenes go through Mercy phrases. Situations, occasions,
     promises and routes go through semantic lowering. Each leaves a **SemanticRecord** beside what it became: its id,
     source position, phases and the relations it reads and writes. There are seven kinds (route, promise, occasion,
     situation, staging, expansion, riddle).
  4. **Compile and check** against the host's declared signatures. Phases are distinct types: parsed, bound,
     conformed, installed.
- **What Kyr looks like:** a picayune lifted from the Remainder, a situation with roles to bind (abridged):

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

  - Knowledge is witnessed: an observation teaches, a topic asks on what was taught, an act requires what was learned.
    Only the engine writes knowledge, so a Rule may not assert `knows` (packages/kyr-lang/src/engine-owned.ts).
  - Acts are guarded and consequential (`Requires`, `Time`, `On success`, `before <someone>`).
  - The situation names its trouble's phases.
- **The families beside Kyr:**
  - **Scenes:** the authors' dialect: prose pages, a glossary of conditions in words, sections for the cast, places,
    ways, things, stakes and aims.
  - **Mercy:** macros, perks (`Perk far_seeing … { Teach insight. Raise will saves by 1. }`) and a literary layer.
  - **Effects:** the ability language (`Heal 1 health to ally.`), from which mechanics text is generated.
- **How it matured:** the language track's gates of 5 December. Six of seven are met:
  - **gate 0:** one action system;
  - **gate 1:** declaration identity;
  - **gate 3:** phase views;
  - **gate 4:** `once` and `done` as committed receipts;
  - **gate 5:** `Action … with <someone>` (562 acts converted);
  - **gate 6:** generated declarations handed as values (3,738 as text at a world's start → 4).

  Gate 2 waits on reading no meaning from words. A change to the language is admitted only if it does two of these:
  removes repeated machinery; improves a current situation; strengthens tracing; ends text inference; makes a proof
  cheaper; retires a boundary breach.
- **Maturity:**
  - **Strong inside a self-contained scene.** Of 20 expressivity probes (§4), none is ripe.
  - **Weakest where meaning must persist, transform or be derived:**
    - a story across scenes;
    - a body across forms;
    - knowledge across evidence;
    - a thing across its making;
    - a group across its members.
  - **The scene dialect is half made:** two of 687 scenes end in a flow arrow, and there are no rolled tables.
  - **Its proofs mostly run on Westernesse's adventures,** not fragments.
- **Next:**
  - the undertaking (§4, Stage C);
  - typed template holes and a typed call into Deem (Stage B);
  - the language's proofs moved into fragments in the package (OR-8703);
  - the package worked as its own stream behind a contract (OR-10369).

### 3.3 Generation: the drawn world (src/world, Deem)

- **What:** the setting's machinery for a world no one wrote whole.
- **Deem** (its own repository, pinned by commit) draws from tables and templates by keyed draws.
- **World assembly** (`WorldAssembler`) draws the country:
  - selects scenarios from the library by the contexts they declare;
  - binds each to the region's places;
  - places the kits a scenario needs (src/world/compose);
  - spreads word of it.
- **The first dungeon** (src/world/deep) is drawn level by level, its treasure rolled by tier.
- **The Frontier** draws the country beyond a march as the company crosses it, inside a command, so a replay draws the
  same.
- **Held placements** wait until the company nears them, the lazy country.
- **Connects:** writes Kyr through `.kyrt` templates and hands modules to installation (3.4). Countries are cached per
  seed.
- **Maturity:**
  - **Deterministic and lazy, but not typed and not keyed everywhere.**
  - **Untyped templates:** a template is Kyr text whose holes (`{e}`, `{name}`, `{he}`) are untyped, filled by the
    TypeScript that knows them and parsed again (OR-8707). 74 of src/world's 122 files work this way.
  - **Unkeyed choice:** assembly makes one draw over all the scenarios that fit, so adding a library entry reshuffles
    every world (OR-10361).
  - **Bespoke choosers:** about forty region choosers each place their own kind of thing.
  - **No typed elements:** a lake is a land-cover cell, not a typed element.
- **Next (Stage B):**
  - every choice keyed by the entry's identity;
  - typed holes;
  - a typed `generate` from Kyr into Deem;
  - a kind on every generated element;
  - one generic way for an element to grow others and draw stories, which the story-shapes prototype already wrote as
    a chain:

    ```kyrt
    --- lake
      Place {e} "{name}" is room at {x}, 0 outdoors.
    >> spawns hut 70
    --- hut
      Place {e} "the fishing hut on {name}" is room at {x}, 0.
    >> spawns fisherman 80
    --- fisherman widowed 2
      Person {e} "{name}" at {hut} { Role "a fisherman mending nets". Peaceable. }
    >> picayunes
    ```

  Each element's draw is keyed by its own id, and its picayunes are staged with `Stage … of lent-lamp at {hut} {
  keeper bound to {e}. }`.

### 3.4 Installation: one world from many modules (src/campaign)

- **What:** a campaign manifest (data/campaigns, or one the generator wrote) lists modules in order.
- **`CampaignAssembly`:**
  1. installs the canon first;
  2. installs each module: read, parse, lower, compile, and namespace its ids under its installation
     (`region__member_party_1`);
  3. holds back far placements;
  4. projects every actor's facts and checks the joined whole;
  5. begins, firing the rules that fire before anyone acts.
- **Isolation:** each campaign owns its installation, its rules and catalogs. Every operation runs inside
  `Installed.within(…)`, so two campaigns of different settings can be live in one process.
- **Maturity:**
  - Isolation holds by construction: a guard refuses any new process-wide cache over an installation's answers.
  - A module's shadowing still rewrites source text by pattern before it is parsed (src/campaign/module-shadow.ts),
    so the compiler is not yet the one authority over what a module says.
- **Next:** shadowing moved into the compiler. The adventures, installed whole today at about 6 MB of heap each, give
  way to tables read lazily.

### 3.5 The runtime: one Campaign

- **What:** one omniscient state per campaign:
  - **the World,** immutable facts and measures. `apply` forks a world that shares every relation until it writes one,
    and each write is stamped.
  - **the CreatureStore,** for bodies: hit points, mana, conditions, slots and possessions, each creature versioned.
  - **the history,** one event per command part.
  - **the rules** (src/rules: checks, defences, harm, spellcasting, morale) and **the fight** (`Battle`, Orsino's
    combat loop).
- **Randomness** is keyed by identity: a seed from the campaign's, a domain and the act's identity, never one
  sequential stream.
- **Maturity:**
  - The runtime runs a minimal domain with no setting: an allotment society, played by talk and a vote, saved and taken
    up again (test/small/boundary-allotment).
  - The fight's rounds and rewards are orchestrated inside the Campaign itself, so every domain inherits the fantasy
    fight. That is the one place setting concepts still become universal.
- **Next:** the fight as one installable protocol among others. Effects that can write any fact, Effect and Change
  made one transition. Identity held apart from form (Stage D).

### 3.6 The command: one way in (src/session, src/campaign)

- **What:** `PlaySession.command(given)` is the only way any client acts.
- **The path:**
  1. `CommandCarrier` carries the act:
     - held placements are taken up first;
     - travel goes leg by leg, each leg a command;
     - focus steps are the session's own;
     - anything else is resolved.
  2. `CommandCoordinator.transact` keeps it whole or undoes it whole. `Campaign.executeAsync` grounds the one act,
     takes a checkpoint, runs a fight if it resolves one, then `complete`:
     - settles spoils and finds;
     - tests success;
     - applies or defers the change;
     - runs the watch loop (time passes, people act on plans, rules fire, an activity can be interrupted);
     - computes the delta once.
  3. The coordinator voices what is told and settles the aims, then writes the receipt.
- **The result** (`CommandResult`), one per part:
  - a structured world delta and a creature delta;
  - typed consequences (acquired, spent, joined, learned, moved, condition, experience…), each told or covered;
  - lineage: which situations and semantic records the act served;
  - what was perceived;
  - the words.
- **The receipt** carries the act's identity, its outcome and its timings by phase. An act that changed nothing is
  marked inert. **The told contract** holds that every consequence marked told is told by a line made from what
  covers it, never matched by words.
- **Maturity:** the one lifecycle holds (OR-9503; test/small/one-lifecycle), and the delta is carried live
  (OR-9505). But the result is not yet complete:
  - a command's words are settled before its delta exists (`ToldNames.act`, campaign.ts:351; the delta at :366);
  - the result is amended after it is written (`heard`, `tell`, `named`), from three callers;
  - a command is still resolved through the presented rows: 97.7% of offered rows carry an id that is not their act's.
- **Next (Stage A):** words told from the delta. A result written once. The coordinator offering grounded acts with
  their identities, a client sending one back (OR-8696).

### 3.7 The projection: what the player sees (src/presentation, ui, frame, narrative)

- **What:** the largest part of the engine, about 28,000 lines in presentation alone.
- **`PlayerFrame`:** the player's legal rows, once per player revision. Everything derived from them is kept on the
  frame by name. `PlayerView` is the knowledge boundary.
- **The glance:**
  - ranks every choice by tier (the urgent, the aim, the company's needs, the place's own);
  - promotes four, of four different intentions;
  - fills the lenses.
  - **Gold** means only "this continues the aim you follow". It is a contract with four states (step, gilded, led,
    frontier) and never vanishes silently.
  - **Colour** comes from aspects whose meaning the setting's Atlas declares (data/rules/atlas.mercy). One place turns
    an aspect into a colour.
- **The screen and the question:** `ScreenModel` is the pure screen. `MenuTree` folds each row's marks from its leaves.
  `QuestionAsked` asks the frame's question from the session's focus, which lives in the session and its save, never
  in a client. The wire type is `Frame`.
- **The telling:** the Narrator chooses what is told now, each line recording its witness. Fight lines are rendered
  only from blow records. What the player was told is kept and never recomputed.
- **Forecasts:** `DangerSense` plays a fight out a few times to say the odds in words, carrying its promise by value
  so that real fights are held to it.
- **Maturity:**
  - The one projection holds: the page, the terminal and the runner lead with the same four acts (test/small/one-
    projection); client parity is 0 apart.
  - But the projection still carries authority it should only read:
    - the aim's lead reads the screen's exits, so the golden path is derived from presentation (OR-8712);
    - 30 reads of meaning from words remain in these layers;
    - 164 player-layer files import the campaign's internals.
- **Next (Stage A):**
  - the lead read from the world;
  - the word reads to near zero, with the runtime counted too;
  - the player behind a lifecycle contract;
  - rows carrying their process, phase and role from the semantic records, so promotion stops inferring intent.

### 3.8 Incremental computation

- **What:** the performance strategy is incremental computation, never a port to another language.
  - **World stamps** tell in O(names) whether anything a computation read was written.
  - **Kept readings** record what a computation read and keep its result while none of it changes.
  - **Kept groundings** re-ground only the action schemas a command's delta touched.
  - **The presenter graph** (`PresenterNode`) has Salsa-style queries with early cutoff.
- **Every cache has a cold oracle,** an equality held against a computation with nothing kept: the offered actions,
  the chart, the screen.
- **Maturity:** legal actions and the chart are incremental. The scene's rows, the gold and the place's presentation
  are not yet.

  | Measure | Direction | Latest |
  |---|---|---|
  | A decision | under 15 ms | about 17–22 ms |
  | A turn with no journey | under 30 ms | about 63–86 ms |
  | A journey leg | under 5 ms | about 17–30 ms |
  | A new life to its first frame | under 1 s | about 4.7–5 s, 4.3 s of it drawing and composing the country |

  The targets are a direction, each said unmet while it is (the owner, 18 December).
- **Next:** the start under a prepared snapshot (r5). Deferral of whatever the first frame does not need. Stage B's
  typed generation, which removes the second parse.

### 3.9 The clients

- **What:** everything above the engine. Every client goes through the one command and draws the engine's `Frame`.
  - **The page's engine** runs in a Web Worker holding the one `PlaySession`, so the page stays responsive.
  - **The page** draws layout, input, motion and sound. Its second renderer is the Spectrum.
  - **The terminal** and **the runner** (JSON lines for blind agents) create sessions the same way.
  - **The automated players** follow a policy: gold-follower, wanderer, adversary.
  - **The handbooks** are generated audit instruments.
  - **The title and creation** are engine pages: creation is a flow of engine questions.
- **Maturity:** client decisions are 0 (ratcheted); parity is 0 apart; the page reads words in a few places.
- **Next:** web/ joins the player package in time. A client never fixes a divergence alone.

### 3.10 Persistence

- **What:**
  - **A save** holds the compiled module's declarations, the action schemas, the state, the creatures, the history
    (every event, its changes as durable text) and the held placements' order.
  - **A session checkpoint** adds the transcript, the focus, a conversation under way and what was said.
  - **Each transcript step** carries a digest of the world, the hour and every creature.
  - **The browser** keeps a world once under a content key and the state as a diff after each receipt, written to the
    slot not in use.
- **Replay** plays each step again and throws at the first digest that differs. A generated world is drawn again from
  its seed. Kept traces are play kept as regression tests.
- **Maturity:** there is no save-compatibility promise yet: a save of another shape is refused whole. Saves carry
  compiled declarations, not facts alone.
- **Next:** saves of facts and records (semantic records kept in saves, for "why" across a reload). A compatibility
  promise only when the owner gives one.

### 3.11 The instruments (scripts/, test/)

- **What:** the system that measures the system:
  - 268 scripts;
  - 1,074 specs on the small suite, under ten seconds each;
  - the planning registers: feature files per capability (met scenarios name their proving spec, wanted ones say what
    to add), the buglist and the record of closed rows;
  - the feature map: 322 capabilities;
  - the experience gate (`bun run quality`);
  - the world gate (`bun run quantity`);
  - health and STATUS, generated nightly;
  - the continuity census and the told contract;
  - cold-play rounds;
  - the import lint;
  - the ratchets, which only fall on main.
- **The acceptance ladder,** cheapest first:
  1. contracts;
  2. seeded journeys;
  3. automated players;
  4. blind cold-play agents;
  5. humans at milestones only.
- **Maturity:** the instruments measure presence well (every capability has a representative) and completeness poorly
  (144 of 322 capabilities done).
  - Their overhead is real: the registers alone are 421k words.
  - The census of word reads leaves the runtime out.
- **Next:**
  - the queue enforcing the full-lane rule (r5);
  - specs asserting properties, not transcripts, so a content change moves single digits of specs;
  - the registers compacted, by the owner's ruling.

## 4. The language's expressivity

**Bottom line: executable is not mature. Kyr clears the ordinary interactive-fiction floor almost everywhere and its
own maturity threshold nowhere yet.**

**Two standards:**
- **A conventional IF system** clears a reasonable floor: rooms, inventory, flags, scripted transformations, recipes
  that replace one object, clues as global flags.
- **Kyr's threshold** asks for more:
  - stable typed identity across world, inventory, save and view;
  - witnessed knowledge with its source, correction and staleness;
  - identity held apart from form;
  - collective acts with bound participants;
  - one transition path for time and consequence;
  - high-level forms that keep their provenance.

**The ripeness meter** scores each probe 0–3 on five axes. The bottleneck axis matters more than the total.
- **D,** declaration;
- **S,** semantic fidelity;
- **I,** identity continuity;
- **C,** causality and history;
- **G,** generality.

Of 20 probes ([gamma-expressive-capability.md](architecture/gamma-expressive-capability.md)):

| Ripeness | Probes | What holds them back |
|---|---|---|
| **Near-ripe** (4) | inference from gathered thoughts; a participatory engagement; three trials on one road; topology without coordinates | reflection kept as a private rule; progress attribution partly in the UI; no declared edge between situations |
| **Green** (13) | an item changed in place; a recipe; one item made several; evidence revising knowledge; a timed form; observations unlocking inquiry; a two-role collective; typed terrains; three social approaches; a waterfall; an updraft; a situation standing in for a campaign; Deem varying a route | state does not alter mechanics; produced things lose lineage; correction and overlays kept by hand; witnessed inference not first-class; laws authored per place; no story identity |
| **Represented** (3) | a compound whose parts keep their meaning; a body changing form; variable participation | composition not owned by the whole; no form overlay; a count is not a set of contributors |

**What the language needs next,** in order of what it unlocks:
1. **The undertaking:** roles bound to conditions, with defaults and pronouns (the `{he}` in the chain above is a hole
   no role fills yet); phases; a lifecycle; a history read from lineage.
2. **Keyed choice and typed generation:** typed holes, a typed `generate`, element kinds, `spawns` and `attach`.
3. **Beats, shapes and sagas:** staging when reached, `after` and `when`, list roles, a stake checked against deltas.
4. **Witnessed inference** that derives knowledge with its support and revises it.
5. **Effects that write the world;** Effect and Change one transition. The transition IR in
   packages/kyr-lang/src/transition.ts runs beside the present systems, not yet instead of them.
6. **Identity apart from form:** a reversible overlay.
7. **Participant sets,** and lineage of produced things.
8. **A place tree for containment.**
9. **Several declared budgets.**
10. **The scene dialect finished:** flow endings, rolled tables, the Faces and Matters sections.

## 5. The maturity path

**Bottom line: six properties of meaning define maturity; the path so far cut the seams; five stages remain, and each
component's "next" above belongs to one of them.**

**The six properties** (r4 §6, read 18 December, updated 28 December):

| Property | Today |
|---|---|
| 1. The language testable without Westernesse | holds, narrowly (its own specs run alone in about 2 s; most proofs still on adventures) |
| 2. The runtime runs a minimal domain with no client or setting | holds at the lifecycle |
| 3. The player has an authoritative participation contract | begun: what an aim waits on is the runtime's to say (OR-10374); offers, time and results not yet (3.6, 3.7) |
| 4. Clients determine no meaning | mostly |
| 5. Setting concepts do not become universal | partly (the fight, 3.5) |
| 6. No installation leaks into another | holds by construction |

**The path so far:**

| When | What became true |
|---|---|
| October | the performance rescue: copy-on-write World, demand grounding, identity-seeded draws |
| 20 November | the target architecture: lowering into an IR, one receipt per command, an immutable player frame; the owner's invariants |
| 24–29 November | the seams cut: wrong-way imports 154 → 0; Kyr extracted; canon behind ports |
| 4–16 December | the language gates 0–6; focus and the question moved into the engine |
| 17–21 December | four reviews converged: the grounded act, one transaction, one result, one projection, one page; packages last |
| 24–26 December | the one lifecycle, the live delta, typed consequences and lineage; word reads 82 → 30 |
| 28 December | story shapes tried through `Stage` with no engine change; Deem's unique draws seeded |

**The stages ahead:**
- **A. The spine complete** (beta; the extraction gate):
  - the result complete before it is read;
  - no meaning from words, the runtime counted;
  - the player behind a lifecycle.
  - a command's delta says who and what came into the world (OR-10483), before the undertaking reads it.

  Proved by contract suites with no Westernesse and by the oubliette authored whole through the spine (OR-10218).
  Unlocks the packages `kyrie-runtime` and `kyrie-player`. **All are unmet today; the second and third are begun.**
- **B. Generation typed and keyed** (r5 and gamma's ground): keyed choice, typed holes, a typed call into Deem,
  element kinds, generic growth. Proved by the first generative chain across seeds, nothing else moving.
- **C. The undertaking and the story layer** (gamma's first language work): one runtime object lifted from the
  semantic records, then beats, shapes and sagas.
  - Proved by the oubliette as an undertaking, then one frame story.
  - Unlocks the woven adventures dissolved, institutions and foes with intent, and the standing commitments the owner
    called the most important investment (9 December).
- **D. The kernel's expressivity** (gamma): transitions, overlays, inference, participant sets, lineage, the place
  tree. Proved by the ripeness meter moving probes to ripe.
- **E. Independent streams:** kyr-lang behind its contract (done, 28 December: OR-10369), then the runtime and the
  player as packages. The plan by component, with each one's gate, is
  [the critical paths](architecture/mission-22/beta/critical-paths-2026-12-28.md).

## 6. Stories and generation: gamma's content model

**Bottom line: the adventures dissolve into a library the world rolls on; Stages B and C make that cheap.**

**Decomposition** (the owner, 28 December) makes four moves:
- **(a)** scenes become scenario tables;
- **(b)** stories become frame stories with rollable components;
- **(c)** episodes that need no mission become picayunes attachable to any generated element;
- **(d)** the world grows organically (a lake, a fishing hut, a fisherman with hooks and a history).

Literal adventure words are budgeted and fall; a table's prose is counted once.

**Why the cost is in binding:** counted both ways, only 1–3% of adventure words are detachable as they stand, and the
median file shares 10–20 facts with its siblings. Lifting is rebinding state as roles, so the cost of a binding is the
cost of the programme.

**The story shapes** (the owner, 28 November):
- **thread:** what persists;
- **beat:** an act's dramatic function;
- **situation:** a staged trouble with roles;
- **shape:** a grammar of beats over threads;
- **saga:** shapes bound to the world.

Episodes are chosen by what a situation does, never by tags. A beat's tag is a request the compiler checks against the
deltas, never a mark shown to the player.

The plans and the prototypes:
[decomposition-strategy.md](architecture/mission-22/beta/decomposition-strategy.md) and
[story-shapes-findings.md](architecture/mission-22/beta/story-shapes-findings.md).

## 7. The product

**Bottom line: a mysterious, responsive world that repays attention, behind a quiet interface the player forgets;
proved first on one town, one wood and one deep.**

- **The doctrine** ([DOCTRINE.md](design/DOCTRINE.md)):
  - invitation, not inventory;
  - attention rewarded with discovery;
  - a quiet, stable interface;
  - the world answers, and consequences persist;
  - continuity of place and intention;
  - dramatic density;
  - complete experiences judged.

  The tie-breaker: does this help the player forget the interface and become interested in what happens next?
- **The vision** ([VISION.md](design/VISION.md)) promises:
  - a world wider than any adventure;
  - emprise, undertakings that grow beyond their first meaning (the engine's Stage C is the same object);
  - the old-school art of adventuring;
  - a material world that resists and yields;
  - deep time;
  - civilisations as living accomplishments.

  "One expedition should create the desire and means for another."
- **The reference game is the flagship:** one tiny town whose jobs are uncovered by investigation, the old woods, and
  one deep dungeon realised lazily. Under compactification everything layers onto one hex: no map, the lenses folded
  behind one diamond, treasure rolled, names drawn. Composition by contrast: sparse, terse and poor at first. Until a
  fifth expedition is wanted, no more world content.
- **The page** ([menu-items.md](design/menu-items.md)):
  - the painting dominates;
  - one menu of four intentions;
  - the Atlas colours mean only an opportunity in the current scene;
  - nothing floats over text;
  - dark glass throughout, the books parchment.

  A present-tense consequence is written to the world, never only told.
- **Held, not cancelled:**
  - the civilizational atlas (gamma's commission);
  - the infinite hexcrawl;
  - the sea and Tethys's episodes;
  - the seven programs.

## 8. Where we are

**Bottom line: four of beta's seven exit conditions are proved; Stage A is beta's remaining architecture; r5 lays
Stage B's ground; gamma is C and D.**

| Column | Reading |
|---|---|
| Exit | 4 of 7 conditions structurally proved, none accepted by a human |
| Defects | the slice's P0/P1: 9 (the iPad P0 waits on a device record) |
| Trust | told breaches, gold breaches, client parity: all 0 |
| Maturity | properties 1, 2, 6 hold; 4 mostly; 5 partly; 3 not yet; language gates 6 of 7 |
| Expressivity | of 20 probes: 4 near-ripe, 13 green, 3 represented, none ripe |
| Spine | the extraction gate's 3 conditions unmet; 28 word reads; 82 player files import the campaign, of 164 |
| Generation | choice keyed everywhere (OR-10361); one chain typed (OR-8707), the other templates not |
| Features | 144 of 322 capabilities done |
| Played quality | cold play median 39 of 100, none above 60 |
| Responsiveness | 0 of 6 targets met; a new life's first frame 3.5 s; one made ahead shown in 0.16 s, its first press in 1.8 |
| The corpus | 1.58M words against a 500k budget; adventures 84% |

- **r5** ([r5.md](architecture/mission-22/beta/r5.md)) runs about a week and ends on readings. Its four aims:
  1. the ground: properties in specs, the full-lane rule enforced, keyed choice;
  2. the first generative chain;
  3. the start under a snapshot;
  4. triage.
- **Gamma** ([gamma/COMMISSION.md](architecture/mission-22/gamma/COMMISSION.md)) is maximal creative expansion
  through the machinery: Stages C and D, the adventures decomposed, the atlas's proving cases, and the marginal cost
  of content falling.
- **How we work:** one builder at a time; one landing queue; ratchets that only fall on main; the owner's words kept
  verbatim; lessons kept only as mechanisms ([doc/dev/workflow.md](dev/workflow.md)).

## 9. Open decisions

Waiting on the owner:

1. **The ledger of ratchets by component:** its 190 zeros made plain rules, the bookkeeping written by the landing, two
   groups (speech, presences) only reported. The lead recommends all three; the table is in the critical paths.
2. **The extraction gate stated once,** and whether runtime and player contract suites may be cut before it.
3. **The package roster:** kyr-interpreter retired into kyr-lang; kyr-rules in beta or gamma.
4. **The word-read census widened** to the runtime. The lead recommends yes.
5. **The installed domain** (Kyr as the ontology's authority): gamma's, or retired.
6. **kyr-lang as its own stream,** its contract in place: a builder of its own from here, or as helpers are wanted.
7. **The count:** literal adventure words budgeted, a table's prose counted once.
8. **Which painting a fishing hut takes** (none of its own today: OR-10420).
9. **Set works:** may one or two woven mysteries stay whole?
10. **Exit 3:** is "measured and said unmet, the start under a snapshot" enough?
11. **Beta's end:** a date, or these readings.
12. **r5's scope:** gamma's ground alone, or half on feel.
13. **Register bankruptcy:** the sweep's rule C (227 rows) and the record's compaction.

## 10. Where to read more

1. [AGENTS.md](../AGENTS.md): how work is done, and the rulings every contributor must know;
   [DECISIONS.md](DECISIONS.md): every standing ruling, numbered and sourced, by area (what is undecided is §9).
2. **The developer guides:**
   - [architecture.md](dev/architecture.md): every component at file level;
   - [workflow.md](dev/workflow.md): lanes, gates, landing and the register;
   - [authoring.md](dev/authoring.md): making content.
3. **Kyr:** packages/kyr-lang/README.md and its manual.
4. [STATUS.md](STATUS.md): tonight's readings.
5. **In depth:**
   - [the architecture synthesis](architecture/mission-22/beta/architecture-synthesis-2026-12-28.md);
   - [the expressivity probes](architecture/gamma-expressive-capability.md);
   - [story-shapes-findings.md](architecture/mission-22/beta/story-shapes-findings.md);
   - [decomposition-strategy.md](architecture/mission-22/beta/decomposition-strategy.md).
6. **The direction:**
   - [DOCTRINE.md](design/DOCTRINE.md), and [VISION.md](design/VISION.md);
   - [menu-items.md](design/menu-items.md).
7. **The mission:**
   - [BRIEF.md](architecture/mission-22/beta/BRIEF.md) and [r5.md](architecture/mission-22/beta/r5.md);
   - the retros of [7 December](architecture/mission-22/beta/retro-2026-12-07.md),
     [16 December](architecture/mission-22/beta/retro-2026-12-16.md) and
     [28 December](architecture/mission-22/beta/retro-2026-12-28.md).
8. **The owner's words, verbatim:** [asks/](architecture/mission-22/beta/asks/), each distilled into DECISIONS.md.

Everything older is kept at the archive tags and listed, with where its content now lives, in
[ARCHIVE.md](ARCHIVE.md).
