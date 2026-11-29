# III. Simulation › Living things and their ecology.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Soil, water, warmth and light that make a crop

  Scenario: Gardens grow by their climate
    Spec: test/small/gardens-by-climate.test.ts
    In: gardens
    Test: grow bamboo, cinnamon and amaranth in the warm, and never in a temperate or cold country
