# I. Play › Character development, charms and the Book.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Undertakings done that become Deeds, with their skills, perks, recognition and duties

  Scenario: Deeds earned by thresholds of what is done
    Spec: test/small/deeds.test.ts
    In: deeds
    Test: are earned by thresholds of what is done, each said once, none for a fresh company
