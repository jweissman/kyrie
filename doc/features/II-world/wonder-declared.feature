# II. World › Places to explore.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Wonders declared, discovered and afforded

  @OR-455 @P3 @direction @deferred
  Scenario: Wonders contributed by every substantial adventure and by the generated settings (gamma G6)
    Wanted: Wonders contributed by every substantial adventure and by the generated settings (gamma G6): one or two
      each, discoverable without its story, never a quota of interchangeable glowing objects (builds on OR-440) | the
      owner's direction, 24 Nov (doc/design/direction-2026-11-24-civilization.md)
    Status: deferred (24 Nov)
    How: M22-gamma (doc/architecture/mission-22/gamma/COMMISSION.md); beta prepares only its proving cases
    When: M22-gamma, World

  Scenario: declares its wonder, the Candle Ice's airless heart, unknown in the town and discovered on the Ridge
    Spec: test/woadsel.test.ts
    In: The Blue Hour at Woadsel
    Test: declares its wonder, the Candle Ice's airless heart, unknown in the town and discovered on the Ridge
