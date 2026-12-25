# IV. Experience › Across scales and vantages.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Handing off between scene, journey, fight and aftermath, and back, without a cliff
  Moving from personal action to travel, a fight, an aftermath or a broader organisation, and back, keeping the
    thread.

  Scenario: Handoff between modes: a journey told leg by leg comes to the same frames, story and game through a fight on the way
    Spec: test/journey-receipt.test.ts
    In: a journey told leg by leg from its receipts
    Test: comes to the same frames, story and game through a fight on the way, with a companion beside
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Platform › Role & Perspective
      Shifts on the Same World: "Smooth handoff between modes or scales"
    Note: crosses I journeys and fights

  @OR-3184 @P3 @direction
  Scenario: From personal action to organisation and aftermath, and back
    Wanted: Smooth handoff between modes or scales, upward: moving from small-scale personal action to broader
      movement, organisation or aftermath (a company set to work, a holding, a siege) and back, without falling off a
      cliff or starting over
      Archaeology (21 Dec, A06): an aftermath is game state: a fight, an escape or a rescue leaves promises, enemies,
      injuries, rumours, changed affiliations and later scenes, so coming back to town does not restore the first
      equilibrium | the owner's archaeology, 21 December (asks/2026-12-16-archaeology.md, A06).
    Status: open (29 Nov)
    How: the company-work and holdings scales (III company-work, holdings) entered and left from a scene, the thread
      kept
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Platform › Role & Perspective
      Shifts on the Same World: "Smooth handoff between modes or scales"
    Note: journey to fight is met; the broader scales are this row
    When: M22-beta, feature map
