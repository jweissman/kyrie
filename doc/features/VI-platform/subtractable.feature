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
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Platform › Architecture, Rules,
      and Emergent Friction: "Subtractable and replaceable subsystems"
    Note: crosses V installed-domains; Tethys plays without Imbar (test/small/boundary-tethys)

  @OR-7965 @P1 @requirement
  Scenario: No chart and no route planned without a map or a way out of the hex
    Spec: test/small/charted-on-demand.test.ts
    In: the map's journeys, planned on demand
    Test: plan no road and nothing for the map in a frame while it is hidden, the scene's rows the same (OR-7965)
    Status: closed (8 Dec, map-1214), on the boundary the reverted cut (26a37837a) lacked: the frame (the page's
      host, the terminal) asks Itineraries.framed, which charts whole only where the map is earned and so can be
      opened (since OR-11326 never), and otherwise plans no road and nothing for the map; the map asked for (Itineraries.charted: the page's
      map once earned, MapPlay, the runner's and serve's journeys, the journey harness) is charted whole as before,
      and travel and a plan ask the engine's navigation for the one route set out on (Travel.go, Itineraries.plan),
      neither reading the frame's lists. The four host specs that had read the frame's lists as a directory of places
      (journey-held, journey-kept-once, journey-receipt, first-goal) stand on the earned stage, as glance-host did.
      The frame's charting over twenty gold-led frames (kin): kite 259-277 to 134 ms, a1 223-232 to 138 ms.
      The remainder, the leads still planned for the menu in a frame without the map: OR-8083
    Sources: the lead's perf map (perf-map-2026-12-07.md), the r3 brief, the owner, 7 December
      (asks/2026-12-07-maturity-path.md (archived: docs-decisions-2026-12-28), Slice 4); the critical-path review's Gate 5
    When: M22-beta, Instruments

  @OR-8083 @P2 @requirement
  Scenario: A frame without the map plans no itinerary for its leads either
    Spec: test/small/charted-on-demand.test.ts
    In: the map's journeys, planned on demand
    Test: plan no lead across the hex in a frame without the map, only those within it (OR-8083)
    Status: closed (8 Dec, leads-1214): without the map, Itineraries.framed lays a lead whose way leaves the hex as
      the aim's is laid (layAimed: known to be had, its legs not laid, crosses), and plans only the leads within the
      hex, which the menu offers (MenuModel.destinations); a lead across the hex is planned by Travel.go when it is
      set out on. The spec counts the plans a frame lays (the lead within the hex and the town beside it, none for
      the barrow across it), the scene's rows the same, and the barrow still come to by travel:. The frame's
      charting over twenty gold-led frames (kin): kite 134 to 71-116 ms, a1 138 to 60-65 ms; the warrior walk's
      median turn and decision unmoved (165/41 ms on 9f2010055, 161/42 ms here, this machine under load), as the
      runner it replays asks no frame
    Sources: split from OR-7965 (map-1214, 8 December), the lead
    When: M22-beta, Instruments

  @OR-11326 @P2 @requirement
  Scenario: A page of a life that has the map plans the followed aim's journey and the leads its menu may offer, and no other
    Spec: test/small/chart-laid.test.ts
    In: the map's chart, sent apart from its frame
    Test: is no part of the frame, which plans the aim's journey and the leads within the hex, and no other
    Status: closed (25 Dec, chart-1225): Itineraries.framed lays for every life what a frame's rows draw, the leads
      within the hex planned and the rest known to be had (FrameLeads); with the map had, nothing is said to be mapped
      until its chart is laid (Screen.mapped), which the page's host does after the frame has gone (EngineChart), and
      at once where the map is opened first
    Sources: the lead's profiles of a1's first town, 25 December
    When: M22-beta, Instruments

  Scenario: The map's chart is sent after its frame, all that the map drew when it was in the frame
    Spec: test/small/chart-laid.test.ts
    In: the map's chart, sent apart from its frame
    Test: comes after it, all that the map drew when it was in the frame

  Scenario: The map opened before its chart has come is drawn whole, its chart asked for at once and sent once
    Spec: test/small/chart-laid.test.ts
    In: the map's chart, sent apart from its frame
    Test: comes at once where the map is opened before it has come, the same, and is not sent again

  Scenario: A life without the map is sent no chart
    Spec: test/small/chart-laid.test.ts
    In: the map's chart, sent apart from its frame
    Test: is laid for no life without the map
