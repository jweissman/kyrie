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

  @OR-13015 @P2 @defect
  Scenario: An aim that ends is said to have ended, and is kept among what the company meant to do
    Wanted: a prince goes down the stair under their town, which is the deed their seat was to be won by, and no line says
      the aim is met; the shrine-keeper's question, answered, is on no page after | careful-reader-v3-15, P99 to P128, 28
      December
    Spec: test/small/aim-kept.test.ts
    In: an aim ended
    Test: is kept, met or past, on the page of what the company means to do
    Status: closed (28 Dec, join-1229): the prince's aim ends as the deed is done, and "Your aim is met." is said on that
      stair; the shrine-keeper's question is an aim until the name is known, and is met by it; "What you mean to do" keeps
      the last three ended ("Met: …", "Past doing: …"); one ended by nothing on the record is said to be over
    When: M22-beta, Game

  Scenario: A prince's seat is won aloud (OR-13015)
    Spec: test/small/aim-kept.test.ts
    In: a prince's seat
    Test: is not won by the first step onto the stair, and is by the way through

  @OR-13016 @P2 @defect
  Scenario: An aim nobody took up is never called the company's own
    Wanted: with no aim followed, a candle's foot read "Your aim: Kill the hollow's wolf" of a wolf the company had promised
      to see to and never set out after, and the line that pulls next said its words bare | careful-reader-v3-15, P124 to
      P127, 28 December
    Spec: test/small/aim-kept.test.ts
    In: an aim held and not followed
    Test: is the ground of a row that serves it, as one held, the one about this place first
    Status: closed (28 Dec, join-1229): a row's foot and the line that pulls next say "An aim you hold: …" where the company
      follows none, the one about where it stands first, and nothing pulls beside an aim the act itself put forward; a way
      is said to be for the aim that names where it goes, never for whichever is first
    When: M22-beta, Game

  @OR-13017 @P2 @requirement
  Scenario: A prince's seat is won by a deed done in the deep, never by the first step onto its stair
    Wanted: the deed that wins the seat is something done below; it was the first step onto the stair under the stones, the
      greatest disappointment of a blind life that had come eighty presses for it | careful-reader-v3-15, P124,
      28 December
    Spec: test/small/aim-kept.test.ts
    In: a prince's seat
    Test: is not won by the first step onto the stair, and is by the way through
    Status: closed (28 Dec, join-1229): the seat is won by something done below, a foe put down that lairs in the deep or the
      way through its first level found, each said as the deed that wins it; the first step onto the stair under the stones
      wins nothing, and creation says which deeds do, so no blind life comes eighty presses for a disappointment
    When: M22-beta, World

  Scenario: What the company was only told of unasked is no aim it holds, and is offered no more once gone by (OR-13688)
    Spec: test/small/trouble-brought-up.test.ts
    In: a trouble somebody knows of
    Test: is no aim held till it is taken up: not said as one, nor offered again once gone by
