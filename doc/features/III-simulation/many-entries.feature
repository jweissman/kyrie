# III. Simulation › Land, weather and the turning year.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: A place with several points of interest and ways in to find

  Scenario: is told of where it starts, and found by the search the page leads with
    Spec: test/hidden-way.test.ts
    In: a hidden way in
    Test: is told of where it starts, and found by the search the page leads with
