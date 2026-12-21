# Kyrie: the product bible

What we are building and how far along the path to it we are, in order, at the length a contributor can read in one
sitting. Each section opens with its bottom line. The spine is the maturity path: the engine and its language growing
until gamma can build a maximal world *with* Kyrie, not keep building Kyrie. Standing rules live in
[AGENTS.md](../AGENTS.md); how the code works, how work lands and how content is made are in the developer guides
([doc/dev/](dev/)); tonight's readings are [STATUS.md](STATUS.md). Where this page and the code disagree, the code is
the truth and this page is corrected. Written 28 December 2026, at the close of M22-beta's fourth revision.

## 1. The bottom line

- **Kyrie is an engine and a language for role-playing in a simulated world; Westernesse is its game.** The engine
  keeps one world and answers commands. Kyr says what the world holds and what can be done in it. Deem generates it
  from tables and templates. Every client draws the same engine rows.
- **Maturity means one thing here:** a new kind of story, place or capability can be written in Kyr, by an author who
  is not the engine's builder, and it is consequential, checked, saved and replayed without engine code. Measured that
  way the engine is half-way. Kyr can say people, places, acts, talk, clues and staged situations well. It cannot yet
  say a story that persists across scenes, a body that changes form, an inference drawn from evidence, or a generated
  element that grows its own stories.
- **The architecture's spine is built:**
  - one command lifecycle;
  - one structured result;
  - one projection per revision;
  - declaration identity bound from source to receipt;
  - the layers clean, with no import going the wrong way.

  Beta's remaining architectural work is to make the result complete before anything reads it, to read no meaning from
  words, and to put the player behind a contract instead of the campaign's internals.
- **The next leap is one runtime object.** A story's thread, a standing commitment and a situation that limits play are
  one thing: an undertaking with roles, phases and a history. Kyr already keeps its skeleton as semantic records
  (Promise, Situation, Staging). Making it live unlocks the story layer, sagas, institutions with intent, and the
  extraction gate's proof in one stroke.
- **Generation must become typed and keyed.** Today a template is Kyr text with untyped holes, filled and parsed again,
  and choice among library entries is not keyed by identity, so adding one moves every world. Fixing both lets the 24
  hand-written adventures (84% of 1.58M words of content) dissolve into a library the world rolls on.
- **The product's question stands over all of it:** would a player willingly make a fifth expedition? Not yet. Cold
  play's median is 39 of 100, and the start takes 5 s against a 1 s direction.
- **Next:** r5, about a week, lays gamma's ground. Then gamma builds with Kyrie.

## 2. What Kyrie is

**Bottom line: three products in one repository, layered so that each knows only what is below it.**

| Layer | Where | What it is |
|---|---|---|
| Kyr | packages/kyr-lang (extracted) | grammars (Kyr, scenes, Mercy, effects), parser, binder, compiler, the reference interpreter, the World it solves |
| Runtime | src/campaign, rules, ports, kept, src's root files | the Campaign, commands and their results, rules, persistence |
| Player | src/session, presentation, ui, frame, narrative, creation | focus, the question asked, frames, narration |
| Setting | src/world, canon, paintings, registry; data/ | Westernesse: generation, canon, content |
| Clients | src/cli, autoplay, handbook, composition, boot; web/; src/Kyrie.ts | the page, the terminal, the automated players |

- **The import lint** (scripts/layers.ts) holds the order at zero wrong-way edges and zero folder cycles.
- **Deem** is a library of its own (github.com/jweissman/deem), pinned by commit.
- **The rules of the fantasy domain** follow the SRD; the Orsino catalog is generated from it. They are an installable
  domain, not the kernel.
- **Tethys,** a campaign with no canon, proves the engine runs a world that is not Westernesse.

## 3. The maturity path

**Bottom line: maturity is measured by six properties of meaning and a ripeness meter for what Kyr can say; the path
so far cut the seams, and the path ahead makes the story layer and generation first-class.**

### 3.1 What maturity means, and where each property stands

Six properties define a mature engine (r4 §6, read against the code on 18 December, updated 28 December). An import
graph cannot see any of them; each is about meaning.

