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
    Status: closed (24 Dec, triage-1224): buying and selling are apart, each a list of its own with the turn to the
      other and Back after it, and buying stands first: asked which, Buy… is the row before Sell…, and the counter opens
      on buying where neither side is marked above the other (TradeQuestion; test/small/trade-question, "lists a long
      counter as one item, buying first, the turn to selling and Back its own rows, Back last"). It opens on selling
      only where a deal marks the sale, the owner's later word (DR-405). A ware is sold only to one who deals in its
      trade (data/rules/belongings.kyr, sell_ware), so that in one market a storekeeper is offered the torch, the pole
      and the candle and a smith the axe and the mail, neither the other's (test/small/trader-buys-its-trade) · before:
      open (15 Dec)
    When: M22-beta, Game

  @OR-12758 @P2 @defect
  Scenario: Whoever keeps a shop has Trade on the first page of their talk
    Wanted: Ziven's "Something else…" gave one new row a turn, with no count, and Trade came on the fourth, so that a torch
      cost a reader seven presses; and Back from the goods came to a page of the talk without it, as if trading were over |
      careful-reader-v3-13, P71 and P85 to P88, 27 December
    Spec: test/small/trade-in-reach.test.ts
    In: a shopkeeper's talk
    Test: has Trade on its first page, after what there is to say, and one name for the turn on every page
    Status: closed (27 Dec, cold13-1227): Trade stands on the first page of whoever has wares, in the place of the last
      row there that bears no colour, else of the last whose colours other rows of the page bear too; never of care, of
      what pays, or of a question that weighs. Where none can give way it leads the second page, and where the page sells
      a thing the company lacks, that row stands for it. "Ask Ziven to go on" stands on the first page alone. Adds to
      DR-405, which gave Trade the first page only where there was room. The turn said "Something else… (1 of 2)" until
      29 Dec (OR-12258): "(1 of 16)" told a returning player nothing to go by, and it is "Something else…" on every page
    When: M22-beta, Game

  Scenario: A deal is marked from the talk to the sale itself
    Spec: test/features/world/a-deal-to-the-sale.pin.test.ts
    In: World › A deal, to the sale
    Test: marks Trade as the talk was marked, opens it on selling, and marks the sale first of the list

  Scenario: A trader asks buying or selling before the wares, where neither is marked
    Spec: test/features/world/a-deal-to-the-sale.pin.test.ts
    In: World › A deal, to the sale
    Test: asks which side first where neither is marked, each a row, and either opens its own

  Scenario: One who named a price for a thing is a deal as a dealer in valuables is, and what is worn is none
    Spec: test/features/world/a-deal-to-the-sale.pin.test.ts
    In: World › A deal, to the sale
    Test: is a deal to one who named a price for the thing, from the place on, and none for what is worn

  Scenario: marks Trade as the talk was marked, opens it on selling, and marks the sale first of the list
    Spec: test/features/world/a-deal-to-the-sale.pin.test.ts
    In: World › A deal, to the sale
    Test: marks Trade as the talk was marked, opens it on selling, and marks the sale first of the list

  Scenario: is a deal to one who named a price for the thing, from the place on, and none for what is worn
    Spec: test/features/world/a-deal-to-the-sale.pin.test.ts
    In: World › A deal, to the sale
    Test: is a deal to one who named a price for the thing, from the place on, and none for what is worn

  Scenario: asks which side first where neither is marked, each a row, and either opens its own
    Spec: test/features/world/a-deal-to-the-sale.pin.test.ts
    In: World › A deal, to the sale
    Test: asks which side first where neither is marked, each a row, and either opens its own
