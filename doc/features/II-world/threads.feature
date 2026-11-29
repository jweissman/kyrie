# II. World › Settlements.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Threads tying a town to its country

  Scenario: names the hobs and Holyking in the word of the bell, and Holyking holds the hobs and the bell
    Spec: test/features/world/threads-tied.pin.test.ts
    In: World › A town's threads tied to what the country holds
    Test: names the hobs and Holyking in the word of the bell, and Holyking holds the hobs and the bell
