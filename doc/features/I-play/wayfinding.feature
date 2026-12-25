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

  Scenario: is never among the four with no map carried, and a walker that takes it fails
    Spec: test/small/undrawn-never-offered.test.ts
    In: a row no client draws
    Test: is never among the four with no map carried, and a walker that takes it fails

  @OR-7282 @P1 @requirement
  Scenario: leads, in its stead, to the map where it is earned, and the map bought there
    Spec: test/small/undrawn-never-offered.test.ts
    In: a row no client draws
    Test: leads, in its stead, to the map where it is earned, and the map bought there

  @OR-7283 @P1 @requirement
  Scenario: leads in gold to the map once the map is carried
    Spec: test/small/undrawn-never-offered.test.ts
    In: a row no client draws
    Test: leads in gold to the map once the map is carried

  Scenario: is never led by the scene with no aim of it: the causeway west is the map's
    Spec: test/small/beyond-the-hex.test.ts
    In: a way beyond the hex, the map carried
    Test: is never led by the scene with no aim of it: the causeway west is the map's

  Scenario: is led only as the aim's step, in gold to the map
    Spec: test/small/beyond-the-hex.test.ts
    In: a way beyond the hex, the map carried
    Test: is led only as the aim's step, in gold to the map

  Scenario: a life on talirawe with the map carried is led by the page to no way beyond the hex
    Spec: test/features/world/the-town-leads-out.pin.test.ts
    In: World › The town leads out
    Test: a life on talirawe with the map carried is led by the page to no way beyond the hex

  Scenario: leads a son come home to a map within the hex he began in, by drawn rows alone, then across it
    Spec: test/features/world/openings-in-the-hex.pin.test.ts
    In: World › Openings in the hex
    Test: leads a son come home to a map within the hex he began in, by drawn rows alone, then across it

  Scenario: leads a courier to a map within the hex the letter began in, by drawn rows alone, then across it
    Spec: test/features/world/openings-in-the-hex.pin.test.ts
    In: World › Openings in the hex
    Test: leads a courier to a map within the hex the letter began in, by drawn rows alone, then across it

  @OR-7281 @P1 @requirement
  Scenario: is bought of one who draws them, for five coin, once
    Spec: test/small/map-earned.test.ts
    In: the map of the land
    Test: is bought of one who draws them, for five coin, once

  Scenario: is copied out where books are kept, once
    Spec: test/small/map-earned.test.ts
    In: the map of the land
    Test: is copied out where books are kept, once

  Scenario: is earned by no level, the fifth included
    Spec: test/small/map-earned.test.ts
    In: the map of the land
    Test: is earned by no level, the fifth included

  @OR-7284 @P2 @requirement
  Scenario: The first town's surveyor found by play, and the map bought, on the reference seed
    Wanted: In the reference game's first town (s0), the surveyor is found by investigation alone (the map pinned up
      in Trader 2's house seen, asked after) and the map bought, played by the page's rows; no reference life's reason
      crosses the hex, so nothing yet leads there in gold. A walk-based pin over s0: look about Trader 2's house, ask
      after the map, climb to the loft, buy it; and a cold play reading whether a player finds it unprompted
    How: a pin beside test/small/undrawn-never-offered, on s0 through HonestPlayer's talk rows
    When: M22-beta, Game

  @OR-7285 @P2 @requirement
  Scenario: Libraries where a map is copied, placed in the first hex of a country
    Wanted: Only two places are libraries yet (the unquiet tower's library, the Silent Library of Thrume), neither near
      a first town, so the library's way to the map is rarely met in a life's first hour. Place a library (an order's
      book-room, a reeve's archive) by template within the hex of a country's first town, found by investigation, its
      copy_map the map; the encyclopedia is earned there too, so the owner's rule on earned surfaces is asked first
    How: a town template group and a placement within the first hex; a pin that a life copies the map there
    When: M22-beta, World

  Scenario: a life begun carries no map of the land, from any origin, calling or background
    Spec: test/small/map-earned.test.ts
    In: a life begun
    Test: carries no map of the land, from any origin, calling or background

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
    Spec: test/small/exploring.test.ts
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

  @OR-11254 @P1 @requirement
  Scenario: The world map is had at level 4, and the hex's edge is walked to and not crossed before it
    Wanted: "There's basically no way to access world map before level 4? You can manually walk to the edge of the hex --
      this should take days and many rations -- but you can't cross without world map so all you've done is explore it"
      | the owner, 24 December (asks/2026-12-24-resting-scene.md; DR-409)
    Status: open (24 Dec)
    How: the map earned by the company's level and by nothing else; the edge of the first hex a place come to by days on
      foot, its cost in food said before it is set out for; no aim offered under level 4 whose next step lies over the
      edge, measured over the led lives and every adventure's openings before the change lands
    When: M22-beta, Game

  @OR-10939 @P2 @direction
  Scenario: One map by scale, scrolled in and out
    Wanted: The scene, the hex with its places, the hexes about and the region with its kingdoms are one map, each a scroll in
      or out from the next; the ways are the same acts on the map and in the menu, and going is drawn on it as on the world
      map; then the rail needs no marks for finding the way | the owner's play, 28 December (asks/2026-12-23-playtest-you-and-aside.md, DR-382)
    Status: open (28 Dec): the middle map (DR-380) is its next piece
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
