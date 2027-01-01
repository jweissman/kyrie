# How the engine works

This guide is for a capable engineer new to Kyrie, or an AI builder starting cold. It explains how the code is
layered, how Kyr source becomes a running campaign, what happens to one command from the press to the page, and
where to look when you want to change something. Where a page and the code disagree, the code wins and the page is
corrected.

Read [AGENTS.md](../../AGENTS.md) first: it holds the owner's standing rulings, and this guide explains the code that
carries them out. The companion guides are [workflow.md](workflow.md) (testing, landing, the register, CI) and
[authoring.md](authoring.md) (Kyr, scene scripts, data, Deem). The language has its own books in
[packages/kyr-lang](../../packages/kyr-lang/README.md).

A note on reading the code: almost every class opens with a long comment that says why it exists, and it usually
names the register row (OR-nnnn) and the owner's ruling behind it. Read those comments. They are the most accurate
documentation in the repository, because they change in the same commit as the code.

## 0. The whole in one picture

```
   data/**/*.kyr, *.scene, *.mercy, catalogs, Deem tables          (authored and generated source)
          |
          v   packages/kyr-lang: parse (Ohm) -> lower -> compile -> Module, World
          |
          v   src/campaign: install modules into one Campaign, ids namespaced; the canon first
          |   src/world:    draw the country (WorldAssembler), place scenarios and kits
          v
   Campaign  (one omniscient state: World facts + CreatureStore bodies + history log)
          ^                                   |
          | Given (a key, maybe an act)       | Commanded (result, delta, receipt, step,
          |                                   |            projection(), telling())
   PlaySession.command  <---- the only way any client acts
          ^                                   |
          |                                   v
   clients: web/engine (worker) <-> web/reader (page);  src/cli (terminal, runner, serve);  test/support (specs)
                                              |
                                              v
          PlayerFrame -> Glance (four rows, lenses, gold) -> ScreenModel -> MenuTree.question -> Frame
          Narrator.leaf (what is told) ........................................................ /
```

Everything to the left of the session is the engine. Everything to the right of a client is drawing. The engine
decides what is legal, what is known, what is led with, which colour a row carries and what is said. A client decides
layout and input.

## 1. The layers and packages

Four units, each importing only from those beneath it, with the clients over all of them. The rule is mechanical:
`scripts/layers.ts` classifies every file under `packages/kyr-lang/src`, `src` and `web/engine`, and
`test/small/layers.test.ts` fails on any import that goes the wrong way. **No edge is tolerated.**

| Unit | Rank | Directories (as `Layers.of` reads them) | May import |
|---|---|---|---|
| **lang** | 0 | `packages/kyr-lang/src` | ohm-js and Deem only, nothing of Kyrie |
| **runtime** | 1 | `src/campaign`, `src/process`, `src/record`, `src/time`, `src/rules`, `src/blows`, `src/ports`, `src/kept`, `src/topology` (places, the ways between them and how deep they lie; and the plan worked out from those, for drawing alone: `PlanLayout`), and every file directly in `src/` (`battle.ts`, `creature-store.ts`, `costs.ts`…) | lang |
| **player** | 2 | `src/session`, `src/presentation`, `src/ui`, `src/frame`, `src/narrative`, `src/creation` | lang, runtime |
| **setting** | 3 | `src/world`, `src/canon`, `src/paintings`, `src/registry`, `data/` | lang, runtime (never the player) |
| **client** | 4 | `src/cli`, `src/autoplay`, `src/handbook`, `src/composition`, `src/boot`, `src/Kyrie.ts`, `web/` | anything |

Three things in this table surprise newcomers:

- **The setting sits beside the player, not under it.** The setting (Westernesse) may use the runtime, but the
  player may not import the setting. So the setting gives its parts to the lower layers through **ports**
  (`src/ports/`): the catalog, the vocabulary, the creatures, the realiser, the presentation's resources and others.
  Each is a `Port<T>` (`port.ts`): the runtime declares what it needs, the setting gives it at boot, and a port asked
  before it is given throws and names who should have given it.
- **The composition root is a client.** `src/Kyrie.ts` is the one composition root. `Kyrie.boot()` gives, once and
  in order, the configuration, the setting's parts (`src/canon/setting-install.ts`), the paintings
  (`src/paintings/presentation-install.ts`), the realiser, what the screen reads of the world's making
  (`ScreenReadings`), the async installation carrier and the parse store. The roots that call it are
  `src/boot/node-boot.ts` (the terminal; specs, by `bunfig.toml`; and each script that asks anything of the game, whose
  first import is `src/boot/preload.ts`: one that asks nothing starts without it, `scripts/booted.ts`),
  `web/engine/worker-boot.ts` and the pages'. Shared code never imports `Kyrie` (`test/small/kyrie-boot.test.ts`).
  **The reader's page draws its title without it:** `web/page-shown.ts` gives what the setting and its paintings show
  (`src/canon/setting-shown.ts`, `src/paintings/paintings-shown.ts`), and `web/page-rules.ts` boots Kyrie once the title
  is drawn, its tables a script of their own, before anything of a world is told. `test/small/page-imports.test.ts` holds
  what the page may import, and `ratchets.json`'s `script-bytes` what each script weighs. The other pages boot by
  `web/page-boot.ts`.
- **"Westernesse" is not a directory.** It is the setting layer: the ontology and catalogs (`src/canon`,
  `data/catalog`), country generation (`src/world`), the canon of Imbar installed first in every world
  (`data/imbar`), the shared rule modules (`data/rules`), adventures and campaigns (`data/adventures`,
  `data/campaigns`). **Tethys** is a campaign, not a code module: `data/campaigns/tethys.campaign.json` with
  `"canon": false` and one adventure, `data/adventures/tethys-halcyon`. It runs on the same runtime and shared
  catalogs; only the canon is left out.

