# III. Simulation › Commerce, property and livelihoods.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Prices that move with supply, demand, scarcity, quality and circumstance

  Scenario: A trade never pays more for a kind than it asks
    Spec: test/trade-prices.test.ts
    In: the trades' prices
    Test: never pay more for a kind than the same trade asks for it

  @OR-11961 @P2 @requirement
  Scenario: Whoever keeps an inn says why its food is dear, and when it is no longer
    Wanted: Asked at an inn whose road is tolled, whoever keeps it says that the toll has made food dear, and by whose
      bar as far as they know it; and when the toll is lifted and the price falls, somebody says so
    How: the inn's trade (data/generation/town/settlement.kyrt, `trade`) is three rules and an observation, "Everyone here
      is grumbling about the toll on the road", and gives nobody a question to answer nor the fall a word. Pinned as
      failing in test/town-opened-twice (is explained by whoever keeps the inn, asked why food is dear)
    Status: open (26 Dec, maturity-1226, split from OR-11960)
    When: M22-gamma, World
