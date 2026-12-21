# III. Simulation › Bodies, health and death.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Fatigue, hunger, thirst, cold, sleep and exposure that matter without chores

  Scenario: says the rations it eats, and hunger where there are too few
    Spec: test/journey-provision.test.ts
    In: a journey, before it is set out on
    Test: says the rations it eats, and hunger where there are too few
