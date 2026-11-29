# III. Simulation › Living things and their ecology.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Beasts with homes, territories, food and hours of their own

  Scenario: A beast denned where it lives, varied by its country
    Spec: test/natural-history.test.ts
    In: natural history
    Test: dens a beast written into animals.json where it lives, varied by its country, made as all are