**Packages.** `packages/kyr-lang` is imported everywhere by its name `kyr-lang`, never by a path into it
(`test/small/lang-entry.test.ts`). [`packages/kyr-cartographer`](../../packages/kyr-cartographer/README.md) lays out a floor and draws it from plain values, and
imports nothing of the game or the language (`test/small/layers.test.ts`); `src/topology/floor-plans.ts` and
`floor-told.ts` tell it of the world. A place drawn from patterns is stood up as a building by its `StructureStood`, each
room as `data/generation/stands.json` says of its role, and of its role in one kind of place under `kinds`
(`src/topology/stood-places.ts`; OR-13878, OR-13881). A
country lays one so by its own key, as a situation is installed (`src/topology/laid-records.ts`, read through
`src/campaign/laid-source.ts`; the module keeps it as `laid`; OR-13879). A part that reaches neither the runtime nor the player may be one (DR-636);
those two stay behind the extraction gate (DR-247). A package is found and typechecked by being there: a folder under
`packages/` with a `package.json` naming the packages it needs, a `tsconfig.json`, and `src/`, its export the plain
`./src/index.ts`. The rest of the tree reads it by the declarations `scripts/typecheck.ts` makes, and it can import
nothing of the game's (DR-641). What the rules reach beside themselves, and how many files of the campaign name them,
are `scripts/rules-apart.ts`'s, held by ratchet.

**The runtime's contracts with the player.** Three directories are the runtime's named contracts, each imported by the
player through its `index.ts` alone, with its exports listed by name in `scripts/player-contract.ts`:

- `src/record`: the record of each command (`CampaignEvent`, `ActConsequence`, `CreatureDelta`, `InertAct`, the legs of
  a journey, the places told).
- `src/time`: the clock, the calendar, how long an act takes.
- `src/process`: the campaign's processes as values (ways and their bars, keepers, comings, contested openings, why an
  act is refused). It reads the campaign's view; `record` and `time` stand beneath the campaign and import none of it.

The number of player files that reach into `src/campaign` itself only falls (`test/small/player-contract.test.ts`): put
what a presenter needs into one of the three.

**Inside the runtime.** The runtime holds one omniscient state per campaign:

- `World` (`packages/kyr-lang/src/world.ts`): immutable facts and measures. `apply` forks a new world that shares
  every relation's map until it writes that relation. Each write gets a globally unique **stamp** per relation name,
  and worlds forked from one another form a **line**. Stamps are how caches tell what changed (section 5). What it is
  of is a `WorldDefinition` (`world-definition.ts`), which a `Module` extends: the campaign's world is of a module, and
  code that needs only the world says `World<WorldDefinition>`. `introduce` is the one way anyone or anything comes into
  it in play as itself: a new definition that declares them, never a push onto the shared list, so that undoing the
  command takes them out again. An author's `Make { … }` comes to it: a change that carries what it makes
  (`Change.makes`, lowered by `Makings`), brought in as `apply` makes the change (`WorldMade`). The campaign checks them
  as they are committed (`CommittedWorld.commit`).
- `CreatureStore` (`src/creature-store.ts`): bodies. Hit points, mana, conditions, slots and possessions live here,
  not in the world. The world sees them only as facts projected from the store (`src/campaign/projection.ts`,
  `CreatureFacts`). Each creature has its own version, bumped by every write to it.
- the history log: `CampaignEvent[]`, one entry per command part (section 3).
- the fight: `Battle` (`src/battle.ts`, re-exported by `src/arena.ts`), Orsino's combat loop, with the rules in
  `src/rules/` (checks, defences, harm, spellcasting, morale, `random-streams.ts`).

Randomness is keyed by identity, not by one sequential stream: `RandomStreams.command` derives a seed from the
campaign seed, a domain (`'field'`, `'combat'`), the action's identity and how many parts done before were that
action's, which `CommandLedger` (`src/campaign/command-ledger.ts`) counts beside the record as they are done.

## 2. From Kyr source to a running campaign

### 2.1 The language: parse, lower, compile

