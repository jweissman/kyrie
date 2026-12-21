# I. Play › Scenes and their acts.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Looking, searching and reading a place

  Scenario: says it found nothing where nothing is put away, and tells what it finds where something is
    Spec: test/small/search-told.test.ts
    In: a search
    Test: says it found nothing where nothing is put away, and tells what it finds where something is

  Scenario: a second look or search at a place gives something its first look did not
    Wanted: a second look or search at a place gives something its first look did not
    Toward: test/features/world/exploration.pin.test.ts (World › Locations that reward reading: it.todo)

  Scenario: every layer (world, country, region, hex, building) has its icon, shown where it is named
    Wanted: every layer (world, country, region, hex, building) has its icon, shown where it is named
    Toward: test/features/world/exploration.pin.test.ts (World › Locations that reward reading: it.todo)

  @BO-05 @P1 @requirement
  Scenario: Walking back through rooms already seen
    Wanted: Walking back through rooms already seen: 100 of 474 moves dead, most in town rooms with one way out and
      nothing to do (Pellam's Hay Wharf and Hay Stairs 15, Bankside Street 6, the Clink yard 4, the Spotted Calf 3)
    Status: open (19 Nov, re-checked)
    How: no change since the census folds a room with one way out and nothing to do into its street or gives it a
      thing beneath its first look; Pellam's Hay Wharf and Hay Stairs as they were
    When: M22 boredom

  @RI-02 @P1 @requirement
  Scenario: Look, Examine, Search and sustained Explore as distinct acts in the existing vocabulary
    Wanted: Look, Examine, Search and sustained Explore as distinct acts in the existing vocabulary; something worth
      doing in an ordinary scene without a dungeon or a golden undertaking; the four promoted kept, further
      exploration through lenses and expanded acts
    Status: open (19 Nov, re-checked)
    How: discovery.kyr has look_closely, examine (a witness) and search (a place); no sustained Explore act with a
      risk of interruption exists, and no row tests something worth doing in an ordinary scene without a dungeon or an
      undertaking
    When: M21, playability

  @RI-03 @P1 @requirement
  Scenario: Two different characters (calling, background, knowledge) discovering somewhat different…
    Wanted: Two different characters (calling, background, knowledge) discovering somewhat different possibilities at
      the same place, by skill-sensitive observation
    Status: open; R11-03's song fixed (17 Nov)
    How: "Sing for your supper" asks for and rolls Performance, the bard's own skill, not Persuasion
      (data/rules/services.kyr), pinned by test/inn-work (the check's skill; the old rule fails it) · From R11-03: a
      bard has no performing or persuading choices where they fit; "Sing for your supper" is under Trade and rolls
      persuasion, not Performance. From AB-09: a calling-specific read of a scene; a check against a crowd. From
      FH-21: a talker's gifts (Charm Person, Charisma 21) never matter in talk; no bargaining with hirelings
    When: M21, playability

  @RI-05 @P1 @requirement
  Scenario: Proved cheaply and seen
    Wanted: Proved cheaply and seen: a small Kyr fixture and terminal walks for repeat exploration, persistent
      discovery, conditional encounters, skill-sensitive observation and concise narration; a browser review of the
      treatment
    Status: open (19 Nov, re-checked)
    How: no Kyr fixture or terminal walk yet proves repeat exploration, persistent discovery, conditional encounters
      or skill-sensitive observation; it waits on RI-02's sustained Explore, which does not exist (discovery.kyr:
      look_closely, examine, search only)
    When: M21, playability

  @OR-1201 @P2 @requirement
  Scenario: Explore… as a lottery a few times a day
    Wanted: Explore… as a lottery a few times a day: it spends fatigue and draws a new encounter or sublocation
      generated on demand, keyed by place, day and try (stable identity), lazily realised and replayable | the owner,
      26 November (doc/design/direction-2026-11-26-tethys.md (archived: docs-prune-2026-12-28))
    Status: open (26 Nov)
    How: after OR-1200; acceptance: a spec that the same place, day and try draws the same, a different try another,
      and a spent budget offers no Explore
    When: M22-beta, World

  @OR-1209 @P2 @direction
  Scenario: A focus of investigation
    Wanted: A focus of investigation: an object the company turns its attention to (a machine, a ledger, a seal), its
      clues read by checks and knowledge; a focus may carry an instrument, and a manual found elsewhere explains how
      to work it | the owner, 26 November
      (doc/design/direction-2026-11-26-transformations.md (archived: docs-prune-2026-12-28))
    Status: open (26 Nov)
    How: a direction, with the wonders' instruments (OR-1139) and books as perception instruments
    When: M22-beta, Game

  @OR-7709 @P2 @requirement
  Scenario: A thing in a place explained where the engine knows it
    Spec: test/features/world/the-tally-board.pin.test.ts
    In: World › The tally-board
    Test: every thing in Oakhythe is a seller's ware or someone's, and says its use where the engine knows one

  @OR-7790 @P3 @requirement
  Scenario: Every common thing has a use the engine knows
    Wanted: The kinds of thing the catalog gives no use the rules read (a rope, a crowbar, a bedroll, a sack, a pole,
      chalk, a spyglass, a waterskin, a yoke, a wand of wonder in Oakhythe; 112 of the catalog's 541 kinds) each get
      a use the world acts on (a need met, a tool's trade, an aid), so the thing says it beside its name | split from
      OR-7709 (7 December): the census in its spec
    Status: open (7 Dec)
    How: a use given by a rule or a catalog fact (aids, tool), never prose alone; the census in
      test/small/things-say-their-use.test.ts falls
    When: M22-beta, Game

  @OR-7791 @P2 @requirement
  Scenario: A thing reads by its owner's calling where it is a tool of their trade
    Wanted: The scythe in Arranis's house reads "a polearm, for fighting" (the catalog's weapon kind), where the owner
      asked "scythe, used for farming": a thing kept by someone whose work uses it says that work first (a farmer's
      scythe, a fisher's net, a smith's hammer), and it makes that work go better where the rules say so | the owner,
      6 December (asks: the scythe in Arranis's house); split from OR-7709 by the lead, 7 December
    Status: open (7 Dec)
    How: a tool relation between a profession's work and its things, read by Knowing.use before the weapon kind
    When: M22-beta, Game

  @OR-8736 @P1 @requirement
  Scenario: Explore… worked out
    Wanted: "It would be really nice to work out the 'Explore...' action" (the resting scene's discreet Go… / Explore…,
      AGENTS.md): what exploring a place does (a table rolled per action point, what is found, what it costs), one row of
      the four, the same in every client | the owner, 19 December (asks/2026-12-19-opening-variation-economy.md (archived: docs-decisions-2026-12-28))
      The lead's reading (19 Dec): no act explores today. "explore" is only the name of the place's section list
      (ChoiceList.explore: who and what is here, the ways, what the company can do); the nearest act is `search`
      (data/rules/discovery.kyr: Search a site, once). Composition before invention: Explore… as one act of the four that
      rolls the place's (or the hex's middle scale's) exploration table on Deem, a roll a time-step (the topic of
      exploration as a table roll per action point), what it finds placed by the world's own generators (a way, a thing,
      someone, a hazard, a sign), never a list of what is already on the page
    Status: duplicate of OR-8126 (19 Dec: the living hex's Explore lottery, refined by the owner the same night)
    When: M22-beta, Game
