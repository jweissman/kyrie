# VI. Platform › Verifying emergent play.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Ruts, repetition and pace seen in a run, not only pass and fail
  The instruments show when play falls into ruts, misses its beats, or takes too long to reach real friction.

  Scenario: Ruts seen: the experience measures count variety, continuity, prose and payoff from the turns alone
    Spec: test/small/experience.test.ts
    In: the experience measures
    Test: count variety, continuity, prose and payoff from the turns alone
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Platform › Testing, Inspection,
      and Verification of Emergent Behavior: "Observing why a run got stuck, repetitive, or off-pace"
    Note: crosses the cold-play rounds
