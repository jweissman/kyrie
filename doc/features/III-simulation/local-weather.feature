# III. Simulation › Land, weather and the turning year.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Weather that changes locally and has effects: flood, fog, exposure

  Scenario: A ford in spate stops the journey there
    Spec: test/small/ford-in-spate.test.ts
    In: a ford in spate
    Test: stops the journey at the ford where there is no bridge, saying it is in spate, and leaves it to be risked
