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
