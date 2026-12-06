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
    Status: open (24 Nov)
    How: 1 of 2 pins met; open: a strategic map of countries above the hex map, and a hex view of the places within a
      hex
    When: M22-beta, feature map

  @OR-679 @P2 @requirement
  Scenario: Several hexes crossed without the map (the owner's playtest, 25 November
    Wanted: Several hexes crossed without the map (the owner's playtest, 25 November: "I'm pretty sure I was able to
      travel multiple hexes without using the world map"). The hex crawl is meant to be playable by the action menu
      alone; travel is meant to unfold leg by leg. Awaiting the owner's answer whether it was one act: if one act
      crossed several hexes untold, it breaks that trust contract and is a defect; if it was several acts, it is as
      meant | doc/design/playtest-2026-11-25.md
    Status: open (25 Nov)
    How: awaiting the owner
    When: M22-beta, Game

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
      `explore` (mission-22/audit/intent-runner.md)
    Status: open (29 Nov)
    Sources: the owner (as cited); re-heard by the asks audit of 29 Nov from the bankrupt batch, where it was OB-20
      (doc/architecture/register-archive.md)
    When: re-heard, 29 Nov

  Scenario: is never among the four, and a walker that takes it fails
    Spec: test/small/undrawn-never-offered.test.ts
    In: a row no client draws
    Test: is never among the four, and a walker that takes it fails

  Scenario: leads nowhere for an aim across the hex, not to the map, which no one sells, and says so
    Spec: test/small/undrawn-never-offered.test.ts
    In: a row no client draws
    Test: leads nowhere for an aim across the hex, not to the map, which no one sells, and says so
    Sources: OR-7896 (closed 10 Dec, hex-1210), the owner's play of 6 December (R1); OR-7282 and OR-7283 (the map
      earned where an aim's step lay across the hex) are withdrawn with the world map

  Scenario: keeps a son come home within the hex he began in, the map earned nowhere
    Spec: test/features/world/openings-in-the-hex.pin.test.ts
    In: World › Openings in the hex
    Test: keeps a son come home within the hex he began in, the map earned nowhere

  Scenario: keeps a courier within the hex the letter began in, the map earned nowhere
    Spec: test/features/world/openings-in-the-hex.pin.test.ts
    In: World › Openings in the hex
    Test: keeps a courier within the hex the letter began in, the map earned nowhere

  Scenario: is bought of no one who draws them, and copied out at no library, while the world map is off
    Spec: test/small/map-earned.test.ts
    In: the map of the land
    Test: is bought of no one who draws them, and copied out at no library, while the world map is off
    Sources: OR-7895 (closed 10 Dec, hex-1210: Earned.worldMap, the one switch), the owner's play of 6 December
      (R1: "the world map layer should be considered disabled until everything is in a single hex"); OR-7281's map
      bought and copied is withdrawn with it

  Scenario: is not earned by a map of the land carried
    Spec: test/small/map-earned.test.ts
    In: the map of the land
    Test: is not earned by a map of the land carried

  Scenario: is earned by no level, the fifth included
    Spec: test/small/map-earned.test.ts
    In: the map of the land
    Test: is earned by no level, the fifth included

  @OR-7284 @P2 @requirement @deferred
  Scenario: The first town's surveyor found by play, and the map bought, on the reference seed
    Wanted: In the reference game's first town (s0), the surveyor is found by investigation alone (the map pinned up
      in Trader 2's house seen, asked after) and the map bought, played by the page's rows; no reference life's reason
      crosses the hex, so nothing yet leads there in gold. A walk-based pin over s0: look about Trader 2's house, ask
      after the map, climb to the loft, buy it; and a cold play reading whether a player finds it unprompted
    Status: deferred (10 Dec, hex-1210: the world map is off under compactification, OR-7895)
    How: a pin beside test/small/undrawn-never-offered, on s0 through HonestPlayer's talk rows
    When: M22-beta, Game

  @OR-7285 @P2 @requirement @deferred
  Scenario: Libraries where a map is copied, placed in the first hex of a country
    Wanted: Only two places are libraries yet (the unquiet tower's library, the Silent Library of Thrume), neither near
      a first town, so the library's way to the map is rarely met in a life's first hour. Place a library (an order's
      book-room, a reeve's archive) by template within the hex of a country's first town, found by investigation, its
      copy_map the map; the encyclopedia is earned there too, so the owner's rule on earned surfaces is asked first
    Status: deferred (10 Dec, hex-1210: the world map is off under compactification, OR-7895)
    How: a town template group and a placement within the first hex; a pin that a life copies the map there
    When: M22-beta, World

  Scenario: a life begun carries no map of the land, from any origin, calling or background
    Spec: test/small/map-earned.test.ts
    In: a life begun
    Test: carries no map of the land, from any origin, calling or background

  @OR-7899 @P2 @requirement
  Scenario: An in-hex map of the place, its compass routes and the way back to the surface
    Wanted: Under compactification the world map is off (OR-7895); what a company needs in its one hex is a map of
      that place found in play: its topology (the town, the woods' points of interest, the deep's levels), the routes
      the compass already knows drawn on it, and the way back up to the surface from wherever it stands below
      (the owner's play of 6 December)
    How: an engine-owned topological view of the start's hex, the compass's routes (Compass) as its edges, earned by a
      find as the rail's surfaces are; drawn alike by the page, the Spectrum and the terminal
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
    When: M22-beta, World

