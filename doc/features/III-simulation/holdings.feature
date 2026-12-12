# III. Simulation › Commerce, property and livelihoods.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Land, workshops, houses, ships and other holdings got and kept

  @OR-8622 @P1 @direction
  Scenario: One company core in both worlds: a free company and a safe-house from the start
    Wanted: Every life begins with what a free company needs and a safe-house to grow (a barracks, a church, a grand
      estate), with a retinue, allies and entourage in regiments, and close lieutenants as its staff or officers; an
      aristocrat begins with an estate and much more; Westernesse and Tethys play this core alike, each by its own
      words (OR-8615, OR-8617, OR-8621) | the owner, 15 December (asks/2026-12-15-tethys-company-rail.md)
    Status: open (15 Dec)
    When: M22-beta, Game
