# III. Simulation › Commerce, property and livelihoods.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Things with keepers, owners and rival claims

  Scenario: Custody apart from ownership: a thing lent is taken in front of its owner
    Spec: test/owners-and-agents.test.ts
    In: a thing on the floor
    Test: is taken where it lies, and one lent is taken in front of its owner
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md), Platform › Objects, Claims, and
      Custody Across Systems: "Custody vs. ownership vs. claim"
    Note: crosses III rights-change
