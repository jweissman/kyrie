# VI. Platform › Rules that compose.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Where a rule stops: blocked, asleep or not fitting, and said
  Where a rule does not apply, gets blocked or stays asleep is known and can be told, as much as where it fires.

  Scenario: Where a rule stops: an act with too little coin is not offered, and inspect says which condition fails
    Spec: test/small/state-changes.test.ts
    In: an act and what it changed
    Test: with too little coin, is not offered, and inspect says which condition fails
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Platform › Rule Generalization vs.
      Special-Case Exceptions: "Clear boundaries when a rule shouldn't apply"
    Note: crosses VI why
