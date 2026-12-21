# II. World › Exploration and adventure sites.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Maps that tell known, inferred, reported and walked ground apart

  @OR-7346 @P2 @requirement
  Scenario: A map by ten minutes or level two to three, and winnable without one
    Wanted: A map at about ten minutes of play or level two to three, or the way to one made obvious (a surveyor,
      a library, a level's gift: OR-7281); some players will avoid it, and the game keeps winnable paths without a
      map | the owner, 3 December
    Status: open (3 Dec)
    How: acceptance: the golden walk is offered a map by ten minutes; a no-map life reaches the first dungeon's
      deepest level by its own ways
    When: M22-beta, Game

  Scenario: shows a place heard of as a mark, a site past the known land as a question, and keeps what is learned
    Spec: test/land-knowing.test.ts
    In: what the map knows of a place
    Test: shows a place heard of as a mark, a site past the known land as a question, and keeps what is learned
