# II. World › Exploration and adventure sites.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Deep places with dwellers, change, renewal and repeated expeditions

  Scenario: says of the deep place under the woods only what is so there: no town over it (OR-643)
    Spec: test/small/reference-settlement.test.ts
    In: the reference game's settlement
    Test: says of the deep place under the woods only what is so there: no town over it (OR-643)
