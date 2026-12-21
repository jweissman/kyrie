# VI. Platform › World scale.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Things that neither vanish nor multiply between scenes, hands, storage and modes
  Gear, supplies, bodies and artifacts are accounted for wherever they cross.

  Scenario: Nothing in two places: Chapel Island walked two hundred times never breaks an invariant
    Spec: test/ombra-chapel.test.ts
    In: Chapel Island: nothing in the Chapel is in two places, or known that cannot be
    Test: the first offered action, taken two hundred times from the lamp-room, never breaks an invariant
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Platform › Objects, Claims, and
      Custody Across Systems: "Physical presence vs. abstract accounting"
    Note: crosses III quantities

  @OR-3182 @P2 @requirement
  Scenario: Things conserved on every walk: no thing lost or doubled between scenes, hands, storage and modes
    Wanted: Physical presence vs. abstract accounting, as a contract of every world: gear, supplies, bodies and
      artifacts never quietly vanish or multiply when crossing between scenes, hands, storage or modes
    Status: open (29 Nov)
    How: a conservation invariant checked at every turn of the seeded walks (the acceptance ladder's rung 2), as the
      gold's continuity is
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Platform › Objects, Claims, and
      Custody Across Systems: "Physical presence vs. abstract accounting"
    Note: Chapel Island's invariant is met; the contract over every world is this row
    When: M22-beta, feature map
