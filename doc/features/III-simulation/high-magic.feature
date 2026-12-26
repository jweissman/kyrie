# III. Simulation › Religion, magic and transformation.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Great magic that changes trade, rule, lands and institutions

  @OR-11945 @P3 @direction
  Scenario: What magic can be done with each part of the world is written down, and the few additions that unlock most are named
    Wanted: The domains the world is simulated in (food and provisioning, light and sight, weather, wounds, doors, belief),
      what can be done in each, and which small additions would let many traditions of magic work through them: made food is
      eaten, carried and fed to a regiment; made light is seen by, and hides nobody. And the forms an ability takes: written
      down, set to wait, laid on a thing, made lasting, handed to another, joined with another | the owner, 26 December (asks/2026-12-26-virtue-tournament.md, §5 of the first paper; DR-438)
    Status: open (26 Dec)
    How: a reading of the rules as they stand, before any spell is written for it
    When: M22-gamma, World
