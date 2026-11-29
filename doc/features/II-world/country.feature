# II. World › The land.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Countries and regions

  @OR-173 @P1 @requirement
  Scenario: Activities fictionalized without participation
    Wanted: Activities fictionalized without participation: the Fun Friday pins say what is done and remember it, but
      model neither how it went nor who takes part, and nothing narrows while it happens (the fiddle a chain of four
      acts with no stake or result, a hand of cards still offered while playing it; the cards a check with no game, no
      invitation, no resign). Wanted: focus, activity and engagement told apart in the engine: focus the engine's (set
      by the act that begins it; today `Attention` decides it in src/ui), and `Engaged` generalized from a threat to
      any engagement (participants, moves, stakes said before, resolved or withdrawn), the threat one kind
      (doc/design/focus-activity-engagement.md, its audit of the eight pins) | the owner's playthrough of the pleasure
      pins, 21 November
    Status: open (21 Nov)
    How: its first half done with OR-174: Engaged generalized from a threat to any engagement (Screen.engaged, read by
      Engagement from the shared rules' engaged_in; a threat cuts in first; an engagement has no wait and no act on
      the place but its own), every client narrowed alike. Left: focus the engine's, set by the act that begins it, so
      that what is engaged in leads the presentation rather than a row to look at it (today Attention decides focus in
      src/ui); and the other pins modelled as participation only once that is proved
    When: M22, lead

  @WD-02 @P1 @requirement
  Scenario: The first country is composed by accretion
    Wanted: The first country is composed by accretion: its own seed's land, then 27 authored provinces and 13
      scenarios put into it; 10 of the 13 (factors, players, unquiet-tower, den, circus, arcology, bound-howe,
      silent-lord, fellowship, walking) are in every one of eight worlds drawn (a1, kite, thorn, b2, ember, c3, wren,
      s2); 3 vary
    Status: open (17 Nov)
    How: the slice places by the country's context keys in the reference world; the universal ten are a later decision
    When: M22, world

  @WD-09 @P1 @requirement
  Scenario: A country inherits one word from above, its terrain
    Wanted: A country inherits one word from above, its terrain: nothing says what polity, livelihoods, roads, makers
      or dangers it has, and no country rules, trades with, fears or sends anything to another (WorldShape gives
      terrain and the seat; WorldGrid names and terrains over a march)
    Status: open (17 Nov)
    How: the slice's strategic atlas (data/imbar/atlas.json) for a reference world of three countries
    When: M22, world

  @OR-1393 @P2 @requirement
  Scenario: Generated trouble varies its enemy and its payer but not its crux (understand, influence,…
    Wanted: Generated trouble varies its enemy and its payer but not its crux (understand, influence, exchange,
      protect, confront, evade): a visible opening should call for different evidence, tools and consequences, as a
      rat notice may lead to a nest, a thief in the drain, a predator below or a poisoned well |
      doc/reviews/conflict-economy-boredom-stimulation.md (27 November)
    Status: open (27 Nov)
    When: M22-beta, Game

  @OR-158 @P2 @requirement
  Scenario: Creatures composed at generation
    Wanted: Creatures composed at generation: a table names the base kind and the overlay comes from context (a
      skeletal dog is a canid with the undead skeletal aspect; a frost wolf is the wolf with the winter variant), so
      compound kinds are forbidden in Deem creature tables. On main the catalog already resolves 30 compound names to
      base and variation (aliases.json: red_dragon to dragon/red_lineage), but the generation data still names 20 of
      them 49 times (cave_spider 7, bone_hound 5, earth_elemental 5, frost_wolf in tables/ecology.json; some may be
      prose). A lint over the tables, then the overlay chosen by habitat, region, haunt and season | the owner, 20
      November, night (after the cards pin)
    Status: open (20 Nov)
    How: census taken; neither the lint nor generation-time overlays built
    When: M23, generation

  @OR-210 @P2 @requirement
  Scenario: The ladder under Porthalen for a mage
    Wanted: The ladder under Porthalen for a mage: a first-life elf mage (four hit points) cannot come to the vault's
      door at the second level by any of the three ways. Alone she dies to the corn-store's two rats under her own
      tactics (a staff blow chosen over Siphon Life, which, cast by hand, kills both); with the drover's lad hired,
      the cut gallery's roof and one cave spider beat the pair before the brood, where her own way (fire through the
      crack) is. Measured beside it, a thief with the same hand comes by pick-lock, the brood and the creep round the
      black candle to 950 experience, made the second level by the eggs burned (worth 75, this commit) | the ladder
      measured by calling, 24 Nov
    Status: open (24 Nov)
    How: blocked on OR-208 (the tactics that never spend a slot on harm, the Game agent's), then to be measured again
    When: M22-beta, ladder

  @OR-2106 @P2 @direction @deferred
  Scenario: The peoples' wheel
    Wanted: The peoples' wheel: twelve folk on the twelve signs (the known peoples, the monstrous, the small and the
      many), each with a home terrain and a subancestry named by its demonym (Sand trolls, Deep gnomes), modifiers by
      nature (+2) and homeland (+1 and a trait), Menagerie Ecumenon the plains' metropolis of eight animal folk in one
      place on the wheel, monster peoples (Locatah first) made ancestries, and each adventure introducing one
      variation new to the corpus (doc/design/direction-2026-11-28-peoples.md) | the owner, 28 November
    Status: deferred (28 Nov)
    How: Gamma's, after the dial-back (Beta plays humans only); acceptance: ancestries carry a homeland, the eight
      terrains' demonyms, modifiers and traits are one table, a variation is a catalog entry an adventure introduces,
      and a census counts the pairings in the corpus
    When: M22-gamma, World

  @OR-2532 @P2 @requirement
  Scenario: The first dungeon's levels are placed, not budgeted
    Wanted: The first dungeon's levels are placed, not budgeted: Orsino's module generator budgeted an encounter's
      danger over roles (tank, support, controller, skirmisher), gave a level a room grammar (a bias by building type,
      sequences, special rooms, auras) and composed creatures by overlay; the deep's .kyrt rooms have none of it
      (doc/design/study-2026-11-29-procgen-lineage.md) | the owner, 29 November, late ("how Orsino used Deem templates
      … things we still want to bring over")
    Status: open (29 Nov)
    How: acceptance: the reference game's first dungeon's two levels drawn by a budget and a room grammar in Deem and
      Kyr templates, its creatures composed by overlay (OR-158), held by the world gate's density and fairness bands
    When: M22-beta, World

  @OR-312 @P2 @direction
  Scenario: Several places and entrances within one hex, and eventually joined below or between
    Wanted: Several places and entrances within one hex, and eventually joined below or between: no code to assume a
      hex is one encounter, one entrance or one destination; the starting wilderness explorable beyond its marks | the
      owner's playtests, 23–24 Nov (doc/design/playtest-2026-11-24.md)
    Status: open (24 Nov)
    When: M22-beta, World

  @OR-640 @P2 @requirement
  Scenario: The reference game's settlement for a second terrain
    Wanted: The reference game's settlement for a second terrain: only a forest country's first town is made the
      reference game's (16 of 40 first countries); a marsh's (11 of 40: Iscoed's Porthalen, a1, thorn), a mountain's
      and a frost country's keep the first town as generated, with its 26 ways on and some twelve people.
      ReferenceSettlement.terrains takes the next once its own wilderness beside it is written (a marsh's reed-beds
      and causeways for the old woods), and the specs that walk Iscoed's first hour move with it | OR-611's remainder,
      25 Nov
    Status: open (25 Nov)
    When: M22-beta, world

  @OR-642 @P2 @requirement
  Scenario: Others than the reference town's own still stand in it, written by country-level generators…
    Wanted: Others than the reference town's own still stand in it, written by country-level generators that do not
      yet keep out of it: on kite, the Ísenheald agent on Newmeet's heart (RegionWorks' head of a works), a road's
      carter resting at Trader 2's (RegionTraffic), Ebba Read and the hedger there, and a travelling show's playbill;
      the town is meant to have its two traders, its shrine-keeper and the one who would come along | OR-611's
      remainder, 25 Nov
    Status: open (25 Nov)
    When: M22-beta, world

  @PV-03 @P2 @requirement
  Scenario: The Landholder
    Wanted: **The Landholder:** acquire a parcel, commission a change, leave, return, find it part of the world
      (through save and reload). **Pinned (15 Nov):** test/small/landholder, a tiny Kyr world with nothing hardcoded:
      buy a plot (coin spent, a `deeded` fact), commission a hut (coin spent; not standing at once), leave, wait six
      hours, return to find it built and described so, and the same after a save and a load (both mutation-checked).
      No capability was missing. **Observation:** the author invented `deeded`; two authors would invent two. A shared
      ownership relation beside dominion's `holds` (a power's) would let rules, the page and the handbook read what
      the company owns generically: a library pattern to decide, not a gap
    Status: open · progress (19 Nov, re-checked)
    How: the Landholder pinned on a tiny world (test/small/landholder). Remains: a shared ownership relation beside
      dominion's holds, a library decision so two authors do not invent two
    When: M21, authoring

  @WB-02 @P2 @direction
  Scenario: Brynach as the first category border
    Wanted: Brynach as the first category border: the golden route's road west (Bran's next desire) built as the
      report's wilderness epic: nonhuman agency, no humanoid institution giving the answer, the familiar tools of law
      and money failing there
    Status: open (18 Nov)
    When: M22, lead

  @WD-01 @P2 @direction
  Scenario: The canon city is an oversized village
    Wanted: The canon city is an oversized village: Dun Rìerdan is the `town` of a seed-drawn country (a1 a frost
      country of peat, kite a forest's, ember a mountain's), on the same five-settlement skeleton as any; its seven
      towers are identities nobody builds; no settlement is larger than a town
    Status: open (17 Nov)
    How: the slice gives its country (Rìerdan) the atlas's population and institutions as facts; a city generator
      (wards, the towers built) is a later mission's, after CR-02
    When: M22, world

  @WD-16 @P2 @direction
  Scenario: A country's module cannot read what the company did in another country's
    Wanted: A country's module cannot read what the company did in another country's: the drovers' hall at the pass
      cannot know that Bran was freed in Iscoed, only that the company says so; the Exchange in Dun Rìerdan reads the
      reeve's tally as a catalog scroll-case, since Iscoed's own kinds are its module's; the slice's salt-licence
      (selling salt dear in Brynach) waits on it and on WD-04
    Status: open (17 Nov)
    How: a finding of the slice's step 5 (mission-22/world/slice.md)
    When: M22, world

  @OR-1106 @P3 @requirement
  Scenario: Slice 8: weather and terrain
    Wanted: Slice 8: weather and terrain: the sky tried by a verb, or a change on it needing a granted capability,
      answered by the woods' weather rules | doc/design/research-abilities-and-the-world-2026-11-26.md, with the
      owner's answers, 26 November
    Status: open (26 Nov)
    How: data, after OR-1103
    When: M22-beta, Instruments

  @OR-1208 @P3 @direction
  Scenario: A civilizational-industrial algebra of professions
    Wanted: A civilizational-industrial algebra of professions: a profession raises the productivity of its area's
      resources, professions combine to unlock others, and some unlock only at an area's scale of resources, so that a
      region's resources shape its social and technical development | the owner, 26 November
      (doc/design/direction-2026-11-26-transformations.md)
    Status: open (26 Nov)
    How: a direction, with the civilizational atlas (doc/design/direction-2026-11-24-civilization.md)
    When: M22-beta, World

  @OR-2121 @P3 @requirement
  Scenario: The advice-everywhere census beyond the first country of s0
    Wanted: The advice-everywhere census beyond the first country of s0: on a1, 28 of the region's own lines are heard
      wherever the company is (the companions' remarks at places, Wystan Hale's, Isaure Venn's and Brother Anselm's;
      the undercroft's dead and its merchant's lines; two works' night walk and hushed note), each a line a world
      holding its place back would not say | horizons-1128, `bin/kyrie lint --world a1`, 28 Nov
    Status: open (28 Nov). Wanted
    How: each anchored at its own places or waiting on the company, as OR-1821 did for s0; a census across the
      nightly's seeds
    When: M22-beta, World

  @OR-221 @P3 @direction
  Scenario: The heath's meeting is one option in fifty draws (yarrow), and the wild meetings have no fix…
    Wanted: The heath's meeting is one option in fifty draws (yarrow), and the wild meetings have no fix by which a
      country of the atlas could keep its own while a second is added (RegionMeetings draws by cell, no
      StrategicAtlas.fix) | the corpus review, 24 Nov
    Status: open (24 Nov)
    How: left for a later slice, so that Iscoed's heath stretches do not move
    When: M22-beta, world

  @OR-234 @P3 @direction
  Scenario: In every drawn country the innkeepers' "Tell her you have been to …"…
    Wanted: In every drawn country the innkeepers' "Tell her you have been to …" (src/world/region-borders.ts back:
      one for each way a country may go, at each inn that remembers it; 254 in each of four countries drawn, kahitude,
      tiny, a1 and porthalen, and 50 in Iscoed's) changes nothing but the notice coming down where one is posted: the
      world hears what the company did and keeps none of it (no regard, no price, no word passed on). The waysides'
      going, news, rested, heart and deeds (32 to 40 a country) and the works' own (32) are words only. Of some 960
      topics in a country about 400 are words only; of its acts one or two are inert (survey_haze; a trouble's look at
      the hill) (the AU-56 census) | AU-56, 24 Nov
    Status: open (24 Nov)
    When: M22-beta, world, generation

  @OR-2531 @P3 @direction
  Scenario: The arcana: collectible cards, each learnt (a small permanent bonus) and carried (a larger…
    Wanted: The arcana: collectible cards, each learnt (a small permanent bonus) and carried (a larger bonus among a
      few carried, rotated before an expedition, shuffled out at a rest), a deck at ten, black cards only by theft or
      gift, and a card game played wherever people sit (doc/design/direction-2026-11-29-arcana.md) | the owner, 29
      November, evening
    Status: open (29 Nov)
    How: a direction kept whole; its first proof, one card in the barrow's first level and one table at the first
      town's inn, played through the four, before the deck, shuffling out or the black cards
    When: M22-beta, Game

  @OR-2536 @P3 @direction
  Scenario: Occupations are a flat list
    Wanted: Occupations are a flat list: the owner's Cartesia concept algebra (`A + B = C`: 356 rules over 288
      occupations from 15 roots, and some 46,000 lines of combinations over archetypes, creatures, feelings, places,
      objects) could drive (a) a settlement's economy by what its people can do, (b) occupations inherited and rarely
      combined over generations, (c) a perk tree and a paragon quest for each, (d) professions connected one to
      another, and the arcana's discovered combinations (doc/design/direction-2026-11-29-concept-algebra.md) | the
      owner, 29 November, late (prior art: ~/work/cartesia/tce/data/concepts)
    Status: open (29 Nov)
    How: a direction kept whole, not commissioned; its first proof, when commissioned, the occupations algebra as a
      Deem combination table, the reference town's trades drawn from its roots, one rare inherited combination shown
    When: M22-gamma, World

  @WD-03 @P3 @direction
  Scenario: A country's land is one terrain
    Wanted: A country's land is one terrain: the atlas (Atlases.make) lays one kind of country, so a fen with a wooded
      ridge, or a corn country with a forest, cannot be drawn
    Status: open (17 Nov)
    How: a finding for the slice (Iscoed's ridge)
    When: M22, world
