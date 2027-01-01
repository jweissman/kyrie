# I. Play › Travel.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Wayfinding and bearings

  Scenario: a strategic map of countries above the hex map, and a hex view of the places within a hex
    Wanted: a strategic map of countries above the hex map, and a hex view of the places within a hex
    Toward: test/features/world/exploration.pin.test.ts (World › Navigation aid: it.todo)

  Scenario: marks the way from the shrine that leads on to the woods not yet seen, the woods' edge walked
    Spec: test/features/world/the-way-on.pin.test.ts
    In: World › The way on
    Test: marks the way from the shrine that leads on to the woods not yet seen, the woods' edge walked

  Scenario: marks the way back out of a dead-end recess, toward the gallery not yet entered
    Spec: test/features/world/the-way-on.pin.test.ts
    In: World › The way on
    Test: marks the way back out of a dead-end recess, toward the gallery not yet entered

  Scenario: marks the way back out of a dead-end recess toward the rest of the site, past a nearer den it dreads
    Spec: test/features/world/the-way-on.pin.test.ts
    In: World › The way on
    Test: marks the way back out of a dead-end recess toward the rest of the site, past a nearer den it dreads

  Scenario: as a mage: led on from the first level, never twice between two rooms with nothing changed
    Spec: test/features/world/the-first-level-led-on.pin.test.ts
    In: World › The first level led on
    Test: as a mage: led on from the first level, never twice between two rooms with nothing changed

  Scenario: as a monk: led on from the first level, never twice between two rooms with nothing changed
    Spec: test/features/world/the-first-level-led-on.pin.test.ts
    In: World › The first level led on
    Test: as a monk: led on from the first level, never twice between two rooms with nothing changed

  Scenario: is said alike by the terminal and the page, by the way's own command
    Spec: test/small/bearing-signs.test.ts
    In: a way's bearing under the corn-store
    Test: is said alike by the terminal and the page, by the way's own command

  Scenario: goes down from the stones, up from its head, and out only from the adit mouth
    Spec: test/features/world/the-stair-both-ways.pin.test.ts
    In: World › The stair says which way it goes
    Test: goes down from the stones, up from its head, and out only from the adit mouth

  @CO-20 @P1 @requirement
  Scenario: The map menu's verbs by cell asserted by no spec
    Wanted: The map menu's verbs by cell asserted by no spec: View for a place not in view, Travel to the one in view,
      Enter only for what stands on the company's own hex, Go on first; so the original defect (the primary button
      "Enter" the town just left) could return unseen. Wants a headless page-object check over MenuModel on a hex just
      left (split from CO-09, 20 November)
    Status: open (20 Nov)
    When: M22, lead (the act offered)

  @NM-17 @P2 @requirement
  Scenario: The map panel's hierarchy below its title unpinned
    Wanted: The map panel's hierarchy below its title unpinned: no spec asserts the eyebrow (route-card.tsx:28,
      RouteCard.eyebrow), the quiet context or the particulars; the panel's share of a phone screen not measured since
      30d497f8 (split from NM-02, 20 November)
    Status: open (20 Nov)
    When: M22, aesthetic (map)

  @OR-1251 @P2 @requirement
  Scenario: A lookout's sights set as points of interest on the map, each a horizontal place-mark, rather…
    Wanted: A lookout's sights set as points of interest on the map, each a horizontal place-mark, rather than
      revealing the areas | the owner, 26 November
    Status: open (26 Nov)
    How: acceptance: the board marks each place a climb taught with a horizontal POI dash and reveals no hex beyond
      the company's own and its neighbours; waits on the map's return from compactification to be seen
    When: M22-beta, Game

  @OR-345 @P2 @requirement
  Scenario: Wayfinding and bearings
    Wanted: Wayfinding and bearings: the capability as its pins hold it (a strategic map of countries above the hex
      map, and a hex view of the places within a hex; is said alike by the terminal and the page, by the way's own
      command) | the feature map, 24 Nov (doc/architecture/feature-map.md: a capability pinned that no request asked
      for)
    Status: deferred (15 Dec: the world map hidden while compactification holds; reopened with the map)
    How: 1 of 2 pins met; open: a strategic map of countries above the hex map, and a hex view of the places within a
      hex
    When: M22-beta, feature map

  Scenario: No act the menu offers leaves the hex while the map is shut, on every resting page of the census walks (OR-652)
    Spec: test/one-menu-census.test.ts
    In: every resting page of the census walks
    Test: offers no act that leaves the hex while the map is shut, on every walk

  @TR-22 @P2 @direction
  Scenario: A thing told in passing on a journey (a pedlar far off, a coach at a ford) leaves no mark on…
    Wanted: A thing told in passing on a journey (a pedlar far off, a coach at a ford) leaves no mark on the map to
      come back to; it has no place of its own, so a mark wants a place to tie it to and the atlas study's ruling
      (split from TR-02, 20 November)
    Status: open (20 Nov)
    When: M22, lead

  @OR-2415 @P3 @requirement
  Scenario: The Spectrum leaves the world map raised over the land (Stage.overworld, Stage.mapped) to the…
    Wanted: The Spectrum leaves the world map raised over the land (Stage.overworld, Stage.mapped) to the painted
      page: the map is an instrument the page draws from the frame's land, with its own keys, and nothing of it is a
      question a plain client can draw (TravelQuestion is asked of the map's client). Hidden under compactification;
      once the map is earned again, the Spectrum needs its question, or a map of its own | the Spectrum's first run
      (OR-2222, spectrum-1129, 29 Nov)
    Status: open (29 Nov)
    When: M22-gamma, Game

  @OR-510 @P3 @direction
  Scenario: The map as the character's own parchment
    Wanted: The map as the character's own parchment: ink paths, small drawn marks for kinds of place, unknown country
      as an ink-wash fog (the in-world-instrument ruling made visual) | the owner's second design opinion on the
      contact sheets, 24 Nov ("take with a grain of salt"), the coordinator's calls
    Status: open (24 Nov)
    When: M23, map

  @OR-4013 @P3 @direction
  Scenario: Wander
    Wanted: Wander (the owner, 15 November): a deterministic, authoritative exploration policy over known routes,
      routine rest and resupply, pausing at opportunity, never committing danger. Split from OB-03; the intent runner's
      `explore` (doc/architecture/mission-22/audit/intent-runner.md (archived: docs-compact-2026-12-28))
    Status: open (29 Nov)
    Sources: the owner (as cited); re-heard by the asks audit of 29 Nov from the bankrupt batch, where it was OB-20
      (doc/architecture/record.md)
    When: re-heard, 29 Nov

  Scenario: is never among the four before the map is had, and a walker that takes it fails
    Spec: test/small/undrawn-never-offered.test.ts
    In: a row no client draws
    Test: is never among the four before the map is had, and a walker that takes it fails

  @OR-7282 @P1 @requirement
  Scenario: is not gold either: what stands is said
    Spec: test/small/undrawn-never-offered.test.ts
    In: a row no client draws
    Test: is not gold either: what stands is said

  @OR-7283 @P1 @requirement
  Scenario: leads in gold to the map once the map is had
    Spec: test/small/undrawn-never-offered.test.ts
    In: a row no client draws
    Test: leads in gold to the map once the map is had

  Scenario: is never led by the scene with no aim of it: the causeway west is the map's
    Spec: test/small/beyond-the-hex.test.ts
    In: a way beyond the hex, the map had
    Test: is never led by the scene with no aim of it: the causeway west is the map's

  Scenario: is led only as the aim's step, in gold to the map
    Spec: test/small/beyond-the-hex.test.ts
    In: a way beyond the hex, the map had
    Test: is led only as the aim's step, in gold to the map

  Scenario: a life on talirawe with the map carried is led by the page to no way beyond the hex
    Spec: test/features/world/the-town-leads-out.pin.test.ts
    In: World › The town leads out
    Test: a life on talirawe with the map carried is led by the page to no way beyond the hex

  Scenario: gives a son come home the map he came by, and leads him across the hex by drawn rows alone
    Spec: test/features/world/openings-in-the-hex.pin.test.ts
    In: World › Openings in the hex
    Test: gives a son come home the map he came by, and leads him across the hex by drawn rows alone

  Scenario: gives a courier the map the letter came by, and leads them across the hex by drawn rows alone
    Spec: test/features/world/openings-in-the-hex.pin.test.ts
    In: World › Openings in the hex
    Test: gives a courier the map the letter came by, and leads them across the hex by drawn rows alone

  @OR-11254 @P1 @requirement
  Scenario: comes at the fourth level of whoever plays, and at none before
    Spec: test/small/map-earned.test.ts
    In: the map of the land
    Test: comes at the fourth level of whoever plays, and at none before
    Status: closed (25 Dec): the map of the land is had at the fourth level of whoever plays, and by no find (Earned,
      DR-409); up to three sides of the first hex are walked out to on foot, two days out and two back, the days and the
      food on the row before it is set out on (RegionBounds, HexBounds); none is crossed; an aim that lies wholly past
      the edge is told of and not held until the map is had (BeyondEdge). A life whose country is not the reference one
      holds the map from the start, as the way it came

  Scenario: is not a companion's to bring: the fourth level of another in the company gives none
    Spec: test/small/map-earned.test.ts
    In: the map of the land
    Test: is not a companion's to bring: the fourth level of another in the company gives none

  Scenario: is not had by a map picked up, nor out of a library's books
    Spec: test/small/map-earned.test.ts
    In: the map of the land
    Test: is not had by a map picked up, nor out of a library's books

  Scenario: is held from the start by a life whose country is not the reference one
    Spec: test/small/map-earned.test.ts
    In: the map of the land
    Test: is held from the start by a life whose country is not the reference one

  Scenario: is at most three sides, of as many lands as there are, in the reference country alone
    Spec: test/small/hex-edge.test.ts
    In: the edge of the first town's hex
    Test: is at most three sides, of as many lands as there are, in the reference country alone

  Scenario: says what a side costs in days and in food before it is set out for, and leads nobody there
    Spec: test/small/hex-edge.test.ts
    In: the edge of the first town's hex
    Test: says what a side costs in days and in food before it is set out for, and leads nobody there

  Scenario: is two days out with a night in the open, and all that is done there is to have seen it
    Spec: test/small/hex-edge.test.ts
    In: the edge of the first town's hex
    Test: is two days out with a night in the open, and all that is done there is to have seen it

  Scenario: is worth fifteen coin of word to the surveyor, once
    Spec: test/small/hex-edge.test.ts
    In: the edge of the first town's hex
    Test: is worth fifteen coin of word to the surveyor, once

  Scenario: is not held before the map is had, and what was told of it is known all the same
    Spec: test/small/aims-past-the-edge.test.ts
    In: an aim wholly past the edge of the hex
    Test: is not held before the map is had, and what was told of it is known all the same

  Scenario: A story whose next part lies past the edge of the hex is gone on with by its one other aim, and by that part once the map is had
    Spec: test/small/aims-past-the-edge.test.ts
    In: an aim wholly past the edge of the hex
    Test: leaves its story followed by the one other aim held, and is followed itself where the map is had

  Scenario: is not held from a place on no hex either, the company's own hex being the one it came from
    Spec: test/small/aims-past-the-edge.test.ts
    In: an aim wholly past the edge of the hex
    Test: is not held from a place on no hex either, the company's own hex being the one it came from

  Scenario: is held once the map is had
    Spec: test/small/aims-past-the-edge.test.ts
    In: an aim wholly past the edge of the hex
    Test: is held once the map is had

  Scenario: has the town whole and what is known from it, and nothing the company has not heard of
    Spec: test/small/hex-view.test.ts
    In: the hex the company is in
    Test: has the town whole and what is known from it, and nothing the company has not heard of

  Scenario: has every place and way of the hex for whoever carries a map of the district, but what has to be found
    Spec: test/small/hex-view.test.ts
    In: the hex the company is in
    Test: has every place and way of the hex for whoever carries a map of the district, but what has to be found

  Scenario: keeps each place where it stood as more is found, and draws a deep by its site
    Spec: test/small/hex-view.test.ts
    In: the hex the company is in
    Test: keeps each place where it stood as more is found, and draws a deep by its site

  Scenario: marks where the aim followed goes
    Spec: test/small/hex-view.test.ts
    In: the hex the company is in
    Test: marks where the aim followed goes

  Scenario: has the side walked out to on the rim, on the side it lies
    Spec: test/small/hex-view.test.ts
    In: the hex the company is in
    Test: has the side walked out to on the rim, on the side it lies

  Scenario: is in the party's aside, said in a line for a client that prints, and leaves the page's rows as they were
    Spec: test/small/hex-view.test.ts
    In: the hex the company is in
    Test: is in the party's aside, said in a line for a client that prints, and leaves the page's rows as they were

  @OR-7961 @P1 @direction
  Scenario: Internal spaces modelled by their topology
    Wanted: The internal spaces of a site (a dungeon, a house, a hex's sites) modelled by clear connections the game
      can explain, so that navigation, indication and the way back follow from the topology; it feeds the in-hex map
      and compass (OR-7899) | the owner, 7 December
    Status: open (7 Dec)
    When: M22-beta, Instruments

  @OR-8128 @P1 @requirement @deferred
  Scenario: Outdoors between regions, indoors on a storey, and the hex at once
    Wanted: The place-mark and the rows say which tier the company stands in: outdoors, a region of the hex, travelling to an
      adjacent region or into a site; indoors, a site's room and storey ("The mill · cellar"). The hex at once is an
      instrument page drawn outdoors, opened by an act from a height or a map found, laying out what the character knows:
      regions, sites within them, ways between, the unknown blank | the owner, 9 December
      (asks/2026-12-09-living-hex.md (archived: docs-decisions-2026-12-28); doc/design/proposal-2026-12-09-living-hex.md (archived: docs-prune-2026-12-28))
    Status: deferred (17 Dec, the sprint's close-out: held for later sprints at its open, after the town's topology and on the one place tree)
    Note: raised to P1, 13 December: "we really do need that 'meso' map of the whole hex at once" | the owner
      (asks/2026-12-13-priest-plates-simplicity.md (archived: docs-decisions-2026-12-28))
    Note: asked again, 28 December: "from the beginning zoom out to the meso-view (single hex at once with POIs clearly
      indicated there etc)", open from the start and not only from a height or a map found; and "we should revisit the
      design of the world map a bit as we zoom in on the hex this way … more detailed/careful designs for hexes" | the
      owner (asks/2026-12-23-first-hex.md). After m22: no exit condition of BRIEF.md §11 asks for a view of the hex

  @OR-8560 @P1 @requirement
  Scenario: The hex truly explored: a draw into the unknown, and a wander between the places known
    Wanted: "Make it possible to truly explore the hex: to do open-ended lottery against encounter table or new POI
      discovery; and also just to wander between POIs." Explore… in the open draws against the hex's encounter table or
      finds a place not yet known there (OR-1200's lottery, kept to the hex), at a cost in the day; and any place known
      in the hex is reached by walking there from where the company stands, by its rows or the hex at once (OR-8128),
      never only by an aim | the owner, 13 December (asks/2026-12-13-priest-plates-simplicity.md (archived: docs-decisions-2026-12-28))
    Note: asked again, 28 December: "more interesting combat in the first hex and POIs and interactions -- not within
      the first town, which should be sparse and mostly services and a few companions; but you should be able to wander
      the countryside, find interesting things", and, led off by an aim to a wyvern, "I'd have preferred to be able to
      wander through the single hex for a while" | the owner (asks/2026-12-23-first-hex.md). The one idea of that day
      that bears on m22's exit: §11.4 asks for real danger met and a world that gestures beyond its valley without
      story rails. A wander between the places known, and one find or fight by it, would serve it; the exit's criteria
      do not name this row, and the filled countryside and the sparser town wait for after
    Spec: test/exploring.test.ts
    In: the wild beside the first town
    Test: has something come of the first three explorings in every kind of country
    Status: closed (28 Dec, loops-1228): Explore from the first town's green and anywhere in its wild, an hour, dealt
      from a deck the country's seed orders (data/rules/exploring.kyr, data/generation/wild/meetings.kyrt): five of the
      land's places, each with its meeting, and three who go about there; each try comes on the next, a danger only on
      a company fit to meet one, and where nothing is left it is not offered. A place come on is walked to in one act
      from the green and back. The world gate's reading of it is OR-10970; a wild that has more to find later, OR-10971
    When: M22-beta, Game

  @OR-10970 @P2 @requirement
  Scenario: The world gate reads how far a wanderer gets by exploring
    Wanted: The world gate's lives (bun run quantity) read, for a life that explores its first wild with no aim, the
      places and people it comes on in a day and in a week, by ratchet: OR-8560's proof is a fragment of the country,
      not a whole life in it | the loops builder, 28 December, split from OR-8560
    Status: open (28 Dec)
    How: with the five loops' reading in scripts/quantity (DR-381)
    When: M22-beta, Instruments

  @OR-10971 @P2 @requirement
  Scenario: The first wild has more to be come on after its deck is dealt out
    Wanted: The first town's wild holds eight finds, a day of explorings; then Explore is gone from it for good. Wanted:
      some come round again as the woods do (herbs grown, another pack in, the pedlar back another week), so that going
      out again is worth it, and still never a blank | the loops builder, 28 December
    Status: open (28 Dec)
    How: tried with the five colours' conversions (DR-381); the woods' renewals (data/generation/works/renewal.kyrt) the
      pattern
    When: M22-beta, World

  @OR-9842 @P2 @requirement
  Scenario: Every surface earned in play is said as it is earned
    Wanted: The map's earning is now said as it is earned (LastingTold, OR-9746); the encyclopedia earned on standing in
      a library, the journal with a scribe or a scholar joined, and the lenses at act II or by a perk are earned unsaid.
      Each is said once, as the find it is, by the act that earns it, and never for an earning granted outside play
      (Earned.grant) | OR-9746's reading (hex-1224, the owner's playtest of 24 December)
    Status: open (24 Dec)
    How: LastingTold's lines by the surface, from the act's own change (+ earned(company, surface)); a fragment for each
      in test/small/surfaces-earned
    When: M22-beta, Game

  @OR-9911 @P2 @requirement
  Scenario: Healing and rest are marked on their rows by a glyph
    Wanted: A place's services are marked by a small glyph on their rows: a cross where someone heals, a campfire
      where one may rest or sleep, so that healing and rest are found at a glance. The owner, 24 December: "we really
      need to be much clearer in the interface that something is healing with a little cross; similar for somewhere to
      rest with a little campfire glyph". The glyph sits where a row's icon group lives today, to the right of the
      label, never between the label and the Atlas indicator on the left, and never beside the Atlas colour (the
      owner, the same evening: "any new icons should be where the icon group currently lives today"). From the act's
      own kind (services.kyr's servicekinds, rest and camp), drawn by every client from one projection | the owner's
      play, 24 December
    Note: widened, 28 December: "more clear icons for common services (smithing, hostel, safehouse purchase, maybe even
      just generic 'dungeon' …)": an anvil, a bed, a house to be bought and a dungeon's mouth beside the cross and the
      campfire, in the same place, right of the label | the owner (asks/2026-12-23-first-hex.md). After m22: no exit
      condition of BRIEF.md §11 needs it
    Status: open (24 Dec)
    When: M22-beta, Game

  @OR-7899 @P2 @requirement
  Scenario: An in-hex map of the place, its compass routes and the way back to the surface
    Wanted: Under compactification the world map is off (OR-7895); what a company needs in its one hex is a map of
      that place found in play: its topology (the town, the woods' points of interest, the deep's levels), the routes
      the compass already knows drawn on it, and the way back up to the surface from wherever it stands below
      (the owner's play of 6 December)
    How: an engine-owned topological view of the start's hex, the compass's routes (Compass) as its edges, earned by a
      find as the rail's surfaces are; drawn alike by the page, the Spectrum and the terminal
    Status: open (r5, recovered from hex-1210 at 8d117b2d5).
    When: M22-beta, Game (not built in hex-1210)

  @OR-7900 @P2 @requirement
  Scenario: The reasons and works that lay across the hex brought into it
    Wanted: With the world map off, only a distant work's aim learned by rumour or from a fellow traveller (a work's
      _sought: the Cloudtower, a watchtower of the Star-Readers ten legs off on pufopude) is let go across the hex
      (OR-7932, narrowed 6 December). Held for now though their places lie across it, until brought inside: the
      origins' errands (kin, courier, lost, map, the debt's creditor, the drover's ruts), the town's leads into each
      province (the signs on the green), the three deep modules told by the third day, and the makers' works an
      origin's ending points to. At the Cloudtower the only way in, the broken stair, needs climbing or a rope, drawn
      by no row that says so; the letters round the door need lore. Place what they need within the start's hex,
      topologically (a watchtower on a height of the old woods, the next town's errand a house in this one), so that
      each is held within the hex and the distant works' aims come back
    How: the works' placement (RegionWorks) and Origins.surveyed's reasons placed within the first hex, as the
      reference game's deep is; a walk over a seed pool that every origin holds an aim within the hex
    Status: open (r5, recovered from hex-1210 at 8d117b2d5).
    When: M22-beta, World

  @OR-11260 @P2 @direction
  Scenario: The walk to the hex's edge and the map's journeys across it agree about how far a hex is
    Wanted: A side of the first hex is two days out on foot (20 hours, OR-11254: "this should take days and many rations"),
      and with the map had the next hex over is set out for in 30 to 80 minutes across country, 60 to 230 by road
      (measured on s0, 24 December). Whoever has walked to the edge and then has the map is told two different
      sizes of one country. The map's own times are left as they are for now | the lead, 25 December
    How: one measure of a hex for both: the map's journeys in days with their food said, as the edge is, the owner's own
      measure; or the edge nearer, which is against it. Counted on s0, s1 and a1 (25 December): the map's minutes time
      some 720 to 770 generated ways a country (650 to 720 steps across country, the middle one an hour or so; 8 to 10
      stretches of road, the middle one 110 minutes; and the borders, the sites' tracks and the wild country's trails), all from
      RegionTracts and RegionRoads.minutesPerHour, so that one number and one table lengthen them. The generator's letters,
      meetings, rovers and beasts read no minutes: they stand on the land's cells. What stands in the way is the authors' clocks,
      some 440 conditions on the hour (19 files of quittance's, seven of let-one-remember's), set by roads of an hour or
      two, and the food a company starts with, two rations. So: the authors' hours said by the journey rather than the
      clock, first; then the number
    Status: open (25 Dec): counted, not mended
    When: M22-gamma, World

  @OR-10939 @P2 @direction
  Scenario: One map by scale, scrolled in and out
    Wanted: The scene, the hex with its places, the hexes about and the region with its kingdoms are one map, each a scroll in
      or out from the next; the ways are the same acts on the map and in the menu, and going is drawn on it as on the world
      map; then the rail needs no marks for finding the way | the owner's play, 28 December (asks/2026-12-23-playtest-you-and-aside.md, DR-382)
    Status: open (28 Dec): the middle map (DR-380) is its next piece. 25 Dec: the hex as the company knows it is an engine
      view (HexView, Screen.hex) that the party's aside holds for every client, read only: its places, the ways between
      them, where the company is and where the aim goes; and the page draws it, as the world map zoomed in on it
      (OR-11261). To come: it is one map with the scene and the world map, scrolled between, going drawn on it
    When: M23-gamma, Game

  @OR-11134 @P2 @requirement
  Scenario: Where one stands is plain at a glance: the dungeon proper has a mark
    Spec: test/small/dungeon-mark.test.ts
    In: the ground the company stands on
    Test: is the dungeon, by its level and its mark, only in a site laid out in levels
    Status: closed (28 Dec): the place's head says "Dungeon, level 2" under a mark of its own, an arch with a stair in it,
      wherever a site is laid out in levels under the ground (Depth.dungeon, Depth.where); a cellar is said only by how
      deep it is, as before. Coming into it, going from one level to another and coming out are told once, with what
      else the act came to (DungeonCrossed): "Into the dungeon, level 1". Other ground is named by the head's own line

  @OR-9204 @P2 @direction
  Scenario: The hex view: a hex's places and how they connect, and a cutaway of a place of many parts
    Wanted: The hex view: the hex's major accessible outdoor places and how they connect, and for a complex place (a city, a dungeon, an academy, a temple) a structure view, an architectural cutaway of its places and connections | the owner, 21 December (asks/2026-12-16-topology-compass.md)
    Status: open (21 Dec): direction, designed with OR-9203 and OR-9205; the hex as the company knows it is an engine view in the party's aside (25 Dec, HexView: test/small/hex-view), and the page draws it as the world map zoomed in on it (OR-11261: test/small/hex-glance); left, the structure view of a complex place; 21 Dec night, the owner (asks/2026-12-16-hex-zoom.md): the hex view is the world map zoomed into the hex, never a drawing of its own, rich with the hex's places, roads, rivers and the adventures' ways in; topology first, mapped onto the hex's space, props of fitting geometry, the company's portrait hovered as on the hexcrawl map
    When: M22-beta, Game

  @OR-9205 @P2 @direction
  Scenario: The compass is an instrument that raises the map of the hex, a destination pointed at and travelled to
    Wanted: The compass an instrument: activated, it surfaces the local hex map with its places, a destination pointed at and travelled to; deep in a structure it points outdoors, within a bound on pathfinding (never through a labyrinth) | the owner, 21 December (asks/2026-12-16-topology-compass.md)
    Status: open (21 Dec): direction, designed with OR-9203 and OR-9204; today the compass is the places lens's mark. 25 Dec: the local hex map is an engine view (HexView) in the party's aside, read only; no destination is pointed at on it yet
    When: M22-beta, Game

  @OR-9511 @P2 @direction
  Scenario: One map at four scales, from the scene to the hex, the hexcrawl and whole countries
    Wanted: Zooming out: a world-scale act, had where the map is earned, from the scene to the compass layer (the hex view), to the hexcrawl map, to a strategic view of whole countries, each the same map at a coarser scale, slowly zoomed | the owner, 21 December (asks/2026-12-16-hex-zoom.md)
    Status: open (21 Dec): direction: one map projection at four scales; the strategic view perhaps an instrument of its own (a planetary map of countries), a stage of creation for it only if it costs the start nothing; under the map's rulings (an in-world instrument, earned; nothing flashes)
    When: M22-beta, Game

  @OR-9521 @P3 @requirement
  Scenario: A way within the hex declares its bearing and its kind as facts
    Wanted: The ways in within the home hex carry no bearing as data: the province's side (countries.json's side) is said only in the track's name ("the north track toward Merrowdale"), so the hex view (OR-9204; asks/2026-12-16-hex-zoom.md: the world map zoomed into one hex, topology first, then mapped onto the hex's space) cannot draw the way to Merrowdale on the wild's north side without parsing words | the reach helper, 21 December (doc/architecture/mission-22/beta/reach.md (archived: docs-prune-2026-12-28), what the hex view would draw)
    Status: open (21 Dec): acceptance: each way within the hex declares its bearing as a fact the world map's hex layer reads (and its kind, a way in to an adventure, as a fact rather than the id's way_ prefix); a spec reads both on s0
    When: M22-beta, World

  @NM-15 @P3 @requirement
  Scenario: The plan of a level marks what kind of room each is
    Wanted: Interior maps: no vertical convention, no room kinds | NVR-20, NVR-21
    Status: open · progress (19 Nov, re-triaged from deferred): inside a site the plan draws the level's known rooms and the ways off it as arrows up or down (web/reader/plan-view.tsx, PlanView), a vertical convention. Remains: the plan marks no room's kind. Was: Deferred, unverified since 8 Nov
    When: later

  @OR-13725 @P2 @defect
  Scenario: The plan of a floor under the ground can be opened in the painted page
    Wanted: The painted page has a plan of the floor the company is on, its known rooms and its ways up and down
      (web/reader/plan-view.tsx). In a country with land the map's key raises the
      board of the land wherever the company is (ReaderApp.show), so nobody in the main world comes to it; the Spectrum
      tells it on its map | first-deep-1230, 30 December, looking at OR-13788's pages in 1280
    Spec: test/plan-browser.test.ts
    In: the plan of a floor
    Test: opens by its mark under the ground at 390, its rooms pressed as rows, and nothing on it moves
    Status: closed (30 Dec, plans-1230): under the ground the map's mark and its key open the plan of the floor, once more
      than one room of it is known and there is light to see by, before the country's map is earned too; the country is a
      touch from it once it is
    When: M22-beta, World

  @OR-12766 @P3 @defect
  Scenario: The hex the company is in never says its aim is in the town when the aim is down the stair it stands on
    Wanted: The aside said "Brookland (your aim)" to a company on the stair its aim goes down: a stair outside the town is
      written as within it, so the hex drew the whole town there, and the aim below as the town's |
      careful-reader-v3-13, P102, 27 December
    Spec: test/small/hex-view.test.ts
    In: the hex the company is in
    Test: draws a room of the town that opens on none of its others as itself, and the aim down it there
    Status: closed (27 Dec, cold13-1227): a room of a town that opens on none of its other rooms, and is come to from
      outside it, is drawn by its own name and kind ("the stair under the fallen stones"), the town beside it
    When: M22-beta, Game

  @OR-12890 @P3 @defect
  Scenario: The pennant over the aim flies whole in the Spectrum's hex, whatever stands beside it
    Wanted: At the fallen stones, and on the stair, the pennant over the way below was a blot: each sign clears its own
      ground, and one drawn after the pennant's had taken its staff | the sheets of cold13-1227, 27 December
    Spec: test/small/how-you-stand.test.ts
    In: the Spectrum with no aside
    Test: draws neither the aside nor its mark, before play or in it, which the painted page keeps
    Status: closed (27 Dec, cold13-1227): the pennant was drawn after every sign, to the right of the aim's own, or to
      its left where another stood in the way there; and since 30 December the Spectrum has no aside to draw the hex in
      (DR-630), and says its places in words
    When: M22-beta, Game

  @OR-12961 @P3 @defect
  Scenario: A room of a town an hour and more down a road from it is drawn as itself
    Wanted: "Here: Streamvillage" at the overturned cart, an hour and twenty minutes from it | careful-reader-v3-14,
      P101, 27 December
    Spec: test/small/hex-view.test.ts
    In: the hex the company is in
    Test: draws a room of the town that only a longer way than a street opens on as itself
    Status: closed (27 Dec, cold14-1228): only a way of ten minutes or less is a street of the town; the meadow, the
      mill and the orchards of a circus's towns are drawn as themselves by it too
    When: M22-beta, Game

  @OR-12964 @P3 @defect
  Scenario: The head of a page names no town that the place is an hour and more down the road from
    Wanted: "The overturned cart · Streamvillage", an hour and twenty minutes from the village: the cart is written within
      the town, and the head reads the place's ancestors (WhereTold.path), where the hex asks how far the way to it is
      (OR-12961). One reckoning of what is a town's own, read by both | cold14-1228's drawn pages, 28 December
    Status: open (28 Dec)
    When: M22-beta, Game

  @OR-13010 @P1 @defect
  Scenario: A company whose one climber has fallen below a chain can still climb back
    Wanted: A way once climbed can be climbed again: a warrior whose one climber had fallen below a chain had no way up it, and nowhere to rest until the climber came round
    Spec: test/small/rope-way.test.ts
    In: a shaft that wants climbing or a rope
    Test: once climbed is climbed again with the means of it gone, and by nobody who has not climbed it
    Status: closed (28 Dec, join-1229): a way once climbed is climbed again by the same company, whoever has fallen since (passages.kyr's climbed); a warrior shut below the chain, her climber fallen and nowhere to rest, plays on and walks home
    When: M22-beta, Game

  @OR-13011 @P2 @requirement
  Scenario: Whoever lies senseless with their wounds bound comes round after some hours
    Wanted: The SRD's stable creature comes round after one to four hours with one hit point; here nobody does but at a rest, so that a company on a level with nowhere to rest carries its fallen to the end of it
    Status: open (28 Dec)
    When: gamma, Game

  @OR-13012 @P3 @requirement
  Scenario: Anybody may try a climb, by a check, with a fall to pay for it
    Wanted: A way that asks for climbing is shut to a company without a climber or a rope; the SRD lets anybody try it by a Strength check, and fall
    Status: open (28 Dec)
    When: gamma, Game

  @OR-13870 @P1
  Scenario: A floor of a dungeon is laid out as rooms, walls, corridors and doors on one grid
    Spec: test/floor-plans.test.ts
    In: a floor of a dungeon laid out flat
    Test: is rooms and corridors that can be walked, for each of two hundred drawn
    Sources: OR-13870 (the owner, 30 December, asks/2026-12-30-structures-drawn.md; DR-632)
    Status: closed (30 Dec): src/topology/floor-plans gives packages/kyr-cartographer a floor's places, ways and cells,
      and is given back one plan on squares, the same always for the same floor

  @OR-14174
  Scenario: Every room of a floor written by hand is one that a player can come to
    Spec: test/written-floors-walked.test.ts
    In: the rooms of the floors written by hand
    Test: are each joined to the rest by a way, but for those told here

  Scenario: A floor written by hand is laid out so too, its ways to rooms that are not neighbours led round the others (OR-13870)
    Spec: test/floor-plans.test.ts
    In: a floor of a dungeon laid out flat
    Test: is so of every floor written by hand, its ways between rooms that are not neighbours led round the others

  @OR-13871 @P1 @requirement
  Scenario: The plan of a floor is drawn on the painted page, and its rooms are pressed as its rows are
    Wanted: The page's plan of a floor is dots and curves: it is to look like a plan of a place, walls and doors and all, with where
      the company stands | the owner, 30 December
      (asks/2026-12-30-structures-drawn.md; DR-632)
    Spec: test/plan-browser.test.ts
    In: the plan of a floor
    Test: opens by its mark under the ground at 390, its rooms pressed as rows, and nothing on it moves
    Status: closed (30 Dec, plans-1230): drawn cut away (packages/kyr-cartographer's PlanInk), the company's room lit by
      its lantern, gold on the way the page leads and nowhere else; a room, a stair or a way on that has a row does as the
      row does, and one that has none is not pressed; a row with a risk in it is shown and not taken
    When: gamma, Instruments

  @OR-13872 @P1 @requirement
  Scenario: A plan shows what is known and no more, and does not move as more is found
    Wanted: A room not seen is not on the plan, a hidden door is wall until it is found, and nothing is dressed as a find, a way or
      a foe that is not there; and the rooms already drawn stand where they stood | the owner, 30 December
      (asks/2026-12-30-structures-drawn.md; DR-632)
    Spec: test/floor-sheet.test.ts
    In: a floor as the company knows it
    Test: has on it what they have come to and no more, and nothing on it moves as they find more
    Status: closed (30 Dec, plans-1230): the whole floor is laid out once and what is not known is left off it
      (src/presentation/floor-sheet); every floor under the ground written by hand is walked room by room; what is found,
      made or installed later is laid after all the rest
    When: gamma, Instruments

  @OR-13873 @P2 @requirement
  Scenario: The Spectrum draws the plan of a floor in its own squares over the whole screen
    Wanted: The Spectrum tells its floor in words and draws nothing: the same plan is to be drawn there, a character's square to a
      square of the plan, in its own few colours | the owner, 30 December
      (asks/2026-12-30-structures-drawn.md; DR-632)
    How: after the top bar is gone (OR-13796); from the same value as the painted page's
    Status: open (30 Dec)
    When: gamma, Instruments

  @OR-13874 @P2 @requirement
  Scenario: A whole deep is laid out flat, its floors side by side, each stair beside the one it goes to
    Wanted: All that is known of a dungeon seen at once, floor by floor, so that its depth and what is left of it are seen | the owner, 30 December
      (asks/2026-12-30-structures-drawn.md; DR-632)
    How: after OR-13870 to OR-13872; towns and keeps after it, by the same value
    Status: open (30 Dec)
    When: gamma, Instruments

  @OR-13875 @P1 @requirement
  Scenario: A plan is furnished by hints of what each room is, on a floor cut into squares, and is good to look at
    Wanted: "a plain map would be boring": each room dressed from what it is for, whose it is, how old and how wet it is; the
      floor itself cut into squares, flagged or worn or broken; walls with a thickness | the owner, 30 December
      (asks/2026-12-30-structures-drawn.md; DR-632)
    How: three looks of the same four floors, side by side at 390 and 1280, before one is chosen; then a room's hints
      given by the tables that draw it
    Status: open · progress (30 Dec, plans-1230): the third look, cut away, is chosen and on the page; a room is dressed by
      the facts its world already states (src/topology/floor-told: its ground, a cache, a leader's room, a lair, a camp).
      Remains: the tables that draw a deep state what each room is for, and whose, how old and how wet it is; of 642 rooms
      under the ground in two worlds, 416 say nothing of themselves
    When: gamma, Instruments

  @OR-13968 @P1 @requirement
  Scenario: The plan of a floor is a lit place with height, painted in layers
    Wanted: "even a single room should look rich and deep": walls that stand and show their courses, light that comes from
      what burns there and is stopped by walls, and nothing drawn across what stands before it | the owner, 30 December
      (asks/2026-12-30-maps-with-depth.md; DR-663)
    How: heights for every point, then the light over them; drawn once for a floor and kept, the marks, names and presses
      over it as they are. Acceptance: the company's room is shown by light and by no line; four floors and nine single
      rooms looked at, at 390 and 1280; a floor's first drawing within 0.3 s on the bench, and the marks before it
    Spec: packages/kyr-cartographer/test/plan-relief.test.ts
    In: a floor painted
    Test: shows the room the company is in by its lantern, and no other by it
    Status: closed (30 Dec, plans-roles-1230): PlanRelief paints a floor from its heights, a flame's light stopped by walls,
      shadows from the upper left, walls behind standing and those before cut low; made in a worker of its own (plans.js),
      the marks there before it and the floor before staying until it comes. Four floors and twelve rooms looked at. In
      Chromium here, the machine loaded: a floor 0.25 to 0.39 s, the first of a page 0.34 to 0.46 s, a step 0.06 to 0.09 s
    When: gamma, Instruments

  @OR-13969 @P1 @requirement
  Scenario: A room is composed by its theme, with things that do nothing
    Wanted: An inlay, a runner, straw, papers, candles, webs, what is on a table: free to be added where they say what the
      room is, or was | the owner, 30 December
      (asks/2026-12-30-maps-with-depth.md; DR-663)
    How: a composer by use and theme, in layers (the middle, the edges, the corners, the wear). Acceptance: of twelve uses,
      each is told from the others by somebody shown the picture alone; none can be pressed; none is a chest, a way or a foe
    Status: open (30 Dec)
    When: gamma, Instruments

  @OR-13970 @P2 @direction
  Scenario: What dresses a room can be told in passing, and is not worth a mention
    Wanted: The things the drawing added, given back to the narration so that a room is told with what is seen in it | the owner, 30 December
      (asks/2026-12-30-maps-with-depth.md; DR-663)
    How: a list beside the plan, by room, marked as told in passing alone. Acceptance: what is told of a room is in its
      picture; no row, aim or errand comes of any of it
    Status: open (30 Dec)
    When: gamma, Instruments

  @OR-13971 @P1
  Scenario: A floor of a hundred rooms is laid out, part by part
    Spec: test/large-floors.test.ts
    In: a floor of many rooms
    Test: is laid out by its parts, and can be walked
    Sources: OR-13971 (the owner, 30 December, "none of these maps seem deep (all are tiny?)",
      asks/2026-12-30-maps-with-depth.md; DR-664)
    Status: closed (30 Dec): src/topology/part-layout lays each part of a form as one block, the innermost first, then turned
      and set down where its ways are shortest; doc/authoring/examples/great-house.json is four floors so written, shown by
      bin/kyrie deem place. A floor of twelve rooms or fewer stands where it stood. A room may be great or vast, on several
      cells; the cartographer is told so, and draws it as it draws any till OR-13972

  @OR-13972 @P1 @requirement
  Scenario: Rooms are of very different sizes, and a great one is full
    Wanted: "they all look about 15-20 units": closets, rooms, great halls, and now and then a cavern with a great many things
      in it | the owner, 30 December
      (asks/2026-12-30-maps-with-depth.md; DR-664)
    How: a room may take several cells; an aisle, ranks and bays fill it. Acceptance: on a large floor the largest room has
      twenty times the squares of the least; every room can be crossed; no vast room has less than one thing to nine squares
    Status: open (30 Dec)
    When: gamma, Instruments

  @OR-13973 @P1 @requirement
  Scenario: There is a very large dungeon to be walked
    Wanted: "it would be nice to have an example of a very large dungeon", which shows what the forms can say: quarters within
      quarters, ways round, a heart | the owner, 30 December
      (asks/2026-12-30-maps-with-depth.md; DR-664)
    How: after OR-13971 and OR-13972; first the example an author reads, then one deep of the world. Acceptance: a hundred
      rooms or more, come to by a player from a town; led lives go down and come home by a quicker way than they went; its
      quarters are told apart by what is found in them
    Status: open (30 Dec)
    When: gamma, World

  @OR-13974 @P1 @defect
  Scenario: A stair or a way meets the whole of its mouth, and no wall stands out past the one it meets
    Wanted: "very hard cutoffs (eg where angled walls meet stairs)" and "overhangs": where a stair meets a slanted or a rounded
      wall a wedge of rock is left between them, and may stand across half the stair | the owner, 30 December
      (asks/2026-12-30-maps-with-depth.md; DR-663)
    Spec: test/floors-built.test.ts
    In: two hundred floors as they are built
    Test: have one wall, whole mouths, doors apart, and their furniture on the floor
    Status: closed (30 Dec, plans-roles-1230): a corridor or a stair goes on into its room until the whole of its width is
      floor, and is refused a door where it never would be; the wall is drawn about all that is open together; and what
      stands in a room has its whole foot on the floor, clear of walls, doorways and the other things
    When: gamma, Instruments

  @OR-13975 @P2 @requirement
  Scenario: Rooms of one part stand wall to wall, with a door between
    Wanted: Every two rooms are joined by a corridor today, so that a large place looks like beads on strings and no building | the owner, 30 December
      (asks/2026-12-30-maps-with-depth.md; DR-664)
    How: rooms of the innermost part share a wall where the forms join them. Acceptance: a cloister, a stack of cells and a
      guardroom with its store are each seen as one building
    Status: open (30 Dec)
    When: gamma, Instruments

  @OR-13976 @P1 @requirement
  Scenario: A building of any outline is drawn, in its own stone, on its own land
    Wanted: Round halls, slanted walls, rooms within rooms, a stepped mass, a ruin open to the sky: the drawing knows
      rooms on a grid of cells alone | the owner, 30 December
      (asks/2026-12-30-structures-by-principle.md; DR-665)
    How: a room by its outline, with a hole or none; mouths cut through; a floor inlaid; stone, lamp and land by name.
      Acceptance: the twelve buildings kept from the trial are drawn by the package in under half a second each, and
      PlanChecks can be asked of any
    Status: open (30 Dec): the painter draws any outline; eleven of the trial's buildings and Undley House are kept and
      drawn true, and PlanChecks is asked of each (test/structures-drawn). A way that has fallen, or that nobody can go
      along now, is broken off at either end with the land or the water between; a door hangs at whatever angle its way
      goes (kyr-cartographer's shut-ways). The trial's dungeon has two rooms that lie over one another, and its first
      temple two that cannot be crossed: neither is kept. The time, on a machine that had other work: a painter that
      has drawn before takes 0.3 to 0.5 s a building. The great temple, the tower, the garden and Undley House are at
      the half second or a little over it (0.5 to 0.56 s), so the time asked for is not met for those four. No one
      part of the painting is slow any more. The first a painter draws took 0.65 s, most of it the browser learning the
      script, so the page begins its painter as soon as there is a plan to open: there Undley House came 0.3 to 0.41 s
      after it was asked for, where it had taken 0.5 to 0.85. Opened at once, or from a file, it still takes the longer.
      The row is open until each look is come to in play: the manor's is; coral, basalt, mossed, ice,
      works and sandstone come with OR-13978, and palace, garden, dusk, night and arena have no building yet. To be
      seen to when looks are given to kinds: the rooms of an old vault all share one brown
    When: gamma, Instruments

  @OR-13977 @P1 @defect
  Scenario: The outer walls of a building are seen from in front of it
    Wanted: "We've kind of lost walls down in-front of rooms on the exterior, which I think is important for selling
      them as a plausible structure" | the owner, 30 December
      (asks/2026-12-30-structures-by-principle.md; DR-665)
    How: below the front wall its outer face, in courses, standing on the ground, with its shadow on the land.
      Acceptance: every floor laid has a face under all that is outermost, and none within
    Spec: test/floors-built.test.ts
    In: two hundred floors as they are built
    Test: have a face under whatever is outermost, in every column, and none over a floor
    Status: closed (30 Dec, plans-roles-1230): the front of a wall that is cut low and the foot below it are one face, in
      courses told from the ground, going down into the dark, with a shadow past it. It stands under whatever has rock
      before it, the rock in the middle of a ring of rooms among it, and never over a floor. The names stand clear of it
    When: gamma, Instruments

  @OR-13877 @P1 @requirement
  Scenario: A great house looks lived in from the first sight of its plan
    Wanted: the house is drawn in a dungeon's stone and fittings, and the painted floors do not reach it: boards and
      flags, plastered or panelled walls, windows and their light, hearths, carpets, beds and tables where its rooms
      have them | the lead, 30 December, of OR-13733
      (asks/2026-12-30-structures-by-principle.md; DR-665)
    How: a room by its outline, its record's marks and things painted as they are told; the look of a room by its use.
      Acceptance: Undley House on the page at 1280 and 390, known in part and whole
    Spec: packages/kyr-cartographer/test/structure-plan.test.ts
    In: a floor of a building told as a record
    Test: has boards and paper where a house is lived in, and flags and limewash where the work is done
    Status: closed (30 Dec, plans-house-1230): the plan of a building kept as a record is painted by its own lines
      (StructurePlan, which takes the place of src/topology/structure-plans). Its best rooms have boards, panels and
      paper of the colour of their carpet; the kitchens and stores have flags and limewash. Its windows are worked out
      from it, lit from within where they are seen from without, and the night's light comes through them. Of a house
      known in part, nothing of the land is drawn but what is seen out of a door that is known
    When: gamma, Instruments

  @OR-13981 @P1 @requirement
  Scenario: Pointing at a room on the plan shows the way there, and pressing it goes there room by room
    Wanted: "we should be able to hover over a room or stairway and, show a path there and it ticks us through just
      like world travel, revealing the spaces but continuing on unless there's an interruption" | the owner, 30
      December
      (asks/2026-12-30-a-plan-to-press-and-a-friday-game.md; DR-666)
    How: the way by the engine, over what is known; each room a turn; stopped by whatever stops a journey. Acceptance:
      a stair five rooms off is come to in one press; somebody met in the third room stops it there; the way shown is
      the way gone; a phone has the same in two presses
    Status: open (30 Dec)
    When: gamma, Game

  @OR-13982 @P2 @requirement
  Scenario: The company and those they see stand on the plan
    Wanted: "I'm not sure how we should think about representing the characters but -- that does seem important" | the
      owner, 30 December
      (asks/2026-12-30-a-plan-to-press-and-a-friday-game.md; DR-666)
    How: small standing figures with a cloak of their own, a height and a shadow. Acceptance: a company of four and
      nine foes are told apart in one room at 390; nobody unseen is shown
    Status: open (30 Dec)
    When: gamma, Instruments

  @OR-14028 @P2 @defect
  Scenario: From the market-place the inn is two presses off
    Wanted: From the market-place of Glenwatch (kite) the inn's door is on the last page of the compass's rows: the
      compass, "More…", "About the market-place…", "More…" twice, "Into the Ancient Lantern", six presses; and one row
      among them says only "To the…" | a week walked with one hired, 31 December
    How: the doors of the place stood in before the ways out of the town; and a group that has no name of its own says
      what it holds
    Status: open (31 Dec)
    When: M22-beta, Game
