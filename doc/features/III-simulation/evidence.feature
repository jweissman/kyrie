# III. Simulation › Perception, evidence and knowledge.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Seeing that gives evidence, not the answer

  Scenario: Traces that don't spell out the whole story: a ranger reads the riders from their tracks
    Spec: test/walk-danger.test.ts
    In: the Walk: danger, and a way round it for every kind of company
    Test: a ranger reads the riders from their tracks, leads the host by the drove-way, and the raid finds an empty
      camp
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Experience › Deep State Meets
      Partial Perception: "Traces that don't spell out the whole story"
    Note: crosses III signs-of-life
