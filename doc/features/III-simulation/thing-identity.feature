# III. Simulation › Things and their properties.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Things that keep their identity through movement, ownership, repair and change

  Scenario: changes one item state while its catalog identity remains unchanged
    Spec: test/small/gamma-expressive-capability.test.ts
    In: Gamma expressive capability probes
    Test: changes one item state while its catalog identity remains unchanged
