# III. Simulation › Things and their properties.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Things that decay, rust, dry, freeze, burn and break

  @OR-3174 @P2 @direction
  Scenario: Wear, degradation and makeshift fixes
    Wanted: Wear, degradation and makeshift fixes: gear and spaces take real punishment over time (dulling, breaking,
      fouling) and are patched together in ways that work for now but show strain
    Status: open (29 Nov)
    How: a thing's condition as a measure that use and weather lower (III thing-measures), and a mend that holds for a
      while (III repair)
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Experience › Materiality, Craft,
      and Physical Contagion: "Wear, degradation, and makeshift fixes"
    Note: crosses III repair
    When: M22-beta, feature map