`packages/kyr-lang` has five Ohm grammars (`KyrCore`, `KyrEffect`, `Kyr`, `KyrQuick`, `Mercy`) plus `Scene.ohm` for
scene scripts. Each is loaded from a generated `*.recipe.json` (`KyrCore` within `KyrEffect`'s); after editing a `.ohm`,
run `bun packages/kyr-lang/scripts/grammar-recipes.ts`, or `test/grammar-recipes` of the package fails. The package
README is the reference; this section only gives the pipeline.

1. **Parse.** `ModuleParser.parse(text)` (`module-parser.ts`) matches the grammar and lowers the match, each
   rule by its action (`module-grammar.ts`), into a `Module`: entities, relations, measures, actions, rules. Parses are
   cached by `ParseCache`. A Node process keeps them on disk (`src/campaign/parse-store.ts`); the browser keeps them in
   IndexedDB (`web/engine/parse-keep.ts`) and is shipped a prebuilt pack of parses (`web/engine/parse-pack.ts`).
2. **Lower the high-level forms.** Scene scripts (`.scene`) are lowered to World Kyr by `SceneLowering`
   (`scene-lowering.ts`, through Mercy phrases in `data/rules/scene.mercy`); `bin/kyrie scene lower` prints the
   result. Situations, Occasions, Promises and Routes are lowered into core rules and facts by `Situations.lower`
   and `SemanticLowering` (`semantic-lowering.ts`). Each high-level declaration also leaves a **SemanticRecord**
   (`semantic-record.ts`) beside what it became: its authored id, source position, phases (each a condition over the
   lowered facts) and the relations it reads and writes. The runtime runs the lowered rules. The records are read by
   tools (`kyrie inspect --why`) and by `CommandLineage` (section 3.4). A save does not keep them.
3. **Compile and check.** `ModuleCompiler.validate` (`module-compiler.ts`) checks a module against the host's
   declared signatures (`src/campaign/runtime-capabilities.ts`).

`KyrInterpreter` is the language's own reference interpreter. The runtime is held to it by
`test/small/kyr-reference.test.ts`, and nightly by `scripts/kyr-oracle.ts --check`.

**Changing the language's public surface.** The package's exports and their members are listed in `exports.json`, held
by its `test/public-exports`. A change to them lands with a new version in `package.json`, one line in
[CHANGELOG.md](../../packages/kyr-lang/CHANGELOG.md) (a minor version took something away or changed it; a patch only
added), and `bun packages/kyr-lang/scripts/public-exports.ts --write`. The package's own specs are `bun run test:lang`;
`bun run test:lang:corpus` holds what the whole corpus compiles to, and lints it.

### 2.2 Installing modules into a campaign

A **campaign manifest** (`data/campaigns/*.campaign.json`, or one written by the world generator) lists modules in
order. `Campaign.load` (`src/campaign/campaign.ts`) is cached by `LoadCache`: loading is deterministic in
(source, path, seed, party), so later loads fork the first. The cold path is `CampaignAssembly.assemble`
(`src/campaign/campaign-assembly.ts`):

1. Read the manifest (`ModuleBundle.campaign`), and draw each story's cast apart (`StoryCasts`).
2. Install the **canon** first (`CanonInstall`, from `data/imbar`), so everything it names exists before any module
   names it.
3. Install each module (`Campaign.install` → `ModuleBundle.load`): read its files, parse, lower, compile, and
   **namespace** its ids under its installation (`ModuleNamespace`; an installed id reads `installation__local`,
   for example `region__member_party_1`). Catalog-backed kinds (callings, ancestries, wonders, standing) keep one shared
   id in every installation. A module installed as part of another (`ModuleExtension`) takes its host's namespace.
4. Placements far from the start may be **held back** until the company nears them (`PendingPlacements`, with
   `JoinOrder` remembering where each would have joined). This is the lazy country. The adventures' **heads** (what is
   heard of each before anyone goes there) are in every world from its start, installed as one draft (`HeadDrafts`,
   made ahead by `scripts/heads-build.ts`).
5. When the last module is in: project every actor's facts, check the joined whole (`ModuleInstallations.check`), then
   **begin**: fire the rules that fire as a game begins, before anyone acts. A `Stage … when` waits beside the world
   until its condition holds (`AwaitedStagings`).

Each campaign owns its **installation** (`src/ports/installed.ts`, `OwnInstallation`): the rules and catalogs it
runs under. Every campaign operation runs inside `Installed.within(...)`, carried through awaits by
`AsyncLocalStorage` in Node. That is how two campaigns of different settings can be live in one process (campaign
isolation is an invariant).

### 2.3 Drawing the country

A new life in Westernesse plays in a generated country. `DrawnWorld.drawn` (`src/composition/drawn-world.ts`) does
three steps:

1. **Draw the country:** `WorldAssembler.assemble` (`src/world/world-assembler.ts`). Deem generates the region
   (`data/generation`); scenarios are selected from the library by the contexts they declare; each is bound to the
   region's places, given the sites it needs (kits placed by `src/world/compose/composer.ts`), and spread by word of
   mouth. The country is written once, in two steps (`src/world/country-written.ts`): its lines are made, and the rooms,
   ways and commitments they declare are given as values to the ledger the kits are placed against
   (`src/world/country-places.ts`, `Geography.read`); then its module is filed, its inns telling of what the kits took.
   The output is an ordinary campaign manifest over generated and authored modules.
2. **Compose the campaign:** `PlaySession.start` → `Campaign.load` → `CampaignAssembly` (2.2). The country's part is
   cached per seed (`CountryCache`), so a second life on the same seed installs only the company's.
3. **Ready the borders:** attach a `Frontier` (`src/world/frontier.ts`) as the session's expander, which draws the
   country beyond a march as the company crosses it. That drawing happens inside a command, so a replay draws the
   same world.

The page does the same from `web/engine/engine-starts.ts` and `web/engine/creation.ts`. A world can also be **made
ahead** and kept as a snapshot (`src/session/start-snapshots.ts`): the session as it stood before its first frame,
restored in a fraction of the time.

### 2.4 Where the time goes at the start

`src/costs.ts` times each stage (`Costs.timed('world')`, `'campaign'`, `'session'`, parse, install, bind…). A start is
mostly drawing the country and composing the campaign. Read the numbers, never quote them:

- `scripts/support health speed` prints the last nights', and `health --all` the last one's with its targets (from
  [doc/architecture/health.json](../architecture/health.json));
- `bun scripts/performance/start-stages.ts [--kept|--countries|--title|--frame] [--runs n]` times a start's stages here;
- `bun scripts/performance/rooms.ts [--world s0]` times rooms of the play service opened from one country: each
  opened, what they hold on disk, the first command and those after it, its memory, and each taken up by a new process.
  With `--openings [--runs n] [--seeds a,b]` it times opening a country apart from making it, the ways one is opened
  (afresh, by a second room, by the process begun again, and by the page with its first act pressed at once), by parts
  that add up to the whole: each moment is counted once, though a stage holds another
  (`scripts/performance/stage-ledger.ts`);
- `bun scripts/performance/room-writes.ts [--runs n]` reads what a command costs a room to be kept, at the start and after
  a march that drew a second country: the wait, the time to put it into words, the bytes of each file; and the room taken
  up by a new process;
- `bun run performance` writes the map of costs by layer.

