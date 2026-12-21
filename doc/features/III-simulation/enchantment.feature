# III. Simulation › Religion, magic and transformation.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Enchantments giving things conditional or lasting properties

  Scenario: counts what a thing worn adds to a quality out of a fight: what is carried, and a check
    Spec: test/item-gaps.test.ts
    In: what the item audit found the runtime left undone
    Test: counts what a thing worn adds to a quality out of a fight: what is carried, and a check
