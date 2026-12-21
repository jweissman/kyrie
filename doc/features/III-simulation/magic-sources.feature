# III. Simulation › Religion, magic and transformation.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Magic learnt, inherited, granted, held in things or got by wonder

  @OR-7748 @P3 @direction
  Scenario: The ethics of magic as simple morality plays
    Wanted: Magic that harms comes back; it requires effort; it is not performed for pay; it is a divine act, never used
      to attack; it is knowledge and love, and hatred turns it to a world that consumes | the owner, 2 December
    Status: open (7 Dec, register-1207)
    How: held with the magic directions
    When: M23, World

  Scenario: keeps a wand used out of a fight, with one charge fewer, until its last
    Spec: test/item-gaps.test.ts
    In: what the item audit found the runtime left undone
    Test: keeps a wand used out of a fight, with one charge fewer, until its last