Beta's targets ([BRIEF.md](../architecture/mission-22/beta/BRIEF.md)): input acknowledged within 100 ms; a browser
action within 300 ms at p95; a decision (an act and the legal actions after it) 15 ms median; a turn that sets out on no
journey 30 ms; one journey leg 5 ms; a new life's first frame under a second. An unmet target is said to be unmet.

## 3. One command's life

### 3.1 The only lifecycle: `PlaySession.command`

`PlaySession` (`src/session/play-session.ts`) is the host-neutral play loop shared by the page's worker, the
terminal, the runner and the specs. It holds the `Campaign`, the transcript of steps, the receipts, the focus (what
the player attends to) and the said-record. A client acts in exactly one way:

```ts
const done: Commanded = await session.command({ key, act?, at?, movement?, quiet?, unsealed? }, controller?);
```

`Given` (`src/session/command-coordinator.ts`) carries the row's id (`key`), optionally the grounded act the row carries
(`act`, which skips resolving it through the frame), and how it is carried (`movement`: `'local'`, a journey `{ leg }`,
or `'kept'` for a replayed step). `at` is the revision the row was offered at (`Frame.revision`): an offer gone stale is
refused, never carried out as something else (`src/session/stale-offer.ts`). `quiet` means the client tells nothing (a
replay, a bot), so no before-perception is read. `test/small/one-lifecycle.test.ts` fails if any client calls the old
ways in, or rebuilds what came of an act from the campaign itself.

The path through the session:

```
command(given)
  ├─ before = PlayerView.seen(campaign)            (unless quiet)
  ├─ CommandCarrier.carried                        src/session/command-carrier.ts
  │    ├─ take up what the world held back first   (TakingUp.before; one done where the company stands, in the
  │    │                                            life's first hour, goes before it: PendingPlacements.first)
  │    ├─ travel:<place>  → Travel.go, leg by leg  (each leg is a command again, movement {leg})
  │    ├─ follow:, focus:, take-up:  → the session's own steps, no world act
  │    └─ anything else   → resolve the act, then performing()
  ├─ performing
  │    ├─ resolving: CommandCoordinator.act (offered ids first, else PlayerView.resolve)
  │    ├─ new OpenCommand(...)                     phases: resolved → executed → expanded → told → settled → committed | undone
  │    └─ CommandCoordinator.transact              (below)
  └─ CommandCoordinator.done → Commanded           { result, delta, receipt, step, projection(), telling(), seal() }
```

`CommandCarrier` is also where the rule "ways to another hex appear only on the map" is enforced: a cross-hex act is
carried only as a journey leg (`Crossing.travelling`), and `Campaign.action` refuses one sent any other way.

### 3.2 `CommandCoordinator.transact`

One act and everything that comes of it, kept whole or undone whole (`src/session/command-coordinator.ts`):

1. `campaign.executeAsync(act, fight)`: the world's act. If it begins a fight, each of the company's turns is put to
   the `CombatController` (the page waits on the player; replays use `PlaySession.scripted`; bots use
   `PlaySession.auto`). Every chosen command is checked against `battle.legalCommands()`.
2. `after`, in order: the expander draws the country beyond (if any); `Digest.of` takes the step's checksum;
   `RuleWords.tell` and `Telling.tell` voice what is told and `ToldPlaces.places` finds the places it named, and the
   command's result is **closed** with them; `Pursuit.after` settles the aims. If any of these throws,
   `campaign.undo()` rolls the whole command back.
3. The receipt is written (`OpenCommand.receipt`), with `inert` and `wordsOnly` flags from `InertAct` (3.5).

The session pushes the step and receipt, then `campaign.closeCommand()` commits for good. Until then no save and no
frame may be made (`Campaign.save` and `Campaign.mark` throw mid-command).

### 3.3 `Campaign.execute` and `complete`

`Campaign.executeAsync` (`src/campaign/campaign.ts`) grounds the one action asked for (not every action), takes a
**checkpoint** (the world, the creature store's records, the module, the log length: none of it copied, since all of
it is replaced, never mutated), runs a fight if the action resolves one, then calls `complete`. If the act draws an
assault after it (`Engagement`), each further fight is a further part. Any throw rolls back to the checkpoint.

`complete(action, checkpoint, battle)` is where an act becomes a result:

- settle a fight's spoils, membership changes, a search's finds (`settle`);
- read guarded changes once (`Guards.settled`), test success (checks passed, company still standing);
- apply the change now, or defer it: a journey applies on arrival, an interruptible activity when it has run its
  course;
- run the **watch loop** (`WatchLoop.pass`, `src/campaign/watch-loop.ts`): time passes a watch at a time;
  conditions expire, people act on plans, rules fire, an activity can be interrupted;
- compute **`delta = after.delta(before)`** once, the `WorldDelta`;
- build the event: `ActConsequences.on(...)` for typed consequences, `EventDelta.said(delta)` for the durable
  text and whom it introduced, the visible combat events, the response words;
- settle the perceptions (`Perceptions.settle`) and the rules that answered;
- hand it to `CommandResult.act`, with the creature stores before and after and `CommandLineage.of(...)`.

### 3.4 What a command result holds

`CampaignEvent` (`src/record/command-event.ts`) is the history entry, and `CommandResult`
(`src/campaign/command-result.ts`) builds it once per part, holds the parts while the command is open, and closes them
with the telling: `CommandRecord.append` then keeps them together, each frozen, so nothing writes an entry after:

