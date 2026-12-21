# II. World › History, civilizations, artifacts and cosmology.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Great things that draw expeditions, thefts, quarrels and alliances of their own

  Scenario: Competition over the same things: rivals take the prize from the company for what their head said
    Spec: test/deep-rivals.test.ts
    In: rivals for a deep site's prize
    Test: take the prize from the company for what their head said, and say what becomes of it
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Platform › Objects, Claims, and
      Custody Across Systems: "Competition over the same things"
    Note: crosses III ownership
