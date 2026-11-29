# III. Simulation › Speech and social action.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Lies and concealment that keep what is said, believed and true apart

  @OR-3982 @P3 @direction
  Scenario: A direct question answered four ways
    Wanted: A direct question answered truthfully, falsely, by silence or by refusal, each kept apart in what is said,
      believed and true, and each changing what follows
    Status: open (29 Nov)
    Sources: the owner, 20 Nov (doc/design/directions-2026-11-20.md), §5, a proving experiment of the seven programs
      (kept whole, not commissioned; filed by the asks audit of 29 Nov)
    When: a direction kept whole
