# I. Play › Travel.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Passage arranged between cities

  Scenario: A hand aboard a short-handed vessel is paid at the far end
    Spec: test/features/world/short-handed-staged.pin.test.ts
    In: the Short-Handed Passage, staged
    Test: a hand aboard at the hour meets the trouble, and is paid at the far end

  @OR-452 @P2 @direction @deferred
  Scenario: Relational pins (gamma G3)
    Wanted: Relational pins (gamma G3): a required relationship between places declared and assembled, executable
      through the ordinary travel, economy and rules, with its costs, time, hazards and permissions; first, passage
      arranged in Aline toward Dun Rìerdan; teleportation only as the supported rules allow, never for a city merely
      known | the owner's direction, 24 Nov (doc/design/direction-2026-11-24-civilization.md)
    Status: deferred (24 Nov)
    How: M22-gamma (doc/architecture/mission-22-gamma/COMMISSION.md); beta prepares only its proving cases
    When: M22-gamma, World
