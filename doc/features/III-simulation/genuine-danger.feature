# III. Simulation › Combat, danger and survival.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Danger that stays real: not every challenge scaled to the company

  Scenario: A warned threat answered by standing is reckoned as an attack on it, and those seen only after dark keep to it
    Spec: test/small/stand-witness.test.ts
    In: a warned threat answered by standing
    Test: is reckoned on "Stand your ground" as on an attack on it, and asked before it is pressed
    Sources: OR-8041 (cold play wanderer-1, 8 Dec: the lights in the dome above Porthalen)
    Note: also › by day, those seen only after dark neither warn nor fall on the company

  @OR-12097 @P1 @defect
  Scenario: The footpads of a country's roads stand on the roads they go up and down, and warn before they fight
    Wanted: the world gate's combats a game day off the core loop read 0.97 against its floor of 1 on 29 December (run
      52520257956), and its two walks that take a road spent 25.7 hours on roads and met nobody. The one band a country has
      for its roads went over the hexes beside a road and the marches, never the road's own place, where whoever walks
      a road is | the lead, 29 December
    Spec: test/small/night-rovers.test.ts
    In: the road's band
    Test: stands on ${seed}'s own roads, each it goes over and no other, and never on a new life's first
    Note: also test/small/road-footpads.test.ts › warn a traveller alone at her first level, and let her turn back unhurt,
      and › and where the road is in a hex of its own, the way she came is a row of the page, its last
    Status: closed (29 Dec, roads-fight-1229): on the roads one day in four, as at the marches, by day (RegionRovers.road).
      The golden walk meets them on its second day, on the bridge over the Whitewater, and fights as its page leads.
      Told to turn about on a road, one alone had no row to do it by, each way out being the map's, which is put away
      before a threat: the way they came is one now, in all open country (Engaged.flight). Three readings of the row:
      main's, 0.97 (run 52520257956); the roads alone, the measure untouched, 1.15 (run 52534800298: 6 fights in 5.2
      days), which holds the floor by itself; the roads with the measure, 1.81 (run 52541448554: 6 in 3.3 days). The
      last step changed the instrument and not the world: the same six fights, less the 45.5 hours a1's and thorn's
      gold-followers slept in the town for the fights below it. Those two still meet no fight off the first dungeon,
      for in their eighty presses they leave it for the town alone, and take no road
    When: M22-beta, World
