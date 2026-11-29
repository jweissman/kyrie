# III. Simulation › Things and their properties.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: A body's measures in play: reach, clearance, leverage, carrying, what fits

  Scenario: What a company carries is weighed against its carriers' strength
    Spec: test/burden.test.ts
    In: what a company carries
    Test: is weighed by kind, against ten and twice the carrier's strength
