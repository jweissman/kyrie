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
    Spec: test/objects.test.ts
    In: things hidden until found
    Test: keeps the alcove and what is in it out of reach until the study is searched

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
    Spec: test/small/exploring.test.ts
    In: the wild beside the first town
    Test: has something come of the first three explorings in every kind of country
    Status: closed (24 Dec, triage-1224), clause by clause. Four acts, each its own: Look (look_closely, probing.kyr;
      test/small/look-closely-says), Examine (examine, discovery.kyr; test/darkness), Search (search, discovery.kyr:
      twenty minutes gone over a place, broken off by a threat or by the light giving out, the second held by
      test/interrupted-search) and Explore (explore, data/rules/exploring.kyr, OR-8560, DR-381: an hour off the tracks).
      Something worth doing with no dungeon and no undertaking: Explore in the first town's wild, where each of the
      first three tries comes on a place or on someone who goes about there, a danger among them once the company is fit
      to meet one. The four promoted, and the rest through the lenses: test/small/offer-four, test/small/lenses. What it
      does not reach is its own rows: a draw at any place, keyed by the place, the day and the try, a few times a day
      (OR-1201), and more to come on once the deck is dealt (OR-10971). Explore is not broken off midway: its risk is whoever comes on the
      company · before: open (19 Nov, re-checked)
    How: as it stood on 19 November: discovery.kyr has look_closely, examine (a witness) and search (a place); no
      sustained Explore act with a risk of interruption exists, and no row tests something worth doing in an ordinary
      scene without a dungeon or an undertaking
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
      or skill-sensitive observation together; it waited on RI-02's Explore, which is there now, its finds each kept
      once come on (OR-8560; test/small/exploring, on a fragment)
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

  Scenario: of a place that keeps something back says what is in the way, never that it is not there
    Spec: test/small/search-told.test.ts
    In: a search
    Test: of a place that keeps something back says what is in the way, never that it is not there

  @OR-11636 @P2 @requirement
  Scenario: Looking at a thing turns the company's attention to it, and its acts come up to the four
    Wanted: To look at a thing "in itself only 'focuses' the engine and suggests commands related to that object to be
      promoted to menu action items": looked at, what can be done with it stands among the four until the company turns
      to something else or leaves, with one press to turn away; nothing of the world is changed by it | the owner, 25
      December (asks/2026-12-25-things-lens-and-meditation.md)
    Status: open (25 Dec)
    How: a focus the engine holds and every client draws (DR-005, DR-006), a reason for promotion beside the others and
      never above danger; its acts are offered without it too, further off (OR-8632)
    When: M22-gamma, Game

  @OR-11637 @P3 @direction
  Scenario: Anyone may contemplate a thing they have turned to, and what comes of it is by who they are
    Wanted: "once you're focused on an object, you can 'contemplate' or 'meditate' on it; and ofc you can do this
      _anyway": an act open to anyone, that costs time and quiet, on one thing; a monk, a smith, a priest and a dreamer
      are each given something different by it (its history, its make, what it is holy to, what it might have been), and
      it is told as theirs | the owner, 25 December (asks/2026-12-25-things-lens-and-meditation.md)
    Status: open (25 Dec)
    How: after OR-11636; with a focus of investigation (OR-1209), whose clues are read by checks and knowledge: one act,
      not two. What it gives is a fact the world keeps (DR-045), or it says plainly that nothing came
    When: M22-gamma, Game
