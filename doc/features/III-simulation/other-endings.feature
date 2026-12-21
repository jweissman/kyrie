# III. Simulation › Combat, danger and survival.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Restraint, disarming, surrender, capture, retreat and escape as real choices

  Scenario: Withdrawal: a fight run from goes back the way the company came, told that it is clear
    Spec: test/small/fight-states.test.ts
    In: a fight's states
    Test: run from: back the way the company came, told that it is clear
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Experience › Encounter Dynamics,
      Stances, and Shifting Momentum: "Withdrawal, pursuit, and getting away clean"
    Note: crosses III morale; a pursuit of the company is taken up room by room (test/small/company-pursuit)
