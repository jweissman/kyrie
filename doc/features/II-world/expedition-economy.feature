# II. World › Exploration and adventure sites.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Preparation, light, supplies, wounds and retreat in how exploring goes

  @OR-7354 @P1 @requirement
  Scenario: Coin rises over the first expeditions, so that going on pays
    Spec: test/features/world/the-first-level-pays.pin.test.ts
    In: World › The first level pays
    Test: holds the debt and half again on each of the page's seeds, and less than half the second level
    Status: closed (3 Dec, economy-1203): the barrow's first level held 69 to 107 coin, coin and what a dealer pays
      together, on three of the page's four seeds (pufopude 222, by a camp's draught and elixir); the debt's fifty
      came within the first return of two debt lives in four (39 and 44 of 50). Its grave goods (each deep purpose's
      negligible valuables, 6–10 worth to 14–20), the coin in its rooms (DeepPacing.purse, 1 to 4 before depth and
      generosity) and the first level's tally jobs (6–12 to 10–16) now make it 94 to 253 (s0 77 to 113, still in
      take1's 26–250). Held by the world gate's economy group (scripts/quantity/earnings.ts, its own nightly job): 32
      lives, every origin on the four page seeds and the mage, thief and monk, three careful expeditions each. First
      expedition home richer: 100% (each life's net +12…+155 before, +15…+168 after); debt lives whose first return
      holds the fifty: 50% → 75% (talirawe 48); second return buys a ware the first could not: 75% → 78%; the median
      first return's purse 65 → 72, held 26–250 (poor at the start). The second trip's remainder is OR-7390
    When: M22-beta, World

  Scenario: The purse walk sells what it found below and keeps the kit a life fights in
    Spec: test/small/expedition-selling.test.ts
    In: the purse walk's selling and buying
    Test: sells what was found below, never the kit a life set out with nor the gear it goes down with
    Status: met (8 Dec, purse2-1214; the buglist's OR-8016, closed there on this spec): the world gate's purse walk had sold a mage's staff and spellbook, a thief's
      tools and a warrior's mail after the first trip, and bought eight torches where it wanted two, the companion's
      pack not counted; it sells only what was found below (QuantityExpeditions.sold) and counts every pack of the
      company (QuantityHoldings.count; the spec's second test: counts a companion's pack as the company's)
    When: M22-beta, Instruments

  @OR-7390 @P1 @requirement
  Scenario: A second expedition into the halls brings home more than it cost, as every calling
    Wanted: A second expedition into the halls brings home more than it cost, as every calling: the world gate's
      economy group (scripts/quantity/earnings.ts) finds the second return able to buy nothing the first could not
      on 7 of 32 lives (poorer than the first on 6), the thief on three of the four page seeds (talirawe 55 → 37,
      nuvabefu 83 → 63, tazegoze 49 → 23), the monk on pufopude (68 → 42, fallen on the third), the lost on
      talirawe, the order on tazegoze: about 27 coin spent on bandages, a draught, a firebomb and torches before
      going down, and the halls' first band turning a lone company home with nothing. Wanted: the second level's way
      in yields something to a company that turns back (a find near its stair, the first level's renewed bounty), or
      the careful policy prepares by what the last trip used; acceptance: the economy group's "second return buys a
      ware the first could not" at 90% | the economy measure, 3 December (economy-1203)
    Status: open (3 Dec; 7 Dec, purse-1213: 72% → 78%, over the nightly's band of 75, short of the 90 asked). Read on
      7 December, the second trips that came home poorer had met the first level's newcomers, two gnoll warriors moved
      into the way in where its first dwellers fell, on three of the four page seeds (the workings, the singing halls
      and the waterworks; the barrow's were diggers since OR-6805): a company fought them, came home hurt with nothing,
      and had spent its draught and bandages (talirawe's warrior 107 → 74, nuvabefu's thief 71 → 38). Those three
      purposes' incomers are now diggers too, two gnoll commoners (data/generation/deep/deep.json, singing.json,
      waterworks.json): talirawe's warrior 107 → 230, pufopude's order 57 → 179, map 130 → 252, monk 61 → 193. Left: a
      lone mage or thief on the barrow gains nothing on its second and third trips (tazegoze 38, 39, 34 and 48, 49, 44:
      every band below reckoned mortal and gone round), nuvabefu's mage 50 → 17, pufopude's mage 65 → 66; and three
      lives whose purse grew past no ware's price (nuvabefu's map 131 → 220 and tazegoze's lost 122 → 192, the town
      selling nothing between 120 and 250; nuvabefu's thief 71 → 87, nothing between 70 and 100). 7 Dec, purse2-1214:
      78% → 75% → 78%, the measure made sound and the barrow's diggers made to carry what they dig. The measure first
      (OR-8016): its policy had sold the kit a life set out with (tazegoze's mage sold her staff, cloth and spellbook
      after the first trip) and, not counting a companion's pack, bought eight torches where it wanted two; kept and
      counted, the reading fell to 75 (the mages and thieves rose: nuvabefu's mage 40 → 124, thief 40 → 125, tazegoze's
      thief 28 → 36; tazegoze's four warrior and monk lives fell, 84 → 80, their second trip's fight at the halls' stair
      going badly by the dice, the company run back up and its steps spent). The 120–250 gap is the measure's: its
      question names a hand, and the Company's old hand (TownReturn.fee, 200) is now read among the wares
      (nuvabefu's map 128 → 205). The world: the barrow's gnolls come in "to dig at the dead", and carry what they dug,
      the barrow's own finds of their tier (DeepGroup.dug, data/generation/deep/barrow.json), not comfrey and spikes:
      +4 to +9 on the lives that beat them. Left at 25 of 32: tazegoze's wanderer, debt, order (84 → 84, 93 → 93,
      84 → 82) and monk (71 → 78), the halls' stair a lottery for a first-level pair; tazegoze's mage 28 → 11 (a lone
      mage of four hit points reckons every band mortal, and the camp's pack lay in a living band's lair until her
      third trip); pufopude's mage 55 → 54; talirawe's lost 84 → 81. 8 Dec, purse2-1214: the town's dealer keeps one
      wonder worn between the greater potion and the wand, a ring of strength (150) or boots of swiftness (200), rolled
      on Deem's keptWonders by the town's own key (ReferenceSettlement.wonder), and the careful company buys it once the
      Company's old hand is taken on (QuantityWorn); over the seven reference lives the fifth return's pile falls from
      272 to 120 (main 239), saved 43%, spent 81; the economy group stays 78%

  @OR-7451 @P1 @requirement
  Scenario: A new life's purse is the wealth chart's, by standing and level
    Spec: test/features/world/the-purse-by-standing.pin.test.ts
    In: World › The purse by standing
    Test: sets a commoner out with nothing at level 0 or 1
    Status: closed (4 Dec, purse-1204): the owner's play, 4 December ("commoner should start with literally nothing.
      Hero has maybe 5gp at level 0 ... Aristocrat can start with 10k gp ... Prince should not have monetary
      constraints"). One Deem table, data/generation/tables/wealth.json, by standing and level 0–20 (the rise the
      DMG's "Starting at Higher Level", low-magic column, at its dice's mean): commoner 0, hero 5, aristocrat 10,000,
      prince uncounted (a purse of 1,000,000 no price reaches, said "Purse not counted" by every client). A life that
      chooses its standing sets out with the chart's coin (Standings.started), its trade's coin not added (charted).
      The hero's own five coin, today's default start, is OR-7518; the aristocrat's debt clock OR-7517; the prince's
      means between kingdoms OR-7516
    When: M22-beta, World

  @OR-7516 @P2 @direction
  Scenario: A prince is limited by what passes between kingdoms, not by coin
    Wanted: The prince's purse is not counted (OR-7451); its constraints are inter-kingdom (the owner, 4 December:
      "Prince should not have monetary constraints (or rather they are inter-kingdom … constraints)"): favours,
      treaties, levies and a rival's claim, measured as world facts the engine shows in place of a purse. The owner's
      OR-7490 and OR-7491 hold the prince's direction; this row joins them when they land
    Status: open (4 Dec)
    How: acceptance: each standing's new life starts with its chart's purse, the first town's hires priced so a
      commoner or hero can afford one mediocre companion at most after a first expedition; the world gate's economy
      bands hold or are re-reasoned
    When: M22-beta, Game (active direction 2)

  @OR-7436 @P2 @requirement
  Scenario: An inn's larder and a general store rolled, not looked up
    Wanted: innStock is a template now (rations' price and count by the settlement's size, as the table had them);
      its draw should vary by season, by what the settlement lives by and by the roads' tolls, so that a larder can be
      short; general-stores.json's stock by size is the same shape and becomes a template beside it | the Deem clearing-house, 4 December (doc/architecture/audits/deem-content-2026-12-04.md)
    Status: open (4 Dec)
    How: dice in the innStock template, drawn under each settlement's own key (no other draw moves); the world gate's
      economy group read before and after
    When: M22-beta, World



  @OR-7517 @P2 @requirement
  Scenario: The aristocrat's creditor asks what a house of ten thousand coin would feel
    Wanted: The aristocrat now sets out with 10,000 coin (OR-7451), and the house's creditor still calls for 100 on the
      fifth day (data/standing/aristocrat): a debt paid without a thought, its clock no pressure. Wanted: a debt
      sized to the house (a share of its wealth, or what coin cannot settle: a marriage, a favour, a name), so that
      the fifth day is still a decision | purse-1204, 4 December
    Status: open (4 Dec)

  @OR-7518 @P1 @requirement
  Scenario: The hero, today's start, sets out with the wealth chart's five coin, and the world answers it
    Wanted: The chart's hero row (5 coin at level 0–1, OR-7451) for the default start, with the first town's hires
      priced so a hero affords one mediocre companion after a first expedition and not two, and a way through the poor
      start. Tried on purse-1204 (CI run 47263294838): with travellers at 45 and the ledge's companion come down for a
      10-coin share of the take, owed and not paid before, the world gate's economy group held unwidened (first
      expedition richer 100%, second return a new ware 69% as on main, debt lives holding the fifty 100%, median
      first return 76, no life fallen; alone at five coin 14 of 32 had fallen). But about 80 specs in 35 files script
      a hero's start on the origin's coin and a six-coin hire (the golden walks and their kept traces, the iscoed,
      weir and sea-gate cold-play routes, lantern, store wares, the first dungeon, the reference loop): each to be
      walked again on five coin and re-pinned, or given its purse by the spec. Acceptance: the default start's purse
      the chart's, those specs green, and the economy bands held unwidened | purse-1204, 4 December
    Status: open (4 Dec)

  @OR-7715 @P2 @direction
  Scenario: The five colours as economies, shown in one settlement
    Wanted: Five countable, spendable resources, one per colour (meat, gold, herbs, rumours, ancient coins); action
      points a productive budget; a five-way tournament of conversions; wondrous things only for ancient coins;
      settlements as networks of productive institutions; the demo one settlement, a daily budget, a safe house and a
      findable dungeon | the owner, 5 December (doc/design/direction-2026-12-05-five-colours.md, on dirs-1205); beside
      OR-1206
    Status: open (7 Dec, register-1207)
    How: a design note mapping it to the engine first, then stages; held for the next sprint
    When: M23, Game

  Scenario: holds the debt and half again on each of the page's seeds, and less than half the second level
    Spec: test/features/world/the-first-level-pays.pin.test.ts
    In: World › The first level pays
    Test: holds the debt and half again on each of the page's seeds, and less than half the second level

  Scenario: sets a commoner out with nothing at level 0 or 1
    Spec: test/features/world/the-purse-by-standing.pin.test.ts
    In: World › The purse by standing
    Test: sets a commoner out with nothing at level 0 or 1

  Scenario: charts a hero five coin, and keeps today's start the origin's until the hero's own comes (OR-7518)
    Spec: test/features/world/the-purse-by-standing.pin.test.ts
    In: World › The purse by standing
    Test: charts a hero five coin, and keeps today's start the origin's until the hero's own comes (OR-7518)

  Scenario: sets an aristocrat out with ten thousand
    Spec: test/features/world/the-purse-by-standing.pin.test.ts
    In: World › The purse by standing
    Test: sets an aristocrat out with ten thousand

  Scenario: counts no purse for a prince: the world holds more than anything costs, said as uncounted
    Spec: test/features/world/the-purse-by-standing.pin.test.ts
    In: World › The purse by standing
    Test: counts no purse for a prince: the world holds more than anything costs, said as uncounted

  Scenario: rises by level as the Dungeon Master's Guide's starting wealth does
    Spec: test/features/world/the-purse-by-standing.pin.test.ts
    In: World › The purse by standing
    Test: rises by level as the Dungeon Master's Guide's starting wealth does
