# III. Simulation › Commerce, property and livelihoods.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Traders with real stock, means, tastes and ways to restock

  Scenario: The general store sells off its shelf
    Spec: test/store-wares.test.ts
    In: the general store at Porthalen
    Test: offers its wares off the shelf, says where food is, and hands a ware to the one who buys it

  @OR-8628 @P2 @requirement
  Scenario: Buying before selling, and buying and selling apart
    Wanted: A trader's rows offer buying before selling; and buying and selling are separate, so that not every trader
      buys everything (a fishwife buys no swords) | the owner, 15 December (asks/2026-12-15-tethys-company-rail.md (archived: docs-decisions-2026-12-28))
    Status: open (15 Dec)
    When: M22-beta, Game

  @OR-9745 @P2 @requirement
  Scenario: A trader asks buying or selling before the wares
    Wanted: A trader asks buying or selling before the wares: taking up trade opens on the one question (buying,
      selling), and only then the store's list, so that a life knows which it is doing; today it opens on the wares to
      buy, a long list with nothing said | The owner's playtest, 24 December (asks/2026-12-24-playtest.md)
    Status: open (24 Dec)
    When: M22-beta, Game
