# II. World › Exploration and adventure sites.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Maps that tell known, inferred, reported and walked ground apart

  @OR-7346 @P2 @requirement
  Scenario: Winnable without the map
    Wanted: Some players will avoid the map, and the game keeps winnable paths without one | the owner, 3 December (the
      map itself comes at the fourth level: DR-409, OR-11254)
    Status: open (3 Dec)
    How: acceptance: a life without the map reaches the first dungeon's deepest level by its own ways
    When: M22-beta, Game

  Scenario: shows a place heard of as a mark, a site past the known land as a question, and keeps what is learned
    Spec: test/land-knowing.test.ts
    In: what the map knows of a place
    Test: shows a place heard of as a mark, a site past the known land as a question, and keeps what is learned
