# II. World › Places to explore.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Wonders and traps

  Scenario: is the thing, whence it comes, how rare and what for, each a fact of its own
    Spec: test/features/world/a-wonder.pin.test.ts
    In: World › A wonder
    Test: is the thing, whence it comes, how rare and what for, each a fact of its own

  Scenario: is discovered by meeting it in a light, known from then on, and the same on a return and in a replay
    Spec: test/features/world/a-wonder.pin.test.ts
    In: World › A wonder
    Test: is discovered by meeting it in a light, known from then on, and the same on a return and in a replay

  Scenario: is refused where whence, rarity or worth is no wonder's, or where it affords nothing
    Spec: test/features/world/a-wonder.pin.test.ts
    In: World › A wonder
    Test: is refused where whence, rarity or worth is no wonder's, or where it affords nothing

  Scenario: draws only what Kyr can run, each met as it is written to be, and no trap that would kill outright
    Spec: test/marvels.test.ts
    In: wonders and traps
    Test: draws only what Kyr can run, each met as it is written to be, and no trap that would kill outright

  Scenario: keeps a wonder deep in the wild that gives what it has once, and tells the moment before the after
    Spec: test/marvels.test.ts
    In: wonders and traps
    Test: keeps a wonder deep in the wild that gives what it has once, and tells the moment before the after

  Scenario: tells of a wonder deep in the wild at the edge of its wild country, and puts its place on the map
    Spec: test/marvels.test.ts
    In: wonders and traps
    Test: tells of a wonder deep in the wild at the edge of its wild country, and puts its place on the map

  Scenario: puts a wonder within a work past its inner way
    Spec: test/marvels.test.ts
    In: wonders and traps
    Test: puts a wonder within a work past its inner way

  Scenario: lets a trap be understood by looking closely, then sprung from a pole's length off, harming no one
    Spec: test/marvels.test.ts
    In: wonders and traps
    Test: lets a trap be understood by looking closely, then sprung from a pole's length off, harming no one

  Scenario: says what hurt whoever risks a trap: what it did, and the wound
    Spec: test/marvels.test.ts
    In: wonders and traps
    Test: says what hurt whoever risks a trap: what it did, and the wound

  @OR-3404 @P3 @requirement
  Scenario: The world's wonders as places, each with its gift
    Wanted: The encyclopedia's Wonders are things of power; Orsino's 80 wonders (family wonder: an obelisk of runes, a
      well of stars) are places, each with a gift (wonderEffects: a quality raised, a blessing), none migrated, and the
      owner's emblem for Wonders is the stacked discs. Migrate them by proof slices as places a deep or a land can hold
      (passages.kyr's wonder, wonderFrom and wonderRarity already name a place's wonder), each an entry with its
      history among the old makers
    Status: open (29 Nov)
    When: M22-beta, World
