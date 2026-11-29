# V. Language › Generation and coherent worlds.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Lasting histories and beings generated lazily, the world not all in memory

  Scenario: A placement held back until neared is what the whole world holds
    Spec: test/lazy-placements.test.ts
    In: a placement held back until it is neared
    Test: is, when first neared, what the world installed whole holds there, and nothing else differs