| Property | Today | What is left |
|---|---|---|
| 1. The language comprehensible and testable without Westernesse | **holds, narrowly.** kyr-lang imports only ohm and Deem; its own specs run alone in about 2 s | most language proofs still run on Westernesse's adventures; moving them into fragments in the package (OR-8703) |
| 2. The runtime runs a minimal domain with no client and no setting | **holds at the lifecycle.** An allotment society on the bare kernel plays by talk and a vote, is saved and is taken up again (test/small/boundary-allotment) | a runtime-only run, with no player layer at all |
| 3. The player exposes an authoritative participation contract without a presentation | **does not hold yet.** A command is still resolved through the presented rows (97.7% of offered rows carry an id that is not their act's). The aim's lead reads the screen's exits, and 164 player files import the campaign directly | the coordinator offering grounded acts with their identities (OR-8696); the lead read from the world, not the page (OR-8712) |
| 4. Clients determine no meaning, availability or consequence | **mostly holds.** Client decisions 0; focus parity 0 apart | the page's last few word reads |
| 5. Setting concepts do not silently become universal | **partly.** Canon reads by the runtime fall under ratchets, and a people or a calling is now declarable in Kyr. But the fight, its rounds and rewards are orchestrated inside the Campaign, which every domain inherits | the fight as one installable protocol among others |
| 6. One installation's state never leaks into another's | **holds by construction.** A guard refuses any new process-wide cache over an installation's answers | the parsed canon's cache shown sound (OR-8711) |

### 3.2 The path so far

| When | What became true |
|---|---|
| October | **The performance rescue:** a copy-on-write World, operators grounded on demand, Deem seeded by identity (FNV), the load cache |
| 20 November | **The external architecture review** set the target: parse, bind and lower into an IR; one receipt per command; an immutable player frame. The owner ruled the same evening: isolation an invariant, narration durable, no save promise yet, grouping the projection's, setting independence |
| 24–29 November | **The seams cut.** Wrong-way imports 154 → 71 → 0. Kyr extracted as packages/kyr-lang (115 files; 850 imports re-pointed). Canon behind ports |
| 4–16 December | **The language track's gates 0–6:** one action system, declaration identity, references bound, phase views, `once` and `done` as committed receipts, `Action … with <someone>` (562 acts converted, hand-written presences 1,546 → 537), generated declarations handed as values (3,738 written as text at a world's start → 4). Focus and the question moved into the engine |
| 17–21 December | **Four reviews converged** on one order: the grounded act, one transaction, one result, one projection, one page; packages last. The performance targets became a direction, not the exit's bar |
| 24–26 December | **The spine:** `PlaySession.command` the one public lifecycle (OR-9503); a structured delta carried live (OR-9505); typed consequences and command lineage; reads of meaning from words 82 → 30 |
| 28 December | **Story shapes tried:** a picayune and a lifted scene played to their ends through `Stage` with no engine change; the blockers ranked; Deem's unique draws seeded |

### 3.3 The stages ahead

Each stage is named by what it makes true, what proves it, and what it unlocks. They overlap; the order is the order
of dependency.

**Stage A: the spine complete** (beta; the extraction gate)
- **Makes true:**
  - a command's result is complete before anything reads it: words told from the delta, never settled first and
    amended after;
  - no meaning is read from words, the runtime included in the census;
  - the player speaks to the engine through a lifecycle (install, begin or resume, frame, submit, receipt, checkpoint),
    never through the campaign's internals.
- **Proved by:** contract suites for the runtime and the player that install no Westernesse, and one real scenario
  authored whole through the spine (the oubliette, OR-10218).
- **Unlocks:** the packages `kyrie-runtime` and `kyrie-player`, independent workstreams, and a second client that
  cannot drift.
- **Status:** none of its three conditions is met (§4.5).

