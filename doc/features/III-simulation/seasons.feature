# III. Simulation › Land, weather and the turning year.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Seasons that change daylight, weather, growth, beasts, work and roads

  Scenario: turns its weather at first light for as long as the campaign goes on, and raises its river after rain
    Spec: test/region-land.test.ts
    In: a generated region keeps a calendar and weather
    Test: turns its weather at first light for as long as the campaign goes on, and raises its river after rain

  @OR-6205 @P3 @requirement
  Scenario: The night's length follows the season
    Wanted: Night falls at nine and lifts at six in every season (FictionalTime.night), unless a campaign keeps its own | split from WM-07 (register-1201, 1 Dec); its sources: M19-256, UNT-215, UNT-241
    Status: open (1 Dec, register-1201, split from WM-07): as WM-07 said it (checked in code 17 Nov, round 5): still so
    When: later, lead
