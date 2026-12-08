# III. Simulation › Combat, danger and survival.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Danger that stays real: not every challenge scaled to the company

  Scenario: A warned threat answered by standing is reckoned as an attack on it, and those seen only after dark keep to it
    Spec: test/small/stand-witness.test.ts
    In: a warned threat answered by standing
    Test: is reckoned on "Stand your ground" as on an attack on it, and asked before it is pressed
    Sources: OR-8041 (cold play wanderer-1, 8 Dec: the lights in the dome above Porthalen)
    Note: also › by day, those seen only after dark neither warn nor fall on the company
