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
    Spec: test/small/trader-buys-its-trade.test.ts
    In: what a trader buys
    Test: is what is of their own trade: gear to the storekeeper, arms to the smith, neither the other's
    Status: closed (25 Dec, triage-1225): a trader's page opens on buying, their wares one list, with the turn to
      selling and Back its own rows after it (TradeQuestion; test/small/trade-question, "lists a long counter as one
      item, buying first, the turn to selling and Back its own rows, Back last"); and a ware is sold only to one who
      deals in its trade (data/rules/belongings.kyr, sell_ware), so that in one market a storekeeper is offered the
      torch, the pole and the candle and a smith the axe and the mail, neither the other's
      (test/small/trader-buys-its-trade) · before: open (15 Dec)
    When: M22-beta, Game

  @OR-9745 @P2 @requirement
  Scenario: A trader asks buying or selling before the wares
    Wanted: A trader asks buying or selling before the wares: taking up trade opens on the one question (buying,
      selling), and only then the store's list, so that a life knows which it is doing; today it opens on the wares to
      buy, a long list with nothing said | The owner's playtest, 24 December (asks/2026-12-17-playtest.md)
    Status: open (24 Dec)
    When: M22-beta, Game
