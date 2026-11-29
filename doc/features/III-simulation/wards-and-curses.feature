# III. Simulation › Religion, magic and transformation.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Wards, curses, bindings and haunted places over time

  Scenario: Death Ward keeps a level through a wraith's touch
    Spec: test/death-ward.test.ts
    In: Death Ward
    Test: keeps every level of the warded through a wraith's touch, told as an immunity
