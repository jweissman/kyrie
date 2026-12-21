# IV. Experience › Pace and pressure.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: When to press on and when to pull back, plain on the page
  The page and the situation make it clear when the company is stretched thin, overstaying, or out of its depth.

  Scenario: Knowing when to pull back: after three rounds the blows barely bite the banshees, and the way out is beside the blow
    Spec: test/features/conflict/fights-turn.pin.test.ts
    In: Conflict › A fight blows cannot win has a turn in it
    Test: says after three rounds that the blows barely bite the banshees, and offers the way out beside the blow
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Experience › Quiet Ground vs.
      Active Pressure: "Knowing when to press on vs. pull back"
    Note: crosses I fights

  @OR-3169 @P2 @requirement
  Scenario: Stretched thin outside a fight: supplies, wounds, light and welcome running low, said
    Wanted: Knowing when to press on vs. pull back, outside a fight: the page and the situation make it clear when the
      company is stretching thin (light, food, wounds), overstaying its welcome, or biting off more than it can chew
    Status: open (29 Nov)
    How: the expedition's reserves and a host's patience read as a pressure the page tells plainly (II
      expedition-economy), a way back offered beside the way on
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md (archived: docs-prune-2026-12-28)),
      Experience › Quiet Ground vs.
      Active Pressure: "Knowing when to press on vs. pull back"
    Note: the fight's turn is met; the expedition's strain is this row
    When: M22-beta, feature map
