# VI. Platform › Explaining.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Why a thing happened or did not: the rule that fired, blocked or slept
  The platform keeps why a rule fired, was blocked or stayed asleep, so play and debugging are not blind.

  Scenario: Why this happened: the step and the rule that changed a fact, where the rule is written
    Spec: test/small/why.test.ts
    In: kyrie inspect --why
    Test: says the step and the rule that changed it, where the rule is written
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Platform › Incremental
      Computation, Causality, and World Time: "Explanatory causality"
    Note: crosses VI oracle

  Scenario: What blocked an outcome: for a fact that does not hold, each writer's first condition that fails now
    Spec: test/small/why.test.ts
    In: kyrie inspect --why
    Test: names, for a fact that does not hold, each writer's first condition that fails now
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Platform › Explaining (Seeing the
      Why Behind the World): "Inspectable moments and "what if" clarity"
    Note: crosses VI rule-bounds

  @OR-3191 @P3 @requirement
  Scenario: What if: an outcome tried again under one change
    Wanted: Inspectable moments and "what if" clarity: at a turn, seed or state, an outcome tried again under one
      change (another roll, a fact flipped, another act) and the difference said
    Status: open (29 Nov)
    How: a forked replay from a capture (the journey reader) with one change, its frames compared (as the
      noninterference cases do)
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Platform › Explaining (Seeing the
      Why Behind the World): "Inspectable moments and "what if" clarity"
    Note: what blocked is met; what if is this row
    When: M22-beta, feature map
