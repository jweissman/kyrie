# III. Simulation › Work, production and logistics.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Hunting, gathering, felling, mining, fishing and other work that takes from the land

  Scenario: A herbalist pays for what is gathered, more for the rare
    Spec: test/natural-history.test.ts
    In: natural history
    Test: has a herbalist who pays for what is gathered, more for the rare
