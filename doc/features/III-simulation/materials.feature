# III. Simulation › Things and their properties.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Materials that differ: strength, give, wear, heat and burning

  Scenario: mixes two distinct materials into an item with a catalog effect
    Spec: test/small/gamma-expressive-capability.test.ts
    In: Gamma expressive capability probes
    Test: mixes two distinct materials into an item with a catalog effect
