# III. Simulation › Combat, danger and survival.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Defeat with lasting consequence, not a reset

  Scenario: Living with a bad outcome: a retreat keeps the rat where it was and what was learned, for a better second descent
    Spec: test/small/laboratory-retreat.test.ts
    In: a retreat from the old buck rat
    Test: keeps the rat where it was and what was learned, and a better second descent ends it
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Experience › Escalation, Leverage,
      and Non-Binary Outcomes: "Living with a bad outcome"
    Note: crosses II expedition-economy
