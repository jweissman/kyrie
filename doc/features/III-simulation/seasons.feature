# III. Simulation › Land, weather and the turning year.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Seasons that change daylight, weather, growth, beasts, work and roads

  Scenario: turns its weather at first light for as long as the campaign goes on, and raises its river after rain
    Spec: test/region-land.test.ts
    In: a generated region keeps a calendar and weather
    Test: turns its weather at first light for as long as the campaign goes on, and raises its river after rain
