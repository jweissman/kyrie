# III. Simulation › Perception, evidence and knowledge.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Observations joined into a justified inference or a proof

  Scenario: Knowledge piece by piece: a wonder tells how its makers ended once met, and the inference completes
    Spec: test/small/wonder-fragment.test.ts
    In: a wonder that carries a fragment
    Test: tells how its makers ended once it is met, keeps it, and the inference completes
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Experience › The World's Weirdness
      & Uncanny Edges: "Knowledge that only makes sense piece by piece"
    Note: crosses II connecting-clues
