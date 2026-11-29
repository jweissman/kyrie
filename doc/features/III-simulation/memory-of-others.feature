# III. Simulation › People's motives, memory and bonds.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: People who remember what was done to them and with them

  Scenario: raises the keeper by a gift as her role esteems it: a provider by two, a teacher by one
    Spec: test/small/town-standing.test.ts
    In: the path to companionship with the first town
    Test: raises the keeper by a gift as her role esteems it: a provider by two, a teacher by one

  Scenario: rises for one who esteems an honest answer and not for one who does not
    Spec: test/small/town-standing.test.ts
    In: the path to companionship with the first town
    Test: rises for one who esteems an honest answer and not for one who does not

  Scenario: falls by two when the bell is sold instead of given back, and she says so
    Spec: test/small/town-standing.test.ts
    In: the path to companionship with the first town
    Test: falls by two when the bell is sold instead of given back, and she says so

  Scenario: raises her by two for a find out of the ground sold to her, and not for one sold to Trader 1
    Spec: test/small/dealer-standing.test.ts
    In: the path to companionship with Trader 2
    Test: raises her by two for a find out of the ground sold to her, and not for one sold to Trader 1

  Scenario: gives the lead only once she knows the company, and is told it back once the stones are seen
    Spec: test/small/dealer-standing.test.ts
    In: the path to companionship with Trader 2
    Test: gives the lead only once she knows the company, and is told it back once the stones are seen
