# II. World › History, civilizations, artifacts and cosmology.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Towns and peoples with histories before the company came

  Scenario: by a mix of peoples that fits its country, with another people's settlement and how they came there
    Spec: test/region-peoples.test.ts
    In: a generated region is peopled
    Test: by a mix of peoples that fits its country, with another people's settlement and how they came there
