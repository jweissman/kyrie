# II. World › Institutions.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Religion and devotion

  Scenario: carries the coin of a gift whole to the shrine's purse, and of a repair to its fabric
    Spec: test/small/town-standing.test.ts
    In: the path to companionship with the first town
    Test: carries the coin of a gift whole to the shrine's purse, and of a repair to its fabric

  Scenario: mends the thatch a few hours after it is paid for, as anyone at the shrine sees
    Spec: test/small/town-standing.test.ts
    In: the path to companionship with the first town
    Test: mends the thatch a few hours after it is paid for, as anyone at the shrine sees

  Scenario: lights the lamp with oil given, which a provider esteems
    Spec: test/small/town-standing.test.ts
    In: the path to companionship with the first town
    Test: lights the lamp with oil given, which a provider esteems

  Scenario: raises her once for the observance kept at the shrine's own altar
    Spec: test/small/town-standing.test.ts
    In: the path to companionship with the first town
    Test: raises her once for the observance kept at the shrine's own altar

  Scenario: finds the bell under the stones, and hangs it again given back, a cause taken up
    Spec: test/small/town-standing.test.ts
    In: the path to companionship with the first town
    Test: finds the bell under the stones, and hangs it again given back, a cause taken up

  Scenario: rings the bell over a member once it hangs and she is warm, the god's favour asked for nothing
    Spec: test/small/town-standing.test.ts
    In: the path to companionship with the first town
    Test: rings the bell over a member once it hangs and she is warm, the god's favour asked for nothing

  Scenario: Every god of the pantheon has its own epithet
    Spec: test/small/shrine-named.test.ts
    In: a god's title
    Test: is its own epithet, for every god of the pantheon

  @WB-04 @P3 @direction
  Scenario: The ten-year present history
    Wanted: The ten-year present history: countries affecting one another (rivalry, migration, trade, war, belief)
      before more local lore
    Status: open (18 Nov)
    When: M22, lead

  @OR-2523 @P2 @requirement
  Scenario: An offering's coin kept by the shrine it is left at
    Wanted: The coin of an offering at an altar (devotion's make_offering) goes to the shrine it is left at, its
      keeper's purse or its fabric, as a gift to the first town's shrine does: today it leaves the world | OR-2520
    Status: open (29 Nov)
    How: acceptance: make_offering's coin found whole in the shrine's keeping, in a fragment on the devotion's horizon
    When: M22-beta, World

  @OR-3403 @P2 @requirement
  Scenario: Each god an entry worth reading: what it is for, asks, forbids and gives
    Wanted: The gods are names with domains (data/catalog/religion.json: an epithet, a gender, its domains): the
      encyclopedia's gods have a median of 4 words (scripts/encyclopedia-census.ts), every one under 25. Each god
      should say what it is for, what it asks of the faithful and forbids them, where it is kept and its holy days, and
      what it gives (Orsino's deityBlessings: a quality and a bonus, 15 deities, none played), its epithet shown. The
      blessing lands by a proof slice (a shrine honoured gives it, as devotion.kyr's shrines are honoured)
    Status: open (29 Nov)
    How: an Orsino migration (family deity, deityDraft) and Kyr's own words per god; the census's gods median above 60
    When: M22-beta, World
