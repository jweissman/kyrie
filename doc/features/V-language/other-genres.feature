# V. Language › Generation and coherent worlds.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: A world of ships, engines, instruments and crews without Westernesse's fantasy

  Scenario: The Tethys expedition, a world without Imbar
    Spec: test/small/boundary-tethys.test.ts
    In: the Tethys expedition
    Test: is a world without Imbar: no plane, no city of the canon, its system in no plane
