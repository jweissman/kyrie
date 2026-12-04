# II. World › Settlements.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Rare happenings in a settled place

  Scenario: comes on its day, is asked into, read as true, and turns him to a wolf when the moon rises uncured
    Spec: test/features/world/settled-encounters.pin.test.ts
    In: the watchman's bite
    Test: comes on its day, is asked into, read as true, and turns him to a wolf when the moon rises uncured

  Scenario: is cured before the moon for ten coin, and the moon passes with the watchman at his post
    Spec: test/features/world/settled-encounters.pin.test.ts
    In: the watchman's bite
    Test: is cured before the moon for ten coin, and the moon passes with the watchman at his post

  Scenario: when he lies, the rumour and a careful look tell so, and the lie exposed is paid for
    Spec: test/features/world/settled-encounters.pin.test.ts
    In: the watchman's bite
    Test: when he lies, the rumour and a careful look tell so, and the lie exposed is paid for

  Scenario: swaps a body for a day, held as world facts, and an unpaid debt closes the house
    Spec: test/features/world/settled-encounters.pin.test.ts
    In: the broken pendant
    Test: swaps a body for a day, held as world facts, and an unpaid debt closes the house

  Scenario: a look at the break shows it was filed, and the debt is called off
    Spec: test/features/world/settled-encounters.pin.test.ts
    In: the broken pendant
    Test: a look at the break shows it was filed, and the debt is called off

  Scenario: draws by place and day, the same each time, and draws nothing unwritten
    Spec: test/features/world/settled-encounters.pin.test.ts
    In: the settled-encounter table
    Test: draws by place and day, the same each time, and draws nothing unwritten

  @OR-7525 @P2 @requirement
  Scenario: A drawn happening met in a generated country's town, on its day, by a led life
    Wanted: The watchman's bite or the broken pendant met in a generated country by a seeded walk that goes to the
      town on the drawn day (RegionEncounters.of names the town and day), uncovered and played to an ending | the
      owner's six encounters, 4 December
    Status: open (5 Dec)
    How: the fragment spec proves the template; a seeded world walk proves the wiring and is CI's (no long tests on
      this machine); the draw's rate (about one town in three over four weeks) read in the world gate
    When: M22-beta, World
