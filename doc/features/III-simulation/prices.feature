# III. Simulation › Commerce, property and livelihoods.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Prices that move with supply, demand, scarcity, quality and circumstance

  Scenario: A trade never pays more for a kind than it asks
    Spec: test/trade-prices.test.ts
    In: the trades' prices
    Test: never pay more for a kind than the same trade asks for it
