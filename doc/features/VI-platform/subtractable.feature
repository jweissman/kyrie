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

  Scenario: plan no road and nothing for the map while it is hidden, the scene's rows the same (OR-7965)
    Spec: test/small/charted-on-demand.test.ts
    In: the map's journeys, planned on demand
    Test: plan no road and nothing for the map while it is hidden, the scene's rows the same (OR-7965)
    Sources: OR-7965 (the r3 brief; the owner's maturity path, Slice 4): charting over ten gold-led frames on s0 147 ms
      to 27 ms; the frames of nine gold-led lives on three seeds the same row for row, but for the marks of journeys no
      row drew (the road to the stair under the fallen stones)
