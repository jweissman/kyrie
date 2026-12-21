# III. Simulation › Land, weather and the turning year.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: A world that goes on while the company is away, places seen changing too

  Scenario: The world moving while you aren't looking: newcomers seen at a level's way in are dug in a dawn later
    Spec: test/features/world/delay-costs.pin.test.ts
    In: World › What goes on below, seen and costly
    Test: sees newcomers at the way onto the level, and finds them dug in a dawn later
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Experience › Quiet Ground vs.
      Active Pressure: "The world moving while you aren't looking"
    Note: crosses III lives-elsewhere

  Scenario: Unvisited places still mattering: the Collegium has been through the House by the seventh day if the company never came
    Spec: test/arcology-rivals.test.ts
    In: the Collegium of the Measured Road goes down the House on its own clock
    Test: has been through the House by the seventh day, if the company never came: the stair wedged, the governor
      gone, the Roll written in, the figure at the green by night
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Platform › World Scale, Sprawl,
      and Unvisited Edges: "Unvisited places and distant populations still mattering"
    Note: crosses III distance-fidelity
