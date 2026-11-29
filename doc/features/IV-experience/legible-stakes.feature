# IV. Experience › Pace and pressure.
# A capability of the feature map (doc/architecture/feature-map.json): its words, then its proof. A met
# scenario names the spec that proves it (Spec, In, Test); a wanted one says what we add and how
# (doc/architecture/registers.md). Run: bun scripts/features.ts run <this file's name>.
Feature: What is shifting surfaced when causes collide, without flattening them
  When groups, weather, rumour, danger and choices meet, what is at stake and moving is shown, its causes kept.

  Scenario: Legible stakes: the other side's intents say when a blow could bring one of the company down
    Spec: test/small/foe-intents.test.ts
    In: the other side's intents
    Test: say when a blow could bring one of the company down
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md), Platform › Playing (Emergence You
      Can Actually Read): "Legible stakes amidst emergent mess"
    Note: crosses IV atlas

  @OR-3186 @P2 @direction
  Scenario: Legible stakes when groups, weather, rumour and danger collide
    Wanted: Legible stakes amidst emergent mess, beyond a fight: when groups, weather, rumours, danger and choices
      collide, the page surfaces what is actually shifting without flattening complex causes into canned text
    Status: open (29 Nov)
    How: a situation's moving parts (III situation-anatomy) read into the scene's few lines and the Atlas's marks,
      each with its cause
    Sources: the owner, 29 Nov (doc/design/direction-2026-11-29-negative-space.md), Platform › Playing (Emergence You
      Can Actually Read): "Legible stakes amidst emergent mess"
    Note: a fight's stakes are met; a situation's are this row
    When: M22-beta, feature map
