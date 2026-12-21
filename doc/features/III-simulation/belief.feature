# III. Simulation › Perception, evidence and knowledge.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Mistaken belief, suspicion, testimony and knowledge told apart

  Scenario: Being judged on incomplete evidence: a masked knock by night is taken for a burglar
    Spec: test/ombra-drip.test.ts
    In: The Drip: the Lamp-Trimmers' strike
    Test: by night, bare, the steward is a man at a stove: the Owls' oath is told, and a masked knock is taken for a
      burglar
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Experience › Deep State Meets
      Partial Perception: "Being judged on incomplete evidence"
    Note: crosses III witnesses and local-reputation
