# III. Simulation › Households, companies and institutions.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Institutions with traditions, procedures, departments and quarrels

  Scenario: Internal splits: the warrior's way buys the foreman and shuts out the chapel, the cleric's wakes the priest, never both
    Spec: test/the-long-man-company.test.ts
    In: The Long Man, the quarrel is a choice
    Test: lets the warrior's way buy a foreman and shut out the chapel; the cleric's way wake the priest, and the
      other not both
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Experience › Institution, Guild,
      and Household Friction: "Internal splits inside a group"
    Note: crosses III feelings-grow
