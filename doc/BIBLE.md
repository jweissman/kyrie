# Kyrie: the product bible

What we are building, in order, at the length a contributor can read in one sitting. Each section opens with its bottom
line. Standing rules live in [AGENTS.md](../AGENTS.md); how the code works, how work lands and how content is made are
in the developer guides ([doc/dev/](dev/)); where things stand today is [STATUS.md](STATUS.md). Where this page and the
code disagree, the code is the truth and this page is corrected. Written 28 December 2026, at the close of M22-beta's
fourth revision.

## 1. The bottom line

- **Kyrie is an engine and a language for role-playing in a simulated world, and Westernesse is its game.** The engine
  keeps one world and answers commands; the language, Kyr, says what the world holds and what can be done in it; Deem
  generates it from tables and templates. Every client (the page, the terminal, the automated players) draws the same
  engine rows.
- **The test for every choice:** does this help the player forget the interface and become interested in what happens
  next? The product's question: would a player willingly make a fifth expedition? Not yet. Cold play scores a median
  of 39 of 100, and no round has passed 60.
- **The spine is built.** One command lifecycle, one structured result, one projection per revision, the layers clean
  (no import goes the wrong way). What remains of beta is making the result complete, reading no meaning from words,
  and a start that does not keep the player waiting (5 s against a 1 s direction).
- **The corpus is the obstacle to growth.** 1.58 million words of content, 84% of them in 24 hand-written adventures,
  each installed whole. Gamma dissolves them into rollable tables, frame stories, short attachable episodes and
  organic generation, so that the world becomes maximal while the literal prose falls.
- **The architectural key is one runtime object.** The thread of a story, a standing commitment, and a situation that
  limits play are one thing: an undertaking with roles, phases and a history. It is lifted from the semantic records
  Kyr already keeps, and it unlocks most of gamma's directions.
- **Next:** r5, about a week, leaves the ground ready (keyed choice, typed generation's first chain, the start under a
  snapshot, triage). Then gamma: building with Kyrie, not building Kyrie.
- **How we work:** one builder at a time, small verified landings through one queue, every reading held by a ratchet
  that only falls, the owner's words kept verbatim, and lessons kept only when made mechanisms.

## 2. What Kyrie is

**Bottom line: three products in one repository: an engine, a language, and the games written in it.**

- **The engine** (TypeScript on Bun) runs in two layers:
  - the runtime: one Campaign over an immutable World, with creatures, history, rules and the watch loop;
  - a generic player: the session, the focus, the question asked, and the frame drawn from them.

  It knows no setting.
- **The language** is Kyr, with its families:
  - Kyr itself, the declarative core;
  - scenes, a script dialect for authors;
  - Mercy, macros and a literary layer;
  - `.kyrt`, Kyr text templates;
  - Deem, a separate library of tables and templates.

  Kyr is the one package already extracted (packages/kyr-lang).
- **The games** are data:
  - Westernesse, set in the world of Imbar, is the flagship;
  - Tethys, a campaign with no canon, proves that the engine runs a world unlike it.

  The rules of the fantasy domain follow the SRD (the Orsino catalog is generated from it). They are an installable
  domain, not the kernel.
- **The clients** sit above everything:
  - the web page;
  - the terminal;
  - the automated players and walkers;
  - the handbooks;
  - the composition root (`Kyrie.boot()`).

  They draw what the engine says and decide nothing.

The repository, by layer (scripts/layers.ts enforces the order):

| Layer | Where | What |
|---|---|---|
| Kyr | packages/kyr-lang | grammars, parser, binder, compiler, the World it solves |
| Runtime | src/campaign, rules, ports, kept, src's root files | the campaign, commands, rules, persistence |
| Player | src/session, presentation, ui, frame, narrative, creation | focus, questions, frames, narration |
| Setting | src/world, canon, paintings, registry; data/ | Westernesse's generation and content |
| Clients | src/cli, autoplay, handbook, composition, boot; web/; src/Kyrie.ts | the page, terminal, runners |

## 3. The doctrine and the player's experience

**Bottom line: a mysterious, responsive world that repays attention, behind a quiet interface the player forgets.**

