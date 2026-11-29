# III. Simulation › Religion, magic and transformation.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Summoned and planar comers who keep who and whence they are

  Scenario: Summoned vermin fight for their summoner
    Spec: test/summoning.test.ts
    In: summoning
    Test: calls vermin that fight for their summoner, as many as the dice say
