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
    Spec: test/town-opened-twice.test.ts
    In: a town prepared once and opened twice
    Test: is explained by whoever keeps the inn, asked why food is dear, and said once to be over
    Wanted: Asked at an inn whose road is tolled, whoever keeps it says that the toll has made food dear, and by whose
      bar as far as they know it; and when the toll is lifted and the price falls, somebody says so
    Status: closed (26 Dec, prices-1226): "Ask why food is dear" is in the keeper's talk while a road is tolled, and the
      answer is that the carter pays the toll at the bar and it goes on each meal. Whose bar it is, everyone at the inn
      grumbles by name as the company comes in. With the last toll lifted, the keeper says once that there is no more
      toll and meals are a coin cheaper, to a company that had heard the grumbling
    When: M22-gamma, World
