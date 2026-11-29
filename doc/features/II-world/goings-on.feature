# II. World › Settlements.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: A town's own goings-on

  Scenario: is seen at three stages on three returns to Wrackham, and remembers the word carried over the wall
    Spec: test/features/world/town-afoot.pin.test.ts
    In: a town's own goings-on, moved on by the days
    Test: is seen at three stages on three returns to Wrackham, and remembers the word carried over the wall
