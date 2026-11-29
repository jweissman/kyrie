# I. Play › Scenes and their acts.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Looking, searching and reading a place

  Scenario: says it found nothing where nothing is put away, and tells what it finds where something is
    Spec: test/small/search-told.test.ts
    In: a search
    Test: says it found nothing where nothing is put away, and tells what it finds where something is

  Scenario: tells the ring whole as the session's own command, no time and nothing of the world changed, once
    Spec: test/features/interface/look-about.pin.test.ts
    In: Interface › Looking about
    Test: tells the ring whole as the session's own command, no time and nothing of the world changed, once

  Scenario: holds the ring's telling past three sentences, and offers Look about after the four to read it
    Spec: test/features/interface/look-about.pin.test.ts
    In: Interface › Looking about
    Test: holds the ring's telling past three sentences, and offers Look about after the four to read it

  @OR-2951 @P2 @requirement
  Scenario: The browser specs that read a place whole read it by Look about
    Wanted: The browser specs that had read a place's telling past its three sentences by the Look lens (Low
      Water's Rim, "the ring is mud"; Fair Weather's Wooden Saints on Fore Street: OR-2820's sources,
      test/low-water-browser, test/skeel-browser and test/quiet-in-the-sky-browser) read it again by Look about, as a
      player does, and assert it, where nightly-1129 had filed it and asserted nothing | OR-2820's acceptance, its
      browser part
    Status: open (29 Nov, orym-1129): Look about (PlaceLook) closed OR-2820's place part headlessly; the browser specs
      are nightly-1129's, not yet on main
    When: M22-beta, Instruments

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
      26 November (doc/design/direction-2026-11-26-tethys.md)
    Status: open (26 Nov)
    How: after OR-1200; acceptance: a spec that the same place, day and try draws the same, a different try another,
      and a spent budget offers no Explore
    When: M22-beta, World

  @OR-1209 @P2 @direction
  Scenario: A focus of investigation
    Wanted: A focus of investigation: an object the company turns its attention to (a machine, a ledger, a seal), its
      clues read by checks and knowledge; a focus may carry an instrument, and a manual found elsewhere explains how
      to work it | the owner, 26 November (doc/design/direction-2026-11-26-transformations.md)
    Status: open (26 Nov)
    How: a direction, with the wonders' instruments (OR-1139) and books as perception instruments
    When: M22-beta, Game
