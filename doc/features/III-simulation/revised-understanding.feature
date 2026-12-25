# III. Simulation › Perception, evidence and knowledge.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Discoveries that overturn an explanation without changing what happened

  Scenario: The bell itself overturns what was told of it, and the telling is kept as it was made
    Spec: test/small/missing-bell.test.ts
    In: the missing bell
    Test: looked at closely, overturns what was told of it, and the telling is kept as it was made
