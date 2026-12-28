# I. Play › Undertakings.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: First Aims, nested and optional

  Scenario: The first aims recognise what was done unprompted
    Spec: test/features/choice/first-aims.pin.test.ts
    In: Choice and consequence › The First Aims
    Test: recognises what the company did unprompted, offers the undertaking after, and rewards each part once

  @HP-02 @P1 @requirement
  Scenario: Horizons commissioned before they are imagined
    Wanted: Horizons commissioned before they are imagined: the factor gives Icelake, the company's claim, the
      Wardens' reading-glass and 380 coin in one speech. **Wants:** image, then question, then commission; the image
      can be pursued before payment. **Acceptance:** before Icelake is held, one image of it and one reason the glass
      matters to someone besides its buyer
    Status: open (20 Nov, s3-3
    How: not addressed): the sea-gate on the drove road now goes image (the notice seen), question (the reeve asked),
      commission (her thirty crowns, the aim) by HP-01's fix, but HP-02's own case (Icelake's factor, a1) is
      unchanged; authoring, after HP-03
    When: authoring, after HP-03

  @OR-457 @P3 @direction @deferred
  Scenario: First Aims across the continent (gamma G8)
    Wanted: First Aims across the continent (gamma G8): the nested aims (OR-443) extended to horizons the pins make
      executable (find Dun Rìerdan, the southern continent, a free company, the Dark Lord), achieved by any route and
      recognized so | the owner's direction, 24 Nov (doc/design/direction-2026-11-24-civilization.md)
    Status: deferred (24 Nov)
    How: M22-gamma (doc/architecture/mission-22/gamma/COMMISSION.md); beta prepares only its proving cases
    When: M22-gamma, Game

  @OR-12913 @P2 @defect
  Scenario: The aim of the old ways under a town names the one way seen, and says what to do
    Wanted: "The old ways under Riverview go on past the corn-store's cellar. The rat-runs lead into an old drain. Steps go
      down behind the ossuary's bone-heaps, and a breach opens in the quarry gallery's floor": an aim of four places, three
      of them never been to, with nothing said to do; and a flag cut with "letters nobody here can read" over a mage's row
      that reads them | eight led lives read page by page, 565 pages, reader-1228, 27 December
    Spec: test/small/rows-say-whom.test.ts
    In: the old ways under a town
    Test: are an aim of the one way seen, and what to do
    Status: closed (27 Dec, reader-1228): "Find where the old ways under Riverview lead, down below the rat-runs.", of
      whichever way the company has come on; the flag's letters are said to be cut, and nothing of who can read them; 7
      and 4 on 565 pages, and none on the same lives read again
    When: M22-beta, World

  Scenario: The letters on the flag under a town are told as every company finds them (OR-12913)
    Spec: test/small/rows-say-whom.test.ts
    In: the old ways under a town
    Test: say of the flag's letters only what every company finds so
