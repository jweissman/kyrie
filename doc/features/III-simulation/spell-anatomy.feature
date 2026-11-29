# III. Simulation › Religion, magic and transformation.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Spells and rites with targets, needs, costs, durations and consequences

  Scenario: Sleep as the SRD has it: a burst, a save, a difficulty
    Spec: test/sleep.test.ts
    In: Sleep, by the SRD's numbers
    Test: is a first-level burst, saved against at the SRD's difficulty and half the casting level
