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

  Scenario: The next descent can bring out more
    Spec: test/small/haggle.test.ts
    In: saving for a second descent
    Test: buys a ring that helps force a door and carry the spoils out

  Scenario: Protection for a lightly armed delver
    Spec: test/small/haggle.test.ts
    In: saving for a second descent
    Test: lets a thief improve protection without buying heavy armour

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
      selling nothing between 120 and 250; nuvabefu's thief 71 → 87, nothing between 70 and 100).
      R5, hosted earnings jobs 156626036960 (main 6feae5c96) and 156629525833 (1e319a452). With the same
      purses in all 32 lives, 21 → 27 second returns bought a wider choice (66% → 84%). Trader 2 stocks
      silvered bracers at 80 and a ring of strength at 150. Each works when worn (test/small/haggle).
      All first trips paid, three of four debt lives could pay and the median first purse was 85.
      Still short of 90%. Pufopude and tazegoze mages gained 11 and 1. The talirawe map, nuvabefu
      mage and tazegoze thief lost 22, 33 and 33. These readings precede the cloak correction OR-10335.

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
      short; general-stores.json's stock by size is the same shape and becomes a template beside it | the Deem clearing-house, 4 December (doc/architecture/audits/deem-content-2026-12-04.md (archived: docs-compact-2026-12-28))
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
      findable dungeon | the owner, 5 December
      (doc/design/direction-2026-12-05-five-colours.md (archived: docs-prune-2026-12-28), on dirs-1205); beside
      OR-1206
      Archaeology (21 Dec, C14): a unit of the blue resource may pay for an exchange or stand for informational
      capital, but never stands in for the specific proposition the character has learned | the owner's archaeology,
      21 December (asks/2026-12-16-archaeology.md, C14).
    Status: open (7 Dec, register-1207)
    How: a design note mapping it to the engine first, then stages; held for the next sprint
    When: M23, Game
    Note: 13 December, the owner: the five as the core of a simpler game (OR-8559): "gold or [local currency],
      meat/rations, herbs/also rations sometimes, ancient coins, 'rumors' … a number of economic engines which involve
      their transformation, cost daily fatigue points, and make possible economic development" (asks/2026-12-13-priest-plates-simplicity.md (archived: docs-decisions-2026-12-28))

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

  @OR-8170 @P1 @requirement
  Scenario: The first expedition makes the second: a choice in town changes the preparation, the preparation the trip
    Wanted: Conversion, the missing proof of the owner's open-ended cold play
      (doc/reviews/2026-12-08-open-ended-playthrough.md (archived: docs-prune-2026-12-28),
      Copilot, careful cold play, 8 December): coin appeared but no purchase changed an expedition's outcome. From
      Elara's house in Broadbourne: Petronel's five-coin map reveals a way or a warning that changes the woundwort
      trip; the woundwort brought home changes Elara's, a companion's or a patient's situation at once; success in the
      woods opens a way, a person or a job the first trip had not. Acceptance: a seeded headless walk from Elara's house
      that buys the map, gathers woundwort and returns, each step read later by the world (a way, a price, a person),
      and the same walk without the map the poorer for it | the open-ended playthrough, 8 December
    Status: open (11 Dec)
    When: M22-beta, Game

  @OR-8617 @P1 @direction
  Scenario: The economy reduced to a few loops, and the story gated on them
    Wanted: Rewards small and mixed: one or two gold a fifth of the time, else meat, herbs, ancient coins or rumours;
      simple processes paid in fatigue that raise a stock or start a flow; the surplus invested many ways (rations at
      the least, a safe-house bought and improved, a base for agents acting for the company); the first dungeon, a
      place to heal and rest and the safe-house's first steps always open, the story's later parts behind resource
      loops. First a design on paper of the loops and their gates, proved on a tabletop before the engine | the owner,
      15 December (asks/2026-12-15-standings-tethys-economy.md (archived: docs-decisions-2026-12-28))
    Status: open (15 Dec)
    When: M22-beta, Game

  @OR-8737 @P2 @requirement
  Scenario: The simplified economy's tabletop resources, a first slice
    Wanted: "I'd love to see progress on the simplified economy with tabletop-style resources" (OR-8617: a few loops that
      gate the story, designed on paper and proved on a tabletop first; the five colours as a hypothesis). A first slice:
      the resources and their loops written down as a tabletop sheet, then played by the bots over five expeditions | the owner, 19 December (asks/2026-12-19-opening-variation-economy.md (archived: docs-decisions-2026-12-28))
    Status: open (19 Dec)
    When: M22-beta, World

  @OR-10550 @P1 @requirement
  Scenario: The second rung comes within six expeditions, and the fifth is worth making, over eleven lives
    Wanted: The purse was read over three lives, and three are a lottery: s0's after five trips read 295, 119 and 818
      under changes that hardly touched a fight of the first level. Over eleven the median purse is 249 after five
      (main's 140), and the second rung comes after seven expeditions (main's twelve), against the band of three to
      six (OR-1124): unmet. The fifth brings home 48, against 26 (OR-1622): met. The rung is one of prices, its first
      ware at 300 coin, and not a level of experience: the 1,000 experience of the second level comes at a median third
      trip (two to five). With a night slept where the page says so (OR-10570) and a way round the second level's first
      room (OR-10610) the median purse was 252 and the rung read six, by three coins. With each band gone home to its
      lair by the next dawn (OR-10660) the median purse is 508 and the rung reads five, and still five with any one of
      the eleven lives ruined; no trip fights nothing, the fifth brings home 152, falls are two of eleven, and the
      eleven purses sum to 5,411. To close: the world gate's own reading on main within three to six; it holds the two
      readings by ratchet until then
      | the lead, 28 December
    Status: open (28 Dec)
    When: M22-beta, Game

  @OR-11050 @P1 @requirement
  Scenario: What a week gives and takes of each of the five colours is read over lives nobody plays
    Wanted: DR-381's reading before its numbers: over a few seeds and callings, a week each, what was gained of meat,
      coin, herbs, rumours and ancient coins, on what it was spent, whether it was gone out for again, and where it
      only piled up. Said, and never a gate; on no page
      | the lead, 28 December (asks/2026-12-23-long-horizon.md), under DR-381
    Spec: test/woods-go-on.test.ts
    In: the old woods
    Test: are gone back to for a draught, and again once it is gone
    Status: closed (28 Dec, loops2-1228): `bun scripts/five-loops.ts`, some ten minutes for its six lives, in no lane.
      Its spec holds the reading to one herb and one draught carried and gone: it had looked for them on the
      company's creatures, which own nothing, and read none in a week of any life. The numbers and what is made of
      them: doc/design/proposal-2026-12-28-five-loops.md
    When: M22-beta, World

  @OR-11051 @P1 @requirement
  Scenario: The herbs on the ride are gone out for again: a bunch is a draught, and grows back
    Wanted: Of the five, the herbs' loop is the nearest to closing (OR-11050): they grow an hour from the town, they
      grow back, and nobody in it asked for them but to buy a bunch for a coin. Wanted: whoever knows herbs asks for
      them, near where they grow, and gives for them something the next descent spends
      | the loops builder, 28 December, from OR-11050's reading
    Spec: test/woods-go-on.test.ts
    In: the old woods
    Test: are gone back to for a draught, and again once it is gone
    Status: closed (28 Dec, loops2-1228): from the morning after the first descent a company in the town with no
      draught of the kind has it for an aim to ask the dealer, who says it unasked; a bunch picked on the ride is
      steeped into a draught for no coin; it is up again the third dawn, as often as it is picked, but not in winter;
      and it is an aim by daylight alone and never below
    When: M22-beta, World

  @OR-11054 @P2 @requirement
  Scenario: Meat is gone out for: what is hunted feeds the next trip
    Wanted: Rations are bought with coin or given in thanks, and eaten: in the week's reading (OR-11050) no life of
      sixteen went out for food twice, and one that keeps to the page is hungry from its second or third day.
      Acceptance: in half the lives of the reading food is got out of the town, eaten, and gone out for again
      | the loops builder, 28 December, from OR-11050's reading
    Status: open (28 Dec)
    When: M22-beta, World

  @OR-11055 @P2 @requirement
  Scenario: A rumour is worth something to someone else
    Wanted: Rumours are heard and followed, and that is their whole use: three in four of a week's still lead somewhere
      nobody has gone at its end, and no one takes one in payment. Acceptance: someone in the first hex gives a thing
      for a place told of, the place still known after (OR-7715's archaeology: never the proposition itself spent),
      and the reading shows it asked for | the loops builder, 28 December, from OR-11050's reading
    Status: open (28 Dec)
    When: M22-beta, World

  @OR-11056 @P2 @requirement
  Scenario: The old makers' coins are in the world, and wondrous things cost them alone
    Wanted: No ancient coin was come by in any of the reading's weeks (OR-11050): nothing in the first hex gives one,
      and the town's wondrous wares are priced in common coin, against DR-084. Acceptance: the first deep holds some,
      one ware in the first town is had for them and for nothing else, and the reading shows both
      | the loops builder, 28 December, from OR-11050's reading
    Status: open (28 Dec)
    When: M22-beta, World

  @OR-11057 @P3 @requirement
  Scenario: What is gathered in the wild is wanted too, not only the bunch on the ride
    Wanted: Two lives of the reading's sixteen gathered plants wherever they found them, and carried most of them to
      the week's end: the draught is steeped of what was picked on the ride alone, so that the dealer's own dried
      bunches, a coin each, are no way round a draught's price. Acceptance: whatever the company has gathered itself
      serves, and what is bought does not | the loops builder, 28 December, from OR-11050's reading
    Status: open (28 Dec)
    When: M22-beta, World

  @OR-11670 @P2 @requirement
  Scenario: One thing seen, earned over two outings and used on the next
    Wanted: The company sees a thing worth having before it can pay for it, knows what it is short of, comes home the
      second time able to buy it, and on the outing after does with it what it could not do before; and again as
      another calling, with another thing | a review the owner passed on, 25 December
      (asks/2026-12-25-twenty-problems.md; DR-433, 19)
    How: one led life on the installed world, held by its receipts: the thing seen, the price, the purse at each
      homecoming (scripts/quantity/earnings.ts), the buying, and the act the thing made possible
    Status: open (25 Dec): of a hundred lives, 69 can buy a new ware at their second homecoming, where 75 is asked.
      Derisked (26 Dec, savings-1226; doc/architecture/mission-22/beta/2026-12-26-worth-saving-for.md): a dear thing
      taken on account, half down and half by market day, is recommended. Its errand holds in a tiny world
      (test/small/on-account, its rules in the spec alone); careful lives pay by the second homecoming in 9 of 12; led
      lives mostly come home too poor to begin, so OR-12210 came first (closed 26 Dec).
      Read again (28 Dec, economy-1228): 81 of a hundred of the gate's 32 lives, from 72. Part of the shortfall was the
      reading's own (OR-13000, OR-13003, OR-13005), part the world's (OR-13001, OR-13002, OR-13004): the robbers'
      captain, heard on tazegoze's first outing, is named at the inn and beaten on the second with the Company's hand.
      Still wanted: a led life in which one thing is seen, bought at the second homecoming and used on the third
    When: M22-gamma, World

  @OR-10693 @P3 @requirement
  Scenario: The world gate reads a life that speaks before it fights
    Wanted: The careful lives speak only to what could kill them. They attack 139 times and use words seven times, though words are offered at the top of the page to every band that hears them; made to speak first, the same lives attack 92 times, go as deep, and bring home less coin and more experience | talk-1228, 28 December (the eleven careful lives, five expeditions each)
    Status: open (28 Dec): acceptance: the world gate reads a life that speaks before it fights beside the one that fights first
    When: M22-beta, Instruments

  @OR-13156 @P1 @defect
  Scenario: A light falls with whoever bears it: out while they are down, said to be, and burning no further
    Wanted: a candle with 30 minutes left at 12:42; "It is pitch dark" at 12:57, its bearer down, with no word of the
      candle; and at 1:18, in the same dark, "Your candle burns down to nothing" | impatient-presser-v3-10, P84 to P103,
      28 December
    Spec: test/small/light-fallen.test.ts
    In: a light whose bearer falls
    Test: is out while they are down, and the dark says whose it was
    Status: closed (28 Dec, cold15-1229): the ruling that a flame falls with its bearer (OR-11588) stands, and is one
      account: the dark says "You have fallen, and your candle is out.", the light and the pack say so with what is left
      of it, it burns no further while they are down (FieldUse.held) and is alight again when they are up. A conjured
      light still hangs on
    When: M22-beta, World

  @OR-13280 @P1 @requirement
  Scenario: The loop closes for whoever follows the page, wherever a life begins
    Wanted: A life that takes the page's lit row goes down into a ruin, comes home, uses the town and goes down again,
      in every country the site hands out and in countries drawn at random, whatever its calling and standing. Read by
      a measure of its own beside the quality gate's (the share that close it within 120 steps, the steps at the
      middle, and where each of the others stopped), a ratchet that only rises. Acceptance: 95 lives of 100, and none
      stopped for want of a way on
    Status: open (28 Dec): of the 17 lives the blind players had, 16 closed it, in 24 to 107 steps, 63 at the middle,
      and from the town back to the ruin in 5 to 60; one fell in the first ruin. Of seven others begun by hand five
      went round four to seven times in 260 steps, one fell (OR-13287) and one was led nowhere (OR-13286). Measured each
      night since (scripts/census/loop.ts, held by ratchets loop.closed, .presses, .homecoming and .nowhere): 16 lives of
      16, in eight countries, two callings to each, in 23 to 157 presses of the page, 70 at the middle. What is left of
      the acceptance is the two rows named, and a hundred lives
    When: M22-beta, World

  @OR-13281 @P1 @requirement
  Scenario: The loop closes for a reader who looks about
    Wanted: A scripted reader who opens each fold of a page once, speaks once to everyone met and asks what is marked,
      and only then takes the lit row, goes round the loop inside a sitting. Its presses to the first ruin, home, a
      service and the ruin again are kept as numbers that only fall, so that a blind play is no longer the first to
      say that a town is long. Acceptance: round within 100 presses of setting out
    Status: open (28 Dec): of 17 blind plays 2 went round, at their 117th and 144th commands; 31 commands in 100
      opened, turned or closed a page or a fold. The scripted reader is written and read each night (ratchets
      loop.read closed, .read presses and .turning): 8 lives of 8 went round, in 60 to 404 presses, 149 at the middle,
      and 54 presses in 100 did nothing but turn a page
    When: M22-beta, World

  @OR-13282 @P1 @requirement
  Scenario: The game knows where the company is in its outing
    Wanted: One reading of the outing, from what the world holds: making ready, below, on the way home and why (down,
      hurt, weary, hungry, a level earned, out of light, done, or a pack that will hold no more: OR-13340), at home and
      what is owed there, a sale among it: a share of a pack sends nobody home. The page, the lead and the aside ask it, and one search finds the row it
      goes home by. The rules that each found out their own part are deleted as it answers for them (AimNeeds' down,
      weary, hurt, hungry and grown, AimCare, AimHurt, AimGrown, CompanyBed). DailyNeeds keeps its words and asks the
      outing for its reason; the routes past a band (WayPast) and who sells a light stay. Hurt begins at half below and
      ends at three quarters once home; no rest is led to for a scratch before a band; of a healer and a bed, the nearer
      by presses, else the bed. Acceptance: no other file of src/presentation decides why the company should go home or
      by which row, held by a small spec, and there are fewer lines than before. In order: the one search, and no more
      unless it comes out smaller; then the reasons; then what is owed at home (OR-13283)
    Status: open (28 Dec): decided in 9 places and searched for in 5, about 650 lines that would go. Landed: the one
      search (Homeward), and one reading of two reasons, hurt and a full pack (Outing, a record a page: OR-13331), with
      AimHurt and the four other measures of a hurt deleted. At home the measure is three quarters for each of the
      company, and with no healer known the page leads to somebody who may say where one is (test/asked-after). Left:
      down, weary, hungry, a level earned, and what is owed at home (OR-13283)
    When: M22-beta, World

  @OR-13405 @P2 @defect
  Scenario: An aim said as a row names its place with the word that belongs before it
    Wanted: The brothers' letter given, the first row on the green was "Resolve to find what is written the stair under
      the fallen stones of who made the place": the place had been put for "there" with nothing before it | the village's
      specs, 28 December
    Spec: test/small/aim-row-act.test.ts
    In: the row that takes an aim up
    Test: reads an act only from a verb that bids, never from a name or a statement
    Status: closed (28 December, village-7): the place is searched, or gone to, or else a thing is done at the place
      (AimSaid.placed); the brothers' aim asks for what is written there to be read, and its row names the place so
    When: M22-beta, Game

  @OR-13340 @P1 @requirement
  Scenario: A pack that will hold no more is a reason to turn back
    Spec: test/small/full-pack.test.ts
    In: a pack that will hold no more
    Test: is a reason to turn back, said with who buys, the errand kept and led to again once it is sold
    Status: closed (28 Dec, fullpack-1): four readers of eight went on from the founder's silver into the deep after
      their own errand, laden, and were home at the 100th press to the 241st. Whoever carries more than they can, of
      what a buyer known at home would take off them, is led home from wherever they stand, and told why and who buys;
      the errand is followed still, and led to once it is sold. It bars nothing, a pack of what nobody buys sends
      nobody, and an aim that will not wait comes first. The four go down again at 68, 67, 62 and 59 presses
    When: M22-beta, World

  @OR-13283 @P1 @requirement
  Scenario: Coming home is one page: the hurt seen to, the finds sold, whoever waits told, and what is next
    Wanted: A company home from a ruin sees on one page what is owed there: a healer and a bed at their price, what was
      found and what it would fetch, sold together in one press, who waits to hear of it, and two or three things to set
      out on next, one of them not the ruin they left. Acceptance: hurt, laden and tired to whole, paid and on the road
      again within 8 presses, on the page's four countries
    Status: open (29 Dec): from about thirty commands in the two blind plays that did it, to eight at the middle of
      forty-seven homecomings of sixteen led lives, twenty-seven of them within eight. The first of a life takes six at
      the middle, a later one nine; the longest, eighteen, is a mage's, hurt, with a level to take. Food is bought at
      one press now (OR-13425). Left: a level's pick is a press for each of the company; a find a story asks after is
      sold by itself; and a sale led to within a talk is two presses, by Trade (DR-405)
    When: M22-beta, World

  @OR-12478 @P2 @requirement
  Scenario: The reader's homecoming is counted as the led one is
    Wanted: The loop's census reads the presses from home to going down again, and the needs still unmet, only of whoever
      follows the gold; whoever looks about spends 31 of them at the middle, read by hand, and no night holds it. Both
      are read of the readers too, the presses of a talk they chose to have counted apart from those that turn pages or
      go from place to place, and both are held by the night | a review the owner passed on, 29 December
      (asks/2026-12-29-one-act-known-by-all.md, DR-544)
    How: scripts/census/loop.ts, LoopWalk's uses; then the longest case by hand: a hurt mage with a level to take
    Status: open (29 Dec)
    When: M22-beta, Instruments

  @OR-13425 @P1 @requirement
  Scenario: As much food as a company lacks is bought at one press
    Wanted: food for two goings below, and the meal a hungry company goes without, were two and three presses of a
      homecoming, one ration each. One act buys as many as are lacked, as far as the coin and the sacks allow, its row
      saying how many and their price together, on the page, at the counter and in the talk; one is sold by itself still
      | OR-13283's homecomings read press by press, 29 December
    Spec: test/town-first.test.ts
    In: a town come home to
    Test: with the meal it goes without, at one press, one gone hungry
    Status: closed (29 Dec, homecoming-1229): services.kyr's buy_lot; only of rations, the one good a company runs out of
    When: M22-beta, World

  @OR-13428 @P2 @defect
  Scenario: A company does not set out under the open sky at night from a town with a bed it can pay for
    Wanted: a thief with 204 coin was led out to the woods at midnight, past a bed the same page offered; of the
      fifty-seven goings out of sixteen led lives, two were from such a page. At night the bed is led first, then the
      road by day; never for what lies under the town, nor while something presses, nor where no bed can be paid for.
      One who leaves in the evening may still arrive after dark | loop-needs-1231, 29 December
    Spec: test/town-first.test.ts
    In: a town come home to
    Test: is not left by the road at night, while it has a bed the company can pay for
    Status: closed (29 Dec, homecoming-1229): TownFirst; the aim's gold stands after it, as after a sale
    When: M22-beta, World

  @OR-13188 @P1 @requirement
  Scenario: All that was found is sold to whoever here buys, in one press that says how many things and the coin
    Wanted: nine finds of 91 coin were nine presses of a warrior's homecoming (talirawe, led by the page), and a warrior
      of pufopude went out again with twelve of 206 unsold. One row sells a buyer everything the company found that they
      take, as far as their coin goes; never a thing worn or that could be, nor what an aim, a story or somebody else
      still asks after; and each thing is still sold by itself | loop-home-1229, 28 December
    Spec: test/small/finds-sold.test.ts
    In: all that was found, sold at once
    Test: brings that coin from the buyer, gives them every thing, and says so
    Status: closed (28 Dec, loop-home-1229): the first row of the buyer's side of Trade; the things and what each brings
      are said as they are sold
    When: M22-beta, World

  @OR-13189 @P1 @requirement
  Scenario: A talk led for what was raised with the company opens on it
    Wanted: a storekeeper led for the man her counter remembers opened on twelve other things of hers, one a press, and
      he was on her second page (OR-13283's homecomings read press by press) | loop-home-1229, 28 December
    Spec: test/small/raised-question.test.ts
    In: a question raised as the company comes in
    Test: is what their talk opens on, whatever else there is to ask of them
    Status: closed (28 Dec, loop-home-1229): led for what was raised, unless somebody asks the company something first
    When: M22-beta, World

  @OR-12946 @P1 @requirement
  Scenario: A row led for a bed, a healing or a sale is the act itself, at one press, with its price and its hours
    Wanted: of the thirty commands the two blind players spent at home between one trip and the next, a bed cost four
      presses (the talk, Trade, its row, the way out) and each thing sold three (OR-13283). A row that says "Talk to" is
      a talk still, and pays nothing (OR-9890) | loop-home-1229, 28 December
    Spec: test/served.test.ts
    In: what the town does for a company, at one press
    Test: is a bed at its price and until when, slept in as it is pressed
    Status: closed (28 Dec, loop-needs-1229): by role, whoever here lets a bed, tends a wound or buys; a thing that could
      be worn is looked at first, in Trade; a sale of several things says each and its coin on a second look. So is what
      the aim's way wants, a crowbar or a light, bought where the gold goes for it (loop-needs-1231)
    When: M22-beta, World

  @OR-12947 @P1 @requirement
  Scenario: The needs a town can meet come before the aim's step out of it
    Wanted: of sixteen lives led home by the page, several went out again unsold, hurt or with a bounty unclaimed, the
      bed and the buyer known (pufopude's warrior with twelve finds of 206 coin; fowigono's with a friend at 6 of 8).
      What is owed, then the sale, then the bed; only where this town can meet it now; and the aim's gold next after
      them | loop-home-1229, 28 December
    Spec: test/town-first.test.ts
    In: a town come home to
    Test: is left whole, paid and rested in seven presses, hurt, laden and owed as the company came
    Status: closed (28 Dec, loop-needs-1229): not while something presses (a danger, an answer owed, one of them down, an
      aim that the day would take), nor for a need left standing as long as any row may
    When: M22-beta, World

  @OR-13407 @P1 @requirement
  Scenario: A company with nothing in its pack buys food for two trips before its aim takes it below again
    Wanted: S0's led lives went down on the second day with bare packs, came up hungry from the barrow's halls, and spent
      the trip on it: food is one more of what a town meets before the aim's step out of it (OR-12947) | food-6, 28 December
    Spec: test/town-first.test.ts
    In: has food for the way below
    Test: for two goings down, and none before the first
    Status: closed (28 Dec, barred-waits): from whoever sells it here, a ration a press, as far as the coin goes; the
      first trip of a life is held up by no shop
    When: M22-beta, World

  @OR-13284 @P1 @requirement
  Scenario: What the company is in the middle of stands first, and no fold stands within a fold
    Spec: test/village-pages.test.ts
    In: the village's pages
    Test: are two at most to a place, each row there once
    Status: closed (28 Dec, village-pages-2): asked of a town, where "People, ways, things and time" held "Ways", which
      held "Things", and answered for the village a life begins in (DR-510); the big town is OR-13260. Letting time pass
      is one row that asks for how long; a house gives its way out, and the green the rest; an aim to take up and the
      way it goes by are one row, said by both ("Set out to look for your sister": To Grovewatch green), one press for
      the two on every page that draws it (test/small/aim-row-resolve); an act begun here is first until it is done;
      and the ways of a place that would be three pages are behind one row of its first. Held in talirawe and in
      pufopude, and the rules by test/small/place-rows-gathered
    When: M22-beta, World

  @OR-13431 @P1 @defect
  Scenario: The row a page leads with keeps its place when its ways are gathered
    Wanted: Home at the village's gate with the silver sold, a cleric's page led to "Set out to tell Samwise", and had it
      behind More ways…, on no row of its own: the one way among the four gives its place to the row that gathers the
      ways, whatever it is | the loop walked for OR-13419 (s0's cleric, press 23)
    Spec: test/small/place-rows-gathered.test.ts
    In: the ways of a place of more rows than two pages hold
    Test: are never the row the page leads with, which keeps its place
    Status: closed (29 December, gate-way-1228): what the page leads with first is one of those that give their place to
      nothing (Gathering.stays)
    When: M22-beta, Game

  @OR-13445 @P1 @defect
  Scenario: What a page leads with first is on its first page as itself, whatever the rest is gathered behind
    Wanted: A thief home at the Merry Lantern was led first to the chandler who would buy the jeweled box, and had that
      row behind More ways…; the notice they were led to read was behind More to do here…; six pages of fifty-three had
      so hidden their first row, and one or two of most lives | the loop walked on the branch loop-join-1 (bakoru's
      thief, kite's cleric, nuvabefu's thief, pufopude's mage). And at the landing of iscoed's port, of twelve ways, the
      way to an aim held (To the customs-house) was behind More ways…, the place five pages still
    Spec: test/small/place-rows-gathered.test.ts
    In: what a page leads with first
    Test: is on the first page of the place as itself, whatever its other rows are gathered behind
    Status: closed (29 December, loop-join-1): the first of what the engine leads with gives its place to no row that
      gathers others, neither the ways nor what there is to do here (Gathering.stays); OR-13431 had held it for the ways
      alone. What the company is about or needs gives its place only where that makes the place two pages; where nothing
      does, all that is led for a reason keeps its own and More ways… is on the page after (Gathering.of): iscoed's
      landing has its four as main draws them, in six pages where they were nine laid flat
    When: M22-beta, World

  @OR-13260 @P2 @requirement
  Scenario: The big town's pages are two at most as the village's are
    Wanted: Every place of the town the village's road leads to opens on two pages at most, no fold within a fold, what
      is begun there first. The rules are the engine's and hold there already (WaysRow, TimeRow, FourSeats.begun), but a
      place of a dozen ways, or of six things to do, is more than two pages hold. Acceptance: test/support/village-walk's
      questions asked of the town, on the page's four countries
    Status: open (28 Dec): split from OR-13284, which was the village's; the town was not measured with its rules
    When: M22-beta, World

  @OR-13261 @P1 @requirement
  Scenario: A room of a site is two pages at most, and what could be put in a box of it is one row
    Spec: test/village-pages.test.ts
    In: the pages of a site's rooms, nobody left there to fight
    Test: are two at most to a room, a prize there on the first, a box one row, and nothing lost
    Status: closed (28 Dec, rooms-1231): of the presses of a reader's first round that only turned a page, 118 of 143 in
      talirawe and 21 of 71 in pufopude were turned under the ground, and 45 rooms of 91 there were three to six pages of
      their own. A box is one row, which asks what is taken out of it and by one row more what is left in it
      (test/small/find-in-a-box). A room that would be three pages gathers its rows, the least first: whoever goes with the
      company behind Talk among yourselves…; the acts of a thing behind its one look, and acts alike behind one row; the
      ways behind More ways…; as little as does it of what else there is to do behind More to do here…, what has no mark
      first; and the last two together (test/small/place-rows-gathered). A prize there has a place on the first page. Read
      in every room of talirawe's crypt and deepworks alone and of pufopude's galleries for a company of three. A room
      with somebody in it who means harm has the pages of what can be done about them besides. What the page puts first is
      what it leads with, a pile's one act too: whoever followed the lead had taken the founder's vault by five presses
      where Gather up what lies here stood first (test/small/finds-first)
    When: M22-beta, World

  @OR-13285 @P2 @requirement
  Scenario: To leave somebody costs nothing
    Wanted: Whoever has said what they had to say is left by doing anything else on the page, their place's rows shown
      under their last words; to take leave stays a row only where leaving is itself an answer. Acceptance: a talk with
      nothing left in it is over with its last word, and any act that is not theirs is one that ends it
    Spec: test/small/talk-over.test.ts
    In: a talk is over
    Test: with anything done that is not hers, and not with what is refused
    Status: closed (28 Dec, loop-talk-1229): 38 of 762 commands had taken leave of somebody. The world drops the talk
      with the act that ended it (TalkOver), so a replay, a terminal and the page agree, and the act says whose talk it
      was (CampaignEvent.parted). "Take your leave" is a row only where they wait on an answer; elsewhere "Leave it
      there…" gives the place's rows and does nothing. On 17 blind plays replayed, 96 of 1,211 commands only left
      somebody before, and 71 of 1,212 after; pages turned within a talk went from 34 to 39, rumours heard from 26 to
      29, and the aims held at the end stayed 68. The press that is left is OR-13178
    When: M22-beta, World

  @OR-13406 @P1 @requirement
  Scenario: A keeper of the village is asked first for what an adventure needs, and has no more than two pages to say
    Wanted: "Few topics for now except those that are focused on the adventuring loop very narrowly (recruitment, finding
      points of interest, selling what you've found)" (the owner, 28 December). Finnan's talk is five pages: what work
      there is, trade, the old woods, news, what the old folk say, the shrine's bell, the door-bar, a lesson for five
      coin, and only on the fifth who would come along | the first act walked, 28 December (test/atlas-epistemology)
    How: acceptance: over the site's four countries no keeper of the village has more than two pages at a first meeting;
      who would come along, where there is to go and what is bought stand on the first; the rest is had once the company
      has been below, or folds under one row
    Spec: test/keeper-topics.test.ts
    In: what a keeper of the village is asked
    Test: is who would come along, then what is bought, till the company has been below
    Status: closed (29 Dec, topics-1229): over the four countries, for eight lives, every keeper has one page as they are
      first turned to, and two at the most once they have been asked things. The news, the shrine's lack and its
      bell, how the store keeps and what the old folk say wait till the company has been below (holdsTongue), and then
      stand on the first page of the next talk (TalkWeight.leading). A lesson, and what brings round a cold house, are had
      under Trade; the company's own words stand under one row (Something of your own…). After a first return the smith
      has one page, the trader two or three, the priestess three, and the healer three, or four for two lives of the eight
    When: M22-beta, Game

  @OR-13410 @P2 @defect
  Scenario: Near by, an aim leads on to the place it is gone down from, and not back out by a longer way known
    Wanted: On the old ride, the fallen stones half an hour up the slope, the gold turned back to the church, whose crypt
      comes to the stair under the stones an hour and more round | the first act walked, 28 December
      (test/atlas-epistemology)
    Spec: test/small/gold-known-way-on.test.ts
    In: an aim at a place nobody has found the way down to
    Test: leads on to it from near by, and not back out by a longer way that is known
    Status: closed (28 December, village-7): a place of the site told of, which the aim's place is gone down from, comes
      before a way known that is the longer (AimTold.sooner); from further off the known way still leads
    When: M22-beta, Game

  @OR-13178 @P2 @requirement
  Scenario: A talk with more in it is left without a press that only leaves it
    Wanted: Split from OR-13285. A company that has had what it came for, and leaves somebody with more to say, presses
      "Leave it there…" and then what it came to do. The four rows are the talk's own, so the place's rows wait a press
      away, but for the one way on where the page has a row to spare. The owner's × at the upper right of a talk
      (OR-9744) takes the row's place and not its press; what would save the press is the place's rows beside the talk.
      Acceptance: no press of a reader's walk only ends a talk
    Status: open (28 Dec)
    When: M22-beta, World

  @OR-13286 @P1 @defect
  Scenario: In the raiders' hold of kite the page leads in and out again and then nowhere
    Wanted: A monk of kite, following the lit row, went into the raiders' cave alone, was led home to Brookfast for a
      companion and back, and was then led into the cave and out of it five times, each for another reason ("Out to
      Joygate", "Set out for the cave", "To the foot of Lonelyhill"), and stopped at its mouth after 61 steps: "You
      have been everywhere in the cave that you know a way to. What your aim waits on is still to be found." The way
      on is led where there is one; where there is none, the page says what else there is to do and where
    Spec: test/small/cave-by-candle.test.ts
    In: a cave whose store is dark
    Test: once seen, leads home for word of it, from within and from outside, and never back in
    Status: closed (28 Dec, ledout-1229): she stood in three dark rooms with a candle never lit, and the bell was in the
      first. A dark room of a site is lit by the light to hand before the page says what is left or leads out
      (AimKindle.first); one stood in unlit is still to be seen, once there is a light (SiteRest.done, CompanyRecall);
      and a site seen through is said to be so from outside it too, with other work or the way home gold
      (WaysOfAim.through, AimMeanwhile.nowhere). She now finds the bell at her 18th step, hangs it at her 32nd, carries
      the shepherd's boy home, and goes on through two more ruins and a hired hand to her 142nd
    When: M22-beta, World

  @OR-13287 @P1 @defect
  Scenario: Whoever follows the page into the first ruin with one companion is not led to their death there
    Wanted: Of 24 lives led by the lit row two fell in the first ruin on the first day: a cleric of talirawe and a hired
      mage of six health, led on to "Attack the old wolf" two rooms in, and a thief of s4, alone by then with the lit
      row still going deeper. What the page leads a company to fight it can expect to win, and where it cannot the page
      leads round, or home for more hands
    Spec: test/small/gold-site-rest.test.ts
    In: gold back from what is beyond the company
    Test: leads one alone past nobody beyond them, where a hand is to be had, from beside them as from the door
    Status: closed (28 Dec, aimsled-1231): three causes. The wolf was "no match", said of the fight Engage begins, and was
      then fought by rounds, where its gathered spring struck her dead: such a fight is engaged now (OR-13048). The
      thief, hurt, was led to lie down again by the mud elementals that had broken her first rest: the way home past a
      band (WayPast.better) had asked nothing of who stood there. No rest is led to beside a danger, by whatever leads
      to one (CompanyLodging.resting). And told from the door of a hall with a bear in it to ask for a hand, she was led
      on past the bear from beside it: a room with somebody beyond the company in it opens no more of a site to one
      alone (Acquaintance.spent). Both lives walked again: the cleric stands after 90 presses, the thief after 100
    When: M22-beta, World

  @OR-13288 @P1 @requirement
  Scenario: A life begins in a village of six places and few people
    Wanted: A new life stands in a small farming village: the green, the gate, the church, the healer's house, the smithy
      and the wood's edge. Eight people at most live there, two at most stand on a page, and each has at most three
      things to talk of. Acceptance: a check counts places, people and topics over twenty drawn countries of every
      terrain, and fails when one is added
    Status: open (28 Dec): the first town holds 24 to 26 people in about 20 places
    When: M22-beta, World

  @OR-13289 @P1 @requirement
  Scenario: The opening comes to its five milestones within their presses
    Wanted: Counted in presses from the first page in the world, for a reader who turns each new page once and speaks to
      everybody once: somebody taken on by the 10th, under ground by the 20th, a fight by the 30th, a prize by the
      50th, a full pack by the 70th. Acceptance: the middle life of each night's reading inside all five
    Status: open (28 Dec): the reading is written (test/support/milestones.ts). In the first country read, a reader took
      somebody on at 24, went down at 38, fought at 107 and had a prize at 150; the lit row did so at 18, 6, 22 and 34.
      In the village (28 Dec, village-hired), six of the site's eight readers were read again, two not: at the middle
      somebody is taken on at 11, one press over, and the rest are inside: down at 12, a fight at 17, a prize at 30, a full
      pack at 34 or 35. Each turned the road's second page, which held Wait… and at most one act more
    When: M22-beta, World

  @OR-13290 @P1 @requirement
  Scenario: The crypt under the village church is the first way down, and opens into the deep
    Wanted: A door in the church's floor goes down to a crypt of a few rooms: a fight near the stair that two can win, a
      prize placed further in, heavy silver past it, and a broken wall through to the deep under the woods. Acceptance:
      in twenty drawn countries the crypt is reached from the church in one press, and the deep from the crypt
    Spec: test/village-crypt.test.ts
    In: the crypt under the village's church
    Test: is told of on the green, unasked, and is what the lit row leads to before the errand a life came on
    Status: closed (28 Dec, crypt-2): the priest calls to whoever comes on the green, and the aim he gives is taken up
      before the errand a life came on; the dead man's map, the lost sister and the wager lead to the founder's vault,
      and the brothers' errand through it. One alone is led to somebody for hire who is at hand before the first way
      down. One foe, one prize and one lot of silver are drawn for each country, each from a table of village.kyrt; the
      foe holds the slab before the vault
    When: M22-beta, World

  @OR-13400 @P2 @defect
  Scenario: The bone-house shows that its beast was beaten, and is another room again once the priest has heard
    Wanted: Gone down into a second time, the bone-house read as it did before the badger there was killed, and nobody in
      the village said a word of it: the wanderer's second trip was the first over again (the repetition census)
    Spec: test/village-crypt.test.ts
    In: the crypt under the village's church
    Test: is another room once its beast is beaten, and another once the priest has heard and put it straight
    Status: closed (28 December, village-6): each of the eight beasts leaves the bone-house showing that it was beaten;
      whoever keeps the church hears it is dead when the company comes up, gives thanks, and puts the skulls back, so
      that a second trip reads as another. The repetition census no longer counts a look into the first room below, with
      no fight and nothing gained, as a trip
    When: M22-beta, World

  @OR-13291 @P1 @requirement
  Scenario: Each basic calling is for hire in the village as three people, who keep hours
    Wanted: Warriors, clerics, thieves and mages, three of each with their own reasons, three or four of them about at any
      hour and each at a place of their own, so that another day or hour finds somebody else. Acceptance: over a drawn
      day and night each calling is met at least once, and never more than two for hire on a page
    Spec: test/village-folk.test.ts
    In: the people of the village a life begins in
    Test: who would come today, two at least of the four about, say for how much, and come with the next press
    Status: closed (28 Dec, village-folk-2): twelve people, one of each calling at a place of their own in every part of the
      day, two at least for no more than a new life has. Whoever keeps a door says where the four are. That somebody is
      taken on by the 10th press is OR-13289's
    When: M22-beta, World

  @OR-13625 @P2 @defect
  Scenario: Whoever says who would come along says of whom it is only once the company has been down
    Wanted: Clovis named a healer at the gate, twenty minutes there and back, and the healer said to go down under the
      church first and then ask; "she might have said they come only after" | careful-reader-v3-17, 29 December
    Spec: test/village-folk.test.ts
    In: the people of the village a life begins in
    Test: who keep a place are asked who would come along, for news and to trade, and say where one of each calling is
    Status: closed (29 Dec, told-true-1229): a healer, a fighter and a scholar who come only once the company has been
      down are named so by whoever says who would come along
    When: M22-beta, World

  @OR-13292 @P2 @requirement
  Scenario: The trader at the gate buys whatever was found
    Wanted: One buyer at the village gate takes every kind of find, all of it in one press with the count and the coin on the
      row, or a thing at a time. Acceptance: no find of the crypt is refused at the gate for its kind
    Spec: test/small/village-trade.test.ts
    In: the trade of the village a life begins in
    Test: sells the trader at the gate whatever lies under the church, all that is no use at once and the rest a thing at a time
    Status: closed (28 Dec, village-trade-2): the trader buys every prize the crypt may be drawn with and all its silver;
      the silver goes in one press, with the count and the coin on the row, and a wonder that could be worn is sold alone
    When: M22-beta, World

  @OR-13419 @P2 @requirement
  Scenario: The village is left and come home to by its gate
    Wanted: The roads, the old roads to the marches, the open country and the paths into the wild had all left from the
      village's green, eleven ways in one question, so that the road out was four presses off. They leave from the gate,
      past the trader who buys what is carried home; the green keeps the ways of the village itself. The country's town
      and every other settlement keep their roads as they are
    Spec: test/small/village.test.ts
    In: the village a life begins in
    Test: is left by its gate, past the trader: no way of its green goes out of the village
    Status: closed (28 December, gate-way-1228): the settlement says which of its rooms it is left by
      (ReferenceSettlement.gate), and every road, march, tract and way into the wild asks it
    When: M22-beta, World

  @OR-13293 @P1 @requirement
  Scenario: The country's town is the village's nearest neighbour by road
    Wanted: What made the first town full stands in the next settlement: its encounters, card table, mapmaker, wonders for
      sale, the other callings for hire, and the stories placed in a town. The village says where the town is and what
      it is for. Acceptance: a road joins the two in every drawn country, and nothing of the first town is lost
    Status: open (28 Dec): the four other settlements are villages and hamlets of 11 to 18 people
    When: M22-beta, World

  @OR-13330 @P2 @defect
  Scenario: Whoever hears of a deed is found by who they are, never by how their id is spelled
    Wanted: What a work's end is told to (RegionHomecoming) is the teller when their id begins with the town's, else the
      keeper; and where they stand is read by cutting their id at its last underscore. With the town moved to the next
      settlement a teller of the village, or of either, is taken for a stranger. Acceptance: a buyer at the village's
      gate, an innkeeper of the town and a story whose contact has moved each hear their own report, by a way the page
      leads | the review of 28 December (asks/2026-12-28-first-expedition-and-the-second.md)
    How: src/world/region-homecoming.ts (hearers); the settlement's writer says who its people are (SettlementWriter.who)
    Spec: test/small/who-hears.test.ts
    In: whoever hears of a deed
    Test: is whoever keeps the house a life set out from, where the teller is dead or has come along
    Status: closed (28 Dec, hearer-1231): whoever told of a work is found among the settlements' own people, of the
      village as of the town; a traveller hears of it where they sent the company, and the village's healer where the
      teller is dead or has come along. What a story tells at home is found by role already (CountryWord)
    When: M22-beta, World

  @OR-13331 @P1 @requirement
  Scenario: The advice to turn back is one promise, from the row to what comes after it
    Wanted: Hurt, on an aim, before a band beyond it: the way back is the lit row; what is pressed is what is done and
      what its receipt says; and the aim is still there, and said plainly, once the company is mended. A companion seen
      to recover may change the advice; a thing nobody knows never does. Acceptance: one spec of the whole sequence,
      with both changes | the review of 28 December
    How: with OR-13282's first case; test/small/one-recourse holds the same of help sought against a stronger band
    Spec: test/small/one-turning.test.ts
    In: that the company should turn back
    Test: is one record, whoever reads it: the gold, the need, the reasons, the client; and what is pressed is it
    Status: closed (28 Dec, hurt-1): one record a page says why, whose hurt and which act is next; the lit row, the
      need, the reasons and the client read it. Followed from the hurt to the bed and out again to the aim. A companion
      mended in sight ends it; a healer gone unseen changes nothing until somebody looks
    When: M22-beta, Game

  @OR-12260 @P2 @requirement
  Scenario: The village has something worth saving for past a first trip's coin
    Wanted: The village's dearest ware was the smith's plate at 100 coin, and the middling first purse is 128, so that a
      second return could buy a ware the first could not in 19 lives of a hundred, against a floor of 75 (nightly,
      29 December). Acceptance: a ware at the village's gate on every rung above the plate. With them the same lives
      read 66 (scripts/quantity/earnings.ts, fresh), and 78 with the careful reader mended (OR-12262 to OR-12264, 29
      December): 25 lives of 32, one more than the floor asks
    Spec: test/small/village-trade.test.ts
    In: the trade of the village a life begins in
    Test: has five things at its gate worth saving for, told of once there is coin to think of them, each saying what it does
    Sources: DR-510
    When: M22-beta, World

  @OR-13488 @P2 @defect
  Scenario: One good trip does not buy the whole of the village's second rung
    Wanted: The village's second rung, 251 to 1,500 coin, was one ring at 300, and the middling life's best trip of
      eleven brought home 465, which is 155% of it against a ceiling of 100 (the world gate, On demand 52520257956,
      29 December)
    Spec: test/small/village-trade.test.ts
    In: the trade of the village a life begins in
    Test: has five things at its gate worth saving for, told of once there is coin to think of them, each saying what it does
    Status: closed (29 Dec, worth-saving-1229): gauntlets of ogre power stand at the village's gate beside the ring, at
      their worth of 400 coin, so that the rung is 700 (ReferenceSettlement.dear), and 465 is 66% of it. The careful
      reader as mended the same day brings 257 home on the middling life's best trip, 37% of it
    When: M22-beta, World

  @OR-13294 @P2 @requirement
  Scenario: A plot of land can be bought in the village, and a house put up on it
    Wanted: The plot is offered in the village by somebody whose it is, with its price; a house is put up on it by the rules
      a home of one's own already has. Acceptance: a life buys the plot, builds and sleeps there
    Spec: test/small/village-trade.test.ts
    In: the trade of the village a life begins in
    Test: sells ground by the green, and the smith puts a house on it, slept in as one's own and built on to
    Status: closed (28 Dec, village-trade-2): the smith has the ground for sale at 30 coin, a board at the smithy
      saying so, and puts a house up on it for 60; its bed is the company's own, its chest keeps what is left there, and
      a still-room or a cellar is built on to it as to the loft
    When: M22-beta, World

  @OR-13295 @P2 @requirement
  Scenario: What the origins and stories led to in the first town is found in the village or in the town
    Wanted: Every origin and installed story that names a person or place of the first town leads to one that is there.
      Acceptance: each origin begun in five countries, and each story, walks to its first aim
    How: read of the country as written, and not played: every aim, every way told and every teller is there and is walked
      to from the green, in five countries. Six lives played to the crypt are the night's (every-origin-finds-the-deep)
    Spec: test/first-town-found.test.ts
    In: what led to the first town
    Test: is found by every reason for coming: whoever and wherever its aims send a company
    Status: closed (28 Dec, first-town-4): in five countries the six reasons a village offers, the stories told of there
      and those drawn in the country all lead to somebody and somewhere that is there. The words were what was wrong:
      four said a taproom or a shop's glass case to a village that has neither, and the debt told of a keeper who buys
      what comes out of the deep, who is the trader at the gate now. The six other origins begin in no village
    When: M22-beta, World

  @OR-13411 @P1 @defect
  Scenario: The way home to the first town is the way to it, whatever bed is nearer
    Wanted: Whole, and told that Wulfstan Gosling at Brookwatch might come along, the debtor of kahitude was led for him
      into Silverford's inn, took on the weakest hand there is, and went round between the two towns until the walk
      ended. A way home for work, for word or for somebody there goes to the first town
    Spec: test/small/gold-rests-hurt.test.ts
    In: the way home, a bed on the road nearer than the town
    Test: goes to the bed for a bed, and to the town for the town
    Status: closed (28 Dec, hurt-reds): the search for the way home had come to go to the nearest bed for whoever asked
      it (OR-13282). It is told now which is wanted: care, a bed, or the town (the life itself: test/honest-start)
    When: M22-beta, Game

  @OR-13412 @P1 @defect
  Scenario: Hurt under a town, a company is not led back over three rooms with the next one before it
    Wanted: The one advice to turn back put a walk home before any step into a place not yet seen. Porthalen's warrior was
      led from the old drain up to the corn-store's straw and down again, with nothing known against the undercroft
      next to her and a rest to be had in it, and the first quarter ended without her company
    Spec: test/small/gold-rests-hurt.test.ts
    In: the gold at low health, the way on into somewhere not yet been
    Test: leads on under a town, no longer way home put before the next place of it; and to a bed next door
    Status: closed (28 Dec, hurt-reds): outside a site, and with an aim that goes into none, what mends the company where
      it stands or a bed next door comes before such a step, and no longer way; in a site, or for an aim that goes on
      into one, the way home does as before
    When: M22-beta, Game

  @OR-13413 @P1 @defect
  Scenario: What a companion asks is no reason to be led to stand where something goes about
    Wanted: In the stores of s4's deep workings the page had a night under a roof for its next step, and put before it, in
      gold, two hours there while Diggory Underhill went back to a wall. The mud elementals of the level came at the end
      of them, and the warrior and Diggory both fell. The row had said nothing of what goes about, nor that their one
      candle had an hour left
    Spec: test/favours.test.ts
    In: what is asked, below, where something goes about
    Test: leads no answer that would keep the company where something may find it before a step that would not
    Status: closed (28 Dec, hurt-reds): what may find the company, and that its light will give out, are said of every
      act that takes the time, what is done with somebody as well as the place's own (test/small/wandering). Such an
      answer leads before no step that is free of it: the step stays gold, the answers next to it, the asking said
    When: M22-beta, Game

  @OR-13414 @P1 @defect
  Scenario: Warned off by what is beyond it, a company is led back while it is let go
    Wanted: Alone in the sealed vault, warned by a keeper reckoned deadly, Porthalen's warrior was led to its two finds
      first and to no way out in gold, and the keeper fell on her as she took the second. A warned company has ten
      minutes at the most
    Spec: test/small/gold-standoff.test.ts
    In: the gold while a threat stands the company off
    Test: is on the way back from one beyond the company, while it lets the company go, and on no way at a risk
    Status: closed (28 Dec, hurt-reds): the way back is the gold step, said why, and what lies there is led to by no row
      while the warning lasts; it is on the page still, for whoever would chance it
    When: M22-beta, Game

  @OR-13422 @P1 @defect
  Scenario: Warned off on the road, a company is told to go back and is led by no journey in gold
    Wanted: Kite's monk, stopped on the road to Joygate by two footpads beyond her, had the way back to the bridge as
      her aim's gold step, two hours and a half of road, where nothing gold is a journey while somebody warns
    Spec: test/small/gold-standoff.test.ts
    In: the gold while a threat stands the company off
    Test: is on no journey, back or round, and says to go back all the same
    Status: closed (28 Dec, gold-reds-1228): out of doors every way on is a journey, so none is the step (AimStandoff);
      the way back leads plain, and the page says as before that they are beyond her and to go back
    When: M22-beta, Game

  @OR-13780 @P1 @direction
  Scenario: One adventuring circuit gone round three times, each a new frontier
    Wanted: A situation understood, companions
      taken on and equipped, a dungeon known when seen, home with something, mended and bettered, and down again to
      ground or a foe that the last trip could not have | the owner, 30 December (asks/2026-12-30-beta-to-gamma.md, DR-627)
    How: acceptance: four builds over three seeds, three expeditions each: every return names what the last trip made
      possible, by a thing bought, learnt, joined or opened, and used on the next. Where a trip only repeats, it is
      said which of the seven steps gave nothing
    Note: the three are beta's; five and more in one life, and the same place met again, are OR-13921 (DR-638)
    Status: open (30 Dec)
    When: M22-beta, Game

  @OR-13781 @P1 @requirement
  Scenario: Coin brought home poses a choice
    Wanted: Why wealth now makes no interesting decision, found out by what a
      company could buy at each return, what it did buy, and what that changed on the next trip; then equipment, training,
      hire, healing and undertakings within reach of what is earned | the owner, 30 December (asks/2026-12-30-beta-to-gamma.md, DR-627)
    How: acceptance: at each of the first three returns, two things worth having and not coin for both, in most of the lives
      read; and each, bought, changes something done on the next trip. Read on 30 December
      (doc/design/2026-12-30-why-coin-poses-no-choice.md): a person cost 0 to 6 coin and eased a fifth to a half of
      the deep's fights, and armour at 70 to 100 a seventh; one slice is proposed there
    Status: open (30 Dec)
    When: M22-beta, Game

  Scenario: tells a prince what was paid or got, and never what is left of a purse that is not counted
    Spec: test/features/world/the-purse-by-standing.pin.test.ts
    In: World › The purse by standing
    Test: tells a prince what was paid or got, and never what is left of a purse that is not counted
