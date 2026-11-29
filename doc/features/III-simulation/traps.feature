# III. Simulation › Combat, danger and survival.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Traps with evidence to find, avoided, disarmed, sprung on purpose or turned

  Scenario: A trap on the way answered on a closer look
    Spec: test/trap-answer.test.ts
    In: a trap on the way
    Test: shows a cleric its answer on a closer look, and the way is gone by unharmed
