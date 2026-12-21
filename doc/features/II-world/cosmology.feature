# II. World › History, civilizations, artifacts and cosmology.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Planes and great structures bound consistently to the worlds that meet them

  Scenario: takes its turn, and a plane's law holds everyone fighting there
    Spec: test/fighting-objects.test.ts
    In: a fighting object
    Test: takes its turn, and a plane's law holds everyone fighting there
