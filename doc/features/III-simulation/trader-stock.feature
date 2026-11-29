# III. Simulation › Commerce, property and livelihoods.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Traders with real stock, means, tastes and ways to restock

  Scenario: The general store sells off its shelf
    Spec: test/store-wares.test.ts
    In: the general store at Porthalen
    Test: offers its wares off the shelf, says where food is, and hands a ware to the one who buys it
