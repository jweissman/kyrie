# I. Play › Trade.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Markets and prices

  Scenario: lets Trader 1 take a coin off every ware at two
    Spec: test/town-standing.test.ts
    In: the path to companionship with the first town
    Test: lets Trader 1 take a coin off every ware at two

  Scenario: A trader's wares priced by a haggle
    Spec: test/small/haggle.test.ts
    In: haggling over a price
    Test: is offered once for the trader, and every ware is then priced by what the argument left it

  Scenario: A trader's long counter one list of the engine's, buying before selling, each row's price its own
    Spec: test/small/trade-question.test.ts
    In: trade's question
    Test: orders the haggle over them, the wares, then the sales and what cannot be paid for, each price its row's own

  Scenario: A lamp's row says that the company has no oil for it before it is bought
    Spec: test/small/said-before-pressed.test.ts
    In: what follows from an act
    Test: is beside a lamp on a counter where the company has no oil, and not where it has
    Sources: impatient-presser-v3-11, P30, 28 December

  Scenario: The trade's page kept through a thing bought
    Spec: test/small/trade-question.test.ts
    In: trade's question
    Test: keeps the trade's page through a thing bought, and goes back to the first on Back

  Scenario: Nothing offered dearer than the purse, and Trade led with only where a trade is worth making
    Spec: test/features/choice/offered-afforded.pin.test.ts
    In: Choice & Consequence › Nothing offered that cannot be paid for
    Test: leads a trader with Trade only for a trade worth making, draws nothing dearer than the purse

  @BO-12 @P1 @requirement
  Scenario: A verb gained by a lesson in the first hour
    Wanted: A verb gained by a lesson in the first hour: the mentor named in the first exchange, a pin over first
      towns other than a1's, and the boredom census re-run to count verbs gained by a lesson (split from BO-04, 20
      November)
    Status: open (20 Nov)
    When: M22 boredom

  @OR-1440 @P1 @requirement
  Scenario: Five expeditions on the reference seed prepare and go about much the same way (the economy…
    Wanted: Five expeditions on the reference seed prepare and go about much the same way (the economy review's
      disconfirming test, §8 Priority 0): a warrior with Thea and the wagoner, by an explicit policy, buys two torches
      before the third and the fifth and nothing else (two distinct preparations of five; the firebomb never afforded
      when it is wanted), goes round the robbers' captain every time (the reckoning says she could fall) and fights
      one or two lesser bands, turns back hurt or after its steps, goes no deeper than the halls (levels 0, 0, 1, 2,
      2), and comes home with coin it has nothing to spend on once it has any (1, 12, 3, 63, 75); traversal and
      administration are 79% of the moves after the first expedition (160 of 203), against the review's first
      threshold of a fifth | the World builder's five expeditions (scripts/quantity/expeditions.ts, OR-1390), 27
      November
    Status: open (27 Nov)
    How: a requirement (the review's Priorities 1 to 4); acceptance: the quantity gate's distinct preparations rise
      past two and its routine share falls toward a fifth, by the world (a reason to buy, a grammar that is not only
      attack or avoid, a compressed way down), not by the policy
    When: M22-beta, World

  @OR-678 @P1 @direction
  Scenario: Progression and economy (the owner's playtest, 25 November)
    Wanted: Progression and economy (the owner's playtest, 25 November): little treasure, nothing to spend it on, and
      no meaningful constraints, upgrades or new verbs, so "what's the point anyway?". The reference game's
      five-colour economy is a hypothesis to prove on a tabletop first
      (doc/design/direction-2026-11-25-reference-game.md): the tabletop deliverable, to be commissioned. With SI-07
      (the economy flooded) and OR-610 (nothing to buy between a coat and a domain) |
      doc/design/playtest-2026-11-25.md (archived: docs-prune-2026-12-28)
    Status: open (25 Nov)
    How: direction, to be commissioned
    When: M22-beta, Game

  @WD-07 @P1 @requirement
  Scenario: Expedition gains open no new way into the world
    Wanted: Expedition gains open no new way into the world: home ÷ spend 4–5 (sites/economy-now.md); after a +500
      trip only the glossary, a lantern and a hireling change what a company can do; nothing in a town turns gains
      into a new place or verb
    Status: open (17 Nov)
    How: the slice's fen-boat (a tool that opens the fen's water ways, an alternate way into the site and the way to
      the wonder) and the reeve's salt-licence
    When: M22, trade

  @OR-1128 @P2 @requirement
  Scenario: Made to order
    Wanted: Made to order: the smith takes a commission (a weapon or armour of a better make, rung 2), names the days
      it takes, and the company comes back for it | the owner, 26 November ("an economy that can only support 200 gold
      in purchases is not a serious adventuring economy")
    Status: open (26 Nov)
    How: acceptance: a pin of a commission paid, the days passed elsewhere, the thing collected
    When: M22-beta, World

  @OR-1204 @P2 @direction
  Scenario: Life structured around small exchanges of resources aligned with the Atlas's colours (meat and…
    Wanted: Life structured around small exchanges of resources aligned with the Atlas's colours (meat and herbs,
      coin, and by extension information, which wants a simulation to render it), a certain number of exchanges a day
      (the owner, 26 November): the economy's turns as transformations of colour, each charged to the day's fatigue
      (OR-1200), climbing the ladder (OR-1124) | the owner, 26 November
    Status: open (26 Nov)
    How: a direction, kept whole; it follows OR-1200 (fatigue) and the abilities' world writes (OR-1097), the
      exchanges being effects in Kyr's controlled English over the world's things
    When: M22-beta, World

  @OR-1206 @P2 @direction
  Scenario: Five resources in a regular tournament (each beats two and is beaten by two), aligned with the…
    Wanted: Five resources in a regular tournament (each beats two and is beaten by two), aligned with the Atlas's
      five tones; transformations between them (junk refined into machines, most of the junk spent) charged to the
      day's fatigue | the owner, 26 November
      (doc/design/direction-2026-11-26-transformations.md (archived: docs-prune-2026-12-28))
    Status: open (26 Nov)
    How: a direction, proved on a tabletop with OR-678 before it is built
    When: M22-beta, World

  @OR-1210 @P2 @requirement
  Scenario: The first rung's other goods (split from OR-1127)
    Wanted: The first rung's other goods (split from OR-1127): a mule or pony (with OR-1126's carrying limit),
      scrolls, a tutor's skill (Resolve tutor) and a hireling's wage by the week, each a proof slice a player meets in
      the first town or its neighbours | split from OR-1127, 26 November
    Status: open (26 Nov)
    How: acceptance as OR-1127's: each sold, used and read by later play
    When: M22-beta, World

  @OR-1394 @P2 @requirement
  Scenario: A return buys continuity (rations, light) more than advantage (a firebomb, a hired arm) or…
    Wanted: A return buys continuity (rations, light) more than advantage (a firebomb, a hired arm) or access (a
      repair, a rope left, a licence, a relationship): every row of an expedition's gain should survive a save and
      change a legal action, a risk or a relationship; an item-to-affordance census over the reference traders, each
      stocked item with an intended consumer or marked trade-only. Seen in the five expeditions (the World builder, 27
      November; OR-1445): the only things bought are torches (two before the second, fourth and fifth trips); the
      firebomb is never afforded when it is wanted (coin 0 to 21 after the first three trips) and never wanted once it
      is (52 and 62 after the fourth and fifth, with nothing else to buy); and a company home hurt and poor had no way
      to mend but working the shrine's keep, without which it turned back at the mouth three trips running |
      doc/reviews/conflict-economy-boredom-stimulation.md (archived: docs-prune-2026-12-28) (27 November)
    Status: open (27 Nov)
    When: M22-beta, Game

  @OR-1721 @P2 @requirement
  Scenario: The deep's wonders sell nowhere in the reference town
    Wanted: The deep's wonders sell nowhere in the reference town: Trader 2 buys no thing worth more than their purse
      of 200, so the grave's wardstone, a ring of spell turning a band carries and most of the old dark's hoard (a
      darkwood staff, a crown of insight) come home and stay unsold; the long haul (2,500) is reached by coin alone |
      the World builder's readings for OR-1622, 27 November
    Status: open (27 Nov)
    How: acceptance: what the deep holds at the long haul's depth sells in the town at its worth, or the town names
      who buys it
    When: M22-beta, World

  @OR-12210 @P2
  Scenario: A find worth coin, brought home, is led to whoever buys it, though no debt asks for the coin
    Spec: test/home-with-a-find.test.ts
    In: a company home with a find worth coin
    Test: is led to its buyer before it leaves the town, by what the thing is and what it brings, and in green
    Status: closed (26 Dec, savings-1226: kite's warrior had carried an aquamarine worth 125 past its buyer four times,
      10 coin in her purse). One rule of the engine's (Laden) adds the row to the four, "To Falkor's herb-shop, to sell
      the aquamarine", 125 coin: in a deal's green, before the gold where the gold leaves the town, and gold only where
      the aim followed is short of coin. Not to the hurt, nor with somebody to be taken home or freed, nor before an aim
      the day would take for good. Kite's life itself is held in test/town-return; the other nine lives read are in
      doc/architecture/mission-22/beta/2026-12-26-worth-saving-for.md

  @OR-12757 @P2 @defect
  Scenario: A way to where something can be sold keeps the place's name, and the sale is said beside it
    Wanted: "To Aiden's house" became "To sell the cantor's token" in the Spectrum and on a phone, where the row is too
      narrow for both, and a reader told to take the bell to Aiden hunted four presses for the house, the gold on the row
      | careful-reader-v3-13, P116 to P121, 27 December
    Spec: test/home-with-a-find.test.ts
    In: a company home with a find worth coin
    Test: keeps the place's name where the row is too narrow for both, and says the sale beside it
    Status: closed (27 Dec, cold13-1227): the row is "To Aiden's house", and lit it says "To sell the cantor's token"; where
      there is room it is still "To Aiden's house, to sell the cantor's token". Its colour is as it was (DR-405). A way
      led for a bed or for food still gives up its name for the need where it cannot hold both ("Go for a bed"), which
      the owner asked to be plain (DR-415)
    When: M22-beta, Game

  @OR-12211 @P3 @requirement
  Scenario: A thing coin can open is told before the purse holds its price
    Wanted: Raising the dead (150 coin), restoration (100), the loft bought outright (15), its still-room (40) and its
      cellar (25) are each an act that asks for the coin before it is offered at all, and no line names them before. A
      company cannot save for a thing it has not heard of. A keeper or a priest says in a sentence that it can be had
      and for how much, as the teachers do ("Come back with 30 coin"); the act itself still waits for the coin (the
      owner, 30 November: nothing offered that cannot be paid for) | read in the code, 26 December
      (doc/architecture/mission-22/beta/2026-12-26-worth-saving-for.md)
    How: acceptance: on a life with less than the price, each of the five is named with its price by whoever sells it,
      and no act to buy it is drawn
    Status: open (26 Dec, savings-1226)
    When: M22-gamma, World

  @OR-610 @P2 @direction
  Scenario: A domain-tier buyer, and something to buy between the field and the domain
    Wanted: A domain-tier buyer, and something to buy between the field and the domain: a deep site's prize bought by
      its rivals' head for 375 at most, the first town's dearest ware a fine coat at 160 to 280, and nothing between a
      coat and a domain to save a delve's coin for (a house, a boat, a share, a hire for a season) | SI-07's
      remainder, 25 Nov
    Status: open (25 Nov)
    When: M22, world

  @PV-01 @P2 @requirement
  Scenario: The Alchemist
    Wanted: **The Alchemist:** collect three plants, experiment, discover a preparation, reproduce it, use or sell it.
      Exists: gather (growing.kyr), make_remedy/make_plain with a check that can spoil (making.kyr), trade. **Missing,
      smallest generic:** `knowsRecipe(member, recipe)` and an `experiment` action that asserts it (a Kyr library
      pattern; existing recipes start known)
    Status: open · progress (15 Nov)
    How: pinned, test/small/alchemist (`undiscovered` recipes, `knowsRecipe`, `experiment` in making.kyr;
      mission-21/verb-pins.md); open: the walk through the page
    When: M21, authoring

  @WD-04 @P2 @direction
  Scenario: No price follows a country's want
    Wanted: No price follows a country's want: a merchant's stock and prices are by trade, the same wherever it is;
      salt is as cheap where it is short as where it is boiled
    Status: open (17 Nov)
    How: a finding for the slice's salt road
    When: M22, trade

  @OR-2963 @P2 @requirement
  Scenario: A store's trade leads with what it sells, not with the company's own kit
    Wanted: A store's trade leads with what it sells, not with selling what the company wields and wears: at Cedric's
      store (s0) the first of ten pages is four Sell rows, a battleaxe, chain mail, a torch and a ten-foot pole, and the
      counter begins on the second, so an aim-follower took it for a store with nothing to buy (cold round D1, T13);
      a careful reader paged through all ten and back to find selling again (D2, T11 to T16 and T36 to T48) |
      cold rounds D1 (the Spectrum) and D2 (the painted page), 29 November
    Status: open (29 Nov)
    How: TradeQuestion.rows orders the sales first (src/frame/trade-question.ts); the counter first (or what the
      company came for, an aim's want, then the counter), the sales after it, each still a page at a time, held by a
      case of test/small/trade-question for both clients
    When: M22-beta, Game

  Scenario: leads a trader with Trade only for a trade worth making, draws nothing dearer than the purse
    Spec: test/features/choice/offered-afforded.pin.test.ts
    In: Choice & Consequence › Nothing offered that cannot be paid for
    Test: leads a trader with Trade only for a trade worth making, draws nothing dearer than the purse

  Scenario: eats a ration within the hour of each descent
    Spec: test/small/hungry-below.test.ts
    In: below, out of the day
    Test: eats a ration within the hour of each descent

  Scenario: goes hungry down there with nothing to eat
    Spec: test/small/hungry-below.test.ts
    In: below, out of the day
    Test: goes hungry down there with nothing to eat

  Scenario: goes down fed when rations were bought with the last one's coin, and hungry when not
    Spec: test/economy-teeth.test.ts
    In: an expedition changed by what the last earned and spent
    Test: goes down fed when rations were bought with the last one's coin, and hungry when not

  @OR-5443 @P1 @requirement
  Scenario: is saved for, bought, and changes the expedition after
    Spec: test/worth-saving-for.test.ts
    In: something in the first town worth saving for
    Test: is saved for, bought, and changes the expedition after
    Status: closed (1 Dec, boredom2-1201): the Company's old hand, a cleric of the fourth rank, comes up to the board's
      fire on the company's first return. Her hire rose from 150 to 300 coin in r5. She waits until the purse holds it
      (data/generation/town/notice.kyrt, returnveteran). In the original s0 reading at 150, the company saves for four trips,
      takes her on, and on the sixth trip fights the band it had gone round without her. The economy's flatness
      is read against the same life without her (OR-6800): on s15, 119 coin piled at the fifth return against 579
      (doc/design/economy-1201.md (archived: docs-prune-2026-12-28))
    When: M22-beta, Game

  @OR-7946 @P2 @direction
  Scenario: Default prices from victory points
    Wanted: A thing's default price derived from its measured victory points, coherent across the catalog; an author
      may override with a reason | the owner, 7 December
    Status: open (7 Dec)
    When: M22-beta, Game

  @OR-13426 @P2 @defect
  Scenario: The haggle stands before the wares it would lower
    Wanted: "Haggle with Cedric", an even chance and one try, was alone on the last of five pages of his goods, past
      every one that it would lower. It is the first row of what he sells, after the aim's own ware alone | the careful
      reader's cold play, 29 December (v3-16, P98)
    Spec: test/small/trade-question.test.ts
    In: trade's question
    Test: lists a long counter as one item, buying first, the turn to selling its own row, and Back none
    Status: closed (29 Dec, homecoming-1229)
    When: M22-beta, Game

  @OR-13427 @P2 @defect
  Scenario: A favour that lowers a trader's prices is offered before the sale it would lower
    Wanted: "Tell Cedric of the hides" stood first in his talk only when everything had been bought, and he thanked the
      company with kinder prices that it had no more use for. While it would bring his prices down it stands before
      Trade and before what is sold there, after what the page led to him for | the careful reader's cold play, 29
      December (v3-16, P105)
    Spec: test/small/noticed-by-a-calling.test.ts
    In: what a calling notices
    Test: is what a trader's talk opens on, before Trade and what they ask to be asked, while it would lower their prices
    Status: closed (29 Dec, homecoming-1229): read from the act's changes in this world, not by its name (Knowing.cheaper)
    When: M22-beta, Game
