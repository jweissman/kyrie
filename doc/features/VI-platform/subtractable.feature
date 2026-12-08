# VI. Platform › The engine.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Subsystems that may be absent or swapped without broken assumptions
  Optional rules, instruments, clients and settings can be left out or replaced, and what remains still runs.

  Scenario: Subsystems absent: a tiny world is the kernel alone where nothing is named
    Spec: test/small/tiny-horizon.test.ts
    In: a tiny world on a horizon
    Test: is the kernel alone where nothing is named: no canon, no fight, no trade, no care
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md), Platform › Architecture, Rules,
      and Emergent Friction: "Subtractable and replaceable subsystems"
    Note: crosses V installed-domains; Tethys plays without Imbar (test/small/boundary-tethys)

  @OR-7965 @P1 @requirement
  Scenario: No chart and no route planned without a map or a way out of the hex
    Wanted: Where no map is earned and no way leaves the hex (compactification), the frame builds no chart, plans no
      itinerary and draws no map rows, and their reads leave the reading: the perf map of 7 December found route
      planning 13% of every frame. Subtracted, not memoized: the work the player cannot see is not done | the lead's
      perf map (perf-map-2026-12-07.md), the r3 brief, the owner, 7 December (asks/2026-12-07-maturity-path.md, Slice 4)
    Status: open (7 Dec). Tried and reverted the same night (26a37837a): charting without the map earned (Surfaces 'the_map')
      cut its time 147 to 27 ms, but 35 specs of CI's suite travel by the map in lives that have not earned it
      (adventures set out for on the map, journeys leg by leg, the way drawn on the map, the first goal's place on the
      map): the engine's travel and plan paths read the map's journeys whatever the menu shows. The cut wants the
      condition the map itself is opened by, or those paths to plan for themselves, not the menu's
    When: M22-beta, Instruments
