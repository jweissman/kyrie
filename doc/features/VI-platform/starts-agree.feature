# VI. Platform › Saves and start-up.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Starts that agree: fresh, made ahead or resumed, on the same facts and rules
  However a session comes up, the world and its starting situation are the same game.

  Scenario: Cold start and warm continuity agree: a start made ahead is taken up as the game it was
    Spec: test/small/start-snapshots.test.ts
    In: a start made ahead
    Test: is taken up as the game it was, its first frame and next turns the same
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Platform › Saves, Start-Up, and
      World Continuity: "Cold start vs. warm continuity without contradiction"
    Note: crosses VI startup