**Stage B: generation typed and keyed** (r5 and gamma's ground)
- **Makes true:**
  - every choice among library entries keyed by the entry's identity, so that adding one moves nothing else
    (OR-10361);
  - a template's holes typed and checked by its file (OR-8707);
  - a typed call from Kyr into Deem that returns a checked declaration;
  - generated elements carrying a kind, with one generic way for an element to grow others and draw stories
    (`spawns`, `attach`) in place of about forty bespoke region choosers.
- **Proved by:** the first generative chain (a lake, a fishing hut, a fisherman, his story) across seeds, nothing else
  moving.
- **Unlocks:** decomposition at scale, the living hex's hooks rolled at play, and a start that defers what it does not
  yet need.

**Stage C: the undertaking and the story layer** (gamma's first language work)
- **Makes true:** one runtime object for a story's thread, a standing commitment and a situation that scopes play,
  lifted from the semantic records. It has:
  - roles bound to people, places, things and conditions, with defaults and pronouns;
  - phases;
  - a lifecycle (proposed, active, fulfilled, abandoned, failed);
  - a history read from the command lineage.

  Then beats, staged when reached, their tension checked against the deltas. Then shapes and sagas.
- **Proved by:** the oubliette as an undertaking. Then one frame story (Low Water or Gosse's Company) with rollable
  components.
- **Unlocks:**
  - the woven adventures dissolved into frame stories;
  - institutions, foes and retainers with intent;
  - sagas chosen by what situations do;
  - the "standing commitments" the owner called the most important investment (9 December).

**Stage D: the kernel's expressivity** (gamma)
- **Makes true:**
  - effects that write any fact, Effect and Change one transition;
  - identity held apart from form (a reversible overlay);
  - witnessed inference that writes knowledge with its support;
  - participant sets for collective acts;
  - produced things that keep their lineage;
  - a place tree for containment.
- **Proved by:** the ripeness meter (§5.3) moving its probes from green to ripe.
- **Unlocks:** transformations, perks as rule changes, combat as authored rules, and a second rules domain that shares
  no callings.

**Stage E: independent streams**
- **Makes true:** kyr-lang worked as its own stream behind a contract (OR-10369), then the runtime and the player as
  packages, each versioned.
- **Proved by:** a change in a package reaching the app only through its contract (a snapshot of its exports, the
  corpus's lint, its own lane).
- **Unlocks:** several builders without collision.

## 4. The architecture

**Bottom line: source is lowered once into a typed module that keeps its meaning; one command makes one result; one
frame is projected from it; clients draw. What remains is completeness and authority, not new structure.**

### 4.1 From source to world: the medallion

Assembly speaks in three layers, each boundary a contract (OR-408):
- **Bronze, the sources:**
  - Kyr modules (`.kyr`), the authors' scenes (`.scene`), Mercy (`.mercy`) and Kyr templates (`.kyrt`);
  - Deem's tables and templates;
  - the generated Orsino catalog and the canon's JSON.
- **Silver, the conformed module.** Each unit is parsed, then bound in the installation's symbol table (one identity,
  namespace and source span per declaration and reference), then lowered.
  - The phases are distinct types: ParsedUnit, BoundUnit, ConformedModule, then an InstalledInstance per installation.
  - High-level declarations are lowered into ordinary rules and facts and also kept as **semantic records** that link
    source, participants, phases and causal history. There are seven kinds: route, promise, occasion, situation,
    staging, expansion, riddle.
  - A world's generated declarations reach the bundle as values, not as text to parse again (gate 6).
- **Gold, facts and views:** the installed world and what the player is shown of it.

A campaign installs modules in order, ids namespaced per installation. Catalogs are per installation. The setting
reaches the runtime through ports (24 of them in src/ports).

### 4.2 One command

`PlaySession.command` is the only public lifecycle. A command:
1. resolves the offered act;
2. applies it to an immutable, stamped World under the Campaign;
3. runs the watch loop (the world's own rules, its creatures, the clock);
4. returns one CommandResult carrying:
   - a structured delta (what changed, read from the world before and after);
   - typed consequences;
   - lineage linking the act to the semantic records it served;
   - the narration the player saw, kept durably in history.

Random draws are keyed by stable identity, never one sequential stream, so replays go by semantic id.

### 4.3 One projection

- **One PlayerFrame per revision.** The session's focus says what is in play; the engine asks the question (the current
  step, its options and render hints); the menu tree folds each row's Atlas marks from its leaves.
- **The rulings that keep it honest:**
  - one projection, never fixed in one client;
  - the page invents no controls;
  - every screen, the title included, is an engine page;
  - marks derive from the rows their drawer shows;
  - facets are inferred from what Kyr does, never declared by authors.
- **Trust contracts,** enforced mechanically:
  - a pip has a witness;
  - the gold stays continuous to its destination;
  - a lens's contents inherit its mark;
  - travel unfolds leg by leg.
- **Incremental computation** is the performance strategy, not a language port. The presenter graph's nodes recompute
  only what a delta touches. Legal actions are already incremental and checked against a cold oracle
  (test/small/offered-equals-cold).

### 4.4 Performance

The targets are a direction and a forcing function (the owner, 18 December), each measured and said unmet while it is:

| Measure | Direction | Latest |
|---|---|---|
| A decision (the act and the legal actions after it) | under 15 ms | about 17–22 ms |
| A turn that sets out on no journey | under 30 ms | about 63–86 ms |
| A journey leg | under 5 ms | about 17–30 ms |
| A new life to its first frame | under 1 s | about 4.7–5 s |

Most of the start (about 4.3 of its 5 s) goes to drawing and composing the country, so the levers are deferral (lazy
activation, OR-7850), a prepared snapshot, and Stage B's typed generation. Performance serves the inner loop first,
then headroom for richer presentation.

### 4.5 The extraction gate, read on 28 December

The gate the owner set on 26 December, in AGENTS.md's three conditions, each checked against the code:

1. **The command result complete. Not met.**
   - A command's words are settled before its delta exists: `ToldNames.act` at src/campaign/campaign.ts:351, the delta
     at :366.
   - The result is amended after it is written (`heard`, `tell` and `named` in src/campaign/command-result.ts), from
     three callers.
2. **No meaning read from words. Not met.** 30 reads remain in the player's layers (ratchets.json). The census does not
   look in src/campaign or src/rules, so the runtime's own reads are unmeasured.
3. **A public lifecycle exercised by one real scenario. Not met.**
   - 164 player-layer files import the campaign directly, more than the 26 December review counted (about 138).
   - No contract suite runs without Westernesse.

Standing debts from the 20 November review:
- **Source rewritten before it is parsed:** a module's shadowing rewrites its source text by pattern
  (src/campaign/module-shadow.ts), so the compiler is not yet the one authority.
- **Saves carry compiled declarations,** not facts alone.

The full reading is in
[architecture-synthesis-2026-12-28.md](architecture/mission-22/beta/architecture-synthesis-2026-12-28.md), and the
engine end to end is in [doc/dev/architecture.md](dev/architecture.md).

## 5. The language and its expressivity

**Bottom line: Kyr already says a small, complete story well; its frontier is everything that persists, transforms or
is inferred across scenes, and generation that is typed.**

### 5.1 What Kyr looks like

A whole picayune, as the story-shapes prototype lifted it from the Remainder: a situation in a module of its own, with
roles to bind (abridged):

```kyr
Module lentlamp "The lamp lent and lost" {
  Entity keeper: group "the keeper".
  Place home "the house" is room.
  Place water "the water" is room.
  Relation lampFound(entity). Relation lampHung(entity).
  Observe ring at home as sign when not lampHung(keeper) "Over the door hangs an iron ring as wide as a dinner plate,
    with nothing in it." teaches ring_seen.
  Topic ask_ring with keeper "Ask {keeper} about the empty ring over the door" when knows(actor, ring_seen) once {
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

And a generator staging it on whatever a world grew. A Kyr template (`.kyrt`) keyed by element kind:

```kyrt
--- fisherman lamp 3
  Stage {e}_lamp "the lamp lent and lost" of lent-lamp at {hut} {
    keeper bound to {e}.
    water bound to {lake}.
  }
--- fisherman none 2
```

What the example shows:
- **Knowledge is witnessed:** an observation teaches a fact, a topic asks only on it, and an act requires what was
  learned.
- **Acts are guarded and consequential:** `Requires`, `Time`, `On success`, and `before <someone>` for who sees it
  done.
- **The situation names its trouble's phases,** and `Stage` binds its roles to whatever the world made: this
  fisherman, at this lake. Only the engine writes knowledge: a Rule may not assert `knows`
  (packages/kyr-lang/src/engine-owned.ts).

The families:
- **Kyr:** the declarative core: things, places, people, relations, actions, topics, observations, rules, routes,
  promises, occasions, situations, stagings, riddles, verbs that lower to world changes, budgets, `Action once` and
  `done(<act>)` as committed receipts.
- **Scenes:** the authors' dialect: prose pages, a glossary of conditions in words, sections for the cast, places, ways,
  things, stakes and aims. The aim is a script with no Kyr beside it.
- **Mercy:** macros and a literary layer: perks (`Perk far_seeing … { Teach insight. Raise will saves by 1. }`),
  commands and an ontology.
- **Effects:** the ability language (`Heal 1 health to ally.`). Mechanics text is generated from the typed effects.
- **Deem:** tables, templates and overlays, every draw keyed by identity. Its tables are Kyr's "header files" for
  generation.

### 5.2 How the language matured

The language track's gates, set by the external review of 5 December:

| Gate | What it made true | State |
|---|---|---|
| 0 | One action system and one attention lifecycle; compile (about 0.9 s) and bind (about 8 ms) budgets held | met |
| 1 | Declaration identity: one identity, namespace and span per declaration and reference | met |
| 2 | References bound authoritatively; one inference from words deleted | 2 of 3: no meaning from words (OR-9547) remains |
| 3 | Phase views: parsed, bound and conformed told apart by type | met |
| 4 | `once` and `done` as committed-action receipts keyed by the act's identity | met; 1,339 hand latches in the corpus remain to migrate (OR-8066) |
| 5 | The next form by product pressure: `Action … with <someone>` and `before <someone>` | met |
| 6 | One direct silver constructor: generated declarations handed as values | met |

A language change is admitted only if it does two of these:
- removes repeated machinery in the corpus;
- improves a current situation of the product;
- strengthens semantic tracing;
- ends generated text or inference from text;
- makes a proof cheaper;
- retires a breach of a platform boundary.

### 5.3 What Kyr can say: the expressivity reading

**Two standards.** A conventional interactive-fiction system clears a reasonable floor: rooms, inventory, flags,
scripted transformations, recipes that replace one object, clues as global flags. Kyr's maturity threshold is higher:
- stable typed identity across world, inventory, save and view;
- witnessed knowledge with its source, correction and staleness;
- identity held apart from form;
- collective acts with bound participants;
- one transition path for time and consequence;
- high-level forms that keep their provenance.

A probe that clears only the floor is called executable, not mature.

The ripeness meter scores each probe 0–3 on five axes:
- **D,** declaration;
- **S,** semantic fidelity;
- **I,** identity continuity;
- **C,** causality and history;
- **G,** generality.

The bottleneck axis matters more than the total. From the probes (gamma-expressive-capability.md):

| Ripeness | Probes | What holds them back |
|---|---|---|
| **Near-ripe (10)** | inference from gathered thoughts; a participatory engagement (a sky ferry); three trials on one road; topology without coordinates | reflection kept as a private rule; progress attribution partly in the UI; no declared edge from one situation to the next |
| **Green (6–9)** | an item changed in place; a two-input recipe; one item made several; evidence revising knowledge; a timed form and its grant; observations unlocking inquiry; a named two-role collective; typed terrains; three social approaches; a one-way waterfall; an updraft; a situation standing in for a campaign; Deem varying a route | state does not alter mechanics; produced things and inputs lose their lineage; correction and overlays kept by hand; witnessed inference not first-class; contributions not participants; laws authored per place; no parent, story or epic identity |
| **Represented (2–5)** | a compound whose parts keep their meaning; a body changing form; variable participation | composition not owned by the whole; no form overlay; a count is not a set of contributors |

**The pattern:** Kyr is strong where a scene is self-contained, and weakest where meaning must persist, transform or be
derived:
- a story across scenes (the undertaking);
- a body across forms (an overlay);
- knowledge across evidence (inference with support);
- a thing across its making (lineage);
- a group across its members (participant sets).

### 5.4 Generation

- **The text gap.** Deem generates from tables and templates, and world assembly writes Kyr through `.kyrt` templates
  in data/generation. A template is Kyr text whose holes (`{e}`, `{name}`, `{he}`) are untyped. A hole may be a name, a
  number, a condition or declarations, known only to the TypeScript that fills it. So a template cannot be checked by
  its file (OR-8707), and it is parsed again after it is filled. 74 of src/world's 122 files work this way.
- **What is missing:**
  - a typed call from Kyr into Deem;
  - typed holes;
  - a kind on every generated element.
- **Choice is not yet keyed everywhere.** World assembly draws once over all fitting scenarios, so a new library entry
  reshuffles every world (OR-10361). Region threads pick by position.
- **Deem itself:** overlays exist; Markov names come through the `languages` library rather than Deem's character
  template. Its unique draws have been seeded since 28 December (KX-02).

### 5.5 What the language needs next

In order of what each unlocks:
1. **The undertaking** (Stage C): roles bound to conditions, with defaults and pronouns (the `{he}` above is a hole no
   role fills yet); phases; lifecycle; history from lineage.
2. **Keyed choice and typed generation** (Stage B): typed holes, a typed `generate` into Deem, element kinds, `spawns`
   and `attach`.
3. **Beats, shapes and sagas:** `Stage … after` and `when`, staging when reached, list roles, a stake checked against
   deltas.
4. **Witnessed inference:** a form that derives knowledge with its support and revises it when evidence changes.
   Rules may not write `knows`, by design.
5. **Effects that write the world,** Effect and Change one transition (the transition IR in
   packages/kyr-lang/src/transition.ts runs beside the present systems, not yet instead of them).
6. **Identity apart from form:** a reversible overlay for polymorph, disguise and transformation.
7. **Participant sets and lineage of produced things.**
8. **A place tree for containment,** the other relations (adjacency, traversal, authority) beside it.
9. **Several declared budgets** and group configurations, for Tethys's ship and gamma's domains.
10. **The script dialect finished:** flow endings (`-> next`, `-> roll [Table]`), markdown tables as Deem tables, the
    Faces and Matters sections. Two of 687 scenes end in a flow arrow today.

The language is taught by its manual (packages/kyr-lang/doc/manual/) and its first chapter
(packages/kyr-lang/README.md), every example tested.

## 6. Stories and generation: gamma's content model

**Bottom line: the adventures dissolve into a library the world rolls on; Stages B and C are what make that cheap.**

**The corpus** (28 December):
- 1,581,891 words, 84% in 24 adventures, and talk-led;
- 1.6% of their prose repeats verbatim: structure repeats, words do not;
- counted both ways, only 1–3% of adventure words are detachable as they stand. The median file shares 10–20 facts
  with its siblings. Lifting is rebinding state as roles, so the cost of a binding is the cost of the programme.

**Decomposition** (the owner, 28 December) makes four moves:
- **(a) scenario tables:** scenes become tables to roll on;
- **(b) frame stories:** stories become frames with rollable components;
- **(c) picayunes:** episodes that need no mission become a table attachable to any generated element;
- **(d) organic assembly:** a lake grows a fishing hut, which may spawn a fisherman with hooks and a history.

Literal adventure words are budgeted and fall; a table's prose is counted once and reported.

**The story shapes,** the owner's pattern language (28 November):
- **thread:** what persists;
- **beat:** an act's dramatic function;
- **situation:** a staged trouble with roles;
- **shape:** a grammar of beats over threads;
- **saga:** shapes bound to the world.

Episodes are chosen by what a situation does, never by tags authors attach. A beat's tag is a request the compiler
checks against the deltas, never a mark shown to the player.

**What exists:**
- the library (20 situations, 6 kits);
- `Stage`;
- Deem and `.kyrt`, drawn by keyed draws;
- two cases played to their ends with no engine change
  ([story-shapes-findings.md](architecture/mission-22/beta/story-shapes-findings.md)).

The plan, cheapest proof first, is
[decomposition-strategy.md](architecture/mission-22/beta/decomposition-strategy.md).

## 7. The product

**Bottom line: a mysterious, responsive world that repays attention, behind a quiet interface the player forgets;
proved first on one town, one wood and one deep.**

- **The doctrine** ([DOCTRINE.md](design/DOCTRINE.md)):
  - invitation, not inventory;
  - attention rewarded with discovery;
  - a quiet, stable, intelligible interface;
  - the world answers, and consequences persist;
  - continuity of place and intention;
  - dramatic density over informational density;
  - complete experiences judged, never a showcase.

  The tie-breaker: does this help the player forget the interface and become interested in what happens next?
- **The vision** ([VISION.md](design/VISION.md)):
  - a world wider than any adventure;
  - emprise: undertakings that grow beyond their first meaning;
  - the old-school art of adventuring;
  - a material world that resists and yields;
  - deep time;
  - civilisations as living accomplishments.

  "One expedition should create the desire and means for another." The vision's undertakings are the engine's Stage C:
  the product and the maturity path ask for the same object.
- **The reference game is the flagship:**
  - one tiny town, its jobs uncovered by investigation;
  - the old woods;
  - one deep dungeon, lazily realised.

  Under compactification everything layers onto one hex, with no map, the lenses folded behind one diamond, treasure
  rolled and names drawn. Composition by contrast: sparse, terse and poor at first, so that what matters is felt. Until
  a fifth expedition is wanted, no more world content.
- **The page:**
  - the painting dominates;
  - one menu of four promoted intentions;
  - the Atlas colours mean only an opportunity in the current scene;
  - nothing floats over text;
  - dark glass throughout, the books parchment;
  - prose plain and terse.

  A present-tense consequence is written to the world, never only told.
- **Held, not cancelled:**
  - the civilizational atlas (gamma's commission);
  - the infinite hexcrawl;
  - the sea and Tethys's episodes;
  - the seven programs.

  The lazy frontier serves both scales.

## 8. How we build

**Bottom line: one builder, small landings through one queue, every number held by a ratchet, the cheapest test that
proves a thing, and a lesson kept only when it is a mechanism.**

- **Planning:**
  - two registers: feature files per capability (met scenarios name their proving spec, wanted ones say what to add)
    and the buglist;
  - a record of closed rows;
  - every capability with a representative; the census ratchet only falls.
- **The acceptance ladder:**
  1. setting-independent contracts;
  2. seeded headless journeys;
  3. cheap automated players;
  4. blind cold-play agents;
  5. human acceptance at milestones only.

  A failure higher up becomes a lower test. Maturity work lands with fragment specs in kyr-lang, not walks over a
  world.
- **Gates:** the experience gate (`bun run quality`) and the world gate (`bun run quantity`), ratcheted; no push-lane
  spec over ten seconds.
- **Landing:**
  - worktrees under /var/tmp/kyrie;
  - one queue that rebases, gates, pushes and watches CI;
  - a green full-lane run first for changes to what a page offers, the rules, data, the gold, forecasts, fights or
    lives;
  - a red main mended at once.
- **One builder at a time** (the owner, 26 December). Read-only work may run beside it.
- **The owner's words** are saved verbatim the same day (mission-22/beta/asks/), each becoming a row. The lead decides
  ordinary calls and reports them as trade-offs.

In full: [AGENTS.md](../AGENTS.md) and [doc/dev/workflow.md](dev/workflow.md).

## 9. Where we are

**Bottom line: four of beta's seven exit conditions are proved; the maturity readings say Stage A is the remaining
architectural work; r5 lays Stage B's ground.**

| Column | Reading |
|---|---|
| Exit | 4 of 7 conditions structurally proved, none accepted by a human |
| Defects | the slice's P0/P1: 11, one the iPad P0 waiting on a device record |
| Trust | told breaches, gold breaches, client parity: all 0 |
| Maturity | properties 1, 2 and 6 hold; 4 mostly; 5 partly; 3 not yet. Language gates: 6 of 7 met |
| Expressivity | of 20 probes, 4 near-ripe, 13 green, 3 represented, none ripe |
| Spine | the extraction gate's 3 conditions unmet; 30 word reads; 164 player imports of the campaign |
| Generation | 74 world files writing untyped templates; choice not yet keyed everywhere |
| Features | 144 of 322 capabilities done (a passing proof and no P0/P1 open) |
| Played quality | cold play median 39 of 100, none above 60 |
| Responsiveness | 0 of 6 targets met; first frame about 5 s |
| The corpus | 1.58M words against a 500k budget; adventures 84% |

**r5** ([r5.md](architecture/mission-22/beta/r5.md)) runs about a week and ends on readings:
1. **The ground:** properties, not transcripts, in specs; the full-lane rule enforced; keyed choice everywhere.
2. **Decomposition's phases 0–1:** the first generative chain end to end.
3. **The start** under a prepared snapshot.
4. **Triage.**

**Gamma** ([gamma/COMMISSION.md](architecture/mission-22/gamma/COMMISSION.md)) is maximal creative expansion through
the machinery:
- Stages C and D;
- the adventures decomposed;
- the civilizational atlas's proving cases;
- the marginal cost of content falling.

## 10. Open decisions

Waiting on the owner, gathered from r5.md and the architecture synthesis:

1. **The undertaking** as gamma's first language work and the extraction gate's real scenario.
2. **The extraction gate stated once** (three conditions or the five of 26 December). And whether runtime and player
   contract suites may be cut before it.
3. **The package roster:** kyr-interpreter retired into kyr-lang; kyr-rules in beta or gamma.
4. **The word-read census widened** to the runtime before "near zero" is declared. The lead recommends yes.
5. **The installed domain** (Kyr as the ontology's authority): gamma's, or retired.
6. **kyr-lang as its own stream:** an exception to the one-builder rule.
7. **The count:** literal adventure words budgeted, a table's prose counted once.
8. **The first chain:** the lake, the hut, the fisherman, or another.
9. **Set works:** may one or two woven mysteries stay whole?
10. **Exit 3:** is "measured and said unmet, the start under a snapshot" enough?
11. **Beta's end:** a date, or these readings.
12. **r5's scope:** gamma's ground alone, or half on feel (conversation, combat with teeth).
13. **Register bankruptcy:** the sweep's rule C (227 rows) and the record's compaction.

## 11. Where to read more

In this order, and little else:

1. [AGENTS.md](../AGENTS.md): the owner's standing rulings.
2. **The developer guides:**
   - [architecture.md](dev/architecture.md): the engine end to end;
   - [workflow.md](dev/workflow.md): lanes, gates, landing and the register;
   - [authoring.md](dev/authoring.md): making content, with a walk-through.
3. **Kyr:** packages/kyr-lang/README.md and its manual.
4. [STATUS.md](STATUS.md): tonight's readings.
5. **The maturity path in depth:**
   - [the architecture synthesis](architecture/mission-22/beta/architecture-synthesis-2026-12-28.md);
   - [gamma-expressive-capability.md](architecture/gamma-expressive-capability.md): the probes and the meter;
   - [story-shapes-findings.md](architecture/mission-22/beta/story-shapes-findings.md);
   - [decomposition-strategy.md](architecture/mission-22/beta/decomposition-strategy.md).
6. **The direction:**
   - [DOCTRINE.md](design/DOCTRINE.md), [VISION.md](design/VISION.md) and [DIRECTION.md](design/DIRECTION.md);
   - [menu-items.md](design/menu-items.md).
7. **The mission:**
   - [BRIEF.md](architecture/mission-22/beta/BRIEF.md) and [r5.md](architecture/mission-22/beta/r5.md);
   - the retros of [7 December](architecture/mission-22/beta/retro-2026-12-07.md),
     [16 December](architecture/mission-22/beta/retro-2026-12-16.md) and
     [28 December](architecture/mission-22/beta/retro-2026-12-28.md).
8. **The owner's words, verbatim:** [asks/](architecture/mission-22/beta/asks/).

Everything older is kept at the archive tags and listed, with where its content now lives, in
[ARCHIVE.md](ARCHIVE.md).
