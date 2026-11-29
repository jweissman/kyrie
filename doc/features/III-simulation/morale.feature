# III. Simulation › Combat, danger and survival.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Morale, fear, wounds, loyalty and the odds as seen, in whether a fight goes on

  Scenario: A thinking band tests its morale at half down
    Spec: test/small/morale-shaken.test.ts
    In: a band's morale
    Test: tests each of a thinking band standing once half of it is down, and whoever fails runs