| Part | Type and file | What it is |
|---|---|---|
| world delta | `WorldDelta`, `packages/kyr-lang/src/world-delta.ts` | each fact or measure come (+) or gone (−), by relation, args and value, with the sets of relations, entities and measures touched. Made by `World.delta` (`WorldDiff`). What came into the world with it: an installation by its id (`installed`, `CampaignEvent.installed`); who and what none brought, as entities (`introduced`). |
| creature delta | `CreatureDelta`, `src/record/creature-delta.ts` | the store's changes as the same `Changed` values, names beginning `creature` (`creatureHp`, `creatureXp`, `creatureCarries`…), read only from creatures whose version moved. Joined into the event's changes. |
| changes (text) | `EventDelta`, `src/record/event-delta.ts` | the delta's durable text lines (`+ knows(party, x)`), with the live delta attached to the array by a symbol. Engine code reads `EventDelta.of(event)`, the player `CampaignView.changed(event)`, neither the text. Only a restored history parses the text back (`WorldChange.delta`). |
| consequences | `ActConsequence[]`, `src/record/act-consequence.ts`, made in `src/campaign/act-consequences.ts`, `body-consequences.ts` and `regard-consequences.ts` | typed: acquired, spent, joined, parted, opened, learned, moved, condition, fight-ended, experience, mana, health, level-ready, level, regard; each `handled: 'told' \| 'covered'`, a cover naming its witness. |
| lineage | `Lineage`, `src/record/command-event.ts`, made in `src/campaign/command-lineage.ts` | what the act was within the Kyr: who it bound, which Situation incidents it served or resolved, which semantic records' phases it moved. Stable ids only. |
| perceptions | `src/campaign/perceptions.ts` | what the company perceived happen, discover, or see of the place now. |
| combat, voiced, response | | the fight's visible events; the lines voiced (barks, rule words, telling); the act's own words. |

The session's `Commanded` adds `delta` (`changed(result)`), the receipt and the step.

### 3.5 Receipts, inert acts, and the told contract

A `Receipt` (`src/session/open-command.ts`) is written once per command: its id, the revision it moved the game to,
the outcome, the act's identity, and timings by phase (`resolve`, `execute`, `expand`, `narrate`, `glance`,
`settle`, `checkpoint`, `project`, `background`). Work done after the receipt (projecting the frame, keeping the
game) is charged back to it by `PlaySession.spend`.

`InertAct` (`src/record/inert-act.ts`) reads the event by value: an act that changed nothing, said nothing,
fought nothing and perceived nothing is **inert**, and its receipt says so. `InertAct.words` marks acts whose only
effect is words (`'alone'`) or the clock (`'clock'`). The doctrine is "every act does something told, or is not
offered". Separately, `test/small/inert-acts.test.ts` counts authored acts whose words are all they do, over every
adventure, against a baseline that may only fall.

The **told contract** is a spec harness, not engine code: `test/support/told-contract.ts`, used by
`test/small/told-contract.test.ts`. It holds that every consequence marked `told` is told by a line made from what
covers it (never matched by words), that no one is drawn who is elsewhere or dead, and that a row's promise (a
bout, a forecast, a thing taken) matches what its act did. `scripts/continuity-census.ts` runs the same check over
walks. Three contracts beside it hold what a turn leaves: whoever goes with the company goes on with it, or is said
not to (`company-contract.ts`); a company taken has nothing left on it, or a line says what it was left
(`capture-contract.ts`); and each turn of a fight is told, the company's own act first (`turn-contract.ts`).

## 4. The projection

### 4.1 `PlayerFrame`: the rows, once per revision

`PlayerFrame.of(campaign)` (`src/presentation/player-frame.ts`) is the player's legal rows, worked out once per
**player revision** (`PlayerRevision`: the world, what is on offer in it, the clock, the log, the installation, and
the session's focus) and read by every consumer. The rows come from `PlayerView.frameRows`, which words and groups
`campaign.offered()`, the grounded legal actions (`CampaignGrounding`, `src/campaign/campaign-grounding.ts`).
Anything derived from the rows is kept on the frame by name (`frame.reading(name, derive)`), so it is derived once.
`scripts/frame-rows.ts` counts any consumer that asks for rows some other way.

`PlayerView` (`src/presentation/player-view.ts`) is the knowledge boundary: what the company knows and perceives
(`Knowing`), the snapshot before and after an act (`seen`, `observe`), and the chronicle.

### 4.2 The glance: four rows, lenses and gold

`Glance.of(campaign, screen, told, telling)` (`src/presentation/glance.ts`) decides what a place leads with:

```
Affordances.of        every top-level choice as a Candidate, with every reason (Why) it might lead
    → Promotion.pick  ranks by tier: the urgent, the aim, the company's needs, the place's own   (promotion.ts)
    → AimContinuity.of  decides how the followed aim goes on from here                          (aim-continuity.ts)
    → Promotion.lenses  the rows each lens (things, people, places, time) holds
    → Offers.scene      exactly four primary where four or more are had, each a different kind; the rest kept
```

`Promotion.all = 4`: four different intentions (`Offers`' `ActType`: talk, fight, act, search, go, journey, light, wait,
care, study, other). A kind not yet shown comes first, then any row with a reason; where fewer have one, fewer are shown
rather than filler, and never two lights, two fights or two risks where something else can be done. Rows spent, passed
over, stranded or held (`Spent`, `LedUnchosen`, `Stranded`, `LedAgain`) never fill the four. On the page, Back and
More… count among the four (DR-267). Reading the page changes nothing: what was led is remembered only where a page is
shown, in one record (`LedPages.keep`, `Narrator.shown`), and of a journey only the page it ends on (`LegTold.shown`).
A lens the player opens is the session's, kept across acts and in the save.

**Gold** means only "this continues the aim you follow". `AimLeading` (`src/presentation/aim-lead.ts`) resolves
where the aim's next step is (`route`, `toward`, `hidden`, `taught`, `beyond`, `barred`, `deeper`, `means`, `here`,
`placed`), read from where the company stands (`Stand`), never from the page's rows. `AimContinuity` makes it a
contract: every frame with an aim followed is one of `step` (one of the four is the step, gold), `gilded` (an offered
act acts on the step, led and gold), `led` (the step is grave, led but never gold), or `frontier` (nothing here acts
on it, and the frame says what stands in the way). Gold never vanishes silently. The `gold-*` specs in `test/small`
pin the cases.

