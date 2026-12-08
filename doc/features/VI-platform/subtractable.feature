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
    Spec: test/small/charted-on-demand.test.ts
    In: the map's journeys, planned on demand
    Test: plan no road and nothing for the map in a frame while it is hidden, the scene's rows the same (OR-7965)
    Status: closed (8 Dec, map-1214), on the boundary the reverted cut (26a37837a) lacked: the frame (the page's
      host, the terminal) asks Itineraries.framed, which charts whole only where the map is earned and so can be
      opened, and otherwise plans no road and nothing for the map; the map asked for (Itineraries.charted: the page's
      map once earned, MapPlay, the runner's and serve's journeys, the journey harness) is charted whole as before,
      and travel and a plan ask the engine's navigation for the one route set out on (Travel.go, Itineraries.plan),
      neither reading the frame's lists. The four host specs that had read the frame's lists as a directory of places
      (journey-held, journey-kept-once, journey-receipt, first-goal) stand on the earned stage, as glance-host did.
      The frame's charting over twenty gold-led frames (kin): kite 259-277 to 134 ms, a1 223-232 to 138 ms.
      The remainder, the leads still planned for the menu in a frame without the map: OR-8083
    Sources: the lead's perf map (perf-map-2026-12-07.md), the r3 brief, the owner, 7 December
      (asks/2026-12-07-maturity-path.md, Slice 4); the critical-path review's Gate 5
    When: M22-beta, Instruments

  @OR-8083 @P2 @requirement
  Scenario: A frame without the map plans no itinerary for its leads either
    Wanted: Where no map is earned, a frame plans no itinerary for its leads: Itineraries.framed still plans every
      lead the company knows (Itineraries.destinations) for the menu, though the four promote few of them and no row
      draws the rest. A lead is planned only for a row the four promote, or lazily when one is chosen | split from
      OR-7965 (map-1214, 8 December), the lead
    Status: open (8 Dec)
    How: the frame lays the leads unplanned (their ids and names) and plans the few the four promote; a lead chosen
      is planned as it is set out on (Travel.go plans for itself). Acceptance: a spec that counts the plans a frame
      without the map lays (Itineraries.plan), no more than the four promote, the scene's rows the same
    When: M22-beta, Instruments
