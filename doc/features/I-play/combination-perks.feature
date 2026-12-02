# I. Play › Character development, charms and the Book.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Combinations of a life's properties that grant perks of their own

  Scenario: a perk offered only on a conjunction of the sheet and the country: Howdy, Sheriff
    Spec: test/small/perk-forms.test.ts
    In: a perk at every level
    Test: offers "Howdy, Sheriff" only to a life of the law begun in the desert, first among the rest
