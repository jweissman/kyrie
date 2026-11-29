# III. Simulation › Living things and their ecology.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Plants that grow, flower, fruit, seed, spread and die

  Scenario: A plant grown wherever its habitat is, with its yield
    Spec: test/natural-history.test.ts
    In: natural history
    Test: grows a plant written into plants.json wherever its habitat is, with what it yields
