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
    Status: open (3 Dec)

  @OR-7451 @P1 @requirement
  Scenario: A poorer start, by standing, on a wealth-by-level chart
    Wanted: Starting wealth by standing and level, on one chart (the owner's play, 4 December: "you need a much poorer
      start by default"): a commoner begins with nothing at all; a hero with perhaps 5 gold at level 0; an aristocrat
      with 10,000, so that the economy at that level can be tested; a prince with no purse to count, his constraints
      those of kingdoms (banks, taxes, the council). The chart rises by level as a wealth-by-level table does, held in
      Deem. With so little, only a few mediocre companions can be hired at first | the owner, 4 December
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
