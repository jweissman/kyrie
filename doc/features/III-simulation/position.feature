# III. Simulation › Combat, danger and survival.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Stance, movement, cover, ground and position that make real differences

  Scenario: Shifting advantage mid-encounter: the high ground taken where a stair meets the place
    Spec: test/small/high-ground.test.ts
    In: the high ground
    Test: is taken where a stair meets the place: a point surer of every blow, held by one at a time
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Experience › Encounter Dynamics,
      Stances, and Shifting Momentum: "Shifting advantage mid-encounter"
    Note: crosses III morale
