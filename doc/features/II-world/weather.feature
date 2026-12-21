# II. World › The land.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Weather, sky and season

  Scenario: The weather told under the sky
    Spec: test/small/sky.test.ts
    In: the weather
    Test: is told under the sky, and not under the ground

  Scenario: The field under a clear sky after midnight, sunny again at dawn
    Spec: test/small/sky.test.ts
    In: the weather
    Test: shows a clear sky after midnight on the same screen that gives the hour
