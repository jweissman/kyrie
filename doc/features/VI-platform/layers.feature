# VI. Platform › The engine.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Architecture and layers

  Scenario: No import goes the wrong way
    Spec: test/small/layers.test.ts
    In: the layers
    Test: gain no import that goes the wrong way

  Scenario: The layers haystack is told are the ones the lint holds, path by path
    Spec: test/small/layers.test.ts
    In: the layers
    Test: are the same to haystack, path by path

  Scenario: An act whose frame cannot be told is no act: a throw in its feedback, its screen or its telling, after the session ended the command, commits nothing, and the next command works
    Spec: test/small/fault-boundary.test.ts
    In: a command that throws partway, at the page's engine
    Test: commits nothing when the telling of it throws, and the next command works
    Sources: BRIEF §5C, "a command commits exactly once or fails explicitly without partial mutation of world,
      creature state, time, inventory, history or view" (OR-5031)

  Scenario: A thing's state changes what it does: a state names the kind the thing is while it lasts, and the kind follows it
    Spec: test/small/state-kinds.test.ts
    In: What a thing is, by its state (OR-10601)
    Test: strikes as the keener kind once whetted, and as it did once dulled
    Sources: DR-368; "State keen "The edge is bright." is longsword/fine." and what reads the kind (a fight, a price, a
      light, what may be worn) needs no word of its own; a state that names none is of the item's own kind. Kept in a
      save, undone with its act, and shipped as the den's snapped dagger, which a smith makes a dagger for a coin
      (OR-10601)

  Scenario: A kind of place has laws of its own: what its ways are is said once, of the kind, and holds in each of them
    Spec: test/small/way-laws.test.ts
    In: A kind of place (OR-10605)
    Test: opens all its ways while its condition holds of each place, whichever file each way is in
    Sources: DR-368; "Entity open_sky: law "the open sky" one way down unless updraft(?place)." and every place it is
      asserted of, with all within it. A law says what a passage says (one way down, needing, opening when), and is
      made what each way would have said, so nothing that reads a way knows of laws. Not of a way joined from another
      module, or made in play. Shipped as the circus's grounds, whose twenty ways were each shut by hand while the
      wagons were elsewhere (OR-10605)

  Scenario: Speech has terms and authority: a word given binds everyone who serves the giver, until it runs out or is broken
    Spec: test/small/word-given.test.ts
    In: A word given (OR-10604)
    Test: binds whoever serves the giver, and whoever serves those
    Sources: DR-368; a power's admission (admits) made anyone's word: said in a talk or won by talking a band round, it
      binds their people and their people's people, runs out at its watch, and is broken by falling out with any of
      them; no one gives it for those they serve. No new grammar. Shipped at the howe, where the clerk's leave binds the
      foreman and her company for three days, in place of eight copies by hand (OR-10604)

  Scenario: A command that throws in a rule of the world or in its own effects commits nothing at the page's engine
    Spec: test/small/fault-boundary.test.ts
    In: a command that throws partway, at the page's engine
    Test: commits nothing when the act's own effects throws, and the next command works
    Sources: BRIEF §5C's fault-injection tests (OR-5031)

  Scenario: A talk's roles are the engine's fields: an aim's note by its id, a question asked again by its own field
    Spec: test/small/talk-typed.test.ts
    In: a talk's roles, typed
    Test: reads no "again" in a label or a command: the field alone says it (mutation-checked)
    Sources: AR-05 (ar05-1201)

  Scenario: The notice met on the scene is the place's own act that teaches, never one whose words begin "Read "
    Spec: test/small/reading-typed.test.ts
    In: a reading act, typed
    Test: meets the place's own act that teaches on the scene, whatever its words, and no other
    Sources: AR-05 (ar05-1201)

  Scenario: A row's price is the act's own number from its rule, read out of no label or note
    Spec: test/small/price-typed.test.ts
    In: a row's price, typed
    Test: is the act's own number where its rule says it, and none where it is free
    Sources: AR-05 (ar05-1201)

  Scenario: What was seen through is the experience event's own field, and a row only the aim's is marked so by the engine
    Spec: test/small/seen-typed.test.ts
    In: what was seen through, typed
    Test: is said by the gain the engine grants for it, and kept by its name
    Sources: AR-05 (ar05-1201)

  Scenario: The kernel declares nothing of a fight: its two acts and their words are a package a world names
    Spec: test/rule-packages.test.ts
    In: the shared rules, as packages
    Test: declares nothing of a fight in the kernel: no act of it, and none of the words conflict has for one
    Sources: BX-02's remainder; data/rules/conflict.kyr holds attack and assail, and routed, yields, breaks, yielded,
      felled, witnessedAttack, spares and assails; inhabitants and arcana name it, and the standard set keeps its order.
      Who is hostile to whom, at peace, or lets another be stays in the kernel, which talk and trade read. The
      allotment society is installed with no act of a fight. A tiny world with someone who could be fought and no
      conflict on its horizon is refused, for the fight would only be missing (OR-1580)

  @OR-2230 @P2 @requirement
  Scenario: Kyr is a package of its own, imported by its one entry
    Wanted: Kyr had no package of its own: src/lang, which imports nothing of Kyrie, was read by deep imports into its
      files from src, the specs and the scripts, and its parse store's port was an anonymous shape, so the language
      could not stand as a product (the owner's Kyr as a language in its own right, 28 November: OR-2221's first
      slice; platform-separation.md, stage 2) | the owner, 28 November (doc/design/direction-2026-11-28-kyr-product.md)
    Status: closed (29 Nov, final-1129): packages/kyr-lang, a Bun workspace, its exports its entry alone
      (packages/kyr-lang/src/index.ts) and its dependencies ohm-js and Deem; 115 files moved from src/lang, every
      import outside it re-pointed by one codemod at `kyr-lang` (850 files), none into its files (test/small/lang-entry,
      0 kept); its one port, ParseStorage, filled by the composition roots (the runtime's ParseStore on disk, the page's
      ParseKeep in IndexedDB), the package touching no file system; the layers, the cycles and the scanners that read
      src/lang read the package; its first page of a manual (packages/kyr-lang/README.md, run by packages/kyr-lang/test/kyr-readme)
    Spec: test/small/lang-entry.test.ts
    In: Kyr's public entry
    Test: gains no deep import into the language

  @AX-04 @P1 @requirement
  Scenario: A new world, which is what a player gets, starts in about 10 s warm, 4.2 s of it re-parsing…
    Wanted: A new world, which is what a player gets, starts in about 10 s warm, 4.2 s of it re-parsing the 1.7 MB of
      Kyr the generators just wrote: generate to the AST, or keep the parse
    Status: open · 18 Nov (compile-1)
    How: compiled modules are now kept by text (CompiledModules), which helps a country started again but not a new
      world, whose texts are new: this row stands **24 Nov (the lead), a returning player measured:** one persistent
      browser profile (its IndexedDB keeping every parse), Play pressed the moment it shows, We enter the world as we
      are at once: first visit 12.2 s to the first act, returning 10.9 s, again 12.3 s (WSL laptop, headless Chromium,
      the built page from file://). The engine's phases each time: the country's texts read 4.1–5.8 s, its people
      placed 2.8–3.0 s, the screen 0.3 s. Every new life is a new country, so its texts are new and nothing kept
      helps; headless the same parse is ~1.1 s warm, so most of the browser's is a worker begun cold with each page.
      The levers, in order: generate the country to its AST instead of to text that is parsed again (AX-04's own
      wording), then the placing of its people; or a next life rolled ahead in the last session's idle time and kept
      (identity fresh, a seed of its own), for a returning player only **24 Nov later (the lead), kept by shape:** a
      new seed's 1.5 MB of region Kyr is about 1 450 declaration shapes (strings and drawn ids masked), 94–98% of them
      met in a world drawn before; a declaration is now filled from its known shape, not parsed (DeclarationShapes; a
      shape known only where its filling is its first text's own parse), the shapes kept in the parse store. A new
      seed's parse in a fresh process, store warm: 2.25 s → 0.81–0.91 s; in a process that drew a world before:
      1.1–1.5 s → 0.6–0.75 s; start digests identical (start-cost-spike.md). This row stands: the text is still
      written, and the people's placing (2.8–3.0 s in the browser) is next **25 Nov (start-1125, the owner's playtest:
      "It still takes way too long to start up a new world"):** a new life drew its country twice, once for creation
      to say what it holds and again, the same, to set out into; and the page made a new bundle source for each ask,
      so nothing read for one was kept for the next. The country is now drawn once for its seed and ask and each world
      given its own copy (WorldDrawings), creation reads only the drawing (nothing written for a company), and the
      page keeps one source. The golden walk's start 4.56 → 3.84 s headless (median of five, a loaded machine); 21
      worlds (seven seeds, three terrains) write every file the same and creation says the same of each, and the
      golden walk's first 20 answers are the same (test/world-drawn-once). Then the people's facts: a world assembled
      from forty modules projected each one's newcomers as it came in and everyone twice over at the end (42
      projections, 0.5 s); now once as the first module is taken in and once as the last is, through the campaign's
      own projection (2). The start 4.40 → 3.61 s against the build before both; five starts' facts (sorted),
      creatures, observations and the golden walk's first 20 answers the same (test/assembly-projected-once) **28 Nov
      (ir-1128), measured first:** a new instrument, scripts/performance/fresh-start.ts, has the parse store answer
      only what worlds of other seeds asked, so a named seed parses as a new player's world does. On 2065bbb38 a fresh
      s0 parsed 62 texts, 1 398 KB, in 1.45–1.53 s of a 5.95–6.04 s start; a1 parsed 1 660 KB in 1.81–1.95 s of
      6.8–7.0 s. Of s0's, the grammar matched some 5 300 declarations (Initially Assert 1 683, Observe 1 126, Topic
      483); the rest were filled from known shapes. Moved, a writer a commit, test/generated-ir unchanged (and s0 and
      a1 besides, the same module and game): Initially as a value (ModuleSource.initially), RegionGrowth's first;
      RegionBorders' Topic of a country seen through, put once, by bytes the largest of what the grammar read
      (ModuleSource.field: the parser's field for its line, declared as the line's is); RegionWeather's Observe;
      RegionTracts' Place and facts; RegionRovers' facts. The writers take these through one door
      (src/world/kyr-values.ts), and Kyr's deep imports fall 1239 → 1237. Interleaved, three rounds, one process each
      (medians): s0 parse 1 398 → 1 166 KB, 1 498 → 1 295 ms, start 6 018 → 5 619 ms, the parse 25 % → 23 % of it; a1
      1 660 → 1 377 KB, 1 826 → 1 590 ms, start 7 009 → 6 768 ms, 26 % → 23 %. The grammar now matches 3 907 of s0's
      declarations (767 KB). This row stands: what is left is spread over some thirty writers, most of it template
      sections filled as text (OR-1900) **28 Nov later (tmpl-1128), the templates and the shapes:** every template
      family whose lines go into a country's files (the works and deep places, the undertown and the ledge, the town's
      people and talk, the wild's) is read once with its placeholders as holes and filled as values (TemplateShapes;
      ModuleSource.filled), held to the text by test/generated-ir (every family named there, the same module and
      game). That alone moved what the grammar matched by ~70 KB: the templates' shapes had mostly been filled
      already. Measured (--shapes, each matched declaration's shape looked up), the rest was DeclarationShapes': a
      declaration with a call in it (callSpans) was never filled, 2 318 declarations (510 KB) of s0's, and a shape met
      once in a world was counted and let go with its process, 1 116 (219 KB). Both mended: a call's span moved by its
      values' lengths, and the counts kept in the store. Interleaved, three rounds against 7d2b01ead, one process each
      (medians): s0 parse 1 213 -> 970 KB, 1 233 -> 568 ms, start 5 409 -> 4 921 ms, the parse 23 % -> 12 % of it; a1
      1 421 -> 1 109 KB, 1 435 -> 613 ms, start 6 012 -> 5 502 ms, 24 % -> 11 %. The grammar now matches some 1 100 of
      s0's declarations (170 KB, from 3 907 and 767 KB). This row stands: the text is still written, and drawing the
      country (1.6 s) and composing the world (3.1 s) are now the start's larger part (OR-1960)
    When: M22, lead

  @AX-07 @P1 @direction
  Scenario: Exploring changes what is drawn (a cell drawn first, or after its neighbour, differs)
    Wanted: Exploring changes what is drawn (a cell drawn first, or after its neighbour, differs): global commitments
      from addresses, not from what has been realized (order-independent-generation.md)
    Status: open (19 Nov, re-checked)
    How: order-independent generation is designed (mission-21/order-independent-generation.md, steps from Experiment
      B's step 4) and no commit since 15 Nov touches it; commitments are still made from what has been realized
    When: M22, lead

  @MT-16 @P1 @requirement
  Scenario: The layers as logical units, mechanically held (the owner, 19 November, night
    Wanted: The layers as logical units, mechanically held (the owner, 19 November, night: "force logical units we can
      mechanically verify nothing imports inaccurately"; a `packages/kyr` the eventual shape, not now): Kyr the
      language (src/lang), the runtime (campaign, rules), a generic player that knows no setting or scenario (session,
      presentation, the creation model), and the setting's modules (Westernesse's canon, world and data; Tethys), each
      importing only from those beneath it. An import lint with today's violations counted as a baseline and no new
      one allowed; each fixed a maturity step with its reason (first: CreationFlow out of web/engine into the player
      layer, src/cli importing it from there; the setting's months and signs given as data)
    Spec: test/small/layers.test.ts
    In: the layers
    Test: gain no import that goes the wrong way
    Status: closed (24 Dec, triage-1224): scripts/layers.ts places every file of packages/kyr-lang/src, src and
      web/engine on its unit and counts 0 imports that go the wrong way, of the 257 first counted; the spec fails on a
      new one, and holds each unit to those beneath it. The first steps named are in: CreationFlow is the player's
      (src/creation/creation-flow.ts), and the setting's months and signs are given as data
      (test/small/setting-installed, test/small/sky-given) · before: open (20 Nov)
    How: as it stood on 20 November: the ratchet built (19 Nov): scripts/layers.ts places every file of src and
      web/engine on its unit (Kyr the language, the runtime, the generic player, the setting; the clients over them) and
      lists every import that goes
      the wrong way, now an import made only for what loading it does too;
      doc/architecture/mission-22/layers-baseline.json keeps them, and test/small/layers fails on a new one or on one
      gone the baseline still lists. Fixed: Words, the player's own wording, out of web/reader into src/presentation
      (three player-to-client edges); and the language imports nothing above it (20 Nov, branch mt-16a; all 15 edges,
      lang to runtime 10 and lang to setting 5, and the compiler's uncounted load of the setting's vocabulary):
      ParseCache counts through a hook the runtime's Costs fills; ItemNames, Spatial and Discovery, which import only
      the language and shape what a module is read into, are the language's own (src/lang); the compiler is given its
      dice (Dice, the runtime's Expressions given by ModuleAssembly); the language's Instance holds no campaign (the
      runtime's CampaignInstance), and an ending reads its installations by id and chapter; a module's own kinds as
      declared and as made (LocalKindSpec, LocalSpeciesSpec, KindsMade) are the language's, LocalCatalog extending
      them, and an ability Kyr cannot run is asked of the vocabulary. 257 edges to 243 (one added: the content's load
      of the vocabulary, now seen). Then (20 Nov, branch mt16-s1) each file placed on its unit, 243 to 190: the leaves
      moved, 19 (Counted and RegionIds, which import nothing of a setting, and the Memorial record to the runtime,
      Memorials.remember staying the world's; InformationView to the player, the runtime's one edge to the player
      gone; LootTables, which reads the catalog's files for the setting's generation only, to the world); src/registry
      the setting's, 27 (Orsino's corpus made into the setting's catalog; the runtime reads only the shape of a
      variant, now its own in src/creature-variants.ts); src/autoplay a client, 7 (a robot driving the player,
      imported only by src/cli/reach-tool.ts); and 190 to 172, the catalog's shapes the runtime's
      (src/rules/catalog-schema.ts, and BackgroundCatalog, which reads only them and the tables it is given,
      src/rules/background-catalog.ts) and CreationRules the player's (src/creation/creation-rules.ts, imported by the
      engine's creation and the page alike). Then (20 Nov, branch mt16-s5) 172 to 160, the row's named first step: the
      creation model the player's, git-moved out of web/engine into src/creation (CreationFlow, its entries, spells,
      defaults, rules and card lines, the first choice and first spells, and the protocol the engine and the page
      speak), src/cli and web/reader importing it from there; and the rest of web/engine a client, the browser's
      composition root (the worker and its host, the starts, creation.ts composing a setting's companies, sky and
      drawn world for the page, and what the browser keeps: kept-game, parse-keep, save-codec, transcript), imported
      only by clients: its 12 edges gone (10 to the setting, 2 to web/scenarios). Then (20 Nov, branch mat-2, S6) 160
      to 154, the setting's months and signs given, not read: a setting port in the runtime (src/setting-port.ts: the
      reckoning of days and the sky's signs, nothing read as it loads, a part asked for before it is given named at
      its first use) that the setting fills (src/canon/setting-install.ts) at each composition root, src/cli/kyrie.ts,
      the worker and the pages (web/engine/engine-worker.ts, web/reader/reader-main.tsx, web/compositions) and every
      bun run here by bunfig.toml's preload (the specs and the scripts, none of them changed for it); Calendar,
      Creature's sign, SkyGifts, the company's choices, the character sheet and the instruments read it (their 6 edges
      to data/imbar gone), and the sennight counted by the reckoning's own weekdays. Held by
      test/small/setting-installed (given for every spec; the runtime's files loaded in a bare run with nothing given,
      the calendar's first use naming what is missing) and test/small/sky-given (another setting's months, days and
      signs given are the calendar's and the gifts', Imbar's again after). Open: the rest by kind (player to setting
      76, of them src/creation's 5 to the canon and the handbook; runtime to setting 65; setting to player 13), each a
      maturity step with its reason; and packages/kyr the eventual shape. The remainder waits on the owner's ruling on
      the canon before it is split into rows of its own 20 Nov: the review's Finding B (the layers form cycles; ui and
      presentation import each other) and its one player-frame boundary (Stage 3). The owner, 20 Nov: setting
      independence: Tethys runs without Imbar or fantasy/SRD assumptions; engine, installable domain rules and
      settings kept distinct before packaging.; unlanded start kept on branch mt16-domain (f436add56, 20 Nov, parked:
      a seventh layer unit `domain` for src/canon, src/registry and the catalog; conflicts with main, to be redone,
      not merged)
    When: M22, lead

  @OR-1071 @P1 @requirement
  Scenario: Every mark the page draws is scanned from one engine tree per turn (the owner
    Wanted: Every mark the page draws is scanned from one engine tree per turn (the owner: "we definitely need to move
      everything to scanning one tree if we can"): the portraits of the company and of those present, the Atlas pips,
      the gold, a lens's mark and the map row's lead, each from the frame's nodes, never from a parallel list in a
      client | the owner's playtest of a40864ed5, 26 November
    Status: open (26 Nov; progress the same day
    How: the company's faces one per member, OR-1070, held at every step of every AutoplayRun walk, the gold-follower
      and the wanderer among them, by Invariants.faces; a likeness's pip the engine's, OR-1001; the client's own
      derivations counted by scripts/frame-marks.ts and held by test/small/frame-marks, 35 on main, 34 now, the rest
      each a lens, way, place or talk mark folded by the page from its own menu lookups, and the terminal's own
      Emphasis readings · 26 Nov, tree2-1126, the menu and lens tree's first increment: **the resting scene's menu is
      the frame's** (src/frame/menu-tree.ts, MenuTree): MenuModel, Hours and Wares moved out of web/reader into
      src/frame (the player's layer; a folder of its own so that it closes no cycle of ui and presentation), and the
      host works out the resting menu once a frame (EngineHost.frame, and again where a journey's glance is redrawn),
      every row with each opener's rows as though open and the opener each lies under, so that the page draws its open
      folds by reading it (MenuTree.opened) and builds no resting menu of its own; its marks are the frame's too (the
      place's, the way back from the map, the map's gold, each act led with), so PlaceMark, SceneRail.local and .map,
      GlanceStage.marked and the town's entrance fold the frame's leaves and compose none: frame-marks 34 → 28. Held
      by test/small/menu-tree (the atlas's grid of kinds and places, with and without an aim, each fold open and all)
      and test/census-walks (every turn of the census's three walks): the frame's menu equals MenuModel's with each fold
      open, and its marks the page's old folds (MenuOracle). Left: a talk's, a thing's, the fight's, the pack's and
      the company's menus still MenuModel's on the page; the lens rows, at-hand, the wayfinder, the talk drawer, the
      map menu and the terminal's Emphasis readings (28) · the same day, its second: each row of the resting scene and
      each lens's row marked by the frame's leaves (MenuMarks.rows, .within, .lensed): Look… and a thing's pane, a row
      inside an opener (PlaceStage.Within) and every lens row (LensRows.leaves) read them, AtHand.carries gone:
      frame-marks 28 → 22, held by the same MenuOracle; its third: each reply to someone here marked by the frame's
      leaves (MenuMarks.replies: what the glance found in it, what it teaches and what pays, a reply asked again
      bearing nothing), the talk drawer letting go only of those the player has asked: frame-marks 22 → 19): the
      Maturity builder (tree-1126); acceptance: a setting-independent invariant that every mark is a node of the frame
      tree, run at every turn of the gold-follower and the wanderer, and the count of parallel derivations in web/,
      the terminal and the runner brought down, each deleted, not wrapped
    When: M22-beta, Instruments

  @OR-1097 @P1 @requirement
  Scenario: Kyr does not bridge local and global effects
    Wanted: Kyr does not bridge local and global effects: an ability's effects reach only fighters (the effect
      language's targets are combatants, src/effects.ts runs over Fighter[]), while Kyr's own changes write the world;
      84 of 335 playable abilities have any reading outside a fight and 2 change what the world lets the company do
      (the owner: "a huge blind spot since the whole idea is that Kyr can bridge the gap between local and global
      effects") | doc/design/research-abilities-and-the-world-2026-11-26.md (archived: docs-prune-2026-12-28), with the
      owner's answers, 26 November
    Status: open (26 Nov)
    How: the direction, carried by OR-1098 to OR-1106 in order; acceptance: abilities' world effects lowered to Kyr
      changes that the forecast, the inferred facets (AP-03), the telling (OR-743) and lint all read, authored content
      answering kinds of effect, never spell ids; the owner, the same evening: "articulating abilities and spell
      effects in controlled English was the entire original vision for Kyr", resurrected and connected with the world
      "might be the most powerful thing we can do immediately": the next maturity commission after the frame tree's
      increments
    When: M22-beta, Instruments

  @OR-1840 @P1 @direction
  Scenario: One statement grammar, the rest of OR-1333 after its `If` slice
    Wanted: One statement grammar, the rest of OR-1333 after its `If` slice: world changes in ability sentences
      (`Assert`, `Set`, `Bring` after an ability's verb: a light-the-room ability), one target resolver for role words
      across both (`it`, `enemy`, `here`, with page, terminal and runner parity), duration as the one clock (OR-1331,
      designed once at the installed domain's step 4), result references (OR-1328: "heal half the damage dealt"), and
      topological sets over places and ways (OR-1329, a target notion, after the resolver). The spike's blockers
      stand: a Deem amount in an act is settled once at compile, so a dice amount needs a draw keyed by the act, its
      bindings and the turn (the Deem-owns-expressions work); and an ability's `Deal` runs over the creature store
      while a world change runs over facts, so the target-resolver spike comes before slices 2 and 3
      (doc/architecture/mission-22/beta/one-effect-sentence-spike.md (archived: docs-prune-2026-12-28), quad-1127) |
      OR-1333, split on its first slice
      (28 Nov, if-1128)
    Status: open (28 Nov)
    How: direction
    When: M22-beta, Instruments

  @OR-744 @P1 @requirement
  Scenario: Generated typed vocabulary (split from MT-25, whose Stage 0 closed 25 Nov)
    Wanted: Generated typed vocabulary (split from MT-25, whose Stage 0 closed 25 Nov): TypeScript still reads facts
      by string (849 direct reads of shared-rule relations when filed); wanted, the relations and measures a module
      declares generated as typed accessors, so that a misspelled or undeclared read fails at compile time, not only
      in a spec that happens to make it | MT-25 (doc/architecture/reviews/architectural-review-2026-11-20.md (archived: docs-compact-2026-12-28), Finding
      D); doc/architecture/defects-by-cause-2026-11-25.md (archived: docs-prune-2026-12-28) §4
    Status: open (25 Nov)
    How: the ordered-signature proof slice is closed on `test/small/kyr-symbol-table.test.ts` and
      `test/small/relation-exports.test.ts`; remaining work is generated accessors, stale-generation checks, the
      current direct-read ratchet and migration
    When: M22, maturity

  @OR-1202 @P2 @direction
  Scenario: Command points and declared budgets
    Wanted: Command points and declared budgets: a setting may declare further daily budgets of its own kind on the
      kernel's mechanism (Tethys's command points, spent on durable crew upgrades and feats), distinct from fatigue
      and in addition to it | the owner, 26 November
      (doc/design/direction-2026-11-26-tethys.md (archived: docs-prune-2026-12-28))
    Status: open (26 Nov)
    How: a direction, with Tethys's next slice
      (doc/design/direction-2026-11-26-tethys.md (archived: docs-prune-2026-12-28))
    When: M22-beta, Instruments

  @OR-1205 @P2 @direction
  Scenario: Form and identity held apart in the kernel
    Wanted: Form and identity held apart in the kernel: a polymorph keeps identity and changes form, a disguise
      changes only what is believed of form, a duplicate or clone is a new identity of a copied form, a hologram is a
      form seen without a thing; the kernel holds the distinction, never an ontology of forms (the SRD's plug in as
      installed data) | the owner, 26 November
      (doc/design/direction-2026-11-26-transformations.md (archived: docs-prune-2026-12-28))
    Status: open (26 Nov)
    How: a direction, designed with the typed vocabulary (the compilation review's slice 6)
    When: M22-beta, Instruments

  @OR-1250 @P2 @requirement
  Scenario: SettingPort's reckoning and sky remain process-wide, so distinct installations still take…
    Wanted: SettingPort's reckoning and sky remain process-wide, so distinct installations still take turns through
      Installed.during (split from OR-531, 27 Nov); this is scheduling, not catalog leakage, and only one installation
      ships. A second installation needs an explicit installation context in place of Installed.during |
      compilation-context review, 26 Nov, §2–3
    Status: open (27 Nov)
    How: SettingPort.install remains the only process-wide catalog/setting install in the census
      (test/small/process-wide.test.ts); no second installation ships, so the existing ordering is safe today but does
      not prove coexistence
    When: M22-beta, platform

  @OR-1334 @P2 @direction
  Scenario: Authors cannot declare a question
    Wanted: Authors cannot declare a question: creation, a fight's plan and making camp are each the engine asking a
      series of questions that fill in an act (TB-09), but a situation cannot pose its own many-step choice in Kyr |
      The lead, from the owner's question of 27 November (what keeps Kyr from describing more abilities)
    Status: open (27 Nov)
    When: M22-beta, Instruments

  @OR-1335 @P2 @direction
  Scenario: A situation cannot take parameters
    Wanted: A situation cannot take parameters: the best stories decomposed into situations with cast roles (a
      ringleader, a victim, a witness) filled by whoever the world has, as Deem's placements would fill them (the
      owner's abstraction tower, 25 November) | The lead, from the owner's question of 27 November (what keeps Kyr
      from describing more abilities)
    Spec: test/small/found-roles.test.ts
    In: a story whose role is found as it comes in
    Test: is about whoever its condition finds, named on the page and in its acts
    Status: closed (24 Dec, triage-1224): a situation of the library takes roles, declared in its manifest and bound
      where it is staged (`Stage … of <situation> at <place> when … { loser bound to ?who. }`): to a name, to a
      condition, or to whoever the condition finds as it comes in, chosen among them by the world's seed and kept in a
      save (OR-10640; test/small/found-roles). A role bound to a name, a condition or the situation's own default is
      held by test/small/staged-roles (OR-10450). The best stories told over again as such situations is OR-11104
      (DR-396), open · before: open (27 Nov)
    When: M22-beta, Instruments

  @OR-1336 @P2 @direction
  Scenario: Kyr has what a company knows but not what a character believes
    Wanted: Kyr has what a company knows but not what a character believes: a belief that may be false, changed by a
      deduction, a lie or an ability, apart from the world's truth (the ruling: knowledge belongs to characters, truth
      to the world) | The lead, from the owner's question of 27 November (what keeps Kyr from describing more
      abilities)
    Status: open (27 Nov)
    When: M22-beta, Instruments

  @OR-1581 @P2 @requirement
  Scenario: Things and trade are installed with rule over places
    Wanted: Things and trade are installed with rule over places: belongings (and with it services and making) reads
      `keeps`, whose a thing given, sold or bought is, which dominion declares, so every package of things carries
      dominion's holdings, tolls and byways (data/rules/packages.json: belongings reads dominion). keeps is what core
      already says of a member's things (ownedItem), said of a group's, and belongs beside it in core. Moved there,
      the full world's compiled relations are listed in another order (the same set), and every world's canonical
      digest changes (ford-road and the march, probed 27 Nov), so the move waits on the lead's re-digest of the traces
      and cold captures, and then belongings no longer reads dominion | the packages builder, 27 Nov
    Status: open (27 Nov)
    When: M22-beta, maturity, separation

  @OR-2050 @P2 @requirement
  Scenario: Retained state has no causal model
    Wanted: Retained state has no causal model: the quality baseline records about 921 MB of heap a turn keeps, and no
      map says which objects belong to the process, an installation, a campaign, a revision, a command or a request,
      nor what bounds each cache, nor what stays after ten expeditions rather than one walk | the seventh review, 28
      November (doc/architecture/mission-22/beta/review-2026-11-28-questions.md (archived: docs-prune-2026-12-28))
    Status: open (28 Nov)
    How: acceptance: a retention map beside the performance map (each lifetime, its examples and its bound), and a
      repeated-turn and repeated-expedition heap plateau held by a spec, with retained-object attribution when it
      fails (OR-1740's FinalizationRegistry pin is the first, for one life)
    Note: The memory lane (OR-9665) answers for this map (28 Dec, DR-385): the country, an installation, the frame and work
      done ahead, each with its owner and its bound, read over repeated expeditions and a game taken up again
    When: M22-beta, Instruments

  @OR-2055 @P2 @requirement
  Scenario: The engine cannot say why nothing happened
    Wanted: The engine cannot say why nothing happened: an absent act, a rule that did not wake, a journey that went
      on, a mark not given, an undertaking that did not advance leave no evidence, though most of the game's failures
      are absences | the seventh review, 28 November
      (doc/architecture/mission-22/beta/review-2026-11-28-questions.md (archived: docs-prune-2026-12-28))
    Status: open (28 Nov)
    How: acceptance: bounded refusals recorded on demand at each boundary (a missing fact, unknown to the player, an
      unmet capability, out of the question's scope, an unchanged dependency), read by the dev oracle and a spec;
      nothing in normal play
    Note: First case (28 Dec, DR-385), with the crossing (OR-8750): one way not offered is told apart as withheld by a rule of
      the world, unknown to the player, passed over by the page, or stale when it was sent
    When: M22-beta, Instruments

  @OR-2056 @P2 @requirement
  Scenario: Optional instruments are not subtractable
    Wanted: Optional instruments are not subtractable: an absent map, journal, encyclopedia or lens can still be
      computed and hidden, thread empty values or bring its dependencies | the seventh review, 28 November
      (doc/architecture/mission-22/beta/review-2026-11-28-questions.md (archived: docs-prune-2026-12-28))
    Status: open (28 Nov)
    How: acceptance: for each optional instrument, three properties held by a spec: it contributes no controls, its
      projection is not computed, its dependencies need not be installed (the owner's ruling that a life begins with
      nothing)
    Note: First case (28 Dec, DR-385), with OR-8471: the allotment society's vote run with one optional instrument left out,
      the three properties held
    When: M22-beta, Instruments

  @OR-2241 @P2 @requirement
  Scenario: The generic layers resolve ids by reaching for the canon
    Wanted: The generic layers resolve ids by reaching for the canon: 35 reads of `Canon.resolve` (an id's canonical
      form in its family: callings 8, conditions 5, traits 4, species 3, abilities 1, items 1) and of what kind of
      body an id is (`isSpecies`, `isDevice`, `isAncestry`, `isBody`, `soul`), in the fight engine, the screen, the
      voice and creation, so a setting with its own kinds of body or none of the canon's names cannot answer them |
      the canon's reads classified, 28 November
      (doc/architecture/mission-22/beta/canon-ports.md (archived: docs-prune-2026-12-28), §2)
    Status: open (28 Nov)
    How: acceptance: resolution's count at zero in the generic layers (scripts/canon-ports.ts); each family's aliases
      resolved by its own port (the conditions' resolve exists; abilities, traits and callings take the same optional
      resolve); the kind of a body asked of the campaign's catalog in scope, its fallback a small bodies capability on
      the installation the fantasy rules answer; the allotment society's own people resolved as persons with no canon
      in its installation
    When: M22-beta, maturity, separation

  @OR-2242 @P2 @requirement
  Scenario: The generic layers read what a character is made of from the canon
    Wanted: The generic layers read what a character is made of from the canon: 60 reads of its ancestries (12),
      traits (10), callings (9), skills (9), abilities (9), backgrounds (6) and conditions (5), 28 of them
      presentation's, 13 creation's and 8 the screen's, so the kernel needs a fantasy character sheet where it should
      need only a playable actor | the canon's reads classified, 28 November
      (doc/architecture/mission-22/beta/canon-ports.md (archived: docs-prune-2026-12-28), §3)
    Status: open (28 Nov)
    How: acceptance: the ontology's count at zero in the generic layers (scripts/canon-ports.ts); the 33 reads of
      callings, traits, abilities and conditions on the ports that exist (src/ports); peoples, pasts and skills on
      small optional ports of their own; creation asking an installed creation capability; names that are only words
      through the setting's presentation resources; the allotment society making its plot-holder with no calling, no
      ancestry of the catalog's and no abilities, alternating with a Westernesse life in one process as before
      (test/boundary-coexist)
    When: M22-beta, maturity, separation

  @OR-2330 @P2 @direction
  Scenario: The middle architecture's ground
    Wanted: The middle architecture's ground: no causal world-event ledger (cause, command or process, participants,
      place and time, changes, witnesses, visibility) and no durable entity contract (identity, form, state,
      provenance, causal history) that receipts, history, threads, news and institutional memory share | an external
      review shared by the owner, 28 November, night
      (doc/architecture/mission-22/beta/review-2026-11-28-middle.md (archived: docs-prune-2026-12-28))
    Status: open (29 Nov)
    How: a direction (Gamma's platform), the review's first step; invariant: every consequential change to identity,
      form, custody, condition or rights attributable to one committed command or event and traceable after save and
      restore
    When: M22-gamma, Instruments

  @OR-2331 @P2 @direction
  Scenario: No epistemic model
    Wanted: No epistemic model: assertions as a proposition plus provenance (holder, attitude, source, time, strength,
      visibility), and recognition on the same model, so that rumour, testimony, lies, disguise and bounties do not
      silently become true as plain knows facts | an external review shared by the owner, 28 November, night
      (doc/architecture/mission-22/beta/review-2026-11-28-middle.md (archived: docs-prune-2026-12-28))
    Status: open (29 Nov)
    How: a direction, after OR-2330
    When: M22-gamma, Instruments

  @OR-10600 @P3 @direction
  Scenario: A compound owns its parts
    Wanted: A thing made of others keeps which they are, so that what is done to one is known of the whole. Today a
      compound keeps its authored component facts alone | the lead, 28 December, naming what the
      expressivity probes lack (gates.json: Component facts on a compound)
    Status: open (28 Dec)
    When: M22-gamma, Instruments

  @OR-10602 @P3 @direction
  Scenario: An act done together knows each who took part
    Wanted: A collective act names its participants, their parts in it and what each gives and pays. Today it is one
      act with a count | the lead, 28 December, naming what the
      expressivity probes lack (gates.json: Named two-role collective; Aggregate participation)
    Status: open (28 Dec)
    When: M22-gamma, Instruments

  @OR-10603 @P3 @direction
  Scenario: Terrain bears on what crosses it
    Wanted: A terrain declares what it does to weather and to materials carried through it, asked once by every way.
      Today it is a name and a cost | the lead, 28 December, naming what the
      expressivity probes lack (gates.json: Eleven typed terrains to a floating city)
    Status: open (28 Dec)
    When: M22-gamma, Instruments

  @OR-2332 @P2 @direction
  Scenario: No rights model
    Wanted: No rights model: possession, control and custody, ownership, claims with grounds, permissions and
      obligations apart, as installed vocabulary over a small typed graph, proved first through one artifact | an
      external review shared by the owner, 28 November, night
      (doc/architecture/mission-22/beta/review-2026-11-28-middle.md (archived: docs-prune-2026-12-28))
    Status: open (29 Nov)
    How: a direction, after OR-2330
    When: M22-gamma, Instruments

  @OR-2333 @P2 @direction
  Scenario: No autonomous agency
    Wanted: No autonomous agency: intentions (actor, condition, grounds, means, constraints, resources, next
      reconsideration, step, status) and a bounded agenda woken by the keyed reads' change set, by time and by news,
      budgeted, deterministic and explainable | an external review shared by the owner, 28 November, night
      (doc/architecture/mission-22/beta/review-2026-11-28-middle.md (archived: docs-prune-2026-12-28))
    Status: open (29 Nov)
    How: a direction, after OR-2330; builds on OR-1436 and OR-2159
    When: M22-gamma, Instruments

  @OR-545 @P2 @requirement
  Scenario: Command state still in four places after OpenCommand's transitions were enforced (25 November)
    Wanted: Command state still in four places after OpenCommand's transitions were enforced (25 November): the
      session's busy is derived from its open command, but the campaign keeps its own command, executing and fighting
      flags, which the screen and saves consult; one lifecycle with derived predicates (may frame, may save, ended)
      wanted, the campaign told by the session rather than keeping its own account | the fifth review, 25 Nov
      (platform-separation.md)
    Status: open (25 Nov)
    When: M22-beta, platform

  @OR-634 @P2 @requirement
  Scenario: The page's host charts the map every frame (EngineHost.frame
    Wanted: The page's host charts the map every frame (EngineHost.frame: Itineraries.charted), the map up or not, so
      the page pays for every lead and road the company knows on every act; the runner and the terminal ask only as
      they draw it. Wanted: the page asks for the map as it raises it (an engine request, the host charting while the
      map is up and the frame's screen otherwise an ordinary turn's), the map standing as the place itself in the open
      country included; looked at on the page at 1280 and 390 (no map drawn without its journeys) | OR-633's
      remainder, 25 Nov
    Status: open (25 Nov)
    When: M22-beta, platform

  @OR-742 @P2 @requirement
  Scenario: ScreenModel pure over the projected inputs (the fifth review's step 7, the prerequisite of…
    Wanted: ScreenModel pure over the projected inputs (the fifth review's step 7, the prerequisite of
      `kyrie-player`): decomposed by authority, not by section, into projection, opportunity, situation and resources,
      then a pure composition over those four that cannot read the campaign. Done when ScreenModel.build takes no
      Campaign and a spec builds a screen from the four inputs alone, page and terminal output unchanged |
      platform-separation.md, the fifth review, step 7;
      doc/architecture/defects-by-cause-2026-11-25.md (archived: docs-prune-2026-12-28) §2
    Status: open (25 Nov)
    When: M22-beta, architecture

  @MT-31 @P3 @direction
  Scenario: A journey as one unit
    Wanted: A journey as one unit: its legs are each a command of their own, committed with its receipt and step, so a
      fault on a later leg keeps the legs before it (consistent per command, and an interrupted journey is a real
      one). Whether a journey set out on should be undone whole on a fault, or resumed from its last leg, is a design
      call; the save and replay hold either way | split from MT-24, 24 November
    Status: open (24 Nov)
    How: direction
    When: M22-beta, maturity

  @OR-2051 @P3 @direction
  Scenario: Attention has no shared contract
    Wanted: Attention has no shared contract: journey stopping, the four promoted rows, Atlas witnesses, what changed
      after an act, journal pips and continuation after a talk each decide what matters by their own means | the
      seventh review, 28 November
      (doc/architecture/mission-22/beta/review-2026-11-28-questions.md (archived: docs-prune-2026-12-28))
    Status: open (28 Nov)
    How: an investigation; acceptance: witnessed attention claims (subject, reason, witness, urgency) read by at least
      two of those consumers, each keeping its own simple policy, with no generic scoring
    When: M22-beta, Instruments

  @OR-2057 @P3 @requirement
  Scenario: No type says what kind of data it is
    Wanted: No type says what kind of data it is: compiled modules, projected facts, revisions, screens, charts,
      groundings, narration and resources have no stated owner, lifetime, persistence, reconstruction, invalidation,
      identity or sharing | the seventh review, 28 November
      (doc/architecture/mission-22/beta/review-2026-11-28-questions.md (archived: docs-prune-2026-12-28))
    Status: open (28 Nov)
    How: acceptance: each major type declares the seven, a census lists them, and its classification as durable
      authority, historical evidence, reconstructible artifact, disposable projection or cache
    When: M22-beta, Instruments

  @OR-2285 @P3 @direction
  Scenario: The strings a world keeps
    Wanted: The strings a world keeps: after OR-2282, 230,000 string cells (22 MB) at an s0 start, 139,000 distinct;
      repeats 91,000 (5.3 MB), of which ids (an entity's, relation's, measure's, kind's, act's or rule's name, or
      namespaced a__b) 30,000 (1.1 MB). Interning ids alone is worth about 1 MB; symbol ids are separation's (the
      packages' boundary), not a memory fix | the memory builder, 28 Nov (memory-1128: the lead's s0 measure, 20 → 225
      MB, 2.8 million objects; probes clearing each cache and part in turn)
    Status: open (28 Nov)
    How: a reading for the symbol-table work, not a commission
    When: M22-beta, Instruments

  @OR-2560 @P2 @requirement
  Scenario: The engine still writes scenario Kyr as text outside the deep
    Wanted: The engine still writes scenario Kyr as text outside the deep: 38 files of src write 205 declarations for
      the parser to read back (35 in src/world: career.ts 30, reference-origins.ts 15, origins.ts 14,
      region-undertown.ts 13, scenario-word.ts 12, first-aims.ts 11, region-marvels.ts 10, region-recruits.ts 9; 2 in
      src/campaign; 1 in src/world/community). Each is written by its author as a template (data/generation/…/*.kyrt)
      filled as values (KyrTemplates.group), or declared as values (ModuleSource), every country's Kyr the same text,
      until the census reads none | OR-2155's remainder (29 Nov, lang-9-1129)
    Status: open
    How: held by test/small/kyr-writers, a ratchet that may only fall. 29 Nov, lang-16-1129: the career's 30 moved
      (data/career/career.kyrt, KyrTemplates.written; its modules of seven worlds byte for byte the same), 205 → 175
      in 37 files. 29 Nov, lang-17-1129: the reference country's lives, 15 (data/origins/reference.kyrt;
      ReferenceOrigins.bind in ten countries the same but for six edits of its prose, which the first hour's ratchets
      newly saw and which were edited to pass with their counts held, and the wanderer's latch written `once`), 175 →
      160 in 36 files. 29 Nov, lang-18-1129: the debt's chains (salvage, carry, recover) and the wanderer's way in, 17
      (data/origins/debt/chain.kyrt, data/origins/wanderer/incident.kyrt; what Origins binds for both in fourteen
      worlds, every chain fixed, the same but for nine edits of the prose the first hour's ratchets newly saw, their
      counts held), 160 → 144 in 35 files; origins.ts keeps one line (the inn the prologue and the aim share). 29 Nov,
      lang-19-1129: the undertown's notice and its vault's way down, 13 (data/generation/town/notice.kyrt, vault.kyrt,
      filled as values; 126 towns' undertown the same but for one sentence of the vault's sight split in two to pass
      clause-load at its count; text and values the same module and game on a1, kite, thorn), 144 → 131 in 34 files.
      29 Nov, lang-20-1129: the First Aims, 11 (data/career/first-aims.kyrt; FirstAims.write in 252 cases byte for
      byte the same), 131 → 120 in 33 files. 29 Nov, lang-21-1129: Orsino's wonders and mechanisms, 10
      (data/generation/scenes/marvels.kyrt, filled as values; every wonder and trap and 32 countries' text byte for
      byte the same; text and values the same module and game on a1, kite, s0), 120 → 110 in 32 files. 29 Nov,
      lang-22-1129: why the company came and the traveller at each inn, 9 (data/generation/scenes/travellers.kyrt; 966
      cases byte for byte the same), 110 → 101 in 31 files. 29 Nov, lang-23-1129: a work taken again, 8
      (data/generation/works/renewal.kyrt; 36 countries' text byte for byte the same), 101 → 93 in 30 files. 29 Nov,
      lang-24-1129: the roads' travellers 7, the open country 7, the places off the roads 8 and word of a placed
      scenario 12 (data/generation/scenes/traffic.kyrt, tracts.kyrt, sites.kyrt, word.kyrt; their words still made
      in code and put in as Kyr strings, so no prose is newly in a ratchet's view; 36 countries' text and every file
      seven assembled worlds write byte for byte the same; text and values the same module and game on a1, kite, s0),
      93 → 59 in 26 files. 29 Nov, lang-26-1129: the innkeepers' antique books 5, the Mathematical remainders 5,
      the stair under the old woods 4, what is seen from a height 4 and a country's roads 4
      (data/generation/scenes/antique-books.kyrt, mathematical-traces.kyrt, sights.kyrt; town/woods.kyrt's stair and
      wild/roads.kyrt's places, named, ways and form; their words still made in code; 36 countries' text and every
      file seven assembled worlds write byte for byte the same; each declaration made as a value the field its own Kyr
      parses to; text and values the same module and game on a1, kite, s0), 59 → 37 in 21 files. 29 Nov,
      lang-27-1129: a thing to look at closely 4, whoever goes along with a company 4, a road's edge 2 and a
      community's places 3 (data/generation/scenes/features.kyrt, fellows.kyrt, borders.kyrt, town/community.kyrt;
      the same proofs), 37 → 24 in 18 files. 29 Nov, lang-28-1129: a wild country 2 and how the sky turns (the
      census counts none of the sky's rules, named by a value's property) (data/generation/wild/zones.kyrt,
      scenes/weather.kyrt; the same proofs), 24 → 22 in 17 files. 29 Nov, lang-29-1129: a generated town's own
      places (data/generation/town/settlement.kyrt; the same proofs), 22 → 21 in 17 files. 29 Nov, lang-32-1129: the
      census sharpened, its baseline raised once, 21 → 54 in 25 files: it had missed every name with a property in its
      hole (`Rule ${r.id}_day when`: the community's people, the deep's loosed doors, the country's ties and tolls, the
      sky's turnings), and it now passes over a complaint that names a declaration and a text searched for one
      (`Error(…)`, `includes(…)`), which write none. 29 Nov, lang-32-1129: the sky's states and the road across a
      march (data/generation/scenes/weather.kyrt's sky and state, wild/march.kyrt; each country's weather, 247 states,
      and each road module the same), 54 → 51 in 24 files. 29 Nov, lang-37-1129: those a broken seal lets loose, 4
      (data/generation/deep/mechanisms.kyrt's loosed, spread, loosedseen, loosedsign; every file seven assembled worlds
      write byte for byte the same, nine seals loosed among them; text and values the same module and game on s0, a1),
      51 → 47 in 23 files. Left: community-writer.ts 10, region-writer.ts 7, region-borders.ts 5 (the borders'
      rumour and notice), then twos and ones

      and each road module the same), 54 → 51 in 24 files. 29 Nov, lang-34-1129: the borders' news, 5 (what the
      folk say of a country beyond and of a province, its notice and what is said of it once old, the ways it may go,
      the lands further off: data/generation/scenes/borders.kyrt's heard, way, told, back, notice, source, noticed,
      after, far, farTold; every file seven assembled worlds write and 24 countries with authored lands set beyond and
      further off byte for byte the same, the further lands' discussing one Assert a line; text and values the same
      module and game on s0, a1, kite), with a template's piece that is one whole string read as words
      (TemplateShapes), so that each keeper's topic is one shape filled, 51 → 46 in 23 files. Left:
      community-writer.ts 10, region-writer.ts 7, deep-loosed.ts 4, then twos and ones

      and each road module the same), 54 → 51 in 24 files. 29 Nov, lang-38-1129: a community's people, their round,
      news, kindness and animals 10, the company's ties, approach and arrival and a town's trade 7, and a country of
      the atlas 3 (data/generation/town/community.kyrt, errands.kyrt, settlement.kyrt, scenes/travellers.kyrt,
      borders.kyrt; their words still made in code; every file seven assembled worlds write, and five worlds' for
      six origins, byte for byte the same; each declaration made as a value the field its own Kyr parses to; text
      and values the same module and game on s0, a1, iscoed), 51 → 31 in 21 files. 29 Nov, lang-42-1129: a town's
      faith 2 and what its innkeeper tells of the country round 2 (town/settlement.kyrt's holy, seen, told and asked;
      the same proofs), 31 → 27 in 19 files. 29 Nov, lang-43-1129: a trader's house, its keeper and what they sell, of
      the chandler, the general stores and the country's shops 3 (town/settlement.kyrt's trader, each section declared
      alone; the same proofs), 27 → 24 in 16 files. Left: region-borders.ts 5 (the borders' rumour and notice), deep-loosed.ts
      4, region-weather.ts 2 (already declared as values: the census counts the Kyr written beside them for
      inspection), then the ones
    When: M22-beta, Instruments

  @OR-4006 @P3 @direction
  Scenario: The review's Stage 0 guardrails, together
    Wanted: The review's Stage 0 guardrails, together (Finding L): a dependency-cycle baseline beside the layers' upward
      edges (the ui/presentation cycle: 33 value imports one way, 49 the other); two-campaign interleaving and phase-
      failure harnesses, documenting failures first; startup, frame, save and restore budgets at tiny, scenario and full
      scales
    Status: open (29 Nov)
    Sources: the owner (as cited); re-heard by the asks audit of 29 Nov from the bankrupt batch, where it was MT-29
      (doc/architecture/record.md)
    When: re-heard, 29 Nov

  @OR-7212 @P2 @requirement
  Scenario: The rules a pure leaf: they import nothing above them
    Wanted: The rules a pure leaf: they import nothing above them (the src root, the canon, the campaign), so that the
      147 of the folders' 546 cycle edges that pass through src/rules fall at once | the owner, 2 December: "make rules
      as abstract and pure and towards the top of the dependency tree as possible"
    Status: closed (2 Dec): the cycle edges 546 → 356 (190 gone: every edge through src/rules, and the importers
      re-pointed with the moves), the layers' wrong-way imports 62 → 53, the canon reads by port 35 → 30 (resolution)
      and 59 → 56 (character ontology). Moved down into src/rules: random streams, expressions (its stdlib extensible,
      the fantasy rules adding their names as they load), targeting, the fighter's body, party capabilities, statMod
      (into Fighting), a perk's holding (Perks.holds); SettingPort into src/ports. Five narrow ports declared in rules,
      each a Port (src/rules/port.ts): Identities (an id by its old name), CharacterFacts (peoples, backgrounds,
      skills, Hit Dice, the kind wielded), Repertoire (abilities, conditions, what is played) and Coinage, given by
      src/canon/setting-install through CanonOntology; and Effecting (the resolver the rules call back into, given by
      src/effects as it loads). A rule runs as a fragment on a fixture's ports, no campaign
      (test/small/rules-fragment). Corpus digest 0 differ; replays held
    How: the kernel pieces rules reach up for (effects, expressions, random streams, targeting, the catalog's pure
      parts) moved below rules, the setting's facts given through a port rather than imported (canon.ts,
      canon-runtime.ts); the cycles baseline (doc/architecture/mission-22/cycles-baseline.json) lowered as each falls;
      replays and digests unchanged. Then ui and presentation's 234 the same way
    When: the platform's cycles, filed 2 Dec
    Spec: test/small/cycles.test.ts
    In: the folders' cycles
    Test: let the rules import nothing above them

  @OR-7215 @P2 @requirement
  Scenario: The player layer out of the runtime's cycle, then ui and presentation apart
    Wanted: The player layer (session, ui, presentation, narrative) out of the runtime's cycle, and then ui and
      presentation no longer reaching each other, so that the folders' cycle edges fall from 356 toward 181 | OR-7212's
      remainder, measured 2 Dec (scripts/cycles.ts with edges dropped by hand)
    Spec: test/small/cycles.test.ts
    In: the folders' cycles
    Test: gain no import within a cycle
    Status: closed (7 Dec, register-1207): the folders' cycle edges 28 (scripts/cycles.ts), past the 181 the row
      aimed at, held by the cycles spec's baseline; the player out of the runtime's cycle (356 → 228) and ui and
      presentation apart (the knot, 6176cba6b, 228 → 28) · before: open (2 Dec): step (1) done,
      src/world/drawn-world.ts moved to src/composition (a client by
      scripts/layers.ts), 356 → 228. Step (2) is not a move: the 19 ui modules presentation imports reach 76 ui files
      (7,890 lines, the screen model among them), and those import presentation 32 times (screen-model 13 of them,
      withheld 3, choice-list, ability-rows, itinerary, promotion 2 each). It wants a design: which of the screen
      model's readers are presentation's and which ui's, split where a file does both. (5 Dec) Step (2) done by moves
      (platform-separation.md, "Presentation beneath ui"): presentation imports nothing from ui, 112 → 28
    How: (1) one import ties the player into the runtime's cycle: src/world/drawn-world.ts → src/session/play-session
      (drawn-world is already a client by scripts/layers.ts, imported only by src/cli, web/engine/creation.ts and
      scripts). Moved out of src/world into a client folder (a composition folder beside src/cli), 127 edges fall
      (356 → 229) and session leaves the cycle. (2) What then remains of the player's is ui ↔ presentation (48
      presentation → ui from 25 files, to 19 ui modules, itinerary 7, stakes 7, known-ways 6, scene 4 the most; 35 ui →
      presentation from 14 files, to mechanics-text, spell-schools, visited-places 3 each and 12 others) and narrative
      (7 + 4 + 1 + 1). Breaking presentation → ui (the ui models presentation reads moved down beneath both, or
      presentation's readers moved up into ui) takes 229 → 181; breaking ui → presentation instead takes 229 → 194.
      The rest (181) is the runtime's own: src ↔ canon ↔ world ↔ campaign ↔ paintings, canon behind the Ontology next
    When: the platform's cycles, filed 2 Dec

  @OR-7747 @P3 @requirement
  Scenario: The source root a Kyrie.ts and folders; specs beside their adventures
    Wanted: The src root holds Kyrie.ts and folders only, the kernel boundary visible; tests organised by feature and
      adventure, an adventure's specs with it, pure Kyr specs in kyr-lang | the owner, 2 and 3 December
    Status: open (7 Dec, register-1207)
    How: kyr-lang's pure specs moved (kyrtests-1203); the root and the adventures remain
    When: M23, Instruments

  @OR-7970 @P1 @direction
  Scenario: Generators hand the bundle values, never text
    Spec: test/generated-text.test.ts
    In: what a world's generators hand the bundle
    Test: is values, but a riddle or a situation, in a country with the reference town and in one without
    Wanted: A ratchet counts the generated declarations that travel to the bundle as Kyr text; it only falls and is at
      zero before kyrie-runtime is extracted, and then the shape layer (DeclarationShapes, TemplateShapes), the .ir.json
      files and the transport caches are deleted. Values go through the same binder and conformer as authored source,
      never around them; each family moved is proved semantically equal to its text path, and its writer and cache
      deleted. One reference-country writer first | the owner, 7 December (perf-map-2026-12-07.md's gate;
      asks/2026-12-07-maturity-path.md (archived: docs-decisions-2026-12-28), Slice 6)
    Status: closed (26 Dec, text-1226): a world's start on s0 hands the bundle one declaration as text of 15 005, the
      deep's riddle, and so does each of s4, a1, coast18, kite, iscoed and mere (a riddle, or a missing person's
      situation), begun as a wanderer. Those two are text by design: each keeps where it was written, for its record.
      The count is the experience gate's (`bun run quality --only=text`), 3 738 of 10 915 on 7 December and 4 on 15
      December. The first family, the declaration shapes' end and each family held equal to its text are OR-8067's and
      test/generated-ir's. A stock opening and the debt are not such a start, and are OR-12126. The values' own
      transport (TemplateShapes, the .ir.json files, their caches) goes when the runtime is a package: OR-8593
    Note: 26 Dec, text-1226: s0 had read 17, one module written since as text, somebody who knew the company before
      (OldTies: 14), and the two lines that end the deep's file. The gate's one seed did not see the rest: 67 on a1,
      kite and mere and 27 on iscoed, for the career, the first aims, the teachers' lessons and the map a life begins
      with. All are values now, the dragon's lair and the royal warden with them, which are written as their countries
      are drawn. The campaign's module is the same byte for byte on s0, s4, a1, coast18 and iscoed; the game kept is too
      on s0, s4 and coast18, and on a1 and iscoed differs only in where the career's and the aims' declarations say they
      were written: their generator, where it was a line of a text no one wrote. The start on s0 is no quicker and no
      slower that can be shown: 3 404 ms -> 3 413, medians of fifteen runs a side in turn (start-stages, in two sets, load
      4 to 10), the ranges 2 982 to 4 433 and 3 024 to 4 576, the later one slower in seven pairs of the fifteen
    When: M22-beta, Instruments

  @OR-12126 @P3 @requirement
  Scenario: A life begun in a stock opening, or in debt, hands the bundle values
    Wanted: A start begun so still hands over declarations as Kyr text, beside the riddle: on s0 and with a wanderer, 87
      in the oubliette, 21 in the adit, 17 in the hole and the ravine, 14 in the undercroft; and 4 for the
      debt, in any country. Three writers: the opening's own module, an author's filled with the town's name and handed
      over whole, a scene's values inside its text (StockOpenings.write: 60 in the oubliette, 7 to 9 in the others); its
      rooms in the region's file (StockOpenings.lines: 2 to 17); and the reason told once a life is out of it
      (OpeningAfter: 3 to 10). The debt's are three topics and a rule of its own (data/origins/debt) | split from
      OR-7970, 26 December
    Status: open (26 Dec)
    How: the rooms and the reason are the generators' own lines and go first, by ModuleSource and KyrTemplates.declared
      within ModuleSource.written, as an origin's do. An opening's module is parted as any is (WrittenModule.put). Why
      the debt's four are not filled from their holes is not yet known. Acceptance: test/generated-text begun so too,
      and the module the same as now byte for byte in each of the five openings
    When: M22-beta, Instruments

  @OR-8067 @P2 @requirement
  Scenario: One generated family handed to the bundle as values
    Spec: test/generated-ir.test.ts
    In: a drawn country's declarations made as values
    Test: makes the module and the game the text makes, in two countries
    Wanted: one generated reference-country family, its writer the first, emitted as declaration values rather than
      Kyr text, through the same binder and conformer as authored source; its semantic output compared equal with the
      text path's across seeds; an invalid value refused at its generator's origin, a generated reference carrying that
      origin and never an authored span (OR-1370's remainder); its writer and its parse and cache path deleted; the
      generated-text count (quality `text`) falls; the fresh-process start measured again | split from OR-7970 as the
      language track's gate 6 narrowed to one direct silver constructor (OR-7951; the critical-path review of 8
      December, Gate 6; asks/2026-12-07-maturity-path.md (archived: docs-decisions-2026-12-28), Slice 6)
    Status: closed (15 Dec, lang-1215): a world's start on s0 hands the bundle 4 declarations as text, the deep's
      Riddle and Stage with the two lines of their section, read where they were written by design (a riddle keeps its
      span); 3 738 on 8 December, 297 on 14 December. The declaration shapes, the parse path a generator's text took,
      are deleted. The fresh start measured again below
    Note: 13 Dec, no longer blocked (OR-7968 closed 8 Dec); its first slice, oracle and measure in
      doc/architecture/mission-22/beta/language-unblock-2026-12-13.md (archived: docs-prune-2026-12-28): the writers'
      values already made travel as marked JSON lines with eager twins, and the first family (the region's Initially
      facts) goes into FileSource.declared directly
    Note: first family, 10 Dec (init-1210): a fact a generator asserts (ModuleSource.asserted: region-growth, the
      stretches, the quarters, the rovers) is its own line, its value in so many words (DeclaredLines.fact: who wrote
      it, the relation, its arguments, by tabs), never a JSON line and with no Kyr written beside it; its Kyr is
      written only when asked (DeclaredLines.kyr: the ir.kyr beside a file, a writer's words read, asText), its width
      reckoned without writing it (the files part where the text's would). The family's JSON line path is gone from
      the generators (the scene lowering keeps ModuleSource.initially). A kept country keeps the same line
      (CountryWritings stores lines): the fact line is its serialized form, so it needs no value store of its own.
      The module from values equals the text's, fact for fact and game for game, on kite, s0, a1 and iscoed (the
      generated-ir harness's way); packages/kyr-lang/test/asserted-facts. A warm fresh start's fourth life (s0 after kite, thorn,
      wren, one process; scripts/performance/warm-start.ts, two alternating runs each): JSON.parse 54,788 calls to
      46,126, the files written (RegionWriter.files, whole) 1,066/675 ms to 716/588 ms. Quality's `text` count is
      unchanged (3,741 here, as on main): the facts were values already, and this slice moves their transport, not
      what is text. Left: the observations, passages and template fields, which still travel as JSON lines and are
      read several times each (50,848 line reads on main; RegionWriter's sizing read every line)
    Note: the close-out, slice 1 (15 Dec, lang-1215): the country's head and the towns' facts as values. Its
      Description and its own Place, its terrain and seats (RegionWriter); the reference town's places, doors, size,
      shrine's rest and why (ReferenceSettlement, through ModuleSource.place, door, description, entity); every
      trader's purse and dealings on their one line (SettlementWriter.purse, RegionShops.dealing); each townsperson's
      nature, role and grades (TownNatures) and the shrine-keeper's coin (TownStanding), by ModuleSource.sharing. The
      module from values equals the text path's (ModuleSource.asText), module JSON and canonical game, on s0, kite, a1
      and iscoed. Declarations handed over as text on s0: 297 -> 236 (quality `text`, local baseline lowered); read
      back in the core 75 -> 64 (generated-kyr.world); ReferenceSettlement no longer a writer of Kyr as text. Left:
      the country's own kinds (52, declared first by the catalog), the towns' Persons and their matters' Topics, the
      works' histories and caches, the deep's rolled Items, origin.kyr and arrival.kyr (the prologue, filled as text)
    Note: slice 2 (15 Dec, lang-1215): each town's matter Topic (TownMatters, ModuleSource.topic), the works' caches
      (RegionStock: a Discovery found by searching, and its Item hidden until it), the country's history (RegionWorks:
      its Discoveries, and the Observe near the company that reveals the great work), the deep's caches, chests' gifts
      and bands' carried things (DeepCache, DeepOrder, DeepCarried, ModuleSource.item and discovery). Values equal the
      text path on s0, kite, a1 and iscoed; and slices 1 and 2 together leave each of the four the same campaign module
      and canonical game as main (4834283e6), byte for byte. Text on s0 236 -> 162; read back in the core (world)
      64 -> 61. A multi-line value written as its Kyr is its lines, one each, so that a country's files part where
      they did. The old dark's pin reads the deep's lines as Kyr (ModuleSource.text)
    Note: slice 3 (15 Dec, lang-1215): a country's own kinds as values. A module's own Kind or Species made as a value
      is declared with the text's own kinds, first and in the order their lines were (DeclaredValues.kinds,
      ModuleMade.own; packages/kyr-lang/test/value-kinds), so the templates fill them from their shapes like any
      declaration (TemplateShapes no longer holds them back) and the deep's stones are values too; a country's first
      file still holds them first (ModuleSource.ownKind). A value that stood in its writer's one line with another
      keeps that line's width (pad: a town's matters, each trader's purse) and a purse is never where a file is parted
      (follows), so the files part where they did. Values equal the text path, and each world is main's campaign module
      and canonical game byte for byte, on all nine of s0, kite, a1, iscoed, mere, thorn, wren, kahitude and ember
      (mere and wren had moved under slices 1 and 2 before the pad: those two slices' files parted elsewhere there).
      Text on s0 162 -> 111. Left: origin.kyr (40) and arrival.kyr (11), the towns' Persons (15) and the works'
      denned Persons, the deep's own lines, the borders' notices (Discovery and leadsTo, filled as a template's parts)
    Note: slice 4 (15 Dec, lang-1215): every townsperson and denned beast a Person value (ModuleSource.person, of
      PersonParts: each part's word, of which its field and its Kyr twin are both made); the borders' notices (a
      Discovery with its Sources, its leadsTo a fact), each site's Milestone, the sky a Thing with its states, the
      threads' Measure, the rovers' and meetings' Relations; a template's capability Entity filled from its shape and
      read with the module's own kinds (DeclaredValues.capabilities). Text on s0 111 -> 55; read back (world) 61 -> 50
    Note: slice 5 (15 Dec, lang-1215): the origin's module and the arrival as values. The author's Kyr is filled as
      before, and each run of its declarations is made from the template's shape (KyrTemplates.runs); the prologue and
      the inn's Place are values too, and an opening's after-words are still text. Text on s0 55 -> 4. What is left is
      the deep's Riddle and Stage, with the two lines that share their template section; by design they are read where
      they were written, since a riddle keeps its span. Values equal the text path, and every world is main's module and
      canonical game, on the nine seeds; across the other origins too, but for kin, whose saved definition keeps its
      origin's sites, which now name their generator, not a line and column. Left: the text writer and its parse and
      cache path deleted, and the fresh start measured again
    Note: the close (15 Dec, lang-1215): the declaration shapes deleted (DeclarationShapes, its store key, fresh-start's
      --shapes; test/small/declaration-shapes is test/country-split, a country split equal to its whole parse).
      The start measured on three trees, interleaved, the machine's load 1.3 to 1.5: slice 3 (cd6b8d215), slice 5
      (8a7e6bffa) and the deletion (21a9dde7f). start-stages --runs 3, two rounds, p50 to the first act: 3 760 and
      3 804 ms; 3 886 and 3 768; 3 830 and 3 845 (start 3 220, 3 229 and 3 286; install 940, 882 and 930). warm-start,
      the fourth life (s0 after kite, thorn and wren in one process): 3 013 and 3 061 ms at slice 3; 2 985 to 3 107 at
      slice 5; 3 041 to 3 067 deleted, the country's files written some 720 ms whole in each. So the start is where it
      was, within the machine's noise: what was text is values, and nothing of a generated family is parsed, but a
      start's cost is its generation, install and settling, not the parse of these declarations (start-cost-spike.md).
      The values' own transport (JSON lines, 64 592 parses) is left as it was; the text writer of the differential
      harness (ModuleSource.asText) stays, the scene dialect's oracle as well as this one's
    When: M22-beta, Instruments

  @OR-7972 @P2 @direction
  Scenario: One slice of the screen reads only its campaign, not the setting's globals
    Wanted: One row family (people and portraits, or items) presented from the installed vocabulary, campaign-scoped
      presentation resources, runtime facts and the player contract alone, with ScreenModel's direct Canon, Content
      and BackgroundCatalog reads for it removed; proved by two campaigns of different domains in one process; then
      the boundary enforced by the import lint. Packages follow such slices, not the reverse | the owner, 7 December
      (asks/2026-12-07-maturity-path.md (archived: docs-decisions-2026-12-28), §6)
    Status: open (7 Dec)
    When: M22-beta, Instruments

  @OR-8326 @P2 @requirement
  Scenario: Kyrie.boot is the one composition root, and nothing shared imports it
    Spec: test/small/kyrie-boot.test.ts
    In: Kyrie booted
    Test: gives each part once though booted twice, and a part asked for before says so by name
    Wanted: Kyrie.boot() does the four installs (the setting's parts, the paintings, the carried installation, the parse
      store) once, in order, idempotent, and reads Kyrie.config (the six environment variables, the CLI's common flags);
      bunfig's preload, bin/kyrie, the browser's worker and pages each call it in place of their side-effect imports;
      the import lint holds at zero any import of src/Kyrie.ts from src, packages or web/engine. Acceptance: a spec that
      boots twice and finds each port given once; the lint's count; no process.env read left in shared src | the owner,
      12 December (asks/2026-12-12-kyrie-namespace.md (archived: docs-decisions-2026-12-28);
      doc/design/kyrie-front-door-2026-12-12.md (archived: docs-prune-2026-12-28))
    Status: closed (9 Dec, boot-1209): src/Kyrie.ts boots once and in order (the configuration read, SettingInstall,
      PresentationInstall, the installation carried, the parse store), a second boot returning the Kyrie booted
      (Kyrie.parts). The Node roots boot through src/boot/node-boot.ts (an AsyncLocalStorage, ParseStore.open);
      bunfig's preload is src/boot/preload.ts alone, also bin/kyrie's first import; the worker boots by
      web/engine/worker-boot.ts and the pages by web/page-boot.ts, with no store and no carrier, each the root's first
      import (an IIFE bundle has no top-level await, and nothing Node-only may enter it). The four side-effect
      installs are explicit (setting-install, presentation-install) or gone (installed-carried, parse-store-install).
      Kyrie.config (src/ports/config.ts, read at boot) stands for NODE_ENV, KYRIE_DEBUG, KYRIE_PARSE_STORE,
      JOURNEY_TRACE, JOURNEY_STRICT, KYRIE_CHECK_GATES and GITHUB_SHA: no process.env read left in shared src (the
      terminal's own colour and slot variables stay the terminal's). The boot spec holds the imports at zero but the
      roots' boots, and the layer lint places Kyrie and src/boot above the setting. presentCreature and
      test/Kyrie.test.ts retired. The page boots (frame-browser at 820 by 1180) green locally
    When: M22-beta, Instruments

  @OR-8327 @P2 @requirement
  Scenario: The front door: a life begun, offered, acted and followed through Kyrie
    Wanted: Kyrie.begin({ world, as, opening, ahead }) chooses among PlayTool.start, SetOut.begin and RunnerCreation,
      and the life it returns offers rows, acts, follows the gold and says its turn; the CLI's play, the runner, the
      teleplay and the bots go through it, other commands through Kyrie.cli(args). Acceptance: the teleplay and
      bin/kyrie play reach a life only by Kyrie.begin; presentCreature retired with its spec | the owner, 12 December
      (asks/2026-12-12-kyrie-namespace.md (archived: docs-decisions-2026-12-28); doc/design/kyrie-front-door-2026-12-12.md (archived: docs-prune-2026-12-28))
    Status: open (12 Dec)
    When: M22-beta, Instruments

  @OR-8328 @P3 @requirement
  Scenario: Services resolved by Kyrie and hot-swapped in a scope
    Wanted: Static members of Kyrie resolving to memoized services over the ports (the setting, the paintings, the
      store), and Kyrie.with(overrides, fn) swapping some for one call, carried through awaits; a service added only
      when a second implementation exists. Acceptance: Tethys's setting and Westernesse's in one process by Kyrie.with,
      each life reading its own | the owner, 12 December (asks/2026-12-12-kyrie-namespace.md (archived: docs-decisions-2026-12-28);
      doc/design/kyrie-front-door-2026-12-12.md (archived: docs-prune-2026-12-28))
    Status: open (12 Dec)
    When: M23, Instruments

  @OR-9514 @P2 @direction
  Scenario: The catalogue of authorable types: what an author can make
    Wanted: For each authorable kind (spell, ability, feat, perk, creature, ancestry, profession, material, plant, item, institution, environment, encounter, situation, mechanism, wonder), its declaration form, properties, references, compositional dimensions, effects, examples, validation and limits, derived from the language and the installed definitions, never a second account kept by hand; one canonical semantic representation of each kind for the setting, generation, the rules, tools and presentation. Acceptance: the catalogue generated, and a person adds a plant, a spell, a monster family or a perk without reading TypeScript | the owner, 21 December (asks/2026-12-16-expressivity-authorability.md)
    Status: open (21 Dec)
    Note: 23 December, the owner (asks/2026-12-17-design-threads.md), Gamma's creative purpose: "Develop the uniform
      catalogue of authorable types. Saturate the surviving stories and world with spells, monsters, items, feats,
      perks, abilities, checks, meaningful rewards and structured variations in situations. The objective is not more
      words. It is more possibilities for action, more distinct forms of life, greater variation between playthroughs,
      and a higher density of interesting consequences within the existing world"; its integration read by five levels
      (OR-9690)
    When: M22-gamma, Instruments

  @OR-9515 @P2 @direction
  Scenario: Deem's compositional generation, sampled directly
    Wanted: Templates describe the construction of a kind of thing and tables its choices and variations: a creature's lineage, maturity, environment and adaptations as dimensions, not an enumerated creature each; characters, items, settlements, institutions and situations from reusable dimensions; templates kept readable; module-local tables, explicit dependencies, stable identities and provenance. Acceptance: a specimen of a kind generated, constrained, compared and validated, its provenance inspected, without a campaign | the owner, 21 December (asks/2026-12-16-expressivity-authorability.md)
    Status: open (21 Dec)
    When: M22-gamma, Instruments

  @OR-9516 @P1 @direction
  Scenario: The creative dividend measured
    Wanted: The marginal cost of authoring a spell, a build, a conversation, an institution, an opening or a scenario: the native code it changes, the bespoke control machinery it needs, how fast it is verified and revised, read for each change of creative material and reported beside the performance measures. Acceptance: an instrument (scripts/health or planning-instruments) that reads, for the commits that add or change creative material, the share of them that touch no native code, trending, never a gate | the owner, 21 December (asks/2026-12-16-expressivity-authorability.md)
    Spec: test/small/creative-dividend.test.ts
    In: the creative dividend (OR-9516)
    Test: trends the share data alone by week, from its Monday
    Status: closed (21 Dec, guard-1221): `bun scripts/planning-instruments.ts dividend [--weeks=N]`
      (scripts/health/dividend.ts): of the commits on main changing data/ (not a README or NOTES), the share touching
      no file of src/, packages/*/src/ or web/, by week and by kind of material (scene, spell, creature, item,
      situation, generation, rules, adventure, catalog, world). Its first reading, the four weeks to 16 December by
      the clock: 388 creative commits 22% data alone, 176 20%, 126 49%, 65 54% (755, 29%); rules 13%, catalog 9%,
      generation 19%, adventure 43%, scene 41%. The marginal cost's other parts (bespoke control machinery, time to
      verify and revise) are not read
    When: M22-beta, Instruments

  @OR-9517 @P2 @direction
  Scenario: Deem expressions and Kyr effects explainable in context
    Wanted: Partially evaluable in context, so that descriptions, tooltips, dice explanations, forecasts, balance tests and authoring diagnostics read one mechanical semantics, never a second copy of it. Acceptance: one spell's and one check's explanation drawn from their evaluated expressions on the page and in a balance test | the owner, 21 December (asks/2026-12-16-expressivity-authorability.md)
    Status: open (21 Dec)
    When: M22-gamma, Instruments

  @OR-9510 @P1 @direction
  Scenario: The testing monolith broken apart: tests at their layer, full-world tests few and journey-shaped
    Wanted: Tests isolated, lowered and cheapened to the layer they prove, never vacuous; full-world specs pruned back to a few journey walks; kyrie-runtime and kyrie-player each a test target importing nothing above its layer; an adventure's specs colocated in its folder. Measured 21 December: 2,416 timed spec files, 668 minutes; the 739 over ten seconds carry 626 of them; the hundred slowest 297; 700 start a whole world. Acceptance: the world-starters ratchet and the suite's kept minutes each halved, every moved spec proving what it proved before | the owner, 21 December (asks/2026-12-16-gamma-prep.md, the second message)
    Status: open (21 Dec)
    When: M22-beta, Instruments

  @OR-9509 @P1 @direction
  Scenario: A preparatory pass for gamma: the housecleaning done in beta
    Wanted: In order: main's nightly green (its reds' own rows); the inner loop fast (OR-9508); the testing monolith broken apart (OR-9510); data/ as setting and scenario (OR-8329); the corpus pruned and decomposed to its budget within each story, every adventure kept installed (OR-9211); the authoring surface restored, a story written in the scene script alone; then the headroom that performance buys, spent on visual processing, motion and deeper players and themes. Acceptance: each named row closed on its own proof | the owner, 21 December (asks/2026-12-16-gamma-prep.md)
    Status: open (21 Dec)
    When: M22-beta, Instruments

  @OR-8329 @P1 @requirement
  Scenario: data/ in three parts an author can latch onto: kernel, settings, scenarios
    Wanted: The owner, 21 December: `setting` (global campaign details) and `scenario` (specific stories and
      adventures). The move of doc/architecture/mission-22/beta/data-layout.md: a path alias in BundleSource.resolve
      first, a re-exporting module a folder for src's 339 static imports, then folder by folder, each a gated commit
      with the census (scripts/census/data-paths.ts) rerun; today's scenarios/ placement records dissolved beside their
      stories. Acceptance: data/'s top level is kernel, settings, scenarios and campaigns; the alias table empty and
      removed | the owner, 12 December (asks/2026-12-12-kyrie-namespace.md (archived: docs-decisions-2026-12-28);
      doc/design/kyrie-front-door-2026-12-12.md (archived: docs-prune-2026-12-28))
    Status: open (12 Dec)
    When: M22-beta, Instruments

  @OR-8331 @P3 @requirement
  Scenario: src's root is Kyrie.ts and folders
    Wanted: Each of the 47 files at src's root moved to the folder of the layer the import lint places it in, after the
      packages' order (platform-separation.md) so no file moves twice. Acceptance: src's root holds Kyrie.ts and folders
      alone; the lint's baseline does not rise | the owner, 12 December (asks/2026-12-12-kyrie-namespace.md (archived: docs-decisions-2026-12-28);
      doc/design/kyrie-front-door-2026-12-12.md (archived: docs-prune-2026-12-28))
    Status: open (12 Dec)
    When: M23, Instruments

  @OR-8360 @P2 @requirement
  Scenario: No generated Kyr in the parser or the runtime's core
    Wanted: The core never writes Kyr as text to read it back: a script's lowering (SceneLowering, its difficulties and rules written as `Entity …`/`Rule …` strings), a template's expansion and the world assembler's modules made as Kyr source become structured declarations handed to the compiler, so the parser reads only what an author wrote; generated Kyr, where any is kept, lives outside the core as an author's tool. Measured first: every place in packages/kyr-lang/src and the runtime that builds Kyr text, counted by a census that only falls. Acceptance: the census at zero in the parser and the runtime's core; the scene dialect and the assembler compiling with no Kyr text between them and the compiler | the owner, 12 December (asks/2026-12-12-voice-and-generativity.md (archived: docs-decisions-2026-12-28): "less generated code, certainly none in the parser/runtime core"; corrected the same evening: "I really meant no generated Kyr, not generated Ohm")
    Note: measured (9 Dec, scene-traps-1209): scripts/census/generated-kyr.ts finds 197 sites in the core (kyr-lang 120,
      world 76, campaign 1, session 0) and 89 lines filling a .kyrt template; 161 of the sites are read back (less
      ModuleWriter's printer, 34, and ModuleSource's twins, 2). The scene lowering is 79 of them. First cut: its head
      declarations (difficulties, eased rules, counters, claims, glossary flags and queries, the open and done flags:
      9 sites) handed as ModuleSource Declared values
      (doc/architecture/mission-22/beta/generated-kyr-census.md (archived: docs-prune-2026-12-28))
    Note: the pages' first (10 Dec, pagevalues-1210, OR-8390): a talk's beat and a predicament's once handed as values;
      read back 152 -> 150 (kyr-lang 73), its ratchet lowered. The rest of the pages wait on values with their spans,
      so that an error in an author's words is still said at the script's file:line:col (generated-kyr-census.md)
    Status: open (12 Dec)
    When: M23, Instruments

  @OR-8390 @P2 @requirement
  Scenario: The scene lowering's page declarations handed to the compiler as values, an error still at the script's column
    Wanted: The pages' declarations (Actions, Topics, Observes, Events, Rules, Persons, Things: 42 sites by the census)
      handed as values as the head's are, each value's sites naming the script's line and column so that an error in an
      author's words is still said there (test/small/scene-diagnostics) | the coordinator's round 10, 10 December
    How: values read with their spans (a condition, an act's changes, offset where the author's words begin), then the
      Observes, the Events and Rules, the Topics, the Actions (Mercy's phrases giving changes as values), the Persons and
      Things. Begun (10 Dec, pagevalues-1210): a talk's beat and a predicament's once, which hold no author's words
      (test/small/scene-values; read back 152 -> 150)
    Status: open (10 Dec)
    When: M22-beta, Instruments

  @OR-8391 @P2 @requirement
  Scenario: A value's fault is placed at the script's line and column, the Observes handed over as values
    Spec: test/small/scene-diagnostics.test.ts
    In: a scene script's diagnostics
    Test: says a name the compiler does not know at the script line that wrote it, in a guard or an act
    Sources: OR-8390's first step (the coordinator's round 11, 10 December)
    Status: closed (10 Dec, spans-1210): a lowering that holds values is kept with its twin (each value's line its Kyr
      again: DeclaredLines.text), and a fault is placed by the twin read again with every call's span, only on the
      fault's path (SceneMap.placing); so a value needs no spans of its own. The pages' Observes are handed over as
      values (SceneValues.observe; one with a slot the world fills, {held_lying}, stays its Kyr), a fault in one's
      condition said at street-debts.scene:37:7 (and refused unplaced without the twin). The module fact for fact as
      its Kyr's (test/small/scene-values); read back 150 -> 149. Events and Rules wait: what they do is Mercy's phrases
      written as Kyr statements, which are given as values only once SceneActs gives changes as values
    When: M22-beta, Instruments

  @OR-8392 @P2 @requirement
  Scenario: Mercy's phrases give an act's changes as values, and a page's beats are Events and Rules of values
    Spec: test/small/phrase-values.test.ts
    In: a phrase's changes, as values
    Test: are, for every phrase filled, the changes its statements written out make
    Sources: OR-8390's enabler (the coordinator's round 12, 10 December)
    Status: closed (10 Dec, actvalues-1210): each phrase's body read once with a mark for each hole and each mark then
      replaced by what fills it (MercyPhrases.changes): for every phrase of data/rules/scene.mercy, filled two ways, the
      very changes its statements written out make. SceneActs gives a page's acts as changes where all are a phrase's or
      a glossary phrase made so (Kyr an author wrote in place stays text, by design), and a page's beats are handed over
      as Events and Rules of values (SceneValues.beat): the module fact for fact as its Kyr's (test/small/scene-values),
      a fault in a beat's act said at the beat's line as its Kyr's was (scene-diagnostics: cellar.scene:18:1). Read back
      149 -> 147, its ratchet lowered. The phrase's wrapper for its check and its shape is one (MercyPhrases.used)
    When: M22-beta, Instruments

  @OR-8393 @P2 @requirement
  Scenario: A talk's rows handed to the compiler as Topics of values
    Spec: test/small/scene-diagnostics.test.ts
    In: a scene script's diagnostics
    Test: says a fault in a talk row's act at the row's line, the row a value
    Sources: OR-8390's order (the coordinator's round 13, 10 December)
    Status: closed (10 Dec, topics-1210): a talk page's rows (`>` choices) and a script's own turns (PROTAGONIST lines)
      are Topics of values (SceneValues.topic: the parser's own field, put where its speaker can be talked to by
      TemplatedPredicates.topic as a generator's topic is, its latch declared where it is put once), what discussing it
      does its moves, its acts' changes and its pages opened (ScenePages.changed). A row that puts a check (Resolve)
      or does what is not all values stays its Kyr. A value standing for several lines is padded with as many empty ones
      (DeclaredLines.padded), so every line after it keeps its number. The module fact for fact as its Kyr's
      (test/small/scene-values); a fault in a row's act said at the row's line (cellar.scene:16:1). Read back 147 -> 140,
      its ratchet lowered. The Actions wait: their check, time, cost, press and once are the dialect's own parts
    When: M22-beta, Instruments

  @OR-8394 @P2 @requirement
  Scenario: A page's choices handed to the compiler as Actions of values, each placed at its script's line
    Spec: test/small/scene-values.test.ts
    In: the scene lowering's head, as values
    Test: writes no Kyr for its head, and the module is the same fact for fact as its Kyr would make it
    Sources: OR-8390's order (the coordinator's round 14, 10 December)
    Status: closed (10 Dec, actions-1210): a page's choices (SceneOptions' `*` rows) are Actions of values
      (SceneValues.action: the parser's own Action, its parts assigned in the order its Kyr writes them, as
      ModuleParser.Action assigns them: its speaker, its cost's words, its press, its condition, its minutes, its check,
      what it does on success and on failure, read by Guards as the parser reads them, its words, once), what it does
      its counter spent, its acts' changes and its pages opened. A choice whose parts the dialect's phrases give, or a
      time in hours, stays its Kyr. A scene's value is now placed as its line parsed is, by its script's line and column
      (ModuleMade, DeclaredLines keeping a value's line as wide as its indent), so an act's identity keeps the line its
      author wrote; only its calls' and types' spans are its twin's. The module and its sites fact for fact as its Kyr's
      (test/small/scene-values, a choice with every part); a fault in a choice's condition said at its line
      (scene-diagnostics: cellar.scene:17:1). Read back 140 -> 132, its ratchet lowered. A SITUATION's `>` choices
      remain its Kyr: they are the next
    When: M22-beta, Instruments

  @OR-8395 @P2 @requirement
  Scenario: A predicament's choices and the sets' places and things handed to the compiler as values, the rest counted
    Spec: test/scene-values-census.test.ts
    In: the scene declarations written as Kyr, of the kinds handed over as values
    Test: are no more than the count kept, and the count kept is no more than they are
    Sources: OR-8390's order (the coordinator's round 15, 10 December)
    Status: closed (10 Dec, situations-1210): a SITUATION's `>` choices are Actions of values (SceneValues.action, at
      their site, a check or a call a phrase resolves and minutes or hours as the parser's own fields), the sets' places
      and the things that only have states are values (SceneValues.place, .thing). The module fact for fact as its Kyr's
      (test/small/scene-values: a predicament with someone, a check, an OTHERWISE, a LATER., a place, a thing).
      Counted over the corpus (scripts/census/scene-values.ts, 49 folders, an author's fenced Kyr apart): Actions 77 as
      values and 231 as Kyr (203 of those do what is not all values: Kyr in place, a cut, a guarded change), Topics 1437
      and 447, Observes 2542 and 1, Events 32 and 0, Rules 2 and 2554 (an EVENT page's and a talk's opening, not yet
      handed over), Places 4 and 0, Things 0 and 317 (a THING page's own Kyr, or a thing that changes): 3550 written as
      Kyr of those kinds, held by a ratchet that only falls (scene-values.fallbacks). Read back 132 -> 123. The cast's
      Persons are not yet values: their parts read the vocabulary (pronouns, manners as entities), the next step
    When: M22-beta, Instruments

  @OR-8396 @P2 @requirement
  Scenario: The rules an EVENT page and a talk's opening tell by, handed to the compiler as values
    Spec: test/small/scene-values.test.ts
    In: the scene lowering's head, as values
    Test: writes no Kyr for its head, and the module is the same fact for fact as its Kyr would make it
    Sources: OR-8390's order (the coordinator's round 16, 10 December)
    Status: closed (10 Dec, rules-1210): an EVENT page's rule and a talk's opening rule are the parser's own Rule
      (SceneValues.told: heard at its place or within its region, once, what it says, what it does), where all it does
      is values; the module fact for fact as its Kyr's (test/small/scene-values: an EVENT page heard where it holds,
      once; a talk's opening). Over the corpus, Rules 2 -> 864 as values; 1692 remain Kyr, each one that does with an
      author's Kyr in place (`(Assert …)`, `(Retract …)`, `(Increase …)`, `(Set …)`, `(If …)`: some 3700 such acts in
      the raised adventures' scripts), which the dialect keeps as text by design. The count of what is written as Kyr
      3550 -> 2688; read back 123 -> 121
    When: M22-beta, Instruments

  @OR-8397 @P2 @requirement
  Scenario: An author's Kyr written in place as an act, read where it stands into the parser's own changes
    Spec: test/small/scene-values.test.ts
    In: the scene lowering's head, as values
    Test: reads an author's Kyr in place as the statement grammar does, in a choice, a talk and an event
    Sources: OR-8360; the coordinator's round 17 (10 December)
    Status: closed (10 Dec, inplace-1210): an act's Kyr in place is matched by the Kyr statement grammar as written
      (StatementsInPlace.read: a Consequence, else a Change) into the parser's own changes, no statement assembled as
      text; what the grammar refuses, and Resolve and Time, stay Kyr and are counted. Over the corpus: Actions 77 ->
      189 as values (119 Kyr), Topics 1437 -> 1884 (0 Kyr), Rules 864 -> 2555 (1 Kyr). Written as Kyr 2688 -> 438
      (scene-values.fallbacks); read back 121 unchanged
    When: M22-beta, Instruments

  @OR-8398 @P2 @defect
  Scenario: A lowered script's fault is placed at its line on a start whose compiled modules were kept
    Spec: test/small/scene-diagnostics.test.ts
    In: a scene script's diagnostics
    Test: says a name the compiler does not know at the script line that wrote it, in a guard or an act
    Sources: found in inplace-1210 (10 December): the spec alone, on a warm parse store, said `Unknown function or
      arity: knowz(party, ledger)` with no place, on base 4e4201423 as well; the whole file passed, a test before it
      having read a script within its vocabulary
    Status: closed (10 Dec, inplace-1210): a module's own files compiled before (CompiledModules) are told to SceneMap
      within the vocabulary they would have been read in, so the twin is read again to place the fault; the spec
      alone passes cold and warm
    When: M22-beta, Instruments

  @OR-8399 @P2 @requirement
  Scenario: A choice's watches said bare handed over as the parser's own time, and a talk or event's part refused
    Spec: test/small/scene-values.test.ts
    In: the scene lowering's head, as values
    Test: reads an author's Kyr in place as the statement grammar does, in a choice, a talk and an event
    Sources: OR-8360; the coordinator's round 18 (10 December)
    Status: closed (10 Dec, things-1210): the 119 Actions still Kyr sorted by cause: all 119 a part `Time N.` (watches
      said bare: Time 1 44, Time 0 22, Time 2 21, Time 6 13, Time 36 9, Time 12 4, the rest 6), none from several
      statements in an act, the grammar refusing one, or a Resolve; each now the parser's own time (SceneValues.part,
      as StatementParser.Time reads it), and an author's own `(Time 2.)` or `(Resolve …)` no change but its line's
      part. Actions 189 -> 308 as values, 0 as Kyr
    When: M22-beta, Instruments

  @OR-8410 @P2 @requirement
  Scenario: A thing handed over as the parser's own, its states and its own lines read where they stand
    Spec: test/small/scene-values.test.ts
    In: the scene lowering's head, as values
    Test: hands a thing over as the parser's own, its states and its own lines read where they stand
    Sources: OR-8360; the coordinator's round 18 (10 December)
    Status: closed (10 Dec, things-1210): a THING page's head read as the grammar reads a ThingSite (at, on a way
      from an end, in, nowhere), its kind and what it is hidden until; each state from its name, flags and words;
      each of its own lines (Change, Tries, Hurts, Guards, Wonder, Marvel) read where it stands as a ThingPart
      (StatementsInPlace.as), none assembled as text; a set's thing that changes (`* … [taut to cut; when …;
      refused: …]`) made as the parser makes a ChangePart. Joined by ObjectParser.thingPart, as the parser joins
      them. Things 0 -> 317 as values; written as Kyr 438 -> 2 (scene-values.fallbacks). A fault in a thing's own
      line is said at that line (test/small/scene-diagnostics, OR-8404)
    When: M22-beta, Instruments

  @OR-8402 @P2 @defect
  Scenario: Time spent or a check put in an event is refused at its line, never dropped
    Spec: test/small/scene-diagnostics.test.ts
    In: a scene script's diagnostics
    Test: refuses time spent in an event, which it had dropped unsaid
    Sources: found in things-1210 (10 December): `(Time 3.)` in a talk's answer and `(Time 4.)` in an EVENT page
      lowered to nothing, in the Kyr and the values alike (an act that lies); none in the corpus
    Status: closed (10 Dec, things-1210): a talk's choice takes a check and no time; a talk's opening, its turns, an
      EVENT page and a beat a page plays itself take neither; each says so at the act's own line (ScenePages.unspent). Since 27 December a talk's choice that takes time is an
      act with them (OR-12777), and no longer refused
    When: M22-beta, Instruments

  @OR-8403 @P2 @requirement
  Scenario: A line's conditions read once each, so that values cost a cold lowering no more than its Kyr did
    Spec: test/scene-values-corpus-1.test.ts
    In: the corpus lowered with its values and as their Kyr, part 1 of 4
    Test: parses to the same module, fact for fact, and declares the same, in every script the canon reads
    Sources: the coordinator's round 18 (10 December): inplace-1210 failed test/adventure-library twice on CI
      (48534513158: 32.2 s and 30.9 s against its 30 s limit)
    Status: closed (10 Dec, things-1210): measured, the in-place reading is 3842 grammar matches and 0.26 s, one
      match each already (no act failed its first rule); the rest of the cost was the values themselves: 2341 more
      conditions read whole (0.16 ms each), each made of conditions the head had read already to check them
      (SceneHeads.checked: 1.05 s). Each condition is now read once by the grammar and kept (SceneConditions.piece,
      a registered cache), the check included, and a line's joined conditions made of what each was read as, as the
      parser reads their words (SceneConditions.read; the joined words read whole wherever they could read
      otherwise); `true` read without a match; an act's statement matched by one rule. The spec, a fresh parse store
      each run: base 4e4201423 10.0-10.2 s (six runs), inplace-1210 10.9-11.1 s (four), this branch 9.9-10.4 s (two). On CI
      the spec is bimodal whatever the branch (suite --parallel: 15.5 and 16.2 s on actions-1210 and rules-1210, 27.3
      to 29.6 s on led-1213, situations-1210, actions-1210), so inplace-1210's 30.9 s was its slow mode with 8% on
      it, not a doubling
    When: M22-beta, Instruments

  @OR-8404 @P2 @defect
  Scenario: A fault in a thing's change is said at the line that wrote it
    Spec: test/small/scene-diagnostics.test.ts
    In: a scene script's diagnostics
    Test: says a fault in a thing's own line at that line, the thing a value
    Sources: found in things-1210 (10 December): `Unknown function or arity: cold(cellar)` in a THING page's Change
      said with no place, as values and as Kyr alike: SceneMap placed a fault only by a lowering that declares an
      act or a rule of the module's
    Status: closed (10 Dec, things-1210): a lowering is known as the module's by its things too (SceneMap.owned)
    When: M22-beta, Instruments

  @OR-8405 @P2 @defect
  Scenario: A condition that says `or` is bracketed where a line joins it to others
    Spec: test/scene-values-corpus-1.test.ts
    In: the corpus lowered with its values and as their Kyr, part 1 of 4
    Test: parses to the same module, fact for fact, and declares the same, in every script the canon reads
    Sources: found in things-1210 (10 December): what-tessary-owes/history.scene:38, `[if you are at tideline_steps]
      [when at(tally, tideline_steps) or travelsWith(tally, actor)]`, joined bare, read `at(tally, …) or
      (travelsWith(tally, actor) and at(party, tideline_steps))`: asked anywhere while the Valuer stood at the Steps
    Status: closed (10 Dec, things-1210): a condition with an `or` outside brackets is bracketed where a line joins
      it (SceneConditions.join); of the corpus's 33 such conditions, that row's alone was joined to another
    When: M22-beta, Instruments

  @OR-8406 @P1 @defect
  Scenario: A phrase's Give handed over as values makes what its Kyr makes
    Spec: test/scene-values-corpus-1.test.ts
    In: the corpus lowered with its values and as their Kyr, part 1 of 4
    Test: parses to the same module, fact for fact, and declares the same, in every script the canon reads
    Sources: found in things-1210 (10 December) by the corpus oracle: on main (4e4201423) 55 of the corpus's modules
      differed between their values and their Kyr, 121 rows in all, each a talk's or a rule's `(give …)` that its
      Kyr hands over (Assert handed) and its values counted in gifts (Increase gifts by 1): a phrase's body is read
      once with marks for its holes (MercyPhrases.shape), and a Give's figure mark was more than one
    Status: closed (10 Dec, things-1210): a Give whose thing or count is a hole is made again from what fills them
      (StatementParser.given, which StatementParser.Give now calls: one thing handed, several counted, gold or rations
      so much more). The corpus parses the same both ways but for what the canon's vocabulary alone does not read
    When: M22-beta, Instruments

  @OR-8407 @P2 @defect
  Scenario: Lowerings that part to the same blank lines are each placed by their own script
    Spec: test/scene-values-corpus-1.test.ts
    In: the corpus lowered with its values and as their Kyr, part 1 of 4
    Test: parses to the same module, fact for fact, and declares the same, in every script the canon reads
    Sources: found in things-1210 (10 December): tallow/long-raven-song.scene's bound act said written in
      long-pool.scene: two scripts all of values part to the same text, and SceneMap kept the first one's alias
    Status: closed (10 Dec, things-1210): the parted text is aliased again to the lowering being read (SceneMap.alias)
    When: M22-beta, Instruments

  @OR-8408 @P3 @requirement
  Scenario: An act a value names is said at its own column, as its Kyr says it
    Spec: test/scene-values-corpus-1.test.ts
    In: the corpus lowered with its values and as their Kyr, part 1 of 4
    Test: parses to the same module, fact for fact, and declares the same, in every script the canon reads
    Sources: found in things-1210 (10 December) by the corpus oracle: a bound act named in a value's line was said at
      that line's first column (hollins/bedroom.scene:53:1), where its Kyr says its own (53:29)
    Status: closed (10 Dec, places-1210): an act a value names, which has no span of its own but its declaration's, is
      placed by its own words on the script's rows (SceneMap.at's named: the call, where the rows call it, else the
      name), so its authored place is the author's line and column, as its Kyr's is; the corpus oracle compares the
      authored places whole now, line and column, the column of a parse's own span apart (a value's line has none of
      its own): 452 modules the same, none differing (4 had, all at the first column)
    When: M22-beta, Instruments

  @OR-8411 @P2 @requirement
  Scenario: A folder's declarations read without lowering its pages' play
    Spec: test/adventure-library.test.ts
    In: a world of every adventure
    Test: knows each country by an entity no other adventure declares
    Sources: the coordinator's round 19 (10 December): the spec sat at about 28 s of its 30 s on a busy shard
    Status: closed (10 Dec, persons-1210): SceneLowering.declarations reads a script as far as what it declares
      (SceneDeclarations: its front matter, lead, sections, PERSON and THING pages whole, of every other page its head
      and fenced Kyr, each other line left blank where it was) and lowers no page's play; SceneTexts.declared reads a
      folder so. The spec, cold on a fresh parse store: 10.3 s to 3.1 s (the file whole 17.2 s: its other two tests
      assemble a world). What it declares is the full lowering's but the difficulties its pages' checks declare
      (dc_…), no country's marker; held corpus-wide by test/scene-values-corpus-1 to -4
    When: M22-beta, Instruments

  @OR-8412 @P2 @requirement
  Scenario: The corpus oracle spread over four spec files
    Spec: test/scene-values-corpus-4.test.ts
    In: the corpus lowered with its values and as their Kyr, part 4 of 4
    Test: parses to the same module, fact for fact, and declares the same, in every script the canon reads
    Sources: the coordinator's round 19 (10 December): test/scene-values-corpus took 60.6 s on CI (48548006087)
    Status: closed (10 Dec, persons-1210): a quarter of the corpus's folders a file, in order (SceneValuesCensus.
      differences(part, of)), each comparing fact for fact and what it declares; nothing it compares is weakened
    When: M22-beta, Instruments

  @OR-8413 @P2 @requirement
  Scenario: The cast's Persons, a PERSON page's and a persona's handed over as the parser's own
    Spec: test/small/scene-values.test.ts
    In: the scene lowering's head, as values
    Test: hands the cast, a PERSON page and a persona over as the parser's own Persons
    Sources: OR-8360; the coordinator's round 19 (10 December)
    Status: closed (10 Dec, persons-1210): each part of a Person made once (PersonFields), by the parser's actions and
      by the cast's words, a persona's keys and a PERSON page's sections alike; an author's own lines read where they
      stand as PersonParts, several to a line; the Person folded as the parser folds one (PersonParser.made); what the
      vocabulary holds of it (pronouns, manners, stock) read where it is declared, as for a parse. Persons 0 -> 810
      as values, 0 as Kyr; read back 121 -> 119; the corpus oracle at 0 differences
      (doc/architecture/mission-22/beta/generated-kyr-census.md (archived: docs-prune-2026-12-28), "Persons as values:
      the design")
    When: M22-beta, Instruments

  @OR-8583 @P3 @direction
  Scenario: A narrow kyr-interpreter in packages, once the cycles are at zero
    Wanted: "Maybe we could think about lifting a narrow `kyr-interpreter` if not the full `kyr-runtime` into packages?
      But we should probaly wait until cycles-zero." The bounded core first (the world's facts and measures, guarded
      acts, rules closed over, the receipts), the runtime's campaign and session left where they are; after the 28
      cyclic edges are at zero (ratchets.json cycles.*) and the semantic spine has settled (OR-8131) | the owner, 14
      December (asks/2026-12-14-perf-kyr-platform.md (archived: docs-decisions-2026-12-28))
    Status: open (14 Dec). Re-scoped the same day (the lead's research,
      doc/architecture/mission-22/beta/language-path-2026-12-14.md (archived: docs-prune-2026-12-28)): only 3 of the 28
      cyclic edges
      are under the runtime's core; what blocks it is the core reading its setting (30 runtime->setting edges, 21 of
      them to src/canon/canon). Its gate is the core's closure free of the setting (OR-8590, OR-8593), and it is
      OR-8593's last step; the reference and the runtime's core converge, measured by the oracle's worlds outside.
    When: M23, Instruments

  @OR-8590 @P2 @requirement
  Scenario: The catalog a port the setting gives, as the reckoning and the sky are
    Wanted: CatalogPort beside SettingPort, given by the setting at Kyrie.boot: what the runtime asks of Canon (resolve
      7, creature 6, ancestries 5, isSpecies 4, backgrounds 3, temperament, materials, isAncestry, coins). The runtime
      imports no src/canon; up to 21 of the layer lint's 30 runtime->setting edges retired, and the canon (with its
      edge to the paintings) out of the core's closure (189 -> 173 files). Held by the layer baseline falling | the
      lead, 14 December (doc/architecture/mission-22/beta/language-path-2026-12-14.md (archived: docs-prune-2026-12-28))
    Spec: test/small/layers.test.ts
    In: the layers
    Test: gain no import that goes the wrong way
    Status: closed (15 Dec, the lead on the helper's word): neither the runtime nor the player imports a setting file (ratchets.json's layers.* edges all 0, canon-ports.* all 0), the campaign's value closure 207 files, none of the canon or data; held by test/small/layers and the ports' specs. Before: open (14 Dec). 15 December (bestiary-1215): the bestiary a port on the installation (src/ports/bestiary.ts,
      test/small/bestiary-port): Canon.creature, catalogued, temperament, habitats, species and variations asked of
      it, the fantasy rules' own row 17 -> 3 (canon-ports.md, section 4). Materials and belief ports (catalog2-1215,
      src/ports/materials.ts, src/ports/belief.ts, test/small/materials-belief-port): the row 3 -> 0, layers 32 -> 29.
      The modules' own kinds joined in the rules (src/rules/module-kinds.ts: ModuleKinds.merge, differs), asking
      nothing of the canon: module-assembly, module-bundle and module-installations no longer reach local-catalog
      (layers 29 -> 26). Content's vocabulary asked of the installation (src/ports/vocabulary.ts, Vocabularies;
      FantasyRules.vocabulary, test/small/vocabulary-port): layers 26 -> 25. The fantasy rules' functions for the
      expressions (statMod, apart, another, kindred: FamilyNames' households) moved to the setting
      (src/canon/fantasy-functions.ts), given by SettingInstall (Expressions.extend) and read by Content and the
      mechanics' text as Expressions.stdlib: layers 25 -> 23, family-names out of the campaign's closure (canon 15 ->
      14). The generation setting (Deem's tables and templates, the loot tables among them) moved to the setting
      (src/canon/generation-setting.ts) and asked of the installation (src/ports/generation.ts), given at boot by
      SettingInstall with the persona's scale (test/small/generation-port): layers 23 -> 22, the campaign's closure
      287 -> 268 files (canon 14 -> 13, the generation setting and the loot tables out; data 66 -> 48). The
      bestiary's port asks whether an id is a kind and its own id (Bestiary.isSpecies, resolve): summoning, the voice's
      context, the encyclopedia's entry and content's species read it; canon-ports' resolution 8 -> 1, canon-reads
      player 5 -> 0 and runtime 134 -> 131, layers 22 -> 19. Decided by the lead (15 December): the setting answers a
      CreaturesPort and the runtime keeps the generic Creature, since SRD/Orsino is an installable domain beside the
      kernel (AGENTS.md, Layers) and a port leaves content.ts's callers unchanged while its fantasy reads go behind it.
      Done: src/ports/creatures.ts (a people, the playable peoples, the statuses and abilities as a fight resolves them,
      the arms sized to a body, the catalogs' check, a creature's traits, formations and granted abilities), answered by
      FantasyCreatures (src/canon/fantasy-creatures.ts, from the canon, CanonRuntime, CanonValidation and TraitGrants)
      and given at boot by SettingInstall; content.ts imports no src/canon (test/small/creatures-port). canon-ports 4 ->
      0, canon-reads runtime 131 -> 127, layers 19 -> 15, the campaign's closure 268 -> 251 files (canon 13 -> 8, data
      48 -> 36). The catalog lowered for play a port (src/ports/catalog.ts: CatalogDomain, CatalogPort, with RuntimeItem
      and PerkAt declared there), answered by FantasyRules.catalog (FantasyCatalog, src/canon/fantasy-catalog.ts, from
      CanonRuntime): the item catalog (its own kinds read when first asked, again only of another installation) and the
      gathered modifiers import no src/canon (test/small/catalog-port). Layers 15 -> 13, and the campaign's value
      closure 251 -> 210 files, none of src/canon (8 -> 0), data 36 -> 3. The runtime's last four edges to the setting's
      data behind the installation's ports: the remedies of what grows read the bestiary's plants (Bestiary.plants), a
      creature's variations and the defenses of a kind's variations the bestiary's variations (Bestiary.variations), and
      Orsino's aspects and templates the creatures' port (Creatures.variants, FantasyCreatures, given at boot, since
      orsino/variants.json is written by a script that reads the canon). Layers 13 -> 9 (runtime -> setting 0), and the
      campaign's value closure 210 -> 207 files, data 3 -> 0. The player's five edges to the setting's data given at
      boot as presentation resources (src/ports/presentation-resources.ts: scenery, proseLint, quarters, openGround;
      SettingInstall and PresentationInstall give them, plain where none is installed): the scenery and the kinds of
      scene, the prose lint, a town's quarters and the overland's open ground read them, each made once for what is
      given. Layers 9 -> 4. The player's four readings of src/world given by the roots' boots as presentation resources
      (WorldReadings: a country's terrain in a journey's words, a region's authored land, what a thing that points says;
      ScreenReadings in src/world, Kyrie.boot's readings, plain where none is given): the journeys, the chart, the
      headings and the screen's things read them. Layers 4 -> 0: neither the runtime nor the player imports a file of
      the setting, and the campaign's value closure is 207 files, all of the runtime (canon 0, data 0). What the row
      asked is met (the runtime imports no src/canon; the canon out of the core's closure), held by test/small/layers
      and the ports' specs (bestiary, materials-belief, vocabulary, generation, creatures, catalog,
      presentation-resources); the lead to close it
    When: M22-beta, Instruments

  @OR-8591 @P2 @requirement
  Scenario: The kernel's ontology declared in Kyr, where the reference can read it
    Wanted: the relations and kinds the runtime's kernel declares outside Kyr, which put tiny worlds outside the
      reference (sells 25, temperament 20, the kind service 13, the catalog's kinds 13, a verb suits names 14, the
      spatial parent imbar 20), declared in a Kyr kernel module the runtime and the reference both read: Mercy's first
      role, the ontology. Measured by the nightly oracle's worlds outside for unknown functions and kinds falling to
      none | the lead, 14 December
      (doc/architecture/mission-22/beta/language-path-2026-12-14.md (archived: docs-prune-2026-12-28))
    Status: open (14 Dec)
    When: M23, Instruments

  @OR-8592 @P2 @requirement
  Scenario: An act resolved by a check offered by the reference, its draw keyed by the act's identity
    Wanted: the oracle's largest host reason (72 tiny worlds outside: an act resolved by a check) brought into the
      reference: the act offered, its outcome drawn from a dice port keyed by the act's identity, so the host and the
      reference agree draw for draw. Then time (39) and staging (55), each a slice of its own. Measured by the
      oracle's agreeing rising, none differing | the lead, 14 December
      (doc/architecture/mission-22/beta/language-path-2026-12-14.md (archived: docs-prune-2026-12-28))
    Status: open (14 Dec)
    When: M23, Instruments

  @OR-8593 @P3 @direction
  Scenario: Realising the world asked of a port, then the runtime's core a package
    Wanted: the runtime realises the world lazily, extending its modules while it plays (ten runtime files reach
      module-bundle and the composition); that asked of a realiser port the setting's composition gives, the core's
      closure holds no setting file (about 139 files: campaign, rules, the ports), and it moves to
      packages/kyrie-runtime in platform-separation.md's order. OR-8583 is its last step | the lead, 14 December
      (doc/architecture/mission-22/beta/language-path-2026-12-14.md (archived: docs-prune-2026-12-28))
    Status: open (14 Dec). Its first step done (15 Dec): the campaign composes a manifest's kits by asking the Realiser
      port (src/ports/realiser.ts: take, expand; KitEntry and ManifestEntry declared there), which each root's boot
      gives as Kyrie.boot's realiser (Composition itself: src/boot/node-boot.ts, web/engine/worker-boot.ts,
      web/page-boot.ts; Kyrie.ts cannot import the world without the runtime's root and the world reaching each
      other). module-bundle imports no world file; the composition it carries is opaque to the runtime and read back by
      the setting (Composition.of). The world <-> campaign cycle is gone (11 edges -> 0: no folder cycle left), the
      layer lint 34 -> 33, and the campaign's value closure 305 -> 294 files, none of the world (12 -> 0). Still
      wanted: the closure's 15 canon files and its data (OR-8590's catalog port), then the move to
      packages/kyrie-runtime. 15 December (catalog2-1215): OR-8590 met, the layer lint at 0 and the campaign's value
      closure 207 files, all of the runtime. The plan for packages/kyrie-runtime, enforce first and move later
      (platform-separation.md): (1) hold what is met: a census of the runtime's value closure (the campaign's, and every
      runtime file's) counting files of another layer, at 0, beside the layer lint; and the runtime's packages named and
      held: kyr-lang, deem, ohm-js (src/rules/amounts) and languages (src/ports/names), nothing else. (2) What is Node's
      out of the runtime: src/campaign/parse-store.ts (node:fs, node:path, node:crypto, node:v8) and
      node-bundle-source.ts (node:fs/promises) to the Node boot (src/boot) behind a port the boot gives, as the carrier
      and the store are; single-module.ts's read of process.env or Bun to the configuration (Config). (3) The runtime's
      surface: 192 of its 245 files are imported from outside it (the setting, the player, the clients, the specs); an
      exports map of that many is no boundary, so name the surface first (the ports, the campaign, the content, the item
      catalog, the rules' kernel) and lint every import from outside through it, falling to that surface before anything
      moves. (4) Its own order holds already (ports < rules < the root's files < campaign, no edge back, src/kept
      beside), so the move goes in that order, each a commit: src/ports and src/kept, then src/rules, then the root's 44
      runtime files (deciding of each fantasy-shaped one, content.ts, creature-variants.ts, kind-defenses.ts, whether it
      is the runtime's or the fantasy rules' and so the setting's), then src/campaign, packages/kyrie-runtime a Bun
      workspace as packages/kyr-lang is, every importer rewritten to the package's exports. (5) The browser's worker
      imports the package without (2)'s Node files; the page's build proves it. 26 December, from OR-7970: with it go
      the carriers of a generator's values to the bundle (TemplateShapes, the .ir.json beside a file, their caches),
      kept until then
    When: M23, Instruments

  @OR-8589 @P3 @direction
  Scenario: A Tethys mode: the world chosen before the title, one serial episode first
    Wanted: "A separate Tethys adventure mode, selectable from before the title. So you'd pick the world (and maybe
      implicitly the renderer; Tethys should default to spectrum for instance). It's a 'gilded age retro-space adventure'
      … simple episodic conflict and exploration, with naval mechanics … adapted to space and planets … endless quest
      scifi roguely fun with buck rogers energy and really melodramatic plotting. The TV show for it should be exciting
      to watch." First, viable now: BX-01's Tethys grown into one melodramatic episode as an authored canonless
      campaign, the world chosen on an engine page before the title with its default renderer (Tethys the Spectrum),
      its own paintings and portraits (the Spectrum needs them too) and its own classes and emblems, and its TV
      episode; then the endless serial, a Tethys generator, as the separation's last mile | the owner, 14
      December (doc/design/tethys-mode-2026-12-14.md (archived: docs-prune-2026-12-28): how it went, what blocks it,
      what is viable now)
    Status: open (14 Dec). Its first episode playable the same day (the owner: "it would be nice to play with
      Tethys"): The Ship That Answered, a canonless campaign (data/campaigns/tethys.campaign.json, opened by
      ?campaign=tethys&render=spectrum), held by test/tethys-halcyon from a clamped hatch to its cliffhanger. Still
      wanted of this row: the world chosen before the title, Tethys's classes and emblems, its paintings and portraits,
      a fight, its TV episode; and its travel told as flight (OR-8594)
    When: M24, Game

  @OR-8594 @P2 @requirement
  Scenario: A passage's travel told in its setting's words, a shuttle's run never a walk
    Wanted: Tethys's six-hour shuttle run to Tethys IV is told as Westernesse tells a road ("You leave Halcyon Station
      with the sun low behind you and the dew still on the grass … you walk the rest by the pale line of the road"):
      the journey's narration is the fantasy setting's, keyed to a passage's kind, with no kind for a flight and no
      way for a setting to give its own. Wanted: a passage's travel told by its setting (a flight, a burn, a jump),
      the platform's journey unchanged, a canonless campaign never told in Imbar's weather and roads | the lead,
      playing Tethys's first episode, 14 December
    Status: open (14 Dec)
    When: M24, Game

  @OR-8687 @P1 @requirement
  Scenario: The runtime core holds no adventure's own material
    Wanted: "a 'cleanse' of the runtime core of adventure material before we start lifting/extracting": a census of
      adventure-proper names in the core's catalog, rules and generation (the deep's tables' named people, the scholar
      Isaure Venn among them),
      each moved to the adventure that owns it or named generically (the dinosaurs and beasts kept, by generic names),
      held by a ratchet that only falls; the encyclopedia still showing everything every installed adventure brings,
      Tethys's books wholly unlike Westernesse's | the owner, 17 December (asks/2026-12-17-cleanse-title.md (archived: docs-decisions-2026-12-28))
    Status: open (17 Dec)
    When: M22-beta, Instruments

  @OR-8703 @P2 @requirement
  Scenario: The packages separated for what it buys: each layer's tests co-located and cheap at its level
    Wanted: "formally separating packages for kyr-interpreter, kyr-runtime, kyr-player and so on would have additional
      benefits. We could cheapen tests and co-locate them at the appropriate level" (no folders moved for their own
      sake). Each package's specs import that package and those beneath it alone, start nothing above it, and run only
      when it or what it depends on changes; the share of specs that start a world falls. OR-8583 and OR-8593 are its
      first steps | the owner, 18 December (asks/2026-12-18-packages-and-inner-loop.md (archived: docs-decisions-2026-12-28))
    Status: open (18 Dec; 28 Dec: the rules and the fights compile and are proved with no campaign, `bun run
      test:combat`, 102 of their 231 specs; test/small/combat-alone)
    When: M22-beta, Instruments

  @OR-9750 @P2 @requirement
  Scenario: Every automated client gives its commands as they are carried
    Wanted: the automated players (AutoplayRun, the tour, shrink), the kept transcripts replayed (compat-journeys, the
      session's own replay) and the scripted journey (Journey, every adventure's specs) give each command through
      PlaySession.command as Movement's 'kept' ("as played": a way that goes somewhere taken as a leg toward it, so a
      row may cross into another hex as no player's row can). Each gives a row as a local act and a journey's leg as a
      leg ({ leg: to }), as the page, the terminal, the runner and serve do; 'kept' left to the transcripts kept before
      the crossing rule, behind a compatibility adapter of their own, held by a census of who gives it | split from
      OR-9503 (commanded-1224), 24 December
    Status: open (24 Dec)
    When: M22-beta, Instruments

  @OR-9751 @P3 @requirement
  Scenario: The instruments read every act's cost from its receipt, not a hook on the session
    Wanted: scripts/act-costs and the soak's watch time and check every act, each leg of a journey its own, by
      replacing the session's own perform (reached by a cast, below the one public lifecycle); each reads instead what
      the session already keeps of every command (its receipts and their timings, PlaySession.receipts) or a seam the
      session offers for observing commands (the flight recorder's, OR-9661), so that no tool reaches below
      PlaySession.command | split from OR-9503 (commanded-1224), 24 December
    Status: open (24 Dec)
    When: M22-beta, Instruments

  @OR-9910 @P3 @direction
  Scenario: kyr-lang under prettier, and sharper limits in packages
    Wanted: kyr-lang formatted by prettier, its fallout refactored to the line limit, and sharper lint limits for
      packages/ than for the prototype, since a package promoted there is closer to production software: the prettier
      pass first, the limits after; deferred to a quiet time after the extraction lands, the owner being "very
      hesitant to spend cycles on pure polish when the actual experience is so rough" | the owner, 24 December
      (asks/2026-12-17-prettier.md)
    Status: deferred (24 Dec): a quiet time, after the package extraction
    When: M22-gamma, Instruments

  Scenario: A command carries what it changed in the world as values, its history's text written from them and never read back within the engine or the player
    Spec: test/small/event-delta.test.ts
    In: a command's structured delta
    Test: is carried live, its result's text written from it, never read back
    Sources: OR-9505 (delta-1224), the owner's architecture review of 24 December (asks/2026-12-17-arch-review.md §2)

  Scenario: No reader in the engine or the player parses a command's change text: only a history restored and the diagnostics read it
    Spec: test/small/event-delta.test.ts
    In: a command's structured delta
    Test: is the only way any reader in the engine or the player has what a command changed
    Sources: OR-9505 (delta-1224): the source gate, as one-lifecycle holds OR-9503's

  @OR-9912 @P3 @requirement
  Scenario: An act's typed consequences are read from its command's delta
    Wanted: ActConsequences.on reads what the act did to the company from the command's structured delta
      (World.delta, OR-9505) in place of a second comparison of the same two worlds (after.changesSince(before), which
      looks at every relation's list whose map differs); a measure's before and after are both in the delta, and the
      consequences' order is held by the kept traces | split from OR-9505 (delta-1224), 24 December
    Spec: test/small/act-consequences-told.test.ts
    In: what an act did, told (OR-8131)
    Test: reads what the act did from its command's delta
    Status: closed (26 Dec, run5fight-1226): ActConsequences.of reads the command's delta (Act.delta, the one
      Campaign.complete writes its record from), a measure's before and after both from it, and no longer compares the
      two worlds (changesSince); things given are ordered as their gains give them (the delta is sorted), so the
      kept tellings hold ("You take a lantern and two flasks of lamp oil"); the fight's own sum (its end, what it cost)
      is read likewise from the fight's record (FightChange: OR-10181) · before: open (24 Dec)
    When: M22-beta, Instruments

  @OR-9913 @P3 @direction
  Scenario: Each change of a command's delta names what wrote it
    Wanted: each change of a WorldDelta says what wrote it (the act's identity, a rule's firing by its id and binding,
      what was learned by perceiving, a fight's flight), so that semantic lineage (OR-9742) follows a lowered act
      into the history's causal record by values; today the delta is joined from its parts (EventDelta.joined:
      the act, then what was learned, then the rules' answer) and the parts' writers are lost in the join | split
      from OR-9505 (delta-1224), 24 December
    Status: open (24 Dec)
    When: M22-beta, Instruments

  @OR-9914 @P3 @requirement
  Scenario: The flight recorder keeps what each command changed
    Wanted: the flight recorder (OR-9661) keeps, for each request it traces, the shape of the command's delta (its
      relations, measures and how many entities it touched, from Commanded.delta), so that a wedged or slow command
      says what it was changing, without the history's text | split from OR-9505 (delta-1224), 24 December
    Status: open (24 Dec)
    When: M22-beta, Instruments

  @OR-9915 @P3 @requirement
  Scenario: The author tools explain an act from its command's delta
    Wanted: the author tools that explain what an act did (src/cli/review-delta, why-fact, runner-payoff,
      runner-fidelity, runner-experience, companion-audit, scripts/boredom-census) read Commanded.delta where they
      hold the live command, in place of the history's text and patterns of their own over it; the text stays theirs
      only for a kept transcript | split from OR-9505 (delta-1224), 24 December
    Status: open (24 Dec)
    When: M22-beta, Instruments

  @OR-10214 @P1 @requirement
  Scenario: A creature's state is in the world's delta and its stamps
    Wanted: A creature's state (hit points, conditions, spell slots, what it carries and wears) changed by a command
      is in that command's structured delta and under the world's stamps, a version per creature, as the world's
      facts are: today the creature store stands outside both, so a fight's telling cannot be read from the delta
      (run5fight built FightChange on the battle's own event log in its place) and a fight's forecast cannot be kept
      by its fighters' stamps (OR-9974). Acceptance: a fight's command delta names each fighter's hit points before
      and after; FightChange and the forecast's key read from it; the told contract compares a blow's line with it |
      the lead, 26 December (asks/2026-12-18-structure.md, family 1 and 2; the run5fight builder's finding)
    Spec: test/small/creature-delta.test.ts
    In: a command's delta of its creatures
    Test: names each fighter's hit points before and after a fight, in its history's text too
    Status: closed (26 Dec, creatures-1226): every write to a creature comes through the store's one write, which
      moves that creature's version alone (CreatureStore.versionOf, drawn from one count never repeated, so a version
      names a record in any store, a checkpoint's copy or a command undone; never a value of play); each part of a
      command joins, after the world's changes and what was learned, what it changed of the creatures whose version
      moved since the part began (CreatureDelta: creatureHp and creatureSlots as measures, before and after;
      creatureCondition, creatureCarries and creatureWears come and gone), its history's text written from it and
      read back to the same values; a fight met after the act is its own part, its creatures' changes from before it
      was drawn. What is led again and a place's spent rows read the world's story as before (LedAgain.passing), and
      the kept traces play unchanged. The told contract holds each fighter's last blow told to the hit points the
      command left them (ToldContract.wounds, a fall excepted: Mercy lifts the spared). FightChange is read inside the
      battle, before the command's delta exists, and the spec holds its before and after to the delta's; a fight's
      telling after the command read from the delta is OR-10210's, and the forecast keyed by its fighters' versions is
      OR-9974's. Split: OR-10220 (no record changed where it lies), OR-10221 (the rest of a creature's state)
    When: M22-beta, Instruments

  @OR-10220 @P2 @requirement
  Scenario: No creature's record is changed where it lies
    Wanted: The live records a creature store lends for reading (CreatureStore.peek, live, a lent lease) are never
      changed in place, held mechanically (frozen where the store lends them in the specs' lanes, or a census of the
      writers), so that a creature's version (OR-10214) moves with every change to it: today the store's own writes
      all come through its one write, but a caller that changed a lent record would change it unseen by its version
      and by the command's delta | split from OR-10214 (creatures-1226), 26 December
    Spec: test/small/creature-lent-frozen.test.ts
    In: a record the store lends
    Test: throws where a caller changes it in place, by peek, live or a lent lease
    Status: closed (26 Dec, delta2-1226): every record lies frozen through where the store lends it (its one write
      freezes it: Frozen.deep, moved to src/ from presentation) wherever the store is guarded, which it is under the
      specs (NODE_ENV test, as PlayCensus is strict there; CreatureStore.guard to say otherwise), so that a change in
      place to a record lent by peek, live or a lent lease throws where it is made; what a caller changes is a copy
      (get, a lease) committed through the one write, which moves its version. In play nothing is frozen (a freeze
      costs some 15-20 us a record written, against some 85 us an insert). No caller wrote in place: test/small, a
      sample of twenty push-lane specs of rests, rehearsals, forecasts, training, shops and spells, and the census's
      three gold lives of eighty moves each, all frozen, threw nothing
    When: M22-beta, Instruments

  @OR-10221 @P2 @requirement
  Scenario: The rest of a creature's state is in the command's delta
    Wanted: A creature's experience, mana, coin and uses a day, changed by a command, in its delta beside its hit
      points, slots, conditions and things (CreatureDelta, OR-10214), so that a level earned or a ration eaten is told
      from the delta by construction (OR-10210) | split from OR-10214 (creatures-1226), 26 December
    Spec: test/small/creature-delta.test.ts
    In: a command's delta of its creatures
    Test: reads experience, mana, coin and each use a day by value
    Status: closed (26 Dec, delta2-1226): CreatureDelta holds, beside hit points and slots, four more measures, each
      named for the store and by no module (the spec reads every .kyr): creatureXp(creature), creatureMana(creature),
      creatureGold(creature) (the purse of its own; the company's count stays the world's quantity(actor, gold)) and
      creatureUses(creature, use) (DailyUses: cast, or an ability by its id; 0 where none); CreatureDelta.moved reads
      any of them by creature. What reads them: BodyConsequences (OR-10210's first step, OR-10240) and the relevance
      policy, which now classifies every creature name (experience and mana of the company's told by the body's
      consequence, a foe's silent; the rest merged into the line or the world's change that tells it already), so
      that the continuity census reads none unclassified. Measured: CreatureDelta.of 1.8 to 2.4-2.7 us a creature
      changed (some 0.6-0.9 us more), between some 2.2 to 2.4 us a command with one creature moved. The kept traces
      play unchanged (their digests read no history text)
    When: M22-beta, Instruments

  @OR-10293 @P2 @requirement
  Scenario: The census of the engine's word reads sees an escaped pattern
    Spec: test/small/engine-word-reads.test.ts
    In: the engine's reads of words
    Test: catch escaped command patterns in both tests and captures
    Wanted: The engine's word-read census (scripts/engine-word-reads.ts) catches an id read by its regex only where
      the pattern's head is a word and a bare punctuation mark (`/^sell_/`, `/^go(`), never an escaped one
      (`/^go\(…/.exec(r.does)`): DoableJourneys.mark and .reached read a way's destination out of its command so,
      uncounted (found moving MapRows onto Act.to, words2-1226). The pattern widened to escaped heads, the reads it
      then finds classed, the semantic count re-pinned once with its reason, then only falling | the lead, 26
      December
    Status: closed (r5, branch CI 50687991084). Escaped heads exposed eleven reads in nine files,
      each classified under act-by-spelling. The separate ceiling preserves the existing limit of 50.
      Binding threats to the attack schema lowered the new ceiling to nine.
    When: M22-beta, Instruments

  @OR-10369 @P2 @requirement
  Scenario: kyr-lang worked as its own stream, behind a contract
    Spec: packages/kyr-lang/test/public-exports.test.ts
    In: the language's public exports
    Test: are the ones the contract keeps
    Wanted: kyr-lang worked by an agent of its own, its changes reaching the app only through a contract, as Deem's do
      through a pin: a snapshot of the package's public exports that a change to them bumps (its version and a line of
      its changelog), the corpus's lint (`bin/kyrie lint` over data/) as its contract test, its own lane and CI job
      on packages/kyr-lang, its timings kept in the package, its defects in the language aspect's feature files | the
      owner, 28 December (asks/2026-12-21-gamma-ground.md: "an agent _just_ living in kyr-lang and working its issues
      down")
    Status: closed (28 Dec, lang-1228): the entry names its 327 exports, kept in exports.json and changed only at a
      raised version with its changelog line; `bun run test:lang` typechecks the package and runs its specs from its
      own folder, nothing of Kyrie loaded (packages/kyr-lang/test/language-alone); its times are beside its specs; CI's
      job "the language" runs that and the corpus's digest and lint. Its backlog is in the package's README
    How: a workspace package cannot be pinned at a version, so the contract is enforced where kyr-lang changes
    When: M22-beta r5, Instruments

  @OR-10374 @P1 @requirement
  Scenario: The player reaches the runtime through a narrow contract, proved on Tiny and a canonless world
    Spec: test/small/process-contract.test.ts
    In: the allotment and its one process
    Test: is what it is about, waits on and is brought on by, and closes when the vote is taken
    Wanted: A logical runtime-to-player contract before the undertaking widens the surface: install, start and resume;
      the frame and its grounded offers; an offer submitted with its revision, a stale one refused (Given has none
      today, command-coordinator.ts:31, so an older frame's offer is taken while it is still legal); the finalized
      Commanded (OR-10373); checkpoint and replay; read-only process views (the aims' story, phase, participants,
      places, obstruction and help, and the ways from a place with their bars, which presentation now works out:
      known-ways.ts:365–386, aim-aside.ts, aim-lead.ts, undertakings.ts by id prefix). Proved by the allotment
      scenario and a Tiny world importing the contract alone: a command after resume, a replay compared, an aim
      followed and read, a stale offer refused | the architecture review the owner adopted, 28 December
      (asks/2026-12-21-arch-review-streams.md, "One adjustment"; DR-350)
    How: measured at main, 28 December: 164 of 408 player files import src/campaign (197 with the root's runtime
      files) and scripts/layers.ts allows it; 142 of the 143 Campaign imports are types only read. First a read-only
      view type over Campaign (82 files), then the command result's family as Commanded (21; EventDelta.of called 29
      times beside Commanded.delta), the offer and situation helpers (22), time (21). The fight (23 files) and the
      catalog (27) want a seventh and eighth item; following an aim is a submission of its own. A count of player
      imports of the campaign, held to fall
    Status: closed (28 Dec, stand-1228), by what it stops and not by its count: presentation works out nothing about a
      process. src/process, read by its index alone, says what a process is about, its target, parts and phase; what it
      waits on, where that is had, sold or told of, and what bars it; the acts that bring it on, where each is done and
      whether one is to be done again; whether it comes true by standing somewhere; and of the ways from a place, which
      are open, what bars one, what opens it and where that lies. Whom the player follows, what the company knows and
      how any of it is said stay the player's. Proved on the allotment and Tiny worlds importing the contract alone
      (test/small/process-contract). An offer is submitted with its frame's revision, and a stale one refused
      (test/small/stale-offer). On the allotment, canonless: a command after resume, a replay compared, an aim followed
      and read (test/small/boundary-allotment). CampaignView is what 138 player files read, every name read-only. 82 of
      408 player files import src/campaign, from 164. The rest is OR-10487
    Note: The count reads imports of src/campaign alone: a runtime file moved to src's root would lower it with nothing
      uncoupled, so a fall is claimed only with what it took off (reviewed 28 December).
    When: M22-beta r5, Instruments

  @OR-10487 @P2 @requirement
  Scenario: Time, a command's record and a room's keepers come to the player by the contract
    Spec: test/small/player-contract.test.ts
    In: the player's imports of the campaign
    Test: are fewer only by what stands beneath the campaign and reaches none of it
    Wanted: The rest of OR-10374's contract: a command's telling is passed on and never looked up (EventDelta.of is called
      in presentation and narrative on the record's entries), the helpers of offers and of time (most of the 82 imports),
      the clock's record read by name and not whole (CampaignView.tickState), and the keepers' answers, which are found
      in the acts' own conditions (guarded.ts) | split from OR-10374 as it closed, 28 December
    Status: closed (28 Dec, contract-1228), all but the offers' helpers, which are OR-10785's. Time is src/time and a
      command's record is src/record, each read by its index and made of nothing of the campaign, held so by the spec
      through all they import. What a command changed is asked of the view by its entry (CampaignView.changed), and
      no player file calls EventDelta. The clock's record is off the view: the actors as they stand, the creatures, the
      aim followed and the placements that may wait are each a name of their own. Who keeps a room, what answers them,
      a contested opening and what provokes a fight are src/process's, read from the acts' conditions by their names
      and not from their text (test/small/process-contract). 21 of 419 player files import src/campaign, from 82
    When: M22-beta r5, Instruments

  @OR-10785 @P2 @requirement
  Scenario: Offers, and what a page is kept by, come to the player by the contract
    Wanted: The rest of OR-10487's, in the 21 player files that import src/campaign still. The offers' helpers: who has
      room to join, what a crossing withholds and how a command is refused, what someone here is about, whose gear is
      whose, a label's own names (six files of presentation). The readings a page is kept by (ReadoutReads: five files
      of presentation and ui), which want a contract of their own and not a move to src's root, where nothing would be
      uncoupled. What the sky, the dark and the company's bonds are to the teller (three). The fight's reckoning
      (danger-sense), which is the fight's contract. The session's seven, which hold the Campaign to command, keep and
      copy it, and want a submission. And a command's change given with its telling, not asked for by its entry |
      split from OR-10487 as it closed, 28 December
    Note: The knowledge door counts the player's files alone, so a reading only the page asks is not counted while it
      stands in the runtime (SkyOver, ArrivingBeside, RefusalReasons): moved to the player it would be, and rightly
    Status: open (28 Dec)
    When: gamma

  @OR-10480 @P1 @requirement
  Scenario: One undertaking lives from its declaration to what the player follows
    Spec: test/small/situations.test.ts
    In: a Situation left
    Test: is no aim while it is open, is one once it is done with its core unresolved, and is met by resolving it
    Wanted: One semantic record (Situation, Promise, Stage) lifted into runtime use: its identity kept, its state facts of
      the world, its phase read by the predicates there are, its history from the commands' lineage, and facts of its own
      for being taken up, given up, failed or fulfilled alone; seen by the player only as a process view. Proved by the
      oubliette, played from its declaration through the kept commands to the aim | the owner, 28 December, passing on a
      review (asks/2026-12-22-process-views-first.md; DR-357)
    Status: closed (28 Dec, undertaking-1228): a Situation says what stands when it is done with its core unresolved, and
      what that leads toward (`Left`); the language lowers it to an objective and a phase of the Situation's own, so its
      history, its following and its process view are the ones there were. The oubliette's opening is so declared: slipped
      out, the company keeps the mill's aim and is led to the yard; thrown out, it is led back by the ford at dark
      (test/features/world/the-contested-opening.pin, by test/support/mill-journey). Taken up and given up are the
      following's own, fulfilled and failed the phases'; no fact was added for them. A drawn one is OR-10481's
    How: after OR-10374's process views. Its value to the player is a reason for a second expedition; without one the
      mechanism is not done
    When: M22-beta r5, then gamma

  @OR-10481 @P2 @requirement
  Scenario: A generated picayune is an undertaking by the same means
    Spec: test/small/awaited-stagings.test.ts
    In: a story staged until something happens
    Test: is an undertaking like any other: left, held as an aim, taken up again and met
    Wanted: OR-10480's object, with nothing added for it, carries a picayune the world drew (the lent lamp, or the crossed
      lines at the lake), begun in play by something that happens and said by that command to have come in (OR-10483), so
      that an undertaking is not the opening's quest under another name | the owner, 28 December,
      passing on a review (asks/2026-12-22-process-views-first.md; DR-357)
    Status: closed (28 Dec, gaps-1228): a staging may say when it comes into the world (`Stage … at … when …`;
      AwaitedStagings). It waits with the game, comes in by the command that makes its condition so, whose result names
      it and tells what is seen of it there, and is undone with that command. The four stories of the land's chains
      begin so as the company comes to the shore or the mill, and each says what is left of it (`Left`) once walked away
      from; following, leaving and taking up again are OR-10480's, with nothing added. Played in four drawn countries
      (test/wild-meetings) and tiny ones (test/picayunes). The turn that brings one in takes about 150 ms more than
      one that does not (six countries), its files read ahead while the player reads
    When: M22-beta r5

  @OR-10482 @P2 @direction
  Scenario: A world is built, asked and changed with no source in the language
    Spec: packages/kyr-lang/test/world-alone.test.ts
    In: a world of plain values
    Test: is changed by an ordinary change, which its delta says, the world before it as it was
    Wanted: The world takes a narrow schema, not a whole module, and is built, queried, inspected and changed with no
      campaign, player, renderer or Kyr file; the language compiles into it. Proved by a building of levels, rooms,
      boundaries and passages drawn from slots, tables and constraints, whose world the runtime takes as it is, and to
      which a room is added in play by the same planner and an ordinary delta | the owner, 28 December
      (asks/2026-12-22-independent-world.md; DR-358)
    Status: closed (28 Dec, grown-1228: the eight steps of DR-363's order are in. What it named and does not yet do is
      two rows: OR-10640, a story about whoever is there as it begins; and OR-10641, a building the planner draws and adds
      to in play. How it came: tried on world-spike-1228, a keep of storeys, rooms, openings and stairs built from slots and
      tables, sound over 200 seeds, taken by the runtime with nothing parsed, and a room added to it in play as the act's
      own delta. The verdict is to adapt what there is, not to extract a package: the solver reads five members of a
      module (entities, relations, measures, queries, seen), so the tie is a type's; what is missing is OR-10483.
      28 Dec, chain-1228: the second chain is in, a mill on a river, its miller and the toll-dish, in
      data/generation/wild/chains.kyrt and a situation of the library, with no TypeScript of its own. It could not be
      written so at first: the chain's root, its ground, its {water}, the place the country leads into and the
      situations a story may stage were in the code. They are the file's now, and a third chain (a fold on a heath) is
      added as text by a spec (test/lake-elements). What a chain still cannot say without TypeScript: a ground that is
      not a lake, a river, a wood, a fen, a heath or a fell (the open meadow, a road, a town); and a declaration of a
      shape no chain has yet (ElementLowering.shapes). The rest of this row is not begun: the narrow schema, and the
      chain grown by the planner.
      28 Dec, author-1228: a third and a fourth are in, written from the authoring guide with no file of src, web or
      packages touched: a turf-hut on a fen, whose cutter has the man in the peat (data/situations/peat-man), and a
      pinfold on a heath, whose pinder holds a heifer (data/situations/pound-heifer). Further that a chain cannot say:
      an hour, or any condition of a person (Seen when), so that the pinder's sleep is the situation's; and a sign of
      the map for a pen or a hut, which both show as a camp. A story's roles are written twice, in its module.json and
      in picayunes.json, held to one another by a spec. A person's name yields to one who has it already, so a chain
      taken out gives it back to a later one's (test/lake-elements says so now: it had held by luck).
      28 Dec, define-1228: the narrow schema is in, kyr-lang 0.5.0: a World is of a WorldDefinition (world-definition.ts:
      entities, relations, measures, queries, who is seen only by some), which imports nothing and which a Module
      extends; none of the files World is made of names a module, but for what a World unsaid is of (test/language-alone
      in the package). A keep of plain values, with no parser loaded, is asked what can be come to and is changed by an
      ordinary delta (test/world-alone there).
      28 Dec, introduce-1228: who and what comes into the world in play comes as a value (World.introduce, kyr-lang
      0.5.1), refused whole where it could not be asked after, and the delta says it beside its facts (introduced), an
      installation still by its id. The keep gains a room and a passage by one delta, which made again of the keep
      before gives the keep after (test/world-alone there); in a campaign, by one command, both are in its delta and its
      history, saved, resumed, undone, replayed, asked after by a query and gone into (test/small/introduced-in-play).
      A thing given of a kind (Give … to …) is the first the language brings in so: it had been pushed onto the module's
      list, in no delta and still there once undone. In a made world of 7,685 entities and 1,512 schemas a turn that
      brings in a room and its way takes 42 ms, a plain one 11, one that installs a module of one room 59.
      28 Dec, make-1228: an act makes a place, a way or a thing in the declarations a module makes them by (Make { … },
      kyr-lang 0.6.0), with the facts the module's own would have, by the one reading of containment (PlaceFacts); each
      is named for the act, what it was done with and which time it is. A shelter raised at a camp is gone into, slept
      in, asked after by a query, saved, undone, replayed, and raised again beside the first
      (test/small/made-in-play); Sallowfield's coach, walled across the ford, is a thing there, and a coach driven on
      ahead is no longer told as the wall (test/sallowfield-runner). Not made so: people, a thing with states of its
      own, by a rule; and nothing unmakes.
      28 Dec, planner-chain-1228: a chain of the land's is grown by the planner: each settlement's traveller, someone of
      theirs who holds a post in another settlement and welcomes them home, and the place or the past their calling has
      taught them of. The slots and constraints are data/kits/fellow, and the code that chose is gone (region-fellows
      fills the words alone). The planner wanted four things, none of them the chain's own: to plan without installing
      (Planner, out of Composer), with things given; a country told to its ledger as drawn, before it is written
      (RegionLedger); a dimension that may be left out (optional); and each condition read once. Over 80 countries each
      of 400 is whole, a country's five have five kin where they had 4.31, 4.96 homes for 3.29, and of 168 places told
      of, the town's own inn tells 55 already, for 118. It costs a country 2 to 3 ms of about 300.)
    How: the lake's chain (OR-8707) is grown by the planner, and a second chain added as data alone; if that one still
      needs TypeScript, the line stops there. Relations stay the one authority, stored by relation (of 1,607, 247 hold
      facts; an indexed query under a microsecond)
    When: M22-beta r5

  Scenario: Whoever goes along with a company has a home, kin and something to tell that the planner bound for them
    Spec: test/fellows-planned.test.ts
    In: whoever goes along, planned
    Test: has all that is said of them there in the country as written
    Sources: DR-363; asks/2026-12-22-world-substrate.md, its fifth step (OR-10482)

  Scenario: What an act makes in play lasts: a shelter raised at a camp is kept, asked after, slept in and undone
    Spec: test/small/made-in-play.test.ts
    In: what an act makes
    Test: is in the world by the command that made it, asked after by a query, and gone into
    Sources: DR-363; asks/2026-12-22-world-substrate.md, its seventh step (OR-10482)

  @OR-10640 @P2 @requirement
  Scenario: A story is about whoever is there when it begins
    Spec: test/small/found-roles.test.ts
    In: a story whose role is found as it comes in
    Test: is about whoever its condition finds, named on the page and in its acts
    Wanted: A staging's role may be left to whoever or whatever its `when` finds (`loser bound to ?who`), so that a story
      begun in play is about somebody who is there then, where its author could name only who was there as the world was
      drawn | split from OR-10482, 28 December (DR-363)
    Status: closed (28 Dec, grown-1228): kyr-lang 0.6.1. The story waits until somebody fits; the choice among them is
      keyed by the staging's identity and theirs, whatever order they are in; no one takes two parts, and never the
      company; kept, resumed and undone as the story is. A variable the condition does not find, or finds as another
      type, is refused at the staging's line
    When: M22-beta r5

  Scenario: A building the planner drew gains a room in play
    Spec: test/small/house-grows.test.ts
    In: a house its kit drew
    Test: gains a room in play where the same kit would put it, and what is built decides what may be next
    Sources: OR-10641 (split from OR-10482, DR-358; closed 28 December, house-1228)
    Note: the first town's house, whose loft the company may buy. Its rooms are drawn by a kit of one slot and its
      constraints (data/kits/house) over the footings the shared rules say each kind of room brings, needs and takes
      (data/rules/houses.kyr), and the act that builds one more (raise_room) asks the same of the same facts. The spec
      asks the planner of the world in play before every room, and it names the very places the act offers. The room is
      the act's own delta: gone into, kept in a save, undone and replayed. What it does not have: a storey, a wall or a
      stair as things in the world, which no act here asks for yet

  @OR-10642 @P3 @defect
  Scenario: How a drawn story ended is told to somebody who can still be told
    Spec: test/small/element-template.test.ts
    In: the land's own chains
    Test: give what is heard and told back to nobody who may have gone along with the company (OR-10642)
    Wanted: The one a chain's story is heard from, and is to be told how it ended (`near`), is somebody the town keeps;
      the heifer's was the town's traveller, who may have joined the company by then, so that it was neither heard of
      nor told back | read in data/generation/wild/chains.kyrt while OR-10640 was built, 28 December; not seen in play
    Status: closed (28 Dec, near-1228): the merchant's, and the traveller is no longer among those a chain may name, so
      one that does is refused at its line. OR-10640 was not needed for it, and has no use in the game's own stories yet
    When: M22-beta

  @OR-10483 @P2 @requirement
  Scenario: A thing, a household or a place comes into the world by an ordinary change
    Spec: test/command-atomicity.test.ts
    In: a command and what comes of it
    Test: say what came into the world by it, kept, taken up again and undone with it (OR-10483)
    Wanted: A world's delta says who or what came to be or is gone, its properties, and a way opened or closed, with its
      identity and what brought it about, in the persistence and stamps facts have; today a delta says facts and measures
      alone, everything in the world having been declared before play | the owner, 28 December
      (asks/2026-12-22-independent-world.md; DR-358)
    Status: closed (28 Dec, entities-1228): the committed world's module is the one owner of who and what there is
      (CommittedWorld; Campaign.compiled is gone, and a command's undoing puts the world back and nothing beside it).
      What a command brings in is in its result and its delta by its installation (installed), kept in the history,
      resumed and undone. By its installation, not each entity: a country drawn in play holds 4,837, 237 KB a command.
      What the world held back and had from its start is not said to come. Two things ruled out: an entity made by an
      act alone (nothing asks for one; a thing made is a fact and a creature's record), and one retired (who is gone is
      said by facts, and stays someone a story can name). A story begun by what happens is OR-10481's.
      28 Dec: the first ruling is reopened by DR-363 and answered under OR-10482, its measure kept: what an installation
      brings is said by its id, and only who and what none brought by value (introduced). The second stands
    How: entities have two owners, World.module and Campaign.compiled, kept in step by installation alone: one owner
      first. By the spike's reading, what installation brings in is in no command's delta; that mended here too. After
      OR-10374 and before the undertaking (OR-10480), whose history is read from the deltas
    When: M22-beta r5

  @OR-11005 @P2 @requirement
  Scenario: A later situation reads the cause of a durable object's change of custody, after a resume
    Wanted: One writing keeps its identity through a transfer, a save and a restore, and a later command asks who holds it
      now and, apart from that, who passed it on and why, from the committed record. Passed on twice within one act, both
      hands are kept, which the difference between the world before and after does not show; and an act refused or put
      back leaves none (DR-408) | split from OR-2330 | a review the owner
      passed on, 28 December (asks/2026-12-23-crossing-and-stolen-writing.md, DR-384);
      asks/2026-12-24-arch-review-leverage.md
    Spec: test/iscoed-reeve-book.test.ts
    In: the reeve, told how Mardle counts the droves
    Test: has the Rì's book off him and hands it on, and whoever saw it, or has had word of it, answers after a save
    Status: closed (28 Dec, book-handed-1229; the record itself: test/small/handed-on.test.ts): the engine writes each hand a thing goes through as the act or the rule that
      moves it becomes the world (handed-on.ts; dominion.kyr's handedOn), and that both, and whoever was by, have heard
      of it. The reeve has the book off Mardle and hands it to Gwil Pryce in one command. After a save Ffion Wyn, of the
      cold pans, says whose hands it came through and why, from shared relations alone; the innkeeper says what he said
      before, until somebody who was on the green comes in of an evening. The kernel had no such record: a receipt says
      that an act was done, and not whose hands a thing went through. What is left is OR-13176 and OR-13177
    When: M22-gamma, Instruments

  @OR-13176 @P3 @requirement
  Scenario: A thing given out of a talk, that nobody was said to keep, says who gave it
    Wanted: The record of a thing handed on has who had it from whoever kept or carried it (OR-11005). The reeve's
      quarter-tally, a key given with a job and most of what people give are written `Give x to actor` with nobody
      keeping them first, and leave no record. Acceptance: given in a topic, it was the speaker's; given by a rule, whoever
      the rule is near; given by an act at a place, nobody's, and still none | book-handed-1229, 28 December
    Status: open (28 Dec)
    When: M22-gamma, Instruments

  @OR-11006 @P2 @requirement
  Scenario: Two consumers propose their change by the same placement operation
    Wanted: A second structural constraint, two existing spaces joined, is proposed as an ordinary delta by the operation the
      house's new room uses (OR-10641): inspected headlessly, refused whole where it does not fit, committed and replayed in
      play | a review the owner passed on, 28 December (asks/2026-12-23-crossing-and-stolen-writing.md, DR-384)
    Status: open (28 Dec): evidence for whether kyr-world is a package; no more freestanding construction demos before it
    When: M22-gamma, Instruments

  @OR-11671 @P3 @direction
  Scenario: A generated dungeon walked in a terminal through a cartographer's plugin
    Wanted: An independent cartographic library is given a dungeon's places and ways as the world has them, lays them out,
      and is walked in a terminal of plain characters; every step is an act of Kyrie's, with its rules and consequences.
      Optional, loaded when asked for, with no dependency, start cost, second state or geometry added to Kyrie | the owner, 25 December
      (asks/2026-12-25-spatial-plugin.md; DR-434)
    How: after the runtime and the player are packages (DR-247); the plugin's contract is only what this one needs
    Status: open (25 Dec): held until the packages; not beta's, and nothing of gamma's waits on it
    When: later, Instruments

  @OR-11672 @P3 @direction
  Scenario: The same dungeon as an SVG map that can be pressed
    Wanted: From the same layout as the terminal's (OR-11671), an architect's plan in SVG, whose places and ways are pressed
      as the page's rows are | the owner, 25 December
      (asks/2026-12-25-spatial-plugin.md; DR-434)
    Status: open (25 Dec): the layout and the drawing are the game's own now, and wait for no plugin (DR-632, OR-13870, OR-13871)
    When: later, Instruments

  @OR-11673 @P3 @direction
  Scenario: Settlements, castles and country drawn by the cartographer at their own scales
    Wanted: The words the plugin is given grow from rooms and ways to streets, walls, wards and regions, each scale drawn as
      suits it, and the topology still Kyrie's | the owner, 25 December
      (asks/2026-12-25-spatial-plugin.md; DR-434)
    Status: open (25 Dec): after OR-11672
    When: later, Instruments

  @OR-11674 @P3 @direction
  Scenario: From the spatial player back to the ordinary page with nothing lost
    Wanted: The company is walked in the terminal or on the map for a while, and the ordinary page is taken up again at the
      same moment of the same campaign, its telling whole; and the other way about | the owner, 25 December
      (asks/2026-12-25-spatial-plugin.md; DR-434)
    How: both players over one campaign and its receipts; one spec crosses over and back and compares the state
    Status: open (25 Dec): with OR-11671, whose proof it completes
    When: later, Instruments

  @OR-8732 @P2 @requirement
  Scenario: Creation offers a world's own peoples and callings
    Wanted: A module's own peoples and callings are not offered on creation's pages (the cards before a life begins come from the setting's catalog, Canon.ancestries, read before a campaign exists), and a calling declared by a module installed after the first is not yet open to a company chosen in it; about 25 readers of Canon.ancestries treat an unknown people as a plain medium-sized person | OR-8713's remainder, 18 December
    Status: open (18 Dec): acceptance: creation's pages for a world offer its own declared peoples and callings (the Tethys door's creation, a card each), and one catalog ancestry read from Kyr in place of its JSON, its card byte for byte
    When: M22-beta, Instruments

  @OR-746 @P3 @requirement
  Scenario: The engine's specs read nothing of the page's
    Wanted: Test support imports the page (split from AR-22, its engine half closed 25 Nov): test/support/glanced.ts (MenuModel), signals.ts (TalkFocus), honest-player.ts, talk-truth.ts, drawer-truth.ts, mark-truth.ts and map-card.ts import web/reader, so the engine's specs carry the page's model; wanted, what they read moved to src/presentation (or the page object kept in a client-side support of its own), and the edge held by the layers' ratchet | AR-22 (threads.md §9); doc/architecture/defects-by-cause-2026-11-25.md (archived: docs-prune-2026-12-28) §4
    Status: open (25 Nov)
    When: M22, architecture

  @OR-13890 @P1 @requirement
  Scenario: The cartographer is a package that imports nothing of the game's
    Wanted: packages/kyr-cartographer: rooms, ways and hints in, a laid-out plan and its drawing out | the owner, 30 December
      (asks/2026-12-30-packages-further.md; DR-636)
    Spec: test/small/layers.test.ts
    In: the layers
    Test: leave the cartographer alone: rooms, ways and hints in, a plan out, and nothing of the game or the language
    Status: closed (30 Dec, plans-1230): rooms, ways and hints in, a laid-out plan and its drawing out (PlanInk), checked by
      itself in seconds; test/small/layers refuses any import from outside it
    When: M22-gamma, Instruments

  @OR-13891 @P1 @requirement
  Scenario: The d20 rules are a package that fights a fight with nothing else of the game
    Wanted: kyr-rules: src/rules and what it reaches, 138 files and 12,000 lines, looking back at no campaign and no world. A
      fight given its fighters is fought, and its account given | the owner, 30 December
      (asks/2026-12-30-packages-further.md; DR-636)
    How: the lint first, so that no import back can be added; the clock, the record and the topology are not its own;
      acceptance: test:combat's fights run from the package alone
    Note: The lint is in (30 Dec, scripts/rules-apart.ts, test/small/rules-apart): 138 files, 55 of them beside src/rules,
      kept by name and only falling, none of the campaign, the world or the player
    Status: open (30 Dec)
    When: M22-gamma, Instruments

  @OR-13893 @P1 @requirement
  Scenario: A Kyr world with no fantasy rules in it is lived in, saved and played again by the runtime alone
    Wanted: kyr-runtime: a small world written in Kyr, with no hit point, class or spell in it, is begun, its acts offered
      and taken, its time passed, saved, and replayed the same, with no rules domain given | the owner, 30 December
      (asks/2026-12-30-packages-further.md; DR-636)
    How: 68 of the campaign's 178 files name the rules and 43 use them by value, most by what a creature is (model,
      creature-store, creature, content); the count is a ratchet that only falls, and that knot is first. OR-8471 and
      OR-10785 as before (DR-247)
    Note: The ratchet is in (30 Dec, ratchets.json: rules-named). The knot is read in
      doc/design/2026-12-30-a-world-with-no-rules.md: such a world is lived in and replayed by the runtime as it is, with
      three functions replaced from outside
    Status: open (30 Dec)
    When: M22-gamma, Instruments

  @OR-13892 @P2 @requirement
  Scenario: The ports name no type of the campaign's
    Wanted: A few files of src/ports name the campaign's types, and through them the ports reach 159 of its files | the owner, 30 December
      (asks/2026-12-30-packages-further.md; DR-636)
    How: after OR-13891: those types said in the port, or the port moved to the campaign
    Status: open (30 Dec)
    When: M22-gamma, Instruments

  @OR-13898 @P1 @requirement
  Scenario: A whole country is composed and read with no game begun in it
    Wanted: The story graph makes a campaign and fires its first rules to come by the joined declarations, and lets the rest go
      (scripts/story-graph/composed-worlds.ts) | a review the owner passed on, 30 December (asks/2026-12-30-two-reviews.md; DR-637)
    How: CampaignAssembly gives what it composed (declarations, first changes, order, what is held back, where each came from) as
      a value; the graph reads it, and a campaign goes on from the same. Acceptance: the five kept lives the same.
      What a module's roles ask is said and not asked: the game asks as the module comes in, and may refuse it
    Spec: test/composing.test.ts
    In: a country composed with no game begun in it
    Test: says what a game refuses: whether somebody of a later module is able
    Status: closed (31 Dec, plans-1230): Composing joins a country's modules a step at a time, in no world; the campaign
      enters each step as it begins, and the story graph reads the whole with no game begun (ComposedWorlds, KeptLives),
      each condition a role puts listed as not yet asked and the stories that wait counted. A guild's surveys come of what
      is declared alone. Over the 75 campaigns, kite, s0 and a1 the graph's module and its findings are the begun game's,
      and the five kept lives come where they came. It is for one composer and not for speed: composing ahead makes no
      start sooner (OR-7850 has the table)
    When: M22-beta, Instruments

  @OR-14097 @P2 @requirement
  Scenario: A package has its specs and its pages beside it, and a change to it runs those first
    Wanted: Of the 3,355 specs under test/, 17 need the language alone and 2 the cartographer, and they stand apart from both; the
      cartographer has no page of its own. 146 more stop at the runtime | the owner, 31 December
      (asks/2026-12-31-short-readings-and-packages.md, DR-679)
    How: the 19 move with their kept times, and the cartographer gets a page. Then the runtime is read for what looks back, as
      the next package. The count of specs that reach the player or more, 2,985, is kept as a measure and should fall
    Status: open (31 Dec): the specs that could move have (packages-1231): building-records and plain-copy. Of the other 17,
      each imports a package alone, and yet: 14 read Kyrie's own rules and adventures from data/, or its register, and are
      about those, which a package that stands alone may not (packages/kyr-lang/test/language-alone); two walk every
      chance of a floor for five to eight seconds and are the night's (plan-built and walked are their quick halves in
      the package); and discovery-scale measures a time, outside every gating lane. The cartographer
      has its page (1 January, packages/kyr-cartographer/README.md, its example run by the package's readme spec). The
      runtime read for what looks back, the same day: 514 files, 45,202 lines, reach the language, the cartographer,
      Deem and ohm-js, and no other layer. Four of them read a disk: the parses' store, the adventures' heads and the
      tree they are of are in src/boot now, the bundles' source counts with the boots, and the runtime, the player and the
      setting import none of them (test/small/layers; OwnBundles is the disk where nobody names a source). Left: nine
      files that say a path in data/ for themselves, which the setting is to give; and the surface named, by DR-247
    When: M22-beta, Instruments

  @OR-14140 @P2 @requirement
  Scenario: Every thing on a drawn floor has a name of its own and an outline to be pointed at
    Wanted: "something where you can hover/outline most objects and rooms and see a card with details" | the owner, 31
      December (asks/2026-12-31-the-map-asks-the-world.md; DR-686)
    How: a fixture has a name made from its room, its kind and its place there, and the drawer answers what is at a point with that
      name, its outline as it stands in the picture, and why it was set there. Acceptance: the name is the same when the floor is
      laid again, when more of it is found, and when something is added elsewhere; what is nearer is answered before what it
      hides; the pictures are the same to the byte; an answer takes under a millisecond on the largest arena
    Status: open (31 Dec)
    When: M22-gamma, Instruments, with OR-14117

  @OR-14117 @P2 @requirement
  Scenario: The map drawer is handed what a room's use means, and knows no building of its own
    Wanted: "how to invert-control on kyr-cartogapher a bit further as we start to consider integrating it in the application
      in different ways" | the owner, 31 December (asks/2026-12-31-a-metropolis-and-arenas.md; DR-685)
    How: the uses of rooms, the things that stand in them and the kinds of ward are a catalogue given by the caller (now
      RoomUses.all and block-wards, in the package); laying out, asking where one can stand, and drawing are three doors, each
      used without the others. Acceptance: no name of a building or a people is left in packages/kyr-cartographer/src; the
      game's floors and great places are drawn to the same bytes; a caller of the package's own test lays out a place of uses
      that the game has never heard of; the page loads no more than before
    Status: open (31 Dec)
    When: M22-gamma, Instruments
