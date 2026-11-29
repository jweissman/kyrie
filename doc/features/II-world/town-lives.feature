# II. World › Settlements.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Townsfolk with lives

  Scenario: have moved on by the days, keep their hours, and greet the company by what it did with them
    Spec: test/features/world/lives-between-visits.pin.test.ts
    In: the first town's people, between visits
    Test: have moved on by the days, keep their hours, and greet the company by what it did with them