**Colour** comes from the aspects a row carries. Their meaning is the engine's, declared by the setting's Atlas
(`data/rules/atlas.mercy`). `Emphasis` (`src/presentation/emphasis.ts`) is the only place an aspect becomes a colour,
and `Signs` (`src/presentation/signs.ts`) is the one table of glyphs every client draws. Lenses only filter rows;
they never change the world.

### 4.3 The screen, the menu tree and the question

- `ScreenModel.of(frame)` / `ScreenModel.build(campaign)` (`src/ui/screen-model.ts`): the pure, renderer-independent
  screen (the place, people, ways, prices, the fight). Same campaign, same screen.
- `MenuTree` (`src/frame/menu-tree.ts`): the resting scene's menu as one tree, worked out once per frame. Each
  opener's rows sit beneath it as though open, and the marks are folded from the leaves (`scripts/frame-marks.ts`).
- `QuestionAsked` (`src/frame/question-asked.ts`) asks the frame's **question** from the session's **focus**
  (`src/session/focus.ts`: the place, a talk, or the opening; fights, creation and the ending are derived). This is
  what "the engine owns the question" means in code. The step machine is `SessionFocus`, kept in the session (and in
  its save), never in a client. Commands like `focus:talk:<id>`, `focus:page:2` and `focus:arm:<command>` change it and
  are kept as transcript steps.
- `FourWords` (`src/frame/four-words.ts`) and `RowDepths` give each of the four its words at three depths, so a
  narrow client draws the engine's words and not its own.
- The wire type is `Frame` in `src/creation/protocol.ts`: `screen`, `leaf` (what is told), `question`, `revision`,
  `combat`, `travel`, `bound`, `repeat`, `atmosphere`, `ending`, `serial`, `transcript` and others. The page draws a
  `Frame`. It does not compute one.

**One projection.** `test/one-projection.test.ts` holds that the page, the terminal and the runner lead with
the same four acts in the same order, each done by the same command. `scripts/client-parity.ts` measures divergence
nightly (zero allowed). `scripts/client-decisions.ts` counts places in `web/` that compose, page or remember rows
for themselves (`test/small/client-decisions.test.ts`; the counts may only fall, kept with `--write`).

### 4.4 Forecasts: `DangerSense`

Before a fight, `DangerSense.reckon` (`src/presentation/danger-sense.ts`) plays the fight out from where everyone
stands, as often as its words need (`ReckonSample`), engaged in active time as the page's first row engages it, the
one who plays fighting by the game's own tactics and by plain blows in turn (`PlainBlows`), and says the odds in words
(`ReckonedWords`) through the most seasoned member. It decides nothing. The reckoning carries its promise by value (`bout`, `odds`, `falls`, `mortal`), so the
told contract and `ForecastCalibration` can hold real fights to what was said. Forecasts are kept per game, keyed by
a canonical account of the fighters and the place (`ForecastKey`, `src/presentation/forecast-key.ts`), and dropped
when another game is reckoned.

### 4.5 The telling

- `Narrator.leaf` (`src/presentation/narrator.ts`) chooses what the page tells now: the act's words, then what came
  of it, events that broke in, changes to the place, a fight's turning points. Each line records its witness
  (`act:<id>`, `rule:<id>`, `observation:<id>`) so the told contract can tell what was covered.
- `ToldConsequences` (`src/presentation/told-consequences.ts`) adds the engine's one sentence for typed
  consequences that no line has told ("You now carry a bone comb.", "Wenna joins you."). Coin counts go to the log
  and the Book as updates, not into the flow.
- Fight lines come from `BlowRecords` (`src/blows/blow-record.ts`): one record per blow, harm or mending, with
  rolls and hit points before and after. Every line that tells a blow, and every sum of what a fight changed
  (`FightChange`), is rendered from these records only, so a line cannot claim a number the record lacks.
- Voice tables and barks are in `src/narrative/` (`telling.ts`, `rule-words.ts`, `barks.ts`, `voice.ts`).
- `CommandTelling` (`src/session/command-telling.ts`) is the per-command bundle every client tells from: perception
  before and after, whether the company moved, and `ActionFeedback`. Narration is durable: what the player was told
  is kept in `SaidRecord` (`src/session/said-record.ts`) and never recomputed.

### 4.6 Sealing

`Commanded.projection()` and `.telling()` are computed the first time anyone asks (`CommandProjection`,
`src/session/command-projection.ts`). A **sealed** command (the default) computes them before the session's next
command if nobody has asked yet, so that a later read still describes that command. An **unsealed** command (bots,
replays) may be read only while the session still stands where the command left it, and throws afterwards.
`PlaySession.framed(done)` returns the command's own frame while it is current, otherwise a fresh
`PlayerFrame.of(campaign)`. `test/small/commanded.test.ts` holds this.

## 5. Incremental computation

The doctrine is incremental computation, not a language port. The building blocks:

- **World stamps and lines** (`packages/kyr-lang/src/stamps.ts`, `world.ts`): every write stamps its relation name
  (or a keyed part of it). `world.agrees(names, stamped)` says in O(names) whether a later world of the same line
  has the same stamps.
- **KeptReading** (`packages/kyr-lang/src/kept-reading.ts`, `world-reads.ts`): runs a computation while recording
  which names (and which picks of them) it read, and keeps the result while none of them was written.
