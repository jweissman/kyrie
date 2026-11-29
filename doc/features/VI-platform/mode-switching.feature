# VI. Platform › The engine.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: Switching between a run, an inspection and a rendering, keeping one's place
  Moving between a live run, a snapshot, an inspection or a different rendering is immediate and keeps the place in
    the world.

  Scenario: Switching views keeps the place: one question carries every way from here whatever the focus
    Spec: test/small/one-question.test.ts
    In: one question on the frame
    Test: carries every way from here whatever the focus, the menu's own, and the page's Go… reads them there
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md), Platform › Operating (The Machine
      in Your Hands): "Frictionless switching between views, states, and modes"
    Note: crosses IV rows

  @OR-3185 @P3 @requirement
  Scenario: From a live run to a snapshot or an inspection and back, the place kept
    Wanted: Frictionless switching between a live run, a saved snapshot and an inspection state: each opened from play
      and closed back into it at once, keeping the place in the world
    Status: open (29 Nov)
    How: the oracle and the journey reader opened over a live run and closed into it, a snapshot opened beside it (VI
      oracle, moment-replayed)
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md), Platform › Operating (The Machine
      in Your Hands): "Frictionless switching between views, states, and modes"
    Note: focus and rendering are met; snapshots and inspection are this row
    When: M22-beta, feature map
