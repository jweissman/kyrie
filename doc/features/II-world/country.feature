# II. World › The land.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Countries and regions

  Scenario: No two places of a country are called alike at the world level (OR-9213)
    Spec: test/places-named-apart.test.ts
    In: a country's places
    Test: are each called by a name of their own, on three countries that had twins

  Scenario: No two places the map shows are called alike, march-stones and wild sites among them (OR-9583)
    Spec: test/places-named-apart.test.ts
    In: a country's places
    Test: are each called by a name of their own where the map shows them, on three worlds the census found twins in

  @OR-173 @P1 @requirement
  Scenario: Activities fictionalized without participation
    Wanted: Activities fictionalized without participation: the Fun Friday pins say what is done and remember it, but
      model neither how it went nor who takes part, and nothing narrows while it happens (the fiddle a chain of four
      acts with no stake or result, a hand of cards still offered while playing it; the cards a check with no game, no
      invitation, no resign). Wanted: focus, activity and engagement told apart in the engine: focus the engine's (set
      by the act that begins it; today `Attention` decides it in src/ui), and `Engaged` generalized from a threat to
      any engagement (participants, moves, stakes said before, resolved or withdrawn), the threat one kind
      (doc/design/focus-activity-engagement.md (archived: docs-prune-2026-12-28), its audit of the eight pins) | the
      owner's playthrough of the pleasure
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
      doc/reviews/conflict-economy-boredom-stimulation.md (archived: docs-prune-2026-12-28) (27 November)
    Status: open (27 Nov)
    When: M22-beta, Game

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
      variation new to the corpus (doc/design/direction-2026-11-28-peoples.md (archived: docs-prune-2026-12-28)) | the
      owner, 28 November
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
      (doc/design/study-2026-11-29-procgen-lineage.md (archived: docs-prune-2026-12-28)) | the owner, 29 November, late
      ("how Orsino used Deem templates
      … things we still want to bring over")
    Status: open (29 Nov)
    How: acceptance: the reference game's first dungeon's two levels drawn by a budget and a room grammar in Deem and
      Kyr templates, its creatures composed by overlay (OR-158), held by the world gate's density and fairness bands
    When: M22-beta, World

  @OR-312 @P2 @direction
  Scenario: Several places and entrances within one hex, and eventually joined below or between
    Wanted: Several places and entrances within one hex, and eventually joined below or between: no code to assume a
      hex is one encounter, one entrance or one destination; the starting wilderness explorable beyond its marks | the
      owner's playtests, 23–24 Nov (doc/design/playtest-2026-11-24.md (archived: docs-prune-2026-12-28))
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
      Archaeology (21 Dec, H12): the great city an order of play of its own: residency, citizenship, wards, guild
      membership, palace access, patronage and institutional knowledge each a deeper entry into its society | the
      owner's archaeology, 21 December (asks/2026-12-16-archaeology.md, H12).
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
      answered by the woods' weather rules |
      doc/design/research-abilities-and-the-world-2026-11-26.md (archived: docs-prune-2026-12-28), with the
      owner's answers, 26 November
    Status: open (26 Nov)
    How: data, after OR-1103
    When: M22-beta, Instruments

  @OR-1208 @P3 @direction
  Scenario: A civilizational-industrial algebra of professions
    Wanted: A civilizational-industrial algebra of professions: a profession raises the productivity of its area's
      resources, professions combine to unlock others, and some unlock only at an area's scale of resources, so that a
      region's resources shape its social and technical development | the owner, 26 November
      (doc/design/direction-2026-11-26-transformations.md (archived: docs-prune-2026-12-28))
      Archaeology (21 Dec, E04): the graph materially realisable: a handful of root professions and simple tools
      first, each more complex tool letting a new industry appear, so that the graph is shown buildable, not only
      logically connected | the owner's archaeology, 21 December (asks/2026-12-16-archaeology.md, E04).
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
    Status: open (28 Dec): a story told of is worth a bed that night, to whoever hears it (OR-13244); the waysides' and
      the works' own topics are words only still
    When: M22-beta, world, generation

  @OR-2536 @P3 @direction
  Scenario: Occupations are a flat list
    Wanted: Occupations are a flat list: the owner's Cartesia concept algebra (`A + B = C`: 356 rules over 288
      occupations from 15 roots, and some 46,000 lines of combinations over archetypes, creatures, feelings, places,
      objects) could drive (a) a settlement's economy by what its people can do, (b) occupations inherited and rarely
      combined over generations, (c) a perk tree and a paragon quest for each, (d) professions connected one to
      another, and the arcana's discovered combinations
      (doc/design/direction-2026-11-29-concept-algebra.md (archived: docs-prune-2026-12-28)) | the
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

  @OR-2531 @P3 @direction
  Scenario: The arcana: collectible cards, each learnt (a small permanent bonus) and carried (a larger…
    Wanted: The arcana: collectible cards, each learnt (a small permanent bonus) and carried (a larger bonus among a
      few carried, rotated before an expedition, shuffled out at a rest), a deck at ten, black cards only by theft or
      gift, and a card game played wherever people sit
      (doc/design/direction-2026-11-29-arcana.md (archived: docs-prune-2026-12-28)) | the owner, 29
      November, evening
    Status: open (29 Nov)
    How: its first proof stands but for two: the owner's three black cards (OR-2580), a card to begin with, the book's
      tiers (OR-2581), one table at the first town's fire played through the four (Fog, OR-2582: any card carried
      shortening the odds, a leader, black cards caught, the Fool won, a reading), its odds held by play (OR-2533) and
      the Spectrum's table (OR-2587); not yet a card found in the barrow's first level, nor the cold-play round asking
      whether a player sits down a second time. The deck, shuffling out and rotation are OR-2589's
    When: M22-beta, Game

  @OR-2583 @P3 @requirement
  Scenario: A charm cannot be grafted onto a weapon
    Wanted: A charm cannot be grafted onto a weapon: the owner would have one grafted for a permanent bonus of about
      +2, consumed into the weapon, the weapon named for it | the owner, 29 November, late
    Status: open (29 Nov)
    How: each charm's graft is in the catalog (charm.graft); the act wants a weapon's instance to carry a bonus and a
      name of its own, which no item instance does yet
    When: M22-beta, Game

  @OR-2584 @P3 @requirement
  Scenario: The arcana's faces have no game effect
    Wanted: The arcana's faces have no game effect: the twenty-two major arcana, the rituals and the events
      (data/arcana/faces.json) each state one, and three are built (the Fool, the Magician as Morwen Ashlock's leader,
      I to XXI as a reading) | the owner, 29 November, late (the faces; rituals and events)
    Status: open (29 Nov)
    How: acceptance: each card's stated effect built as a leader or a played card at the table, a generated set
      balanced by the runner (test/support/window-table.ts), as OR-2533 was; the further trumps the owner named (the
      Riddlemaster, the Sphinx, Time, Vanity, the Gryphon and the rest) catalogued
    When: M22-beta, Game

  @OR-2585 @P3 @requirement
  Scenario: The other pastimes with cards and stakes are not the one game
    Wanted: The other pastimes with cards and stakes are not the one game: the doorstep hand (pleasures.kyrt), the
      Tallymen's game (Tallow) and the wagers are each an act or a chain of their own | the arcana's survey of
      pastimes, 29 November (doc/design/arcana-2026-11-29.md (archived: docs-prune-2026-12-28))
    Status: open (29 Nov)
    How: each to become Fog dealt by another dealer of another character, from neighbours.kyrt's table staged with its
      dealer bound
    When: M22-beta, World

  @OR-2589 @P3 @direction
  Scenario: The arcana as a deck
    Wanted: The arcana as a deck: cards rotated among a few carried before an expedition, shuffled out at a rest, a
      deck at ten that plays as a player, a leader chosen among those carried, rituals and events played as cards in
      Fog, and combinations of cards held together found by holding them (the concept algebra's A + B = C) | the
      owner, 29 November (the arcana, the tarot, the concept algebra)
    Status: open (29 Nov)
    How: a direction kept whole, after OR-2531's first proof
    When: M22-beta, Game

  @OR-2591 @P3 @direction
  Scenario: A creature's overlay is chosen by its season and by the deep's haunt nowhere
    Wanted: A creature's overlay is chosen by its season and by the deep's haunt nowhere: a den's beasts take the
      variations of their country by habitat and climate (RegionEcology.varied, the variations' hints) and a barrow's
      dead their undeath (RegionEcology.variant), but no variation answers the season (a winter coat in the cold
      months, a hungry one at the year's end), and a deep's tables write each overlay into their rows (barrow.json's
      hound/skeletal, deep.json's spider/great/cave and hound/cave beside it) where the haunt (the barrow, the cave,
      the cistern) could lay it on a base kind, as Orsino's creatureTemplateOverlays lay one by type. Each changes
      what a world draws, so is a direction for the deep's builder (OR-2532), held by the world gate's bands |
      OR-158's closing, 29 November (tide-1129)
    Status: open (29 Nov)
    How: acceptance: a variation with a season's hint, laid on a den's beasts by the season it is met in; one deep's
      rows naming base kinds and its haunt laying the overlay; the world gate's density and fairness within their
      bands
    When: M23, generation

  @OR-2625 @P2 @direction
  Scenario: A world reads as many tongues, not simply Common (the owner, 29 November, night)
    Wanted: A world reads as many tongues, not simply Common (the owner, 29 November, night): of 3,158 sites across
      336 countries none is named in Common, even in the human heartland (2,486 Aenean, 672 Westron); a dwarf country
      in five and an elf country in two is named in English, Khuzdul and Quenya lacking the region's affixes; and the
      name chain draws only Vyrmál's settlements so far
      (doc/design/note-2026-11-29-world-names.md (archived: docs-prune-2026-12-28)) | OR-2624's
      census, 29 November (lizardfolk-1129)
    Status: open (29 Nov)
    How: acceptance: a heartland's sites called by their meaning in Common, the old name told when learnt; the
      languages project's words for fells, carr, wold, reach and waste; the chain turned on for another tongue once
      the owner has heard Vyrmál's
    When: M23, world

  Scenario: Regional character shaping what is normal: a country's climate sets what its gardens grow
    Spec: test/small/gardens-by-climate.test.ts
    In: gardens
    Test: grow bamboo, cinnamon and amaranth in the warm, and never in a temperate or cold country
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Experience › Myth & World
      Structure Colliding With Ground Truth: "Regional character shaping what is normal"
    Note: crosses II settlement-matrix

  @OR-3164 @P3 @direction
  Scenario: Regional character in what people expect of a traveller
    Wanted: Regional character shaping what is normal, in its people: a place's climate, terrain, scarcity or history
      sets what people expect a traveller to carry, fear, trade or watch for
    Status: open (29 Nov)
    How: a region's baseline expectations as facts its people read (what a traveller should carry, the season's fear,
      what is scarce), said in talk and priced in trade
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Experience › Myth & World
      Structure Colliding With Ground Truth: "Regional character shaping what is normal"
    Note: the climate's crops are met; the expectations are this row
    When: M22-beta, feature map

  @OR-4012 @P3 @direction
  Scenario: The middle scale inside a hex
    Wanted: The middle scale inside a hex (the owner, 15 November): a gallery of existing hexes at local scale as a
      world-design instrument, and travel along a hex's own paths in minutes on one geography, movement system and
      clock. Split from OB-03
    Status: open (29 Nov)
    Sources: the owner (as cited); re-heard by the asks audit of 29 Nov from the bankrupt batch, where it was OB-19
      (doc/architecture/record.md)
    When: re-heard, 29 Nov

  @OR-6127 @P2 @requirement
  Scenario: Nothing leads a life of the first country over a march
    Spec: test/small/career-within-march.test.ts
    In: the Rì's commission in a first country
    Test: is toward no march-stone while the dragon lives
    Status: closed (27 Dec, night-1228b): the dragon's aim was the one lead of the first country toward a march-stone. It
      says where the high country lies, and leads nowhere; the aim that it became at the march is gone (data/career).
      The two gold-followers of the world gate that it had led there, thorn's 240 minutes out and home and a1's 970,
      stay about their first town. Of a1's whole first country no other aim goes toward a march (test/career-world)
    Sources: the owner, 1 December ("understand whether the country beyond is needed at all versus kept off-stage");
      the meter-1201 builder (doc/architecture/perf/country-beyond-1201.md)
    When: M22-beta, World

  @OR-12460 @P3 @requirement
  Scenario: The world gate counts the lives that cross a march
    Wanted: Of the lives the world gate walks, how many come to a march-stone or go over one, held at its reading and
      allowed only to fall (scripts/performance/country-beyond.ts reads it, and no gate does) | the owner, 1 December,
      split from OR-6127 as its aim was mended
    Status: open (27 Dec)
    When: M22-beta, Instruments

  @OR-5910 @P2 @requirement
  Scenario: Room in the first country for the provinces still to come
    Spec: test/provinces-placed-1201.test.ts
    In: The provinces placed after the first country filled (OR-5910)
    Test: places each within the first country, four hexes or more from its town and off the roads
    Status: closed (1 Dec, beyond2-1201): a province placed after the first country filled (countries.json's late)
      takes a way in four hexes or more from the first town (Provinces.apart) and on no road, looked for at any depth
      in from its side, on the country's interior land, where the edge has no room left (Gates' apart); nothing
      moves beyond the one country (the owner, 1 December: the country beyond a march is an earlier era's; authored
      stories are laid into one country). The town leads to those placed late after the rest, so the reference
      lives' first leads stand. bin/kyrie countries --diff moves no province placed before (s0, s1, s4, s7 and its
      nine seeds: only the two new placings each); the Night of the Glassfall and A Whale on Skelder Moor stand within
      in all fourteen. Walked from the town by their leads: test/features/world/the-town-leads-on. The starting town
      as a home for adventures, measured: doc/design/adventures-one-country-1201.md (archived: docs-prune-2026-12-28)
    When: M22-beta, World

  @OR-7957 @P1 @direction
  Scenario: The world written by itself
    Wanted: Without authored content, procgen builds a coherent region with interesting POIs and simple plot hooks for
      its geography, which world assembly links to Kyr scenarios: the point of expressivity is a world more capable of
      writing itself | the owner, 7 December
    Status: open (7 Dec)
    When: M22-beta, Game

  @OR-8657 @P1 @direction
  Scenario: Compactification rounded, then lifted: an infinite world with a well-defined start
    Wanted: Compactification's own exit stated and met: the corpus combined safely into one shared world, one hex
      filled deeply, its points of interest drawn as a topological map. Then compactification is lifted.
      Reconcile two goals:
      - infinite exploration;
      - a well-defined start ("even if you start on a different terrain type, you're not on Mars").
      The start is railroaded at most for a very brief introduction, and the player is free within 20 to 30 presses.
      Far places reachable: the southern continent and its dinosaurs, the enchanted isles over the sea westward.
      The endless reach comes from the planes, Explore's dynamic generation, other planets among the planes, or a
      mathematical-era starship found buried deep and started, opening a new phase | the owner, 15 December, evening (asks/2026-12-15-pages-creatures-compactification.md (archived: docs-decisions-2026-12-28))
    Note: 15 Dec, measured (scripts/adventure-census.ts on main; ratchets.json): of 59 authored adventures, all are
      placed in the first country and findable as town leads (after the first return, one at a time), 1 is open at
      once, 3–5 are within two hexes, none is in the reference hex, none is present as the world starts (absent 59),
      and a led life enters 0 (s0, s4) or 1 (s7). The leads cross hexes while compactification hides the map, so the
      standard experience reaches almost none. The lead's recommendation: bring the nearest dozen into the hex first
      (inHex, absent and entered as the measure), then lift compactification and unhide the map for the rest.
    Note: 28 Dec, measured again: inHex 59 of 59, absent 0, and all twelve led lives on s0, s4 and s7 are in an
      adventure within a hundred and twenty moves (test/led-lives and test/adventures-entered; OR-8125 closed).
    Note: 15 Dec, the architecture review (asks/2026-12-15-architecture-review-3.md (archived: docs-decisions-2026-12-28)): compactification's model is lazy
      activation: module descriptors kept, bodies installed by proximity or discovery (eager kernel, eager local, lazy
      placed), identities stable whatever the order, save and replay and campaign isolation proved; the same change
      the cold start wants (doc/architecture/perf/spikes-2026-12-15.md).
    Status: open (15 Dec)
    When: M22-beta, World

  @OR-8663 @P2 @requirement
  Scenario: The first country's names in plain Common, by the languages module's dictionary, checked against the ask
    Wanted: OR-7704 closed on 7 December with the first country and town named in Common; the review found the ask's
      route (the region, town and world named from the languages module's concept dictionary, the owner, 4 and 6
      December, asks/2026-12-06-common-names.md (archived: docs-decisions-2026-12-28)) not shown done. Read what landed against the ask; close here on a spec
      that names a town, a region and the world from the dictionary, or file what is missing | the lead's spin-down review, 15 December (rows closed without the thing asked)
    Status: open (15 Dec)
    When: M22-beta, World

  @OR-10375
  Scenario: A lake grows a hut, the hut a fisher, the fisher a story, each drawn by its own id (OR-10375)
    Spec: test/lake-elements.test.ts
    In: what a country's lakes grow
    Test: is drawn by each element's own id: a kind, an option or a lake added moves nothing else

  Scenario: What an author writes wrong in the lakes' chain is refused at its own line, before a world is drawn (OR-10460)
    Spec: test/small/element-template.test.ts
    In: a chain of elements read as data
    Test: refuses a story's role that is not its situation's, is unbound, or is bound to another kind of thing

  Scenario: Every hut by a lake is a place of the land: reached from the nearest town, and on the map as itself (OR-10375)
    Spec: test/lake-elements.test.ts
    In: what a country's lakes grow
    Test: is reached from the nearest town by the country's ways, on the map as itself, its people named as nobody else

  Scenario: Somebody living by a lake is come to, asked, and helped where they are (OR-10375)
    Spec: test/wild-meetings.test.ts
    In: somebody living by a lake
    Test: is come to, asked, and helped: the lamp

  Scenario: A mill on a river grows a miller, and the miller a story, written in data alone (OR-10482)
    Spec: test/wild-meetings.test.ts
    In: a great house near the first town
    Test: has a mill and a pinfold for neighbours, each with a part in the others' stories

  @OR-14162 @P1
  Scenario: The mill, the pinfold and the gates of the great house by the first village are one another's neighbours
    Spec: test/picayunes.test.ts
    In: the stories beside the first village
    Test: have a heifer let out on the word of whoever left the gates open, and seen at the mill from then on
    Sources: OR-14162 (the lead, 31 December; split from OR-14083)
    Status: closed (1 Jan): data/generation/wild/chains.kyrt gives each of the three the others for its story. The heifer
      is the mill's, and it was the great house's oats that she got into. The second rim on the toll-dish was put there
      for the King's levy, as the candles at the house were lit, and no order had ever taken either back. A mill that has
      corn again is good for the heifer's fine, and she stands in its race after. Each is brought up in the village by
      whoever there has it to tell, once the company has been below, the three in one round of its houses (1 Jan).

  Scenario: A turf-hut on a fen grows its cutter, and the cutter a story with three ends, written from the guide alone (OR-10482)
    Spec: test/wild-meetings.test.ts
    In: somebody living at a turf-hut
    Test: is come to, asked, and answered: the man in the peat

  Scenario: A pinfold, a kind of place the library had not had, is kept by a pinder, who lets a stray out for its fine (OR-10482)
    Spec: test/wild-meetings.test.ts
    In: a great house near the first town
    Test: has a mill and a pinfold for neighbours, each with a part in the others' stories

  Scenario: The pinder sleeps by night, and the gate can be lifted: a chain is on it afterwards, and the fine dearer (OR-10482)
    Spec: test/picayunes.test.ts
    In: a picayune
    Test: or by night, with its keeper asleep: a chain on the gate from then on, and the fine dearer

  Scenario: Once the pinder has refused, the night is waited for beside the heifer, so that her aim has a step by day (OR-10482)
    Spec: test/picayunes.test.ts
    In: a picayune
    Test: and once he has refused to forgive her, the night is waited for beside her pound

  Scenario: A chain added to the land's moves nothing of another's (OR-10482)
    Spec: test/lake-elements.test.ts
    In: the chains the land grows
    Test: move nothing of one another's: with any one taken out, the rest stand and are told and seen as they were

  Scenario: Another chain is added by writing it, on another ground, with nothing else touched (OR-10482)
    Spec: test/lake-elements.test.ts
    In: the chains the land grows
    Test: are added to by writing one, on another ground, with nothing else touched

  Scenario: The first town has a small story near by, of nothing else the country tells, off the edge of its wild (OR-11113)
    Spec: test/lake-elements.test.ts
    In: what a country's lakes grow
    Test: has one by the reference game's town, of a story nobody else in the country has, by a track from its wild

  @OR-14164 @P1
  Scenario: Of several with a trouble to tell, whoever has told the company of the fewest speaks first, and of the nearest
    Spec: test/small/trouble-brought-up.test.ts
    In: a trouble somebody knows of
    Test: waits for one that is nearer, and for anybody who has told the company of fewer
    Sources: OR-14164 (the lead, 31 December); OR-14162; OR-11113
    Status: closed (1 Jan): bonds.kyr's outOfTurn. A trouble that says nothing of its way is as near as any first place
      beyond the town, and only troubles are counted against whoever tells them

  Scenario: A story the land grew is brought up in the nearest town, unasked, by one of its people, and not where no town is near (OR-8127, OR-11113)
    Spec: test/lake-elements.test.ts
    In: what a country's lakes grow
    Test: is heard of in the nearest town, by one of its people and nowhere else, and not where no town is near

  Scenario: How such a story ended is told to somebody of the town, as it ended, once (OR-8127)
    Spec: test/picayunes.test.ts
    In: a picayune
    Test: is told of to somebody of the town as it ended, and not before

  Scenario: What was done is heard of a day after in the next towns, by whoever deals in such talk, as it ended (OR-8127)
    Spec: test/small/word-goes.test.ts
    In: word of a thing done
    Test: is known in the next town a day after, by whoever hears such talk, and told as it ended

  Scenario: What the matter is in a town is something of a place of its kind (CO-03)
    Spec: test/small/town-matters.test.ts
    In: what the matter is in a town
    Test: is not the same three things from town to town

  Scenario: A mistake in any of the land's chains is refused at its line, and the lint says it there (OR-10482, OR-8707)
    Spec: test/small/element-template.test.ts
    In: the land's own chains
    Test: are linted by their file, what is wrong said at its own line (OR-8707)

  @OR-10420 @P3 @requirement
  Scenario: A painting of a fishing hut's own
    Wanted: the fishing-hut by a lake (OR-10375) is painted by stand-ins, the hermitage by the lake when dry and the reed
      landing in rain and fog, neither of them a fisher's hut; in snow, at dusk and by night it falls to its land's |
      DR-359: the stand-ins stay until the next batch of paintings brings one of its own
    How: one commissioned with the next batch; then data/paintings/scenery.json's fishing-hut
    Status: open (28 Dec)
    When: M22-gamma, World

  @OR-10376 @P2 @requirement
  Scenario: Each settlement's travelling recruit's calling dealt by the settlement's own id
    Wanted: RegionRecruits.distinct shuffles the terrain's callings and gives the i-th settlement the i-th, so a calling
      added to the table, or a settlement, moves every country's recruits; dealt by each settlement's id (Draw.deal,
      as OR-10361 deals the threads, border marks and traffic) one moves only the settlements that take it | OR-10361's
      landing, 28 December: dealt so on keyed-1228, iscoed's first town's recruit turned from an eel-catcher to a
      pedlar and moved fifteen of the golden route's replays (iscoed-cold-four, weir-life, golden-told), so
      it was held back from that landing
    How: land alone, with the golden route's replays re-read and re-pinned with their reasons in the same commit, after
      a green full lane
    Status: open (28 Dec)
    When: M22-beta r5, World

  @OR-10950 @P2 @requirement
  Scenario: The first hex drawn as a shape, its ways in spread over open places joined in rings
    Wanted: the first hex is one star on every seed (scripts/place-shapes.ts, ten seeds): 74 places, 68 of them dead
      ends, one way round or none, and the 59 adventures' ways in hung half an hour off three places of the wild (its
      edge, its ride and the burners' clearing, or what stands for them). Acceptance: its places and ways drawn as a
      graph and only then given positions (DR-315, DR-380); no open place carries more than a handful of ways in; a
      company that goes out by one way can come home by another on every one of the ten seeds; every adventure is
      still found, in its order (DR-166)
    Status: open (28 Dec)
    How: the third slice of doc/design/proposal-2026-12-28-hex-shape.md, with walking in minutes (OR-9203), the ways'
      bearings as facts (OR-9521) and the hex view (OR-9204)
    When: M22-gamma, World

  @OR-11103 @P1 @requirement
  Scenario: Less than two fifths of what a led life does is walking
    Wanted: Over lives led by the page alone, 55% of the acts done are going from one place to the next (43 to 69% a
      life, thirteen lives of 28 December). What stands on the way is multiplied from tables until it is under 40%: a
      thing to find, someone to meet, a trouble with a choice in it, a danger seen coming, drawn by the ground and never
      met twice in a country. Acceptance: the census of what is met reads under 40% at the median, the words of the
      corpus no more than they were | the owner, 28 December (asks/2026-12-24-content-push.md)
    Status: open (28 Dec)
    How: the chains and stories of data/generation/wild/chains.kyrt, filled by the bricks of OR-11104; ways of one
      choice joined
    When: M22-beta, World

  @OR-13157 @P1 @defect
  Scenario: Somebody who calls the company over is told of with what they say, and from where
    Wanted: "'Nobody is minding the market,' says Aiden." on the landing, where he was not: he had called from his door,
      and the line that said so had been held for room | impatient-presser-v3-10, P112, 28 December
    Spec: test/small/trouble-brought-up.test.ts
    In: a trouble somebody knows of
    Test: is never told without who called, and from where
    Status: closed (28 Dec, cold15-1229): "Aiden calls you over from the door." (bonds.kyr's brings_up_near; "calls you
      over" where he stands beside them), and a rule that calls the company over is a change, never held behind the
      place's own words (RuleWords.calling)
    When: M22-beta, World

  @OR-13615 @P2 @requirement
  Scenario: A line that ends at the capital says so when it is heard
    Wanted: Three lines begin in the first hex and end at Dun Rìerdan, in the next country north, where nobody goes before the map of the land: the Empty Seat, the College and the dragon's price. Whoever hears of one is told then that it ends there, and how far that is (DR-590)
    How: One rule over the three, read from where the line's last place lies (BeyondEdge.places), never a sentence kept in each; a spec that nothing which can be finished before the map has a needed step at the seat
    Status: open (29 Dec)
    When: M22-beta, Game

  @OR-13616 @P3 @requirement
  Scenario: A world whose first town is not the reference game's keeps its adventures' ways in by it too
    Wanted: Every new game has all 72 adventures' ways in within the first town's own hex. A world asked for by name whose first town is another kind (wren, kite, thorn, porthalen) has none there, and nobody leaves the hex before the map, so that, as the code reads (no life there was walked), it meets no adventure till the fourth level (DR-590)
    How: RegionGates.leads is written for the reference game's town alone; write the ways in for any first town, the people who tell of them drawn from whoever it has
    Status: open (29 Dec)
    When: gamma, Game

  @OR-13913 @P2 @direction
  Scenario: The country about one town holds places of every size, and most of them are nobody's quest
    Wanted: Caches, curiosities and lone wonders; lairs, empty cottages and small ruins; towers, mines, temples and
      forts; and one or two great deeps. Some are drawn and some written. "Do not make every discovery the entrance to
      a predetermined quest." A place outlasts whatever story was in it: its architecture, those who live there, the
      incidents met there and the situations that grow among them are kept apart | the owner, 30 December
      (asks/2026-12-30-territory-and-drama.md, DR-638)
    How: acceptance: one town's hex walked by four builds; each finds at least four places of three sizes with no aim
      leading to them, leaves one unfinished, and comes back to it for a reason of its own. The shapes are OR-13782's;
      the story tables there are fill some and not all
    Status: open (30 Dec)
    When: M22-gamma, World

  @OR-13922 @P3 @direction
  Scenario: Whoever leaves the first village may walk north, and try the Lich King by the ordinary laws of the world
    Wanted: "Do not gate the physical existence of these places on campaign acts." North, the tundra, the Last Bastion
      and the horde; south, the hot countries and the beasts of the far continent; west, Aleen, the islands and ships;
      east, vast and little known, told of in rumours, some of them true. What stops a traveller is the danger there,
      and no rule of levels; and the Lich King beaten is history changed, with the world going on | the owner, 30
      December (asks/2026-12-30-territory-and-drama.md, DR-638)
    How: a horizon to build toward, and no order to fill the world. When it is taken up: the road north walked by a
      first-level company until something real stops it, with no refusal that names the map or an act. The first hex
      is the reference game's own ground until then (DR-590; OR-13616)
    Status: open (30 Dec)
    When: later, World
