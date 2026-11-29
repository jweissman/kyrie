# III. Simulation › Land, weather and the turning year.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: The same land and history whatever order it is explored in

  Scenario: Neighbouring countries the same whichever is crossed into first
    Spec: test/small/lazy-neighbours.test.ts
    In: two neighbours realised as the company first comes to them
    Test: are the same countries whichever is crossed into first, and across a game kept and opened again