**The doctrine** ([DOCTRINE.md](design/DOCTRINE.md), the owner, 14 November) has seven principles:
1. **Invitation, not inventory.** A place opens with one particular, suggestive detail, not a list. Three sentences
   force selection.
2. **Attention is rewarded with discovery.** Looking, asking and searching reveal different things: knowledge,
   material, a relationship, a danger.
3. **The interface is quiet, stable and intelligible.** The painting dominates; four promoted choices; Atlas colours
   used precisely, as promises.
4. **The world answers.** After an act, say what happened, what changed and what became possible. Consequences
   persist.
5. **Continuity of place and intention.** The player never wonders where they are or why a choice led elsewhere;
   combat is a more dangerous state of the same world.
6. **Dramatic density over informational density.** A person wants something; an object matters to someone; a choice
   carries a cost.
7. **Judge complete experiences,** played by different characters, never one scripted showcase.

**The vision** ([VISION.md](design/VISION.md)) promises:
- a world wider than any adventure, with its own histories and troubles;
- emprise: undertakings that grow beyond their first meaning;
- the old-school art of adventuring (provisions, maps, rope and crowbar; danger that rewards intelligence);
- a material world that resists and yields;
- deep time to investigate;
- civilisations as living accomplishments.

Its sentence for the whole: "one expedition should create the desire and means for another."

**The grammar of the page** (AGENTS.md, "Design and experience", holds each ruling with its date):
- **The resting scene:** the painting dominates, with a short description, small portraits of those present, and a
  discreet way to go or explore. A painting is never replaced by text.