- **Per-creature versions** (`CreatureStore.versionOf`, `moved`): one process-wide counter, bumped by every write
  to a creature. The command's `CreatureDelta` reads only moved creatures; forecasts are kept by what they read of the
  fighters.
  Mutating a creature record in place, unseen by its version, throws.
- **The legal actions:** `KeptGroundings` (`src/campaign/kept-groundings.ts`) keeps each schema's grounding filed by
  the keys it read, so only schemas whose inputs the command's delta touched are grounded again.
- **The idle rules:** a rule that did not hold sleeps until something it reads is written (`RuleWakes`, `RuleHolds`,
  `RulePass` in `src/campaign`).
- **KeptParts** (`src/presentation/kept-parts.ts`): a part of the page kept from one world to the next while
  nothing it read was written and its `from` (a string naming its other inputs) is unchanged. Only the last 64
  parts are kept.
- **The presenter graph:** `PresenterNode` (`src/presentation/presenter-graph.ts`), queries in the manner of Salsa.
  Keyed by args, validated by stamps and by the versions of the nodes they asked, with **early cutoff** (a node
  recomputed to an equal value keeps its version, so dependents hold). The region's chart, the country known, the known
  ways and the companions are nodes. The design is in
  doc/architecture/mission-22/beta/presenter-graph-2026-12-15.md (archived: docs-prune-2026-12-28).
- **Memo hygiene:** `test/small/memo-census.test.ts` holds that no memo outside the caches' registry keeps a world
  alive.

Every incremental path has a **cold oracle**, and that is what makes the caches safe:

| Oracle | Holds |
|---|---|
| `test/small/offered-equals-cold.test.ts` | after every command of a seeded walk, `campaign.offered()` equals `CampaignGrounding.cold` (nothing kept), in order; every kept grounding is checked against a fresh one (`ReadsOracle`) |
| `test/small/chart-equals-cold.test.ts` | the region's chart kept equals the chart computed cold, every node is checked against itself recomputed (`PresenterNode.oracle`), and the chart is recomputed for fewer commands than the walk took |
| `test/screen-oracle.test.ts` | the screen with `KeptParts.keeping = false` equals the kept one |
| `test/reads-oracle.test.ts`, `test/screen-oracle.test.ts`, `test/travel-ways-oracle.test.ts` | what sleeps or is kept by its reads; the player's revision; the ways of travel |

When you add a cache, add it to an oracle. A cache without one is a defect waiting to happen.

## 6. The clients

Every client goes through `PlaySession.command` and draws the engine's `Frame` (or its parts). None may decide what
is legal, known, led with, coloured or said. What each may decide:

| Client | Code | Decides | Must not |
|---|---|---|---|
| **The page's engine** | `web/engine/` (`engine-worker.ts`, `engine-host.ts`, `engine-starts.ts`, `engine-creation.ts`, `engine-take-up.ts`) | when to take up held placements between frames, what to prepare ahead while the player reads, how to keep the game (`kept-game.ts`) | keep a step machine of its own; it holds the one `PlaySession` |
| **The page** | `web/reader/` (`reader-app.tsx`, `stage/`, `engine-client.ts`) | layout, input, motion, sound | invent a control, compose rows, page a list, or hold a phase (`client-decisions` counts it) |
| **The Spectrum** | `web/reader/spectrum/` (`zx-*.tsx`, the AY sound chip `ay-*.ts`) | a second renderer in the same page app, chosen by the engine's theme setting (`ReaderOptions`, default `render: 'spectrum'`); `?render=painted` gives the painted page, `?render=spectrum` this one | anything beyond drawing; what it cannot draw falls back to the painted page |
| **The terminal** | `src/cli/terminal*.ts` | text layout, keys | its own menu or lens logic |
| **The runner** | `src/cli/runner*.ts` (`bin/kyrie run`) | JSON lines for blind agents: the four, the rest, each choice by the id that does it | anything the page would not offer |
| **serve, play, tools** | `src/cli/serve.ts`, `play-tool.ts`, `why-*.ts`, `inspect-tool.ts` | scripted play and inspection | |
| **Automated players** | `src/autoplay/`, `test/support/` (`gold-follower.ts`, `golden-walk.ts`) | a policy | |

**The browser's shape.** The page and the engine are separate scripts. The engine runs in a dedicated Web Worker
(`web/engine/engine-worker.ts`), so the page stays responsive whatever the engine is doing. The texts of the authored
files (`data/`) are a third script, which the engine reads in when a text is first asked for, or once it has been idle
for a while (`web/engine/authored-texts.ts`): read one through `Scenarios.source()`, which waits for them. The page
and the engine talk only by messages: `Request` and `Frame` in `src/creation/protocol.ts`; no request (`creation`,
`set-out`, `begin`, `resume`, `perform`, `travel`, `fight`, `attention`…) is a fact or a rule. The page's side is
`web/reader/engine-client.ts`; it also runs a watchdog and a flight recorder for hangs. `EngineHost` holds the
session, carries out a `perform` through `session.command`, and answers with a `Frame`. A fight pauses on each of the
company's turns until the page sends a `fight` choice.

The terminal and the runner create their sessions through `DrawnWorld` or `PlaySession.start` and read
`ScreenModel.of(done.projection())`. Every screen is an engine page, the title and creation included: creation is a
flow of engine questions (`src/creation/creation-flow.ts`) that the page and the terminal both play.

## 7. Persistence

There is no save-compatibility promise yet. A save of another shape or version is refused whole, before anything is
read (`KeptShape`, `src/kept/kept-shape.ts`; `KeptRecord`, `src/session/kept-record.ts`). Nothing is migrated.

**What is kept:**

