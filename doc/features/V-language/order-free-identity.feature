# V. Language › Generation and coherent worlds.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Places that are who they were whatever order they are found in

  Scenario: The countries beyond hold the same stories in either order
    Spec: test/beyond-either-order.test.ts
    In: the countries beyond, in either order
    Test: hold the same stories, their people named alike, whichever is reached first