- **One menu, four promoted items:** four different intentions, Back among them where there is somewhere to go back
  to. More than four only where the engine hints a list (a store's wares). Unfolding menus only in a fight.
- **The Atlas colours mean one thing:** an opportunity in the current scene, on menu action rows alone, one small
  indicator each. Text is never coloured; narration is plain. The colour grammar and the books' red rubrics are
  ratcheted (test/small/colour-grammar, no-flash).
- **Nothing floats over text.** Themes are global: Westernesse is dark glass throughout; the books (the encyclopedia)
  are their own parchment application. The title is heroic, with the embers behind it and no light.
- **What the world keeps:** prose may enrich how an event felt, but a present-tense consequence of the player's act is
  written to the world, never only told. Told things (rumour, myth, the past) may exceed the simulation when framed as
  told.
- **Prose:** empty words are an obstacle. No compound "X, and Y, and Z" clauses, no "someone/something". The
  first-hour ratchets hold this.
- **No hidden switches:** nothing reaches a world or a mode unless the player can reach it in the player.

## 4. The world

**Bottom line: one small town, the old woods, and one deep dungeon, done so well that a fifth expedition is wanted;
everything grander is held until then.**

- **The reference game is the flagship** (the owner, 25 November). It has:
  - one tiny settlement: two real traders and a shrine, its jobs uncovered by investigation, not handed out;
  - the old woods beside it, with several independent points of interest;
  - one persistent, progressively deeper dungeon, deterministic and realised lazily, the world still living where
    unvisited.

  It is kept playable and made richer, never replaced. New capabilities prove themselves through it. Until the owner
  says a fifth expedition is wanted, no more world content.
- **Compactification, unity of place** (26 November, amended 27 November and 15 December). Everything layers onto one
  location, with many entries and depth within it:
  - an adventure's needs are generated within the hex;
  - there is no map and there are no earned lenses: every lens is out from the start, folded behind the rail's
    diamond;
  - surfaces are earned by a find (a library visited opens the encyclopedia);
  - treasure is rolled, never placed; names are drawn; structures come from templates.
- **The starting world:**
  - a combat windmill and a few traders;
  - the first dungeon near the first town and unmistakable from it, deep: two levels of serious resistance, each with a
    boss and a cache, a companion to recruit, and gear near a secure entry;
  - danger genuine; fights dense in specific, easy-to-find places that quests send the company back to.
- **Composition by contrast:** what should be felt starts low, so that its rise is noticed:
  - sparse, so that what matters feels relevant;
  - terse, so that a long passage stands out;
  - poor at first, so that the economy matters;
  - few quests;
  - a question offered only on grounds the character has.
- **The long horizon, held, not cancelled:**
  - the civilizational atlas (eight terrains, a settlement matrix, canonical places pinned into generated geography;
    gamma's commission);
  - the infinite hexcrawl;
  - the sea and Tethys's episodes;
  - the seven programs of 20 November.

  The lazy frontier serves both scales. Pins wait until a map is earned.

## 5. Stories and generation

**Bottom line: the adventures dissolve into a library the world rolls on; the engine needs keyed choice, typed
generation, attachment by kind, and the undertaking to make that cheap.**

**The corpus,** measured on 28 December:
- 1,581,891 words, 84% of them in 24 adventures, and talk-led: hundreds of topics each, few authored fights or trades;
- only 1.6% of their prose repeats verbatim: structure repeats, words do not;
- counted both ways (what a file reads of its siblings' state and what they read of it), only 1–3% of adventure words
  are detachable as they stand. The median file shares 10 to 20 facts with its siblings. Lifting is rebinding state as
  roles.

**Decomposition** (the owner, 28 December) makes four moves:
- **(a) scenario tables:** scenes from existing stories become tables to roll on;
- **(b) frame stories:** larger stories become frames with rollable components and variable elements;
- **(c) picayunes:** episodes that need no larger mission become a table attachable to any generated element;
- **(d) organic assembly:** a lake grows a fishing hut, which may spawn a fisherman, who may have hooks and a history
  of his own.

In the end almost no literal adventures remain. Literal adventure words are budgeted and fall; a table's prose is
counted once and reported. The plan, cheapest proof first, is
[decomposition-strategy.md](architecture/mission-22/beta/decomposition-strategy.md).

**The story shapes,** the owner's pattern language (28 November):
- **thread:** what persists through a story;
- **beat:** an act's dramatic function;
- **situation:** a staged trouble with roles;
- **shape:** a grammar of beats over threads;
- **saga:** shapes bound to the world, filled from a library.

Episodes are chosen by what a situation does, never by tags authors attach.

**What already rolls:**
- **The library:** 20 situations and 6 kits.
- **Deem's tables and templates,** and `.kyrt`, both drawn by keyed draws.
- **`Stage … of … at`,** which stages a library situation with typed roles. It isolates each roll and draws its
  tables by the staging's identity.

The prototypes of 28 December
([story-shapes-findings.md](architecture/mission-22/beta/story-shapes-findings.md)) played two cases to their end with
no engine change:
- a picayune lifted from the Remainder, staged on a generated fisherman;
- a light scene of Fair Weather, rolled twice into one world.

**What blocks, in order:**
1. **Keyed choice everywhere** (OR-10361). Today one draw over all the fitting scenarios means a new library entry
   moves every world.
2. **Generation as typed values.** 74 of src/world's 122 files write Kyr text that is parsed again, and there is no
   typed call from Kyr into Deem.
3. **Attachment by element kind.** Generated elements carry a kind (a lake, a hut, a person); one generic `spawns` or
   `attach` replaces about forty bespoke region choosers.
4. **The undertaking:** one runtime object for a story's thread, a standing commitment, and a situation that limits
   what may be done. It holds roles (bound to conditions, with defaults and pronouns), phases, and a history read from
   the command lineage by participant. It is lifted from the semantic records Kyr already keeps (Promise, Situation,
   Staging). Sagas, an institution's intent, a foe's plan and a retainer's orders are all undertakings.
5. **Beats:** staged when reached, ordered by `after` and `when`, their tension checked by the compiler against the
   command's deltas. A beat's tag is a request the compiler verifies, never a mark shown to the player.

## 6. The engine

**Bottom line: one world, one command, one result, one projection, and the clients only draw; the remaining work is
making the result complete and true.**

**How a command runs:**
1. **Source.** Deem, Kyr, scenes and Mercy are parsed, bound and lowered into a conformed module. Semantic records
   (route, promise, occasion, situation, staging, expansion, riddle) are kept beside what each became.
2. **Runtime.** One Campaign over an immutable, stamped World. Operators are grounded on demand, catalogs are per
   installation, and the setting arrives through ports.
3. **The command.** `PlaySession.command` is the one public lifecycle. It yields one CommandResult with a structured
   delta, typed consequences and lineage. Narration is durable: history keeps the text the player saw.
4. **The frame.** One PlayerFrame per revision. The question is asked from the session's focus, and the menu tree folds
   its marks from its leaves.
5. **The clients** draw frames.

**The rulings that shape it** (AGENTS.md, "Architecture rulings"):
- **One projection,** never fixed in one client.
- **The engine owns the question,** with its options and render hints. The page invents no controls, and every screen,
  the title included, is an engine page.
- **Facets are inferred** from what Kyr does, never declared by authors.
- **Trust contracts** are enforced mechanically:
  - a pip has a witness;
  - the gold stays continuous to its destination;
  - a lens's contents inherit its mark;
  - travel unfolds leg by leg.
- **Random draws are keyed by stable identity.** Campaign isolation is an invariant. There is no save-compatibility
  promise yet.

**Performance** is a direction and a forcing function, not the exit's bar (the owner, 18 December). Each target is
measured and said unmet while it is:

| Target | Direction | Latest reading |
|---|---|---|
| A decision | under 15 ms | about 17–22 ms |
| A turn that sets out on no journey | under 30 ms | about 63–86 ms |
| A journey leg | under 5 ms | about 17–30 ms |
| A new life to its first frame | under 1 s | 4.7–5 s |

Most of the start goes to drawing and composing the country. The fixes are incremental computation and deferral,
never a language port.

**Packages and the extraction gate:**
- **Extracted:** kyr-lang alone. `kyrie-runtime` and `kyrie-player` wait behind the gate of the owner's architecture
  review (26 December).
- **The gate's three conditions are all unmet,** as checked on 28 December:
  1. **The command result complete:** a command's words are still settled before its delta exists, and the result is
     amended after it is written.
  2. **The engine's reads of meaning from words near zero:** 30 remain where the census looks. It does not yet look in
     the runtime.
  3. **A public lifecycle exercised by one real scenario:** 164 player files still import the campaign directly.
- **The scenario that would prove it** is the oubliette authored whole through the spine (OR-10218), which is also the
  undertaking's first case.
- **Standing debts from the 20 November review:**
  - a module's shadowing rewrites its source text by pattern, so the compiler is not yet the one authority;
  - saves carry compiled declarations, not facts alone.

The full reading is in
[architecture-synthesis-2026-12-28.md](architecture/mission-22/beta/architecture-synthesis-2026-12-28.md), and the
engine end to end is in [doc/dev/architecture.md](dev/architecture.md).

## 7. The language

**Bottom line: Kyr says what the world holds and what acts do; it is admitted new forms only when they pay, and its
next forms are the story layer's.**

- **Kyr** is declarative and canonical: fewer, stronger concepts, legacy deleted, and `bin/kyrie lint` is the gate.
  - Its core forms: things, places, people, actions and rules.
  - Its higher forms: routes, promises, occasions, situations, stagings and riddles.
  - Verbs that lower to world changes, budgets, `Action once` and `done(<act>)`, and observations `by <sense>`.
  - High-level declarations survive compilation as semantic records that link source, participants, phases and causal
    history.
- **Scenes** are the authors' dialect: prose pages with a glossary of conditions in words, and sections for the cast,
  places, ways, things, stakes and aims. The aim is a script with no Kyr beside it. It is half made: flow endings,
  rolled tables, and the Faces and Matters sections are not built.
- **Mercy** gives macros and a literary layer.
- **Deem** generates: tables, templates and overlays, every draw keyed by identity. Its unique draws are seeded since
  28 December. Its tables are Kyr's "header files" for generation.
- **A language change is admitted** only if it does two of these:
  - removes repeated machinery in the corpus;
  - improves a current situation of the product;
  - strengthens semantic tracing;
  - ends generated text or inference from text;
  - makes a proof cheaper;
  - retires a breach of a platform boundary.
- **What the directions need next,** in order:
  1. The undertaking, with roles that bind conditions and defaults.
  2. Thread, beat, shape and saga.
  3. A typed `generate` from Kyr into Deem.
  4. Effects that can write any fact, Effect and Change made one transition.
  5. A place tree for containment.
  6. Identity held apart from form.
  7. Several declared budgets.
- **kyr-lang as its own stream** (OR-10369): an agent living in the package and working down its rows. It works behind
  a contract:
  - a snapshot of its public exports, bumped by a change to them;
  - the corpus's lint as its contract test;
  - its own lane and CI job.

  It waits on the owner's exception to the one-builder rule.

The language is taught by its manual (packages/kyr-lang/doc/manual/) and its first chapter
(packages/kyr-lang/README.md), every example tested.

## 8. How we build

**Bottom line: one builder, small landings through one queue, every number held by a ratchet, and a lesson kept only
when it is a mechanism.**

- **Planning has two registers and a record:**
  - the feature files, one per capability of the feature map: met scenarios name the spec that proves them; wanted
    ones say what to add;
  - the buglist (defects only);
  - the record of closed rows.

  Every capability has a representative, a met scenario whose spec passes, and the census ratchet only falls. Three
  views and three generated instruments read them.
- **The acceptance ladder, cheapest first:**
  1. setting-independent contracts;
  2. seeded headless journeys, with invariants at every turn;
  3. cheap automated players;
  4. blind cold-play agents on the rendered page;
  5. human acceptance, at milestones only.

  A failure higher up becomes the cheapest reliable lower test. Cold-agent success is never reported as human
  acceptance, and no gate waits on a human.
- **Two gates:**
  - the experience gate (`bun run quality`): defects, heap, continuity and the performance measures;
  - the world gate (`bun run quantity`): combat density, the economy, Atlas density, reach, variety and errands.

  Both are held by ratchets that move only down on main. No spec on the push lane takes ten seconds.
- **Landing:**
  - Worktrees under /var/tmp/kyrie, never the owner's checkout.
  - One landing queue (`scripts/landing/queue.sh`), which rebases, gates, pushes, watches CI and fast-forwards.
  - A change to what a page offers, the rules, data, the gold, forecasts, fights or lives gets a green full-lane run on
    its branch first.
  - A red main is mended or reverted at once. Main's nightly is read every morning.
- **Machine load:** one builder at a time, single file (the owner, 26 December, after four builders turned main red four
  times in a day). Read-only work may run beside it. Heavy runs go through `scripts/machine/heavy.sh`.
- **The owner's words** are saved verbatim the same day in mission-22/beta/asks/, and each becomes a row. The lead
  decides ordinary calls and reports them as trade-offs; only direction and art go to the owner.
- **What three retros taught,** each kept only once it became a mechanism:
  - a lesson written down is lost;
  - directions drift unless a row carries them;
  - parallel builders collide in the hot files;
  - the cost of change, in specs moved by one content change, is gamma's tax.

Everything here is in full in [AGENTS.md](../AGENTS.md) and [doc/dev/workflow.md](dev/workflow.md).

## 9. Where we are

**Bottom line: beta has four of its seven exit conditions proved; r5 is a short preparation for gamma; gamma builds
the maximal world with Kyrie.**

**M22-beta** ([BRIEF.md](architecture/mission-22/beta/BRIEF.md), the owner, 23 November) had four aims:
- a playable, coherent first fifteen minutes and an interesting town–dungeon–return loop;
- engine trust and architectural maturity;
- Kyr's authorability and Deem;
- platform separation, with a second rules-distinct world.

**The readings** (STATUS.md and the nightly carry the current numbers):

| Column | Reading |
|---|---|
| Exit | 4 of 7 conditions structurally proved, none accepted by a human |
| Defects | the slice's P0/P1: 11, one of them the iPad P0 waiting on a device record |
| Trust | told breaches, gold breaches and client parity: all 0 |
| Features | 144 of 322 capabilities done, with a passing proof and no P0/P1 open |
| Played quality | cold play median 39 of 100, none above 60 |
| Responsiveness | 0 of 6 targets met; first frame about 5 s |
| Language | 30 reads of meaning from words in the player, 8 declarations still written as Kyr by TypeScript |
| The corpus | 1.58M words against a 500k budget; adventures 84% |

**r5** ([r5.md](architecture/mission-22/beta/r5.md)) runs about a week and ends on its readings, not on a task list.
Its four aims:
1. **The ground:** specs that assert properties, not transcripts; the queue enforcing the full-lane rule; keyed draws
   everywhere.
2. **Decomposition's phases 0 and 1:** the scene census, the two word measures, and the first generative chain (the
   lake, the hut, the fisherman) end to end.
3. **The start** under a prepared snapshot.
4. **Triage** of the rows the owner's asks name, as gamma, beta-must or dropped.

**Gamma** ([gamma/COMMISSION.md](architecture/mission-22/gamma/COMMISSION.md)) is maximal creative expansion through
the machinery:
- the adventures pruned and decomposed into composable tables;
- the story layer built;
- the civilizational atlas's proving cases;
- the falling marginal cost of each new piece of content (the owner, 21 December).

## 10. Open decisions

Waiting on the owner, gathered from r5.md and the architecture synthesis:

1. **The count:** literal adventure words budgeted and falling, a table's prose counted once and reported. Is that the
   rule?
2. **The first chain:** the lake, the hut, the fisherman, or another.
3. **Set works:** may one or two woven mysteries (Book of Faces, Hessel) stay whole?
4. **Exit 3, responsive play:** is "every target measured and said unmet, with the start under a snapshot" enough?
5. **Beta's end:** a date, or these readings.
6. **The undertaking** as gamma's first language work and the extraction gate's real scenario.
7. **The extraction gate stated once:** three conditions or the five of 26 December. And whether runtime and player
   contract suites may be cut before it.
8. **The package roster:** kyr-interpreter retired into kyr-lang; kyr-rules in beta or gamma.
9. **The word-read census widened** to the runtime before "near zero" is declared. The lead recommends yes.
10. **The installed domain** (Kyr as the ontology's authority): gamma's, or retired.
11. **r5's scope:** gamma's ground alone, or half of it on feel (conversation, combat with teeth).
12. **kyr-lang as its own stream:** an exception to the one-builder rule.
13. **Register bankruptcy:** the sweep's rule C (227 rows) and the record's compaction.

## 11. Where to read more

In this order, and little else:

1. [AGENTS.md](../AGENTS.md): the owner's standing rulings.
2. **The developer guides:**
   - [architecture.md](dev/architecture.md): the engine end to end;
   - [workflow.md](dev/workflow.md): lanes, gates, landing and the register;
   - [authoring.md](dev/authoring.md): making content, with a walk-through.
3. [STATUS.md](STATUS.md): the readings tonight.
4. **The direction:**
   - [DOCTRINE.md](design/DOCTRINE.md), [VISION.md](design/VISION.md) and [DIRECTION.md](design/DIRECTION.md);
   - [menu-items.md](design/menu-items.md): the menu's specification.
5. **The mission:**
   - [BRIEF.md](architecture/mission-22/beta/BRIEF.md) and [r5.md](architecture/mission-22/beta/r5.md);
   - the retros of [7 December](architecture/mission-22/beta/retro-2026-12-07.md),
     [16 December](architecture/mission-22/beta/retro-2026-12-16.md) and
     [28 December](architecture/mission-22/beta/retro-2026-12-28.md).
6. **Gamma's ground:**
   - [decomposition-strategy.md](architecture/mission-22/beta/decomposition-strategy.md);
   - [story-shapes-findings.md](architecture/mission-22/beta/story-shapes-findings.md);
   - [the architecture synthesis](architecture/mission-22/beta/architecture-synthesis-2026-12-28.md).
7. **The owner's words, verbatim:** [asks/](architecture/mission-22/beta/asks/).
8. **The language:** packages/kyr-lang/README.md and its manual.

Everything older is kept at the archive tags and listed, with where its content now lives, in
[ARCHIVE.md](ARCHIVE.md).
