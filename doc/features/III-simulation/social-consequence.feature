# III. Simulation › Speech and social action.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Words that change bonds, chances and what is going on

  Scenario: Nothing said to the witness, a blameless man is turned from her door
    Spec: test/small/missing-bell.test.ts
    In: the missing bell
    Test: left unsaid, has the tinker turned from the door
