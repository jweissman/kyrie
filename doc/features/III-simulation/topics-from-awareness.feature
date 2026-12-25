# III. Simulation › Speech and social action.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Topics that come from what is known, never from the world's facts

  Scenario: A trader is asked about a tinker only by a company that has heard of one
    Spec: test/small/missing-bell.test.ts
    In: the missing bell
    Test: is told of by a witness as told, never as so, and Levan is asked of a tinker only by who has heard of one