- `Campaign.save()` → `CampaignSave`: the compiled module's declarations, the action schemas, the state (seed,
  world facts, party, clock), the creature snapshot, the **history** (`events`: every `CampaignEvent`, with changes
  as durable text), and the join order of held placements. It may be called only between commands.
- `PlaySession.checkpoint()` → `SessionCheckpoint` (version 2): the transcript, the campaign save, the focus and the
  conversation under way (so a game reopened mid-talk opens on the same talk), and the said-record.
- The **transcript**: `{ scenario, seed, party, drawn?, steps }`. Each `TranscriptStep` is the command as sent, the
  player's fight choices, and a **digest** (`src/session/digest.ts`): a checksum of the world's facts and measures,
  the hour, and each creature's health, level and experience (`src/bodies-key.ts`, which reads again only the
  creatures written since it was last asked).

**In the browser** (`web/engine/kept-game.ts`, `web/reader/reader-store.ts`, `world-vault.ts`): the world a game is
played in changes rarely, so it is kept once under a content key, in IndexedDB where available. The state, which
changes every command, is kept as a diff against that world after each receipt (`PlaySession.keeping`). Writes go to
the slot not in use, and the summary naming the slots is written last, so a failed write leaves the last good game.
What came into the world in play since it was kept (`introduced`) is the state's, not a reason to keep the world again.
Saves are gzipped and base64'd (`save-codec.ts`). A save file taken elsewhere is plain JSON and opens as well.

**Restore and replay:**

- `PlaySession.resume(checkpoint)` restores the campaign (`Campaign.restore`) and refuses a trusted game whose state
  differs from its last digest.
- `PlaySession.replay(steps)` plays each step with `movement: 'kept'` and the scripted fight choices, and throws at
  the first step whose digest differs. A generated world is drawn again from `drawn` (`DrawnWorld`), so a
  transcript replays in the terminal exactly as in the browser. `test/digest.test.ts`,
  `test/drawn-replay.test.ts` and `test/frontier-replay.test.ts` hold this.
- Determinism rests on identity-keyed randomness and on held placements being taken up as transcript steps
  (`take-up:<ids>`), whichever client takes them.

**Kept traces** are play kept as regression tests: `kyrie play … --keep <name>` or `kyrie keep <transcript.json>
<name>` writes a file to `test/fixtures/traces` (`src/cli/traces.ts`), and `test/traces.test.ts` plays each again and
holds it to the place, the watch and the words it came to. A transcript is kept by its commands, without its steps'
checksums, so a change to every world underneath (a new shared rule) leaves it green where play comes where it came.

## 8. Where to look

| I want to change… | Start in |
|---|---|
| the language: a form, the grammar, lowering | `packages/kyr-lang/src` (`*.ohm`, `module-parser.ts`, `scene-lowering.ts`, `semantic-lowering.ts`); see its README |
| a place, person, adventure, rule every world needs | Kyr under `data/` (see [authoring.md](authoring.md)); `data/rules`, `data/imbar` |
| how modules install and are namespaced | `src/campaign/campaign-assembly.ts`, `module-bundle.ts`, `module-namespace.ts`, `canon-install.ts` |
| the generated country | `src/world/world-assembler.ts`, `src/world/compose/`, `src/world/deep/` (the first dungeon), `data/generation` |
| what an act does, time and the watch | `src/campaign/campaign.ts` (`complete`), `watch-loop.ts`, `campaign-tick.ts`, `journey.ts` |
| which actions are legal | `src/campaign/campaign-grounding.ts`, `kept-groundings.ts`, `operators.ts` |
| a fight and its rules | `src/battle.ts`, `src/rules/`, `src/tactics.ts`, `src/campaign/encounters.ts` |
| what a command records | `src/record/`, `src/campaign/command-result.ts`, `act-consequences.ts`, `command-lineage.ts` |
| the command lifecycle | `src/session/play-session.ts`, `command-coordinator.ts`, `command-carrier.ts`, `open-command.ts` |
| the runtime's contracts with the player | `src/process/`, `src/record/`, `src/time/`, `scripts/player-contract.ts` |
| which four rows lead, and why | `src/presentation/affordances.ts`, `promotion.ts`, `offer.ts`, `glance.ts` |
| the aim's gold | `src/presentation/aim-lead.ts`, `aim-continuity.ts`, `undertakings.ts`, `src/session/pursuit.ts` |
| the menu, the focus, the question | `src/frame/menu-tree.ts`, `question-asked.ts`, `src/session/focus.ts`, `session-focus.ts` |
| what is told | `src/presentation/narrator.ts`, `told-consequences.ts`, `src/narrative/`, `src/blows/blow-record.ts` |
| a forecast | `src/presentation/danger-sense.ts` |
| a colour, a glyph | `data/rules/atlas.mercy`, `src/presentation/emphasis.ts`, `signs.ts` |
| the screen model | `src/ui/screen-model.ts`, `src/presentation/screen-views.ts` |
| the page's look and input | `web/reader/` (`stage/`, `*.css`); the Spectrum in `web/reader/spectrum/` |
| the worker protocol | `src/creation/protocol.ts`, `web/engine/engine-host.ts`, `web/reader/engine-client.ts` |
| the terminal or runner | `src/cli/terminal*.ts`, `runner*.ts`, `kyrie.ts` |
| saves and replay | `src/campaign/campaign.ts` (`save`, `restore`), `src/session/digest.ts`, `web/engine/kept-game.ts` |
| a cache | section 5, and add it to an oracle |
| start time | `src/costs.ts`, `scripts/performance/start-stages.ts`, `src/session/start-snapshots.ts` |
| tests, landing, the register | [workflow.md](workflow.md); [verification.md](../architecture/verification.md) |

Before adding engine code for one module, check whether a general construct is missing. If a client seems to need
a decision, the engine is missing a hint.
