# III. Simulation › Bodies, health and death.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Bound, stunned, senseless, yielding and dying as different states

  Scenario: One of the company brought to nothing saves against death
    Spec: test/small/death-save.test.ts
    In: a creature brought to nothing
    Test: saves against death, one of the company
