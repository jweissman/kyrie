# III. Simulation › Law, crime and politics.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Communities with customs, rights, duties, offices and authority

  Scenario: Customs and law as live constraints: the same company is cold, a customer or a burglar by its face and the hour
    Spec: test/ombra-hill.test.ts
    In: two registers
    Test: is cold to a bare face by day, a customer to a masked one, and a burglar at night
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Experience › Myth & World
      Structure Colliding With Ground Truth: "Customs and law as live constraints"
    Note: crosses II law
