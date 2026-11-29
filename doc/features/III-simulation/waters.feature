# III. Simulation › Land, weather and the turning year.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Rivers, lakes, coasts, springs and watersheds that join up

  Scenario: A region's rivers drain downhill, its town by water
    Spec: test/region-land.test.ts
    In: a generated region lies on real land
    Test: drains its rivers downhill, settles its town by water, and joins every settlement by road
