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

  @OR-8647 @P2 @direction
  Scenario: One place tree, containment only
    Wanted: The owner, 9 December: one place tree for navigation and containment, "containment ONLY", kept apart from
      adjacency and reachability; OR-8128 (the hex at once) and OR-8132 (nested containment) built on it, not apart.
      After beta | the owner, 9 December (asks/2026-12-09-campaign-structure.md); unticketed until the lead's
      spin-down review of 15 December
    Status: open (15 Dec)
    When: after M22-beta

  @OR-8648 @P2 @direction
  Scenario: Standing commitments
    Wanted: The owner, 9 December, "potentially the most important investment": standing commitments, a company's
      undertakings that persist and recur (a stipend, a patrol, a vow), kept by the world and read by play. After beta
      | the owner, 9 December (asks/2026-12-09-campaign-structure.md); unticketed until the lead's spin-down review
    Status: open (15 Dec)
    When: after M22-beta
