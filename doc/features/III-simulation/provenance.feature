# III. Simulation › Things and their properties.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: A thing's history kept through change: a reforged sword remembers

  Scenario: Things carrying their history: a thing remembers who last changed it, and a rule can ask
    Spec: test/owners-and-agents.test.ts
    In: owners, agents and guards
    Test: a thing remembers who last changed it, and a rule can ask
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Experience › Materiality, Craft,
      and Physical Contagion: "Things carrying their origin and history"
    Note: crosses I belongings and II artifact-lives
